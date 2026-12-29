'use client';

import { useEffect, useState } from 'react';
import { getProviders, signIn } from 'next-auth/react';

export default function LoginPage() {
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  const [google, setGoogle] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get('ok')) setAviso('Senha alterada. Entre com a nova senha.');
    if (q.get('error') === 'AccessDenied') {
      setErro('Não foi possível entrar com o Google. Use a conta Google do acampamento (do domínio da associação). Se a sua conta foi desativada, fale com o administrador.');
    }
    getProviders().then((p) => setGoogle(!!p?.google)).catch(() => undefined);
  }, []);

  async function entrar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    const f = new FormData(e.currentTarget);
    const r = await signIn('credentials', {
      email: String(f.get('email') ?? ''),
      senha: String(f.get('senha') ?? ''),
      redirect: false,
    });
    setEnviando(false);
    if (r?.ok && !r.error) {
      window.location.href = '/';
    } else {
      setErro(
        r?.error && r.error !== 'CredentialsSignin'
          ? 'Erro do servidor — ' + r.error
          : 'E-mail ou senha incorretos, ou conta temporariamente bloqueada.',
      );
    }
  }

  return (
    <div className="login">
      <div className="box">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="logo" src="/logo.png" alt="Acampamento São Padre Pio" width={110} height={110} />
        <h1>Governança</h1>
        <p className="muted">Associação dos Campistas São Padre Pio</p>
        <form onSubmit={entrar}>
          {aviso && <div className="flash ok">{aviso}</div>}
          {erro && <div className="flash erro" role="alert">{erro}</div>}
          <label className="campo">
            E-mail
            <input name="email" type="email" autoComplete="username" required autoFocus />
          </label>
          <label className="campo">
            Senha
            <input name="senha" type="password" autoComplete="current-password" required />
          </label>
          <button className="btn" type="submit" disabled={enviando}>
            {enviando ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
        {google && (
          <>
            <p className="muted" style={{ margin: '14px 0 8px', fontSize: 13 }}>ou</p>
            <button className="btn sec" type="button" onClick={() => signIn('google', { callbackUrl: '/' })}>
              Entrar com Google Workspace
            </button>
          </>
        )}
        <p className="muted" style={{ marginTop: 14, fontSize: 13 }}>
          <a href="/esqueci-senha">Esqueci minha senha</a>
          <br />
          Conta nova sem senha? <a href="/primeiro-acesso">Primeiro acesso</a>
        </p>
      </div>
    </div>
  );
}
