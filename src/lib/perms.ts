export type Papel =
  | 'admin'
  | 'presidente'
  | 'coordenador_geral'
  | 'vice_coordenador_geral'
  | 'vice_presidente'
  | 'secretario'
  | 'vice_secretario'
  | 'tesoureiro'
  | 'vice_tesoureiro'
  | 'coord_nucleo'
  | 'conselho_fiscal'
  | 'coord_patrimonio'
  | 'coord_eclesiastico'
  | 'coord_associacao'
  | 'associado';

export const PAPEIS: Papel[] = [
  'admin',
  'presidente',
  'coordenador_geral',
  'vice_coordenador_geral',
  'vice_presidente',
  'secretario',
  'vice_secretario',
  'tesoureiro',
  'vice_tesoureiro',
  'conselho_fiscal',
  'coord_patrimonio',
  'coord_nucleo',
  'coord_eclesiastico',
  'coord_associacao',
  'associado',
];

export const PAPEL_LABEL: Record<Papel, string> = {
  admin: 'Administrador',
  presidente: 'Presidente',
  coordenador_geral: 'Coordenador(a) Geral',
  vice_coordenador_geral: 'Vice-Coordenador(a) Geral',
  vice_presidente: 'Vice-presidente (antigo)',
  secretario: 'Secretário(a)',
  vice_secretario: 'Vice-Secretário(a)',
  tesoureiro: 'Tesoureiro(a)',
  vice_tesoureiro: 'Vice-Tesoureiro(a)',
  conselho_fiscal: 'Conselho Fiscal',
  coord_patrimonio: 'Coord. de patrimônio',
  coord_nucleo: 'Coord. de núcleo',
  coord_eclesiastico: 'Coord. eclesiástico (antigo)',
  coord_associacao: 'Coord. da Associação',
  associado: 'Associado',
};

const EQUIPE: Papel[] = [
  'admin',
  'presidente',
  'coordenador_geral',
  'vice_coordenador_geral',
  'vice_presidente',
  'secretario',
  'vice_secretario',
  'tesoureiro',
  'vice_tesoureiro',
  'conselho_fiscal',
  'coord_patrimonio',
  'coord_nucleo',
  'coord_eclesiastico',
  'coord_associacao',
];

// Coordenação Geral (Art. 9 e 28): Coordenador Geral e Vice (e os papéis antigos equivalentes)
const COORD = ['coordenador_geral', 'vice_coordenador_geral', 'vice_presidente', 'coord_eclesiastico'] as const;
const SEC = ['secretario', 'vice_secretario'] as const;
const TES = ['tesoureiro', 'vice_tesoureiro'] as const;

const PERMS = {
  'painel:ler': EQUIPE,
  'associados:ler': EQUIPE,
  'associados:escrever': ['admin', 'presidente', ...COORD, ...SEC],
  'reunioes:ler': EQUIPE,
  'reunioes:escrever': ['admin', 'presidente', ...COORD, ...SEC],
  'mandatos:ler': EQUIPE,
  'mandatos:escrever': ['admin', 'presidente', ...COORD, ...SEC],
  'calendario:ler': EQUIPE,
  'calendario:escrever': ['admin', 'presidente', ...COORD, ...SEC, ...TES],
  'assembleias:ler': EQUIPE,
  'assembleias:escrever': ['admin', 'presidente', ...COORD, ...SEC],
  'disciplinar:ler': ['admin', 'presidente', ...COORD, ...SEC],
  'disciplinar:escrever': ['admin', 'presidente', ...COORD],
  'convenios:ler': EQUIPE,
  'convenios:escrever': ['admin', 'presidente', ...COORD, ...TES],
  'financeiro:ler': ['admin', 'presidente', ...COORD, ...SEC, ...TES, 'conselho_fiscal'],
  'financeiro:escrever': ['admin', 'presidente', ...TES],
  'parecer:escrever': ['admin', 'conselho_fiscal'],
  'patrimonio:ler': EQUIPE,
  'patrimonio:escrever': ['admin', 'presidente', 'coord_patrimonio'],
  'eleicoes:ler': EQUIPE,
  'eleicoes:escrever': ['admin', 'presidente', ...COORD, ...SEC],
  'conselho:ler': EQUIPE,
  'conselho:escrever': ['admin', 'presidente', ...COORD, ...SEC],
  // Fichas: presidente, secretário, tesoureiro, coord. do patrimônio da secretaria (ver CONDICIONAL) e o superadmin (que passa por qualquer permissão)
  'fichas:ler': ['presidente', ...SEC, ...TES],
  'fichas:escrever': ['presidente', ...SEC, ...TES],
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
