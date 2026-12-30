type ErroPg = { code?: string; constraint_name?: string; message?: string };

const POR_RESTRICAO: Record<string, string> = {
  ck_requisitos_associado:
    'Para ser associado é preciso ter participado de um acampamento vinculado, ter a Iniciação Cristã e ter data de admissão (Art. 6).',
  ux_mandato_cargo_unico: 'Esse cargo já tem um ocupante ativo neste ciclo.',
  ux_usuario_email: 'Já existe um usuário com esse e-mail.',
  usuario_associado_id_key: 'Esse associado já está ligado a outro usuário.',
  ck_aplicacao_exige_consenso: 'Para aplicar a medida é preciso registrar antes a análise da Coordenação Geral, ouvidos o Presidente e o Diretor Espiritual (Art. 8).',
  ck_aceite_com_tres_aprovacoes: 'Para aceitar é preciso ter as três aprovações: Conselho, orientação espiritual e coordenação geral (Art. 5).',
  ck_despesa_autorizada: 'Toda despesa precisa de autorização registrada (Presidente/Tesoureiro, Arts. 15 e 19). Informe quem autorizou.',
  ck_baixa_autorizada: 'A baixa de bem permanente exige deliberação aprovada da Assembleia Geral Extraordinária (Art. 5, parágrafo único, e Art. 12 I).',
  ck_candidatura_nao_presidente: 'O Presidente não é eleito: assume por provisão canônica (Art. 14).',
  ck_convocada_por: 'Quem convoca: Presidente, Coordenação Geral, Conselho Fiscal ou 1/5 dos associados fundadores e efetivos (Art. 11).',
  patrimonio_numero_tombo_key: 'Já existe um bem com esse número de tombo.',
  ux_candidatura_cargo_unico: 'Esse cargo já tem um candidato nesta eleição.',
  ux_candidatura_pessoa_rodada: 'Essa pessoa já é candidata nesta rodada.',
  ck_email_minusculo: 'O e-mail precisa estar em letras minúsculas.',
};

/** Traduz erros do banco em mensagens que o usuário entende. */
export function mensagemErro(e: unknown): string {
  const err = e as ErroPg;
  if (err?.constraint_name && POR_RESTRICAO[err.constraint_name]) return POR_RESTRICAO[err.constraint_name];
  // Regras escritas nas funções do banco (ex.: Diretoria exige missão do sênior)
  if (err?.code === 'P0001' && err.message) return err.message;
  console.error('Erro inesperado', e);
  return 'Não foi possível salvar. Confira os dados e tente de novo.';
}
