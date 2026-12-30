export const STATUS_LABEL: Record<string, string> = {
  interessado: 'Interessado',
  em_acompanhamento: 'Em acompanhamento',
  associado: 'Associado',
  suspenso: 'Suspenso',
  excluido: 'Excluído',
  desligado: 'Desligado',
};

export const STATUS_TOM: Record<string, string> = {
  interessado: 'mute',
  em_acompanhamento: 'warn',
  associado: 'ok',
  suspenso: 'bad',
  excluido: 'bad',
  desligado: 'mute',
};

export const ACAMPAMENTO_LABEL: Record<string, string> = {
  senior: 'Sênior',
  juvenil: 'Juvenil',
  fac: 'FAC',
  casais: 'Casais',
  mirim: 'Mirim',
  outro: 'Outro',
};

export const REUNIAO_LABEL: Record<string, string> = {
  mensal: 'Reunião mensal',
  diretoria: 'Reunião da Diretoria',
  conselho_geral: 'Conselho Geral',
  cpp: 'CPP',
  missa_campistas: 'Missa com os campistas',
  outra: 'Outra',
};

export const CARGO_LABEL: Record<string, string> = {
  presidente: 'Presidente',
  coordenador_geral: 'Coordenador(a) Geral',
  vice_coordenador_geral: 'Vice-Coordenador(a) Geral',
  secretario: 'Secretário(a)',
  vice_secretario: 'Vice-Secretário(a)',
  tesoureiro: 'Tesoureiro(a)',
  vice_tesoureiro: 'Vice-Tesoureiro(a)',
  fiscal_titular: 'Conselho Fiscal (efetivo)',
  fiscal_suplente: 'Conselho Fiscal (suplente)',
  // cargos do estatuto anterior (mandatos antigos)
  vice_presidente: 'Vice-presidente (antigo)',
  segundo_secretario: '2º secretário (antigo)',
  segundo_tesoureiro: '2º tesoureiro (antigo)',
  coord_patrimonio_1: 'Coord. de patrimônio (antigo)',
  coord_patrimonio_2: '2º coord. de patrimônio (antigo)',
  coord_eclesiastico: 'Coord. eclesiástico (antigo)',
};

/** Os 7 cargos da Diretoria Executiva / Coordenação Geral (Art. 16), na ordem do estatuto. */
export const DIRETORIA = [
  'presidente',
  'coordenador_geral',
  'vice_coordenador_geral',
  'secretario',
  'vice_secretario',
  'tesoureiro',
  'vice_tesoureiro',
] as const;

/** Cargos preenchidos por eleição na AGO (Art. 30): a Diretoria sem o Presidente (Art. 14: provisão canônica). */
export const ELEITOS = DIRETORIA.filter((c) => c !== 'presidente');

export const CATEGORIA_LABEL: Record<string, string> = { fundador: 'Associado fundador', efetivo: 'Associado efetivo' };

export const CONDICAO_ECLESIAL_LABEL: Record<string, string> = {
  leigo: 'Leigo(a)',
  diacono_permanente: 'Diácono permanente',
  presbitero: 'Presbítero',
  outra: 'Outra',
};

export const FISCAL = ['fiscal_titular', 'fiscal_suplente'] as const;

export function fmtData(d?: string | null): string {
  if (!d) return '—';
  const [a, m, dia] = d.slice(0, 10).split('-');
  return `${dia}/${m}/${a}`;
}

export function fmtDataHora(d?: Date | string | null): string {
  if (!d) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(d));
}

/** Data de hoje (AAAA-MM-DD) no fuso de São Paulo. */
export function hoje(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
}

export function anoAtual(): number {
  return Number(hoje().slice(0, 4));
}

export const MATERIA_LABEL: Record<string, string> = {
  contas_anuais: 'Contas anuais',
  eleicao_posse: 'Eleição e posse',
  proposta_atividades: 'Proposta de atividades',
  alienacao_bem: 'Alienação de bem (Art. 5 e 12 I)',
  recurso_disciplinar: 'Recurso disciplinar (Art. 12 II)',
  alteracao_estatuto: 'Alteração do estatuto (Art. 12 §1 — 70%)',
  dissolucao_associacao: 'Dissolução da associação (Art. 12 §2 — 70%, voto secreto)',
  destituicao_administrador: 'Destituição de administrador',
  admissao_associado: 'Admissão de associado',
  exclusao_associado: 'Exclusão de associado',
  aceite_doacao_convenio: 'Aceite de doação/convênio',
  outra: 'Outra matéria',
};

export const MEDIDA_LABEL: Record<string, string> = {
  acompanhamento: 'Acompanhamento',
  advertencia: 'Advertência',
  suspensao: 'Suspensão',
  desligamento: 'Desligamento',
  exclusao: 'Exclusão (antigo)',
};

/** Medidas e motivos disponíveis para novos processos (Art. 8); os demais valores existem só em processos antigos. */
export const MEDIDAS_ATUAIS = ['acompanhamento', 'advertencia', 'suspensao', 'desligamento'] as const;
export const MOTIVOS_ATUAIS = [
  'pedido_proprio', 'atos_contrarios_finalidades', 'conduta_incompativel_fe',
  'desrespeito_grave_normas', 'divisao_escandalo_prejuizo', 'abandono_prolongado', 'outro',
] as const;

