import type { Sql } from 'postgres';

/** Peso (0 a 1) das pré-fichas de fora da Arquidiocese. Configuração global, em Configurações. */
export const PESO_FORA_PADRAO = 0.5;

/** Antecedência mínima (dias) do edital. O estatuto de 2026 não fixa prazo (Art. 11 §1): vale o Regimento Interno. */
export const ANTECEDENCIA_PADRAO = 30;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function lerAntecedencia(tx: Sql<any>): Promise<number> {
  const [r] = await tx<{ valor: string }[]>`select valor from gov.configuracao where id = 'assembleia_antecedencia_dias'`;
  const n = Number(r?.valor);
  return Number.isInteger(n) && n >= 0 && n <= 365 ? n : ANTECEDENCIA_PADRAO;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function lerPesoFora(tx: Sql<any>): Promise<number> {
  const [r] = await tx<{ valor: string }[]>`select valor from gov.configuracao where id = 'peso_fora'`;
  const n = Number(r?.valor);
  return Number.isFinite(n) && n >= 0 && n <= 1 ? n : PESO_FORA_PADRAO;
}
