import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Campo, Chip, Flash, PageHead, type SP } from '@/components/ui';
import { run } from '@/lib/db';
import {
  ACAMPAMENTO_LABEL, CARGO_LABEL, CATEGORIA_LABEL, CONDICAO_ECLESIAL_LABEL, fmtData, hoje, STATUS_LABEL, STATUS_TOM,
} from '@/lib/format';
import { isUuid } from '@/lib/form';
import { can } from '@/lib/perms';
import { requirePerm } from '@/lib/session';
import { acompanhar, admitir, desligar, salvarAssociado } from '../actions';

type Assoc = {
  id: string; nome: string; email: string | null; telefone: string | null; data_nascimento: string | null;
  status: string; acampamento_tipo: string | null; acampamento_ano: number | null;
  iniciacao_crista: boolean; categoria: string; condicao_eclesial: string | null; forania_santo_amaro: boolean | null;
  aprovado_coordenacao_em: string | null; diretor_espiritual_ouvido_em: string | null; participou_missao_senior: boolean; motivo_pedido: string | null;
  data_pedido: string | null; data_admissao: string | null; data_promessa: string | null;
  data_saida: string | null; motivo_saida: string | null; observacoes: string | null;
  proposto_por_nome: string | null; proposto_por: string | null; aprovado: boolean;
};

