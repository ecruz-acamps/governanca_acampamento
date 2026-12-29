import { timingSafeEqual } from 'node:crypto';
import { run } from '@/lib/db';

export const dynamic = 'force-dynamic';

/**
 * Mantém o banco ativo (o Supabase gratuito pausa o projeto após ~7 dias sem uso).
 * Chamado todo dia pelo Cron da Vercel (vercel.json), que envia "Authorization: Bearer <CRON_SECRET>".
 */
export async function GET(req: Request) {
  const segredo = process.env.CRON_SECRET ?? '';
  if (segredo.length < 16) return Response.json({ ok: false, erro: 'CRON_SECRET não configurado (mín. 16 caracteres)' }, { status: 503 });
  const dado = Buffer.from(req.headers.get('authorization') ?? '');
  const esperado = Buffer.from(`Bearer ${segredo}`);
  if (dado.length !== esperado.length || !timingSafeEqual(dado, esperado)) return Response.json({ ok: false }, { status: 401 });
  try {
    const [r] = await run(null, (tx) => tx<{ n: string; agora: string }[]>`select count(*)::text as n, now()::text as agora from gov.usuario`);
    return Response.json({ ok: true, agora: r.agora });
  } catch (e) {
    console.error('KEEPALIVE_FALHA', e);
    return Response.json({ ok: false }, { status: 500 });
  }
}
