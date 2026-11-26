// Cria o superadmin da instalação ou redefine a senha de um usuário. Roda DENTRO do contêiner do app.
//   node criar-admin.mjs criar "email" "Nome"     -> cria o superadmin (se ainda não existir) com senha temporária
//   node criar-admin.mjs redefinir "email"        -> gera nova senha temporária e libera o bloqueio
// A senha temporária é impressa uma única vez (linha SENHA_TEMPORARIA=...) e o usuário deve trocá-la no primeiro acesso.
import crypto from 'node:crypto';
import postgres from 'postgres';
import { hash } from '@node-rs/argon2';

const [modo, emailBruto, ...nomeParts] = process.argv.slice(2);
const email = (emailBruto || '').trim().toLowerCase();
const nome = nomeParts.join(' ').trim();
if (!['criar', 'redefinir'].includes(modo) || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
  console.error('Uso: criar-admin.mjs criar "email" "Nome"  |  criar-admin.mjs redefinir "email"');
  process.exit(2);
}
if (modo === 'criar' && !nome) {
  console.error('Informe o nome do administrador.');
  process.exit(2);
}

function senhaAleatoria() {
  const alfabeto = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  let s = '';
  while (s.length < 18) {
    const b = crypto.randomBytes(1)[0];
    if (b < 256 - (256 % alfabeto.length)) s += alfabeto[b % alfabeto.length];
  }
  return s.slice(0, 6) + '-' + s.slice(6, 12) + '-' + s.slice(12); // 18 letras/números + 2 hífens (cumpre a regra de senha)
}

const sql = postgres(process.env.DATABASE_URL, { ssl: process.env.DATABASE_SSL === 'disable' ? false : 'require', prepare: false, max: 1 });
try {
  const senha = senhaAleatoria();
  const h = await hash(senha, { memoryCost: 19456, timeCost: 2, parallelism: 1 });

  if (modo === 'criar') {
    const [ja] = await sql`select email from gov.usuario where superadmin`;
    if (ja) {
      console.error(`Já existe um superadmin (${ja.email}). Para trocar a senha dele use: governanca senha ${ja.email}`);
      process.exit(3);
    }
    await sql`
      insert into gov.usuario (email, nome, papel, ativo, superadmin, senha_hash, senha_alterada_em, precisa_trocar_senha)
      values (${email}, ${nome}, 'admin', true, true, ${h}, now(), true)
      on conflict (email) do update
        set nome = excluded.nome, papel = 'admin', ativo = true, superadmin = true,
            senha_hash = excluded.senha_hash, senha_alterada_em = now(), precisa_trocar_senha = true,
            tentativas_falhas = 0, bloqueado_ate = null`;
  } else {
    const r = await sql`
      update gov.usuario
         set senha_hash = ${h}, senha_alterada_em = now(), precisa_trocar_senha = true,
             tentativas_falhas = 0, bloqueado_ate = null, ativo = true
       where email = ${email}
       returning id`;
    if (r.length === 0) {
      console.error(`Nenhum usuário com o e-mail ${email}.`);
      process.exit(4);
    }
  }
  console.log(`SENHA_TEMPORARIA=${senha}`);
} finally {
  await sql.end();
}
