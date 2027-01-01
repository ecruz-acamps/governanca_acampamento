'use server';

import { tentar, voltar } from '@/lib/acao';
import { run } from '@/lib/db';
import { isUuid, nz } from '@/lib/form';
import { requireUser } from '@/lib/session';
import type { RespostaCadezao } from '@/lib/cadezao';

/**
 * Só o superadmin edita as respostas. A tabela gov.cadezao_resposta não tem gatilho de auditoria
 * (o texto é confidencial), então a edição não deixa registro no log de auditoria.
 */
export async function editarRespostasCadezao(formData: FormData) {
  const u = await requireUser();
  const volta = '/cadezao?missao=' + encodeURIComponent(nz(formData.get('missao')) ?? '');
  if (!u.superadmin) voltar(volta, '', 'Somente o superadmin pode editar as respostas.');
  const id = nz(formData.get('id'));
  if (!isUuid(id)) voltar(volta, '', 'Avaliação inválida.');
  const erro = await tentar(() => run(u.id, async (tx) => {
    const [l] = await tx<{ respostas: RespostaCadezao[] }[]>`select respostas from gov.cadezao_resposta where id = ${id}`;
    if (!l) throw Object.assign(new Error('Avaliação não encontrada.'), { code: 'P0001' });
    const novas = l.respostas.map((r, i) => ({
      pergunta: r.pergunta,
      resposta: String(formData.get(`r_${i}`) ?? '').slice(0, 5000),
    }));
    await tx`update gov.cadezao_resposta set respostas = ${tx.json(novas as never)} where id = ${id}`;
  }));
  voltar(volta, 'Respostas atualizadas.', erro);
}