export const MOTIVO_LABEL: Record<string, string> = {
  pedido_proprio: 'Pedido próprio (Art. 8 I)',
  atos_contrarios_finalidades: 'Atos contrários às finalidades da associação (Art. 8 II)',
  conduta_incompativel_fe: 'Conduta incompatível com a fé católica (Art. 8 III)',
  desrespeito_grave_normas: 'Desrespeito grave ao estatuto, ao Regimento ou à autoridade eclesiástica (Art. 8 IV)',
  divisao_escandalo_prejuizo: 'Divisão, escândalo ou prejuízo à comunhão (Art. 8 V)',
  abandono_prolongado: 'Abandono prolongado da vida comunitária (Art. 8 VI)',
  // motivos do estatuto anterior (processos antigos)
  dano_moral_material: 'Dano moral ou material (antigo)',
  faltas_reunioes: 'Faltas às reuniões (antigo)',
  uso_indevido_associacao: 'Uso indevido da associação (antigo)',
  ato_incompativel_objetivos: 'Ato incompatível com os objetivos (antigo)',
  descumprimento_estatuto: 'Descumprimento do estatuto (antigo)',
  discordia_ou_quebra_de_sigilo: 'Discórdia ou quebra de sigilo (antigo)',
  outro: 'Outro',
};

export const CONVOCADA_POR_LABEL: Record<string, string> = {
  presidente: 'Presidente',
  coordenacao_geral: 'Coordenação Geral',
  conselho_fiscal: 'Conselho Fiscal',
  um_quinto_associados: '1/5 dos associados fundadores e efetivos',
  diretoria: 'Diretoria (antigo)',
  conselho_geral: 'Conselho Geral (antigo)',
};

export const CANAIS = ['Reuniões mensais', 'Convites', 'Missas'] as const;

export const ASSEMBLEIA_STATUS: Record<string, { rotulo: string; tom: string }> = {
  convocada: { rotulo: 'Convocada', tom: 'warn' },
  instalada: { rotulo: 'Instalada', tom: 'ok' },
  realizada: { rotulo: 'Realizada', tom: 'ok' },
  sem_quorum: { rotulo: 'Sem quórum', tom: 'bad' },
  cancelada: { rotulo: 'Cancelada', tom: 'mute' },
};

export const STATUS_PROC: Record<string, { rotulo: string; tom: string }> = {
  aberto: { rotulo: 'Em apuração', tom: 'warn' },
  aplicada: { rotulo: 'Medida aplicada', tom: 'bad' },
  em_recurso: { rotulo: 'Em recurso', tom: 'warn' },
  encerrada: { rotulo: 'Encerrado', tom: 'mute' },
};


export const ORIGEM_LABEL: Record<string, string> = {
  propria: 'Recurso próprio',
  doacao: 'Doação',
  verba_publica: 'Verba pública',
  convenio: 'Convênio',
};

export const CONVENIO_TIPO_LABEL: Record<string, string> = {
  doacao: 'Doação',
  subvencao: 'Subvenção',
  convenio: 'Convênio',
  auxilio: 'Auxílio',
};

export const CONVENIO_STATUS: Record<string, { rotulo: string; tom: string }> = {
  em_analise: { rotulo: 'Em análise', tom: 'warn' },
  aceito: { rotulo: 'Aceito', tom: 'ok' },
  recusado: { rotulo: 'Recusado', tom: 'bad' },
};

export const PRESTACAO_TIPO_LABEL: Record<string, string> = {
  mensal: 'Prestação mensal',
  trimestral_verba_publica: 'Verba pública (trimestral)',
  balancete_anual: 'Balancete anual',
};

export const PRESTACAO_STATUS: Record<string, { rotulo: string; tom: string }> = {
  rascunho: { rotulo: 'Rascunho', tom: 'mute' },
  emitido: { rotulo: 'Emitido', tom: 'warn' },
  com_parecer_cf: { rotulo: 'Com parecer do CF', tom: 'ok' },
  aprovado_em_assembleia: { rotulo: 'Aprovado em assembleia', tom: 'ok' },
};

export function fmtMoeda(v: number | string | null | undefined): string {
  if (v == null || v === '') return '—';
  return Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/** "1.234,56" ou "1234.56" → número (ou null). */
export function lerValor(txt: string | null): number | null {
  if (!txt) return null;
  const limpo = txt.replace(/[R$\s]/g, '');
  const n = limpo.includes(',') ? Number(limpo.replace(/\./g, '').replace(',', '.')) : Number(limpo);
  return Number.isFinite(n) ? n : null;
}

export const ELEICAO_STATUS: Record<string, { rotulo: string; tom: string }> = {
  planejada: { rotulo: 'planejada', tom: 'mute' },
  candidaturas: { rotulo: 'recebendo candidaturas', tom: 'warn' },
  votacao: { rotulo: 'votação aberta', tom: 'warn' },
  apurada: { rotulo: 'apurada', tom: 'ok' },
  empossada: { rotulo: 'empossada', tom: 'ok' },
};

export const MISSAO_STATUS: Record<string, { rotulo: string; tom: string }> = {
  planejada: { rotulo: 'Planejada', tom: 'mute' },
  em_andamento: { rotulo: 'Em andamento', tom: 'ok' },
  concluida: { rotulo: 'Concluída', tom: 'ok' },
  cancelada: { rotulo: 'Cancelada', tom: 'bad' },
};

/** Áreas de patrimônio (cada coordenador de patrimônio cuida de uma). */
export const AREAS_PATRIMONIO: Record<string, string> = {
  manutencao: 'Manutenção',
  cozinha: 'Cozinha',
  capela: 'Capela',
  musica: 'Música',
  teatro: 'Teatro',
  animacao: 'Animação',
  farmacia: 'Farmácia',
  loja: 'Loja',
  comunicacao: 'Comunicação',
  obras: 'Obras',
  secretaria: 'Secretaria',
  tropa_de_elite: 'Tropa de Elite',
};
