-- 022 · Cadezão (avaliação individual do servo, respondida no Quadrante depois de cada missão).
-- O Quadrante entrega cada resposta pela API /api/cadezao e apaga a cópia dele; aqui só leem o Presidente
-- (que é também o Diretor Espiritual), o Coordenador da Associação e o superadmin.
alter type gov.papel add value if not exists 'coord_associacao';

create table if not exists gov.cadezao_resposta (
  id             uuid primary key default gen_random_uuid(),
  origem         text not null default 'quadrante',
  origem_id      text not null,             -- id da resposta no sistema de origem (reenvio não duplica)
  missao         text not null,
  setor          text not null,
  servo_nome     text not null,
  servo_celular  text,
  respondida_em  timestamptz not null,
  respostas      jsonb not null,            -- [{ "pergunta": "...", "resposta": "..." }]
  recebida_em    timestamptz not null default now(),
  constraint ux_cadezao_origem unique (origem, origem_id),
  constraint ck_cadezao_respostas check (jsonb_typeof(respostas) = 'array')
);
create index if not exists ix_cadezao_missao on gov.cadezao_resposta (missao, setor);
-- Sem gatilho de auditoria de propósito: o texto é confidencial e não deve ser copiado para o log.
alter table gov.cadezao_resposta enable row level security;
