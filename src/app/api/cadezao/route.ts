import { NextResponse } from 'next/server';
import { run } from '@/lib/db';
import { lerEnvio, tokenValido } from '@/lib/cadezao';

export const dynamic = 'force-dynamic';

// Recebe uma resposta do Cadezão enviada pelo Quadrante. Reenviar a mesma (mesmo origemId) não duplica.
export async function POST(req: Request) {
  if (!tokenValido(req.headers.get('authorization'))) {
    return NextResponse.json({ erro: 'Token inválido ou API do Cadezão não configurada (CADEZAO_API_TOKEN).' }, { status: 401 });
  }
  let corpo: unknown;
  try {
    corpo = await req.json();
  } catch {
    return NextResponse.json({ erro: 'Corpo não é JSON.' }, { status: 400 });
  }
  const r = lerEnvio(corpo);
  if (!r.ok) return NextResponse.json({ erro: r.erro }, { status: 400 });
  const e = r.envio;
  try {
    await run(null, (tx) => tx`
      insert into gov.cadezao_resposta (origem, origem_id, missao, setor, servo_nome, servo_celular, respondida_em, respostas)
      values ('quadrante', ${e.origemId}, ${e.missao}, ${e.setor}, ${e.servoNome}, ${e.servoCelular}, ${e.respondidaEm},
              ${tx.json(e.respostas)})
      on conflict (origem, origem_id) do nothing
    `);
  } catch (err) {
    console.error('Cadezão: falha ao gravar', (err as { code?: string })?.code);
    return NextResponse.json({ erro: 'Falha ao gravar.' }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
