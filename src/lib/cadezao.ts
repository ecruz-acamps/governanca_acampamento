import { createHash, timingSafeEqual } from 'node:crypto';

// Cadezão: avaliação individual do servo. O Quadrante coleta e entrega aqui pela API (POST /api/cadezao),
// com o token CADEZAO_API_TOKEN no cabeçalho Authorization: Bearer.

export type RespostaCadezao = { pergunta: string; resposta: string };
export type EnvioCadezao = {
  origemId: string;
  missao: string;
  setor: string;
  servoNome: string;
  servoCelular: string | null;
  respondidaEm: string;
  respostas: RespostaCadezao[];
};

const texto = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** Confere o token sem vazar o tempo de comparação; sem token configurado (ou curto), a API fica fechada. */
export function tokenValido(cabecalho: string | null, esperado = process.env.CADEZAO_API_TOKEN): boolean {
  if (!esperado || esperado.length < 32) return false;
  const recebido = (cabecalho ?? '').replace(/^Bearer\s+/i, '').trim();
  const h = (s: string) => createHash('sha256').update(s).digest();
  return timingSafeEqual(h(recebido), h(esperado));
}

export function lerEnvio(corpo: unknown): { ok: true; envio: EnvioCadezao } | { ok: false; erro: string } {
  const c = (corpo ?? {}) as Record<string, unknown>;
  const origemId = texto(c.origemId, 80);
  const missao = texto(c.missao, 200);
  const setor = texto(c.setor, 120);
  const servoNome = texto(c.servoNome, 200);
  const servoCelular = texto(c.servoCelular, 30) || null;
  const respondidaEm = texto(c.respondidaEm, 40);
  if (!origemId || !missao || !setor || !servoNome) return { ok: false, erro: 'origemId, missao, setor e servoNome são obrigatórios.' };
  if (!respondidaEm || Number.isNaN(Date.parse(respondidaEm))) return { ok: false, erro: 'respondidaEm inválida.' };
  if (!Array.isArray(c.respostas) || c.respostas.length === 0 || c.respostas.length > 50) return { ok: false, erro: 'respostas inválidas.' };
  const respostas: RespostaCadezao[] = [];
  for (const r of c.respostas as Record<string, unknown>[]) {
    const pergunta = texto(r?.pergunta, 500);
    const resposta = texto(r?.resposta, 5000);
    if (!pergunta) return { ok: false, erro: 'Pergunta sem título.' };
    respostas.push({ pergunta, resposta });
  }
  return { ok: true, envio: { origemId, missao, setor, servoNome, servoCelular, respondidaEm, respostas } };
}
