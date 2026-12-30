import { guardaDoc, ocupante } from '@/lib/docauth';
import { run } from '@/lib/db';
import { CONVOCADA_POR_LABEL, fmtData, MATERIA_LABEL } from '@/lib/format';
import { Doc, respostaPdf } from '@/lib/pdf';

export const dynamic = 'force-dynamic';

type A = { tipo: string; titulo: string; convocada_por: string; data_convocacao: string; data_realizacao: string; canais_divulgacao: string[] | null; convocacao_numero: number };

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const g = await guardaDoc('assembleias:ler', params.id);
  if ('erro' in g) return g.erro;
  const { a, mat } = await run(g.u.id, async (tx) => {
    const [a] = await tx<A[]>`select tipo::text, titulo, convocada_por, data_convocacao, data_realizacao, canais_divulgacao, convocacao_numero from gov.assembleia where id = ${params.id}`;
    const mat = a ? await tx<{ materia: string; descricao: string }[]>`select materia::text, descricao from gov.deliberacao where assembleia_id = ${params.id} order by criado_em` : [];
    return { a, mat };
  });
  if (!a) return new Response('Assembleia não encontrada', { status: 404 });
  const presidente = (await ocupante(g.u.id, 'presidente')) ?? 'Presidente';
  const secretario = (await ocupante(g.u.id, 'secretario')) ?? 'Secretário(a)';

  const ago = a.tipo === 'AGO';
  const d = await Doc.criar(`Edital - ${a.titulo}`, `Edital de convocação · ${a.titulo}`);
  d.cabecalho('Entidade vinculada à Paróquia · Estatuto: Terceiro Instrumento de Alteração (AGE de 24/08/2026)');
  d.titulo1(`Edital de Convocação - ${ago ? 'Assembleia Geral Ordinária' : 'Assembleia Geral Extraordinária'}`);
  d.p(`${a.titulo}`, { negrito: true });
  d.p(
    `${CONVOCADA_POR_LABEL[a.convocada_por] ?? a.convocada_por} da ${'Associação dos Campistas São Padre Pio'} convoca todos os associados para a ` +
    `${ago ? 'Assembleia Geral Ordinária (AGO)' : 'Assembleia Geral Extraordinária (AGE)'}, a realizar-se em ${fmtData(a.data_realizacao)}, ` +
    `conforme as informações abaixo.`,
  );
  d.p('Data: ' + fmtData(a.data_realizacao) + '\nHorário: ____ h ____ min\nLocal: ______________________________________________', { depois: 8 });
  d.sub('Convocação e quórum');
  d.p(`Convocação nos termos do Estatuto (Arts. ${ago ? '10 e 11' : '11 e 12'}) e do Regimento Interno, que fixa o quórum de instalação. Poderá ser presencial, híbrida ou virtual (Art. 10 §3).`);
  d.p(`Esta é a ${a.convocacao_numero}ª convocação. Convocação publicada em ${fmtData(a.data_convocacao)}.`);
  d.sub('Ordem do dia');
  if (mat.length) mat.forEach((m, i) => d.p(`${i + 1}. ${MATERIA_LABEL[m.materia] ?? m.materia}: ${m.descricao}`, { depois: 2 }));
  else if (ago) {
    d.item('Apresentação e apreciação do relatório anual das atividades (Art. 10, I);');
    d.item('Aprovação das contas homologadas pelo Conselho Fiscal (Art. 10, II);');
    d.item('Eleição da Coordenação Geral e do Conselho Fiscal, quando for o caso (Art. 10, III);');
    d.item('Assuntos relevantes para a vida da associação (Art. 10, IV);');
    d.item('Escuta dos associados (Art. 10, V).');
  } else {
    d.p('1. ______________________________________________\n2. ______________________________________________\n3. ______________________________________________');
  }
  d.sub('Divulgação');
  d.p(`Este edital é divulgado por: ${(a.canais_divulgacao ?? []).join(', ') || 'reuniões mensais, convites aos sócios e divulgação nas missas das comunidades'}, ${ago ? '' : 'com a antecedência prevista no Regimento Interno'}.`.replace(', .', '.'));
  d.p(`Local e data: ____________________, ${fmtData(a.data_convocacao)}.`);
  d.assinaturas([{ nome: presidente, cargo: 'Presidente' }, { nome: secretario, cargo: 'Secretário(a)' }]);
  return respostaPdf(await d.bytes(), `edital-${a.data_realizacao}.pdf`);
}
