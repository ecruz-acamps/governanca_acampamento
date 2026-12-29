export type Papel =
  | 'admin'
  | 'presidente'
  | 'vice_presidente'
  | 'secretario'
  | 'tesoureiro'
  | 'conselho_fiscal'
  | 'coord_patrimonio'
  | 'coord_eclesiastico'
  | 'coord_associacao'
  | 'associado';

export const PAPEIS: Papel[] = [
  'admin',
  'presidente',
  'vice_presidente',
  'secretario',
  'tesoureiro',
  'conselho_fiscal',
  'coord_patrimonio',
  'coord_eclesiastico',
  'coord_associacao',
  'associado',
];

export const PAPEL_LABEL: Record<Papel, string> = {
  admin: 'Administrador',
  presidente: 'Presidente',
  vice_presidente: 'Vice-presidente',
  secretario: 'Secretário(a)',
  tesoureiro: 'Tesoureiro(a)',
  conselho_fiscal: 'Conselho Fiscal',
  coord_patrimonio: 'Coord. de patrimônio',
  coord_eclesiastico: 'Coord. eclesiástico',
  coord_associacao: 'Coord. da Associação',
  associado: 'Associado',
};

const EQUIPE: Papel[] = [
  'admin',
  'presidente',
  'vice_presidente',
  'secretario',
  'tesoureiro',
  'conselho_fiscal',
  'coord_patrimonio',
  'coord_eclesiastico',
  'coord_associacao',
];

const PERMS = {
  'painel:ler': EQUIPE,
  'associados:ler': EQUIPE,
  'associados:escrever': ['admin', 'presidente', 'vice_presidente', 'secretario', 'coord_eclesiastico'],
  'reunioes:ler': EQUIPE,
  'reunioes:escrever': ['admin', 'presidente', 'vice_presidente', 'secretario'],
  'mandatos:ler': EQUIPE,
  'mandatos:escrever': ['admin', 'presidente', 'secretario'],
  'calendario:ler': EQUIPE,
  'calendario:escrever': ['admin', 'presidente', 'vice_presidente', 'secretario', 'tesoureiro'],
  'assembleias:ler': EQUIPE,
  'assembleias:escrever': ['admin', 'presidente', 'vice_presidente', 'secretario'],
  'disciplinar:ler': ['admin', 'presidente', 'vice_presidente', 'secretario', 'coord_eclesiastico'],
  'disciplinar:escrever': ['admin', 'presidente', 'vice_presidente', 'coord_eclesiastico'],
  'convenios:ler': EQUIPE,
  'convenios:escrever': ['admin', 'presidente', 'vice_presidente', 'tesoureiro'],
  'financeiro:ler': ['admin', 'presidente', 'vice_presidente', 'secretario', 'tesoureiro', 'conselho_fiscal'],
  'financeiro:escrever': ['admin', 'presidente', 'tesoureiro'],
  'parecer:escrever': ['admin', 'conselho_fiscal'],
  'patrimonio:ler': EQUIPE,
  'patrimonio:escrever': ['admin', 'presidente', 'coord_patrimonio'],
  'eleicoes:ler': EQUIPE,
  'eleicoes:escrever': ['admin', 'presidente', 'secretario'],
  'conselho:ler': EQUIPE,
  'conselho:escrever': ['admin', 'presidente', 'vice_presidente', 'secretario', 'coord_eclesiastico'],
  // Fichas: presidente, secretário, tesoureiro, coord. do patrimônio da secretaria (ver CONDICIONAL) e o superadmin (que passa por qualquer permissão)
  'fichas:ler': ['presidente', 'secretario', 'tesoureiro'],
  'fichas:escrever': ['presidente', 'secretario', 'tesoureiro'],
  // Cadezão (avaliação individual do servo): confidencial, só o Presidente (Diretor Espiritual), o Coordenador da
  // Associação e o superadmin (que passa por qualquer permissão). O admin comum não lê.
  'cadezao:ler': ['presidente', 'coord_associacao'],
  'usuarios:gerir': ['admin'],
  'auditoria:ler': ['admin'],
} as const satisfies Record<string, readonly Papel[]>;

export type Perm = keyof typeof PERMS;

/** Permissões que um papel só tem quando a área de patrimônio do usuário bate (haverá vários patrimônios). */
const CONDICIONAL: Partial<Record<Perm, { papel: Papel; area: string }>> = {
  'fichas:ler': { papel: 'coord_patrimonio', area: 'secretaria' },
  'fichas:escrever': { papel: 'coord_patrimonio', area: 'secretaria' },
};

/** O superadmin pode tudo; os demais, conforme o papel (e, em alguns casos, a área de patrimônio). */
export function can(papel: Papel, perm: Perm, superadmin = false, areaPatrimonio: string | null = null): boolean {
  if (superadmin) return true;
  if ((PERMS[perm] as readonly Papel[]).includes(papel)) return true;
  const c = CONDICIONAL[perm];
  return !!c && c.papel === papel && areaPatrimonio?.trim().toLowerCase() === c.area;
}
