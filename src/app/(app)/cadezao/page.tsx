import Link from 'next/link';
import { Campo, PageHead } from '@/components/ui';
import { run } from '@/lib/db';
import { requireUser } from '@/lib/session';
import { can } from '@/lib/perms';
import { redirect } from 'next/navigation';
import type { RespostaCadezao } from '@/lib/cadezao';
import { Flash } from '@/components/ui';
import { editarRespostasCadezao } from './actions';

export const dynamic = 'force-dynamic';

type Linha = {
  id: string;
  missao: string;
  setor: string;
  servo_nome: string;
  servo_celular: string | null;
  respondida_em: Date;
  respostas: RespostaCadezao[];
};

// Cadezão: avaliação individual do servo, recebida do Quadrante. Confidencial: Presidente (Diretor Espiritual),
// Coordenador da Associação e superadmin.
export default async function CadezaoPage({ searchParams }: { searchParams: { missao?: string; setor?: string; q?: string; ok?: string; erro?: string } }) {
  const u = await requireUser();
  if (!can(u.papel, 'cadezao:ler', u.superadmin)) redirect('/?erro=' + encodeURIComponent('Você não tem permissão para esta área.'));

  const missoes = await run(u.id, (tx) => tx<{ missao: string; qtd: number; ultima: Date }[]>`
    select missao, count(*)::int as qtd, max(respondida_em) as ultima from gov.cadezao_resposta group by missao order by max(respondida_em) desc
  `);
  const missao = searchParams.missao && missoes.some((m) => m.missao === searchParams.missao) ? searchParams.missao : missoes[0]?.missao;
  const setor = searchParams.setor?.trim() || '';
  const q = (searchParams.q ?? '').trim().slice(0, 80);

  const [setores, linhas] = missao
    ? await run(u.id, async (tx) => [
        await tx<{ setor: string; qtd: number }[]>`
          select setor, count(*)::int as qtd from gov.cadezao_resposta where missao = ${missao} group by setor order by setor
        `,
        await tx<Linha[]>`
          select id, missao, setor, servo_nome, servo_celular, respondida_em, respostas from gov.cadezao_resposta
           where missao = ${missao}
             and (${setor} = '' or setor = ${setor})
             and (${q} = '' or servo_nome ilike ${'%' + q + '%'})
           order by setor, servo_nome
        `,
      ])
    : [[], []];

  const href = (p: Record<string, string | undefined>) => {
    const s = new URLSearchParams();
    for (const [k, v] of Object.entries({ missao, setor, q, ...p })) if (v) s.set(k, v);
    return '/cadezao?' + s.toString();
  };

  return (
    <>
      <PageHead
        titulo="Cadezão"
        sub="Avaliação individual do servo, respondida no Quadrante depois de cada missão. Confidencial: só o Presidente e o Coordenador da Associação veem esta tela."
      />
      <Flash ok={searchParams.ok} erro={searchParams.erro} />
      {missoes.length === 0 ? (
        <div className="card">
          <p className="muted">Nenhuma avaliação recebida ainda. Elas chegam do Quadrante assim que cada servo responde.</p>
        </div>
      ) : (
        <>
          <div className="card">
            <form method="get" className="form-grid">
              <Campo label="Missão">
                <select name="missao" defaultValue={missao}>
                  {missoes.map((m) => (
                    <option key={m.missao} value={m.missao}>
                      {m.missao} ({m.qtd})
                    </option>
                  ))}
                </select>
              </Campo>
              <Campo label="Setor">
                <select name="setor" defaultValue={setor}>
                  <option value="">Todos</option>
                  {setores.map((s) => (
                    <option key={s.setor} value={s.setor}>
                      {s.setor} ({s.qtd})
                    </option>
                  ))}
                </select>
              </Campo>
              <Campo label="Nome">
                <input name="q" defaultValue={q} placeholder="Buscar servo" />
              </Campo>
              <div style={{ alignSelf: 'end' }}>
                <button className="btn" type="submit">Filtrar</button>
              </div>
            </form>
            <p className="muted" style={{ marginTop: 10 }}>
              {linhas.length} avaliações{setor ? ` no setor ${setor}` : ''}.{' '}
              {(setor || q) && <Link href={href({ setor: undefined, q: undefined })}>Limpar filtros</Link>}
            </p>
          </div>

          {linhas.map((l) => (
            <details key={l.id} className="card">
              <summary style={{ cursor: 'pointer' }}>
                <b>{l.servo_nome}</b> · {l.setor}
                <span className="muted">
                  {' '}· {new Date(l.respondida_em).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}
                  {l.servo_celular ? ` · ${l.servo_celular}` : ''}
                </span>
              </summary>
              <div style={{ marginTop: 12 }}>
                {l.respostas.map((r, i) => (
                  <div key={i} style={{ marginBottom: 12 }}>
                    <p style={{ fontWeight: 600 }}>{r.pergunta}</p>
                    <p style={{ whiteSpace: 'pre-wrap' }}>{r.resposta || <span className="muted">(sem resposta)</span>}</p>
                  </div>
                ))}
                {u.superadmin && (
                  <details style={{ marginTop: 8 }}>
                    <summary className="muted" style={{ cursor: 'pointer' }}>Editar respostas (superadmin)</summary>
                    <form action={editarRespostasCadezao} style={{ display: 'grid', gap: 10, marginTop: 10 }}>
                      <input type="hidden" name="id" value={l.id} />
                      <input type="hidden" name="missao" value={l.missao} />
                      {l.respostas.map((r, i) => (
                        <label key={i} className="campo">
                          {r.pergunta}
                          <textarea name={`r_${i}`} rows={3} defaultValue={r.resposta} maxLength={5000} />
                        </label>
                      ))}
                      <p className="muted">A edição não fica registrada na auditoria.</p>
                      <div><button className="btn" type="submit">Salvar respostas</button></div>
                    </form>
                  </details>
                )}
              </div>
            </details>
          ))}
        </>
      )}
    </>
  );
}