export default async function AssociadoPage({
  params, searchParams,
}: { params: { id: string }; searchParams: SP }) {
  const u = await requirePerm('associados:ler');
  const podeEscrever = can(u.papel, 'associados:escrever');
  const novo = params.id === 'novo';
  if (!novo && !isUuid(params.id)) notFound();
  if (novo && !podeEscrever) notFound();

  let a: Assoc | null = null;
  let freq: { ano: number; presencas: number; reunioes_no_periodo: number; percentual: string; abaixo_do_minimo: boolean }[] = [];
  let mandatos: { cargo: string; inicio: string; fim: string; situacao: string }[] = [];
  let outros: { id: string; nome: string }[] = [];

  if (!novo) {
    const r = await run(u.id, async (tx) => {
      const [x] = await tx<Assoc[]>`
        select a.id, a.nome, a.email, a.telefone, a.data_nascimento, a.status::text, a.acampamento_tipo::text,
               a.acampamento_ano, a.iniciacao_crista, a.categoria, a.condicao_eclesial, a.forania_santo_amaro,
               a.aprovado_coordenacao_em, a.diretor_espiritual_ouvido_em, a.participou_missao_senior, a.motivo_pedido,
               a.data_pedido, a.data_admissao, a.data_promessa, a.data_saida, a.motivo_saida, a.observacoes,
               p.nome as proposto_por_nome, a.proposto_por, (a.admissao_deliberacao_id is not null) as aprovado
          from gov.associado a left join gov.associado p on p.id = a.proposto_por
         where a.id = ${params.id}
      `;
      if (!x) return null;
      const f = await tx<typeof freq>`
        select ano, presencas::int, reunioes_no_periodo::int, percentual::text, abaixo_do_minimo
          from gov.v_frequencia_anual where associado_id = ${params.id} order by ano desc
      `;
      const m = await tx<typeof mandatos>`
        select cargo::text, inicio, fim, situacao from gov.mandato
         where associado_id = ${params.id} order by inicio desc
      `;
      return { x, f, m };
    });
    if (!r) notFound();
    a = r.x; freq = r.f; mandatos = r.m;
  }
  outros = await run(u.id, (tx) => tx<typeof outros>`
    select id, nome from gov.associado where status = 'associado' and id <> ${novo ? '00000000-0000-0000-0000-000000000000' : params.id} order by nome
  `);

  const emAndamento = a && ['interessado', 'em_acompanhamento'].includes(a.status);
  const ativo = a && ['interessado', 'em_acompanhamento', 'associado', 'suspenso'].includes(a.status);

  return (
    <>
      <PageHead titulo={novo ? 'Novo cadastro' : a!.nome} sub={novo ? 'Interessado em ser associado' : undefined}>
        {a && <Chip tom={STATUS_TOM[a.status]}>{STATUS_LABEL[a.status]}</Chip>}
        <Link className="btn sec" href="/associados">Voltar</Link>
      </PageHead>
      <Flash ok={searchParams.ok} erro={searchParams.erro} />

      <form action={salvarAssociado} className="card">
        {a && <input type="hidden" name="id" value={a.id} />}
        <fieldset disabled={!podeEscrever}>
          <div className="form-grid">
            <Campo label="Nome completo" className="larga"><input type="text" name="nome" defaultValue={a?.nome} required /></Campo>
            <Campo label="E-mail"><input type="email" name="email" defaultValue={a?.email ?? ''} /></Campo>
            <Campo label="Telefone"><input type="text" name="telefone" defaultValue={a?.telefone ?? ''} /></Campo>
            <Campo label="Data de nascimento"><input type="date" name="data_nascimento" defaultValue={a?.data_nascimento ?? ''} /></Campo>
            <Campo label="Acampamento vinculado em que participou" dica="Art. 6 §1 II: ter participado de um acampamento vinculado à associação">
              <select name="acampamento_tipo" defaultValue={a?.acampamento_tipo ?? ''}>
                <option value="">—</option>
                {Object.entries(ACAMPAMENTO_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </Campo>
            <Campo label="Ano do acampamento"><input type="number" name="acampamento_ano" min={1970} max={2100} defaultValue={a?.acampamento_ano ?? ''} /></Campo>
            <Campo label="Data do pedido" dica="Início do período de acompanhamento (Art. 6)"><input type="date" name="data_pedido" defaultValue={a?.data_pedido ?? ''} /></Campo>
            <Campo label="Data da promessa" dica="Promessas feitas em comunidade; carta de promessa opcional (Art. 6)"><input type="date" name="data_promessa" defaultValue={a?.data_promessa ?? ''} /></Campo>
            <Campo label="Categoria" dica="Art. 6 §7: fundadores (Art. 35) e efetivos têm voz e voto">
              <select name="categoria" defaultValue={a?.categoria ?? 'efetivo'}>
                {Object.entries(CATEGORIA_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </Campo>
            <Campo label="Condição eclesial" dica="Coordenador Geral: leigo ou diácono permanente (Art. 17 §1)">
              <select name="condicao_eclesial" defaultValue={a?.condicao_eclesial ?? ''}>
                <option value="">—</option>
                {Object.entries(CONDICAO_ECLESIAL_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </Campo>
            <Campo label="Pertence à Forania de Santo Amaro?" dica="Exigido para Coordenador Geral, Vice e Tesoureiro (Art. 30 §4)">
              <select name="forania_santo_amaro" defaultValue={a?.forania_santo_amaro == null ? '' : a.forania_santo_amaro ? 'sim' : 'nao'}>
                <option value="">Não informado</option>
                <option value="sim">Sim</option>
                <option value="nao">Não</option>
              </select>
            </Campo>
            <div className="larga acoes">
              <label className="check"><input type="checkbox" name="iniciacao_crista" defaultChecked={a?.iniciacao_crista} /> Tem os Sacramentos da Iniciação Cristã (Batismo, Eucaristia e Crisma — Art. 6 §2)</label>
              <label className="check"><input type="checkbox" name="participou_missao_senior" defaultChecked={a?.participou_missao_senior} /> Participou da missão do Sênior (exigido para os cargos da Diretoria, Art. 16 §1)</label>
            </div>
            <Campo label="Proposto por (associado)" dica="Só preencha se outro associado indicou esta pessoa (Art. 7 n). A Coordenação Geral aprova e pode recusar sem justificar" className="larga">
              <select name="proposto_por" defaultValue={a?.proposto_por ?? ''}>
                <option value="">— pedido da própria pessoa —</option>
                {outros.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
              </select>
            </Campo>
            <Campo label="Motivo do pedido" className="larga"><textarea name="motivo_pedido" defaultValue={a?.motivo_pedido ?? ''} /></Campo>
            <Campo label="Observações" className="larga"><textarea name="observacoes" defaultValue={a?.observacoes ?? ''} /></Campo>
          </div>
          {podeEscrever && <div style={{ marginTop: 16 }}><button className="btn" type="submit">Salvar</button></div>}
        </fieldset>
      </form>

      {a && podeEscrever && ativo && (
        <div className="card">
          <h2>Situação do associado</h2>
          <p className="muted">
            {a.status === 'interessado' && 'Para ser admitido é preciso: período de acompanhamento, participação em acampamento vinculado, maioridade, Iniciação Cristã, aprovação da Coordenação Geral ouvido o Diretor Espiritual, e data de admissão (Art. 6).'}
            {a.status === 'em_acompanhamento' && 'Em acompanhamento. Quando cumprir os requisitos, registre a admissão.'}
            {a.status === 'associado' && `Associado desde ${fmtData(a.data_admissao)}.`}
            {a.proposto_por_nome && ` Proposto por ${a.proposto_por_nome} (Art. 7 n).`}
            {a.aprovado_coordenacao_em && ` Aprovado pela Coordenação Geral em ${fmtData(a.aprovado_coordenacao_em)}, Diretor Espiritual ouvido em ${fmtData(a.diretor_espiritual_ouvido_em)}.`}
          </p>
          <div className="acoes">
            {a.status === 'interessado' && (
              <form action={acompanhar}><input type="hidden" name="id" value={a.id} />
                <button className="btn sec" type="submit">Iniciar acompanhamento</button></form>
            )}
            {emAndamento && (
              <form action={admitir} className="acoes"><input type="hidden" name="id" value={a.id} />
                <label className="muted">Admissão <input type="date" name="data_admissao" defaultValue={hoje()} style={{ width: 150 }} /></label>
                <label className="muted">Aprovada pela Coordenação Geral em <input type="date" name="aprovado_coordenacao_em" defaultValue={a.aprovado_coordenacao_em ?? ''} style={{ width: 150 }} required /></label>
                <label className="muted">Diretor Espiritual ouvido em <input type="date" name="diretor_espiritual_ouvido_em" defaultValue={a.diretor_espiritual_ouvido_em ?? ''} style={{ width: 150 }} required /></label>
                <button className="btn" type="submit">Admitir como associado</button></form>
            )}
          </div>
          <details style={{ marginTop: 14 }}>
            <summary className="muted" style={{ cursor: 'pointer' }}>Registrar desligamento (Art. 7 q e Art. 8)</summary>
            <form action={desligar} className="form-grid" style={{ marginTop: 10 }}>
              <input type="hidden" name="id" value={a.id} />
              <Campo label="Data da saída"><input type="date" name="data_saida" defaultValue={hoje()} /></Campo>
              <Campo label="Motivo"><input type="text" name="motivo_saida" /></Campo>
              <div><button className="btn perigo" type="submit">Desligar</button></div>
            </form>
          </details>
        </div>
      )}
      {a && a.data_saida && (
        <div className="card"><h2>Saída</h2>
          <p>Em {fmtData(a.data_saida)}{a.motivo_saida ? ` — ${a.motivo_saida}` : ''}.</p></div>
      )}

      {a && (
        <div className="grid g2">
          <div className="card">
            <h2>Frequência por ano</h2>
            {freq.length === 0 ? <p className="vazio">Sem reuniões contadas.</p> : (
              <table><tbody>
                {freq.map((f) => (
                  <tr key={f.ano}><td>{f.ano}</td><td className="muted">{f.presencas}/{f.reunioes_no_periodo}</td>
                    <td><Chip tom={f.abaixo_do_minimo ? 'bad' : 'ok'}>{f.percentual}%</Chip></td></tr>
                ))}
              </tbody></table>
            )}
          </div>
          <div className="card">
            <h2>Mandatos</h2>
            {mandatos.length === 0 ? <p className="vazio">Nenhum mandato.</p> : (
              <table><tbody>
                {mandatos.map((m, i) => (
                  <tr key={i}><td>{CARGO_LABEL[m.cargo] ?? m.cargo}</td>
                    <td className="muted">{fmtData(m.inicio)} a {fmtData(m.fim)}</td>
                    <td><Chip tom={m.situacao === 'ativo' ? 'ok' : 'mute'}>{m.situacao}</Chip></td></tr>
                ))}
              </tbody></table>
            )}
          </div>
        </div>
      )}
    </>
  );
}
