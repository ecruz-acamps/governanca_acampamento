import { Campo, Flash, PageHead, type SP } from '@/components/ui';
import { lerAntecedencia, lerPesoFora } from '@/lib/config';
import { run } from '@/lib/db';
import { can } from '@/lib/perms';
import { requirePerm } from '@/lib/session';
import { salvarAntecedencia, salvarPesoFora } from './actions';

export default async function ConfiguracoesPage({ searchParams }: { searchParams: SP }) {
  const u = await requirePerm('painel:ler');
  const podeFichas = can(u.papel, 'fichas:ler', u.superadmin, u.areaPatrimonio);
  const podeEscrever = can(u.papel, 'fichas:escrever', u.superadmin, u.areaPatrimonio);
  const podeAss = can(u.papel, 'assembleias:escrever', u.superadmin);
  const { peso, dias } = await run(u.id, async (tx) => ({ peso: await lerPesoFora(tx), dias: await lerAntecedencia(tx) }));
  const fmt = (x: number) => String(Math.round(x * 100) / 100).replace('.', ',');

  return (
    <>
      <PageHead titulo="Configurações" sub="Ajustes que valem para todo o sistema" />
      <Flash ok={searchParams.ok} erro={searchParams.erro} />

      {podeAss && (
        <form action={salvarAntecedencia} className="card">
          <h2>Assembleias (Regimento Interno)</h2>
          <div className="form-grid">
            <Campo label="Antecedência mínima do edital (dias)" dica="O estatuto de 2026 não fixa o prazo (Art. 11 §1); ajuste ao que o Regimento Interno determinar">
              <input type="number" name="dias" min={0} max={365} defaultValue={dias} required />
            </Campo>
          </div>
          <div style={{ marginTop: 14 }}><button className="btn" type="submit">Salvar</button></div>
        </form>
      )}

      {podeFichas && <form action={salvarPesoFora} className="card">
        <h2>Divisão das fichas</h2>
        <fieldset disabled={!podeEscrever}>
          <div className="form-grid">
            <Campo label="Peso das pré-fichas de fora da Arquidiocese" dica="de 0 a 1; com 0,5 cada pré-ficha de fora vale metade de uma de dentro">
              <input type="text" name="peso_fora" inputMode="decimal" defaultValue={fmt(peso)} required />
            </Campo>
          </div>
          {podeEscrever && <div style={{ marginTop: 14 }}><button className="btn" type="submit">Salvar</button></div>}
        </fieldset>
        <p className="muted" style={{ marginTop: 10 }}>
          Vale para os núcleos que separam dentro e fora da Arquidiocese (Anitápolis e Garopaba). Exemplo com peso {fmt(peso)}: 10 pré-fichas de
          dentro e 6 de fora contam como {fmt(10 + 6 * peso)}. Com 1, não há desconto; com 0, as de fora não entram na divisão.
        </p>
      </form>}
    </>
  );
}
