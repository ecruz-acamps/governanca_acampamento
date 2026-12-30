-- 024 · Estatuto 2026 (3º instrumento de alteração, averbado em 24/11/2026) · parte 2: regras e dados.
-- Pré-requisito: 023. O texto novo revoga o anterior; o que o estatuto deixou para o Regimento Interno
-- (prazo de edital, quórum de instalação, prazos de recurso) deixa de ser trava do banco.

-- ---------------------------------------------------------------------
-- ASSOCIADOS (Art. 6 e 7)
-- ---------------------------------------------------------------------
-- Art. 6 §2 VI: Sacramentos da Iniciação Cristã (antes: 1ª Eucaristia). Os valores já gravados continuam;
-- confirme a Crisma de quem foi admitido antes.
do $$ begin
  if exists (select 1 from information_schema.columns
              where table_schema = 'gov' and table_name = 'associado' and column_name = 'primeira_eucaristia') then
    alter table gov.associado rename column primeira_eucaristia to iniciacao_crista;
  end if;
end $$;

alter table gov.associado
  add column if not exists categoria text not null default 'efetivo',                          -- Art. 6 §7
  add column if not exists forania_santo_amaro boolean,                                         -- Art. 30 §4 (null = não informado)
  add column if not exists condicao_eclesial text,                                              -- Art. 17 §1
  add column if not exists aprovado_coordenacao_em date,                                        -- Art. 6 §3
  add column if not exists diretor_espiritual_ouvido_em date;                                   -- Art. 6 §3
alter table gov.associado drop constraint if exists ck_associado_categoria;
alter table gov.associado add constraint ck_associado_categoria check (categoria in ('fundador','efetivo'));
alter table gov.associado drop constraint if exists ck_associado_condicao;
alter table gov.associado add constraint ck_associado_condicao
  check (condicao_eclesial is null or condicao_eclesial in ('leigo','diacono_permanente','presbitero','outra'));

-- A proposta de outro associado agora é aprovada pela Coordenação Geral, sem obrigar assembleia (Art. 7 n)
alter table gov.associado drop constraint if exists ck_admissao_proposta;

-- Sócios fundadores (Art. 35): marca só quem tem o nome idêntico (sem acento/caixa) ao da lista do estatuto
do $$
declare v_n int;
begin
  update gov.associado a set categoria = 'fundador'
   where lower(translate(regexp_replace(trim(a.nome), '\s+', ' ', 'g'),
           'áàâãäéèêëíìîïóòôõöúùûüçÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇ', 'aaaaaeeeeiiiiooooouuuuc' || 'AAAAAEEEEIIIIOOOOOUUUUC'))
         in ('karla steffen','maria teresinha kirchner de souza','ceane almeida coelho boing','alessandra martins',
             'daniel de souza','edson germano back','pe. pedro paulo alexandre','padre pedro paulo alexandre','pedro paulo alexandre',
             'soleide jose da cunha','fernando kirchner de souza','cesar schmidt','maria juliana vilpert batista',
             'solange teresinha schmidt back','jessica rieg haverot','roberto carlos mayer','paulo kirchner','eleandro boing');
  get diagnostics v_n = row_count;
  raise notice 'Sócios fundadores marcados pelo nome: % de 16 (confira os demais em Associados).', v_n;
end $$;

-- ---------------------------------------------------------------------
-- ASSEMBLEIAS (Art. 10 a 13)
-- ---------------------------------------------------------------------
-- O estatuto não fixa mais a antecedência do edital (Art. 11 §1): fica no Regimento. O sistema avisa pela configuração abaixo.
alter table gov.assembleia drop constraint if exists ck_antecedencia_30d;
insert into gov.configuracao (id, valor) values ('assembleia_antecedencia_dias', '30') on conflict (id) do nothing;

-- Quem convoca a AGE (Art. 11): Presidente, Coordenação Geral, Conselho Fiscal ou 1/5 dos associados fundadores e efetivos
alter table gov.assembleia drop constraint if exists assembleia_convocada_por_check;
alter table gov.assembleia drop constraint if exists ck_convocada_por;
alter table gov.assembleia add constraint ck_convocada_por check (convocada_por in
  ('presidente','coordenacao_geral','conselho_fiscal','um_quinto_associados','diretoria','conselho_geral'));

-- Maioria: alteração do estatuto e dissolução exigem 70% dos associados fundadores e efetivos presentes (Art. 12 §1 e §2).
-- Demais matérias: mais votos favoráveis que contrários; empate decide o voto de qualidade do Presidente (Art. 13).
create or replace function gov.maioria_ok(
  p_materia gov.materia, p_favor int, p_contra int, p_presentes int, p_aptos int)
returns boolean language sql immutable as $$
  select case
    when p_materia in ('alteracao_estatuto','dissolucao_associacao') then p_favor * 10 >= p_presentes * 7
    else p_favor > p_contra
  end
$$;

-- ---------------------------------------------------------------------
-- DISCIPLINAR (Art. 8): decisão da Coordenação Geral, ouvidos o Presidente e o Diretor Espiritual;
-- prazos e recursos ficam para o Regimento Interno; a Assembleia Extraordinária aprecia os recursos (Art. 12 II)
-- ---------------------------------------------------------------------
alter table gov.processo_disciplinar drop constraint if exists ck_recurso_no_prazo;

-- ---------------------------------------------------------------------
-- MANDATOS (Art. 14 a 20 e 30)
-- ---------------------------------------------------------------------
alter table gov.mandato
  add column if not exists provisao_canonica_em date,                                   -- Art. 14: Presidente por provisão canônica
  add column if not exists excecao_forania_deliberacao_id uuid references gov.deliberacao(id);  -- Art. 30 §5

create or replace function gov.fn_valida_mandato() returns trigger language plpgsql as $$
declare
  v_assoc gov.associado%rowtype;
  v_n int;
  v_cargo text := new.cargo::text;
  v_novo boolean := (tg_op = 'INSERT') or old.cargo is distinct from new.cargo or old.associado_id is distinct from new.associado_id;
begin
  select * into v_assoc from gov.associado where id = new.associado_id;

  if v_cargo = 'presidente' then
    -- Art. 14: o Presidente (Pároco de Anitápolis) não é eleito; assume pela provisão canônica
    if v_assoc.status in ('excluido','desligado') then
      raise exception 'O Presidente precisa constar como membro ativo (% esta com status %)', v_assoc.nome, v_assoc.status;
    end if;
  else
    if v_assoc.status <> 'associado' then
      raise exception 'Mandato exige associado ativo (% esta com status %)', v_assoc.nome, v_assoc.status;
    end if;
    if v_cargo not in ('fiscal_titular','fiscal_suplente') and not v_assoc.participou_missao_senior then
      raise exception 'Art. 16 par. 1: para a Diretoria e obrigatorio ter participado da missao do senior (%)', v_assoc.nome;
    end if;
  end if;

  if v_novo and new.situacao = 'ativo' then
    -- Art. 17 §1: o Coordenador Geral é associado leigo ou diácono permanente
    if v_cargo = 'coordenador_geral' and coalesce(v_assoc.condicao_eclesial, '') not in ('leigo','diacono_permanente') then
      raise exception 'Art. 17 par. 1: o Coordenador Geral deve ser associado leigo ou diacono permanente. Informe a condicao eclesial no cadastro de % (Associados).', v_assoc.nome;
    end if;
    -- Art. 30 §4 e §5: Coordenador Geral, Vice-Coordenador Geral e Tesoureiro são da Forania de Santo Amaro (exceção por deliberação da Assembleia)
    if v_cargo in ('coordenador_geral','vice_coordenador_geral','tesoureiro')
       and not coalesce(v_assoc.forania_santo_amaro, false)
       and not exists (select 1 from gov.deliberacao d where d.id = new.excecao_forania_deliberacao_id and d.resultado = 'aprovada') then
      raise exception 'Art. 30 par. 4: este cargo deve ser exercido por associado da Forania de Santo Amaro (% nao consta como tal). Marque a Forania no cadastro ou, excepcionalmente, ligue a deliberacao aprovada da Assembleia (par. 5).', v_assoc.nome;
    end if;
  end if;

  if new.situacao = 'ativo' and v_cargo in ('fiscal_titular','fiscal_suplente') then
    select count(*) into v_n from gov.mandato
     where ciclo_id = new.ciclo_id and cargo = new.cargo and situacao = 'ativo' and id <> new.id;
    if v_n >= 3 then
      raise exception 'Art. 20: o Conselho Fiscal tem 3 membros efetivos e 3 suplentes';
    end if;
  end if;
  return new;
end $$;

-- ---------------------------------------------------------------------
-- ELEIÇÕES (Art. 10 III e 30): na Assembleia Geral Ordinária, sem data-limite fixa;
-- o Presidente não é eleito; a votação continua sim/não, com nova indicação em 15 dias se vencer o "não"
-- ---------------------------------------------------------------------
alter table gov.eleicao drop constraint if exists ck_ate_30_nov;
alter table gov.candidatura drop constraint if exists ck_candidatura_nao_presidente;
alter table gov.candidatura add constraint ck_candidatura_nao_presidente check (cargo::text <> 'presidente') not valid;

drop view if exists gov.v_prazos_eleicao;
create view gov.v_prazos_eleicao as
select e.id as eleicao_id,
       e.ano,
       e.data_eleicao,
       (e.data_eleicao - interval '1 month')::date as indicar_candidatos_ate,      -- sugestão do sistema (Regimento Interno)
       e.data_eleicao - 15                         as apresentar_na_secretaria_ate  -- sugestão do sistema (Regimento Interno)
from gov.eleicao e;

-- ---------------------------------------------------------------------
-- PATRIMÔNIO (Art. 5 par. único e 12 I): a baixa depende da autorização da Assembleia; o parecer do CF deixa de ser exigido
-- ---------------------------------------------------------------------
alter table gov.patrimonio drop constraint if exists ck_baixa_autorizada;
alter table gov.patrimonio add constraint ck_baixa_autorizada check (
  situacao <> 'baixado' or baixa_deliberacao_id is not null
);

-- ---------------------------------------------------------------------
-- CONSELHO GERAL (Art. 21): composição por função; designação feita pela Coordenação Geral
-- ---------------------------------------------------------------------
alter table gov.conselho_geral_membro add column if not exists funcao text;
alter table gov.conselho_geral_membro drop constraint if exists ck_conselho_funcao;
alter table gov.conselho_geral_membro add constraint ck_conselho_funcao check (funcao is null or funcao in
  ('paroco','arcebispo','coord_nucleo','coord_patrimonio','outro'));
alter table gov.conselho_geral_membro alter column designado_por set default 'coordenacao_geral';

-- ---------------------------------------------------------------------
-- OBRIGAÇÕES (calendário de conformidade)
-- ---------------------------------------------------------------------
alter table gov.obrigacao_modelo add column if not exists ativo boolean not null default true;

update gov.obrigacao_modelo set ativo = false where codigo in ('CRONOGRAMA_ANUAL','ELEICAO_INDICACAO','ELEICAO_PUBLICACAO');

update gov.obrigacao_modelo set titulo = 'Relatório anual das atividades, para apreciação na Assembleia Geral Ordinária',
       base_estatutaria = 'Art. 10, I' where codigo = 'RELATORIO_ANUAL';
update gov.obrigacao_modelo set titulo = 'Convocar a Assembleia Geral Ordinária (edital)',
       base_estatutaria = 'Arts. 10 e 11 §1' where codigo = 'AGO_CONVOCACAO';
update gov.obrigacao_modelo set titulo = 'Balancete anual e parecer do Conselho Fiscal, para a Assembleia Geral Ordinária',
       base_estatutaria = 'Arts. 10 II e 20 §2' where codigo = 'BALANCETE_PARECER_CF';
update gov.obrigacao_modelo set titulo = 'Reunião do Conselho Geral',
       base_estatutaria = 'Art. 21 §5 (calendário da Coordenação Geral)' where codigo = 'CONSELHO_GERAL_ANUAL';
update gov.obrigacao_modelo set base_estatutaria = 'Art. 5 e Regimento Interno' where codigo = 'VERBA_PUBLICA_TRIMESTRAL';
update gov.obrigacao_modelo set titulo = 'Reunião mensal da Coordenação Geral', base_estatutaria = 'Art. 28',
       responsavel = 'coordenador_geral' where codigo = 'REUNIAO_MENSAL_DIRETORIA';
update gov.obrigacao_modelo set titulo = 'Eleição da Coordenação Geral e do Conselho Fiscal na Assembleia Geral Ordinária (a cada 3 anos)',
       base_estatutaria = 'Arts. 10 III e 30' where codigo = 'ELEICAO_REALIZACAO';
insert into gov.obrigacao_modelo (codigo, titulo, base_estatutaria, recorrencia, responsavel, antecedencia_alerta_dias)
values ('AGO_REALIZACAO', 'Realizar a Assembleia Geral Ordinária do ano', 'Art. 10', 'anual', 'presidente', 30)
on conflict (codigo) do nothing;

-- tira da fila o que mudou de regra ou de data (será regerado abaixo)
delete from gov.obrigacao where status = 'pendente'
   and modelo_codigo in ('CRONOGRAMA_ANUAL','ELEICAO_INDICACAO','ELEICAO_PUBLICACAO','ELEICAO_REALIZACAO','AGO_CONVOCACAO','RELATORIO_ANUAL');
update gov.obrigacao o set titulo = m.titulo, base_estatutaria = m.base_estatutaria, responsavel_cargo = m.responsavel
  from gov.obrigacao_modelo m where o.modelo_codigo = m.codigo and o.status = 'pendente';

create or replace function gov.gerar_obrigacoes(p_ano int) returns int language plpgsql as $$
declare v_n int;
begin
  with itens(codigo, prazo, tipo) as (
    values
      ('RELATORIO_ANUAL',       make_date(p_ano,12,15), 'interno'),
      ('AGO_CONVOCACAO',        make_date(p_ano,11,30), 'interno'),
      ('AGO_REALIZACAO',        make_date(p_ano,12,31), 'estatutario'),
      ('BALANCETE_PARECER_CF',  make_date(p_ano,11,15), 'interno'),
      ('CONSELHO_GERAL_ANUAL',  make_date(p_ano,12,31), 'interno'),
      ('VERBA_PUBLICA_TRIMESTRAL', make_date(p_ano,4,15),  'interno'),
      ('VERBA_PUBLICA_TRIMESTRAL', make_date(p_ano,7,15),  'interno'),
      ('VERBA_PUBLICA_TRIMESTRAL', make_date(p_ano,10,15), 'interno'),
      ('VERBA_PUBLICA_TRIMESTRAL', make_date(p_ano+1,1,15),'interno')
    union all
    select 'REUNIAO_MENSAL_DIRETORIA',
           (make_date(p_ano, g.m, 1) + interval '1 month - 1 day')::date,
           'estatutario'
      from generate_series(1,12) as g(m)
    union all
    -- a eleição acontece na AGO que encerra o ciclo de 3 anos
    select 'ELEICAO_REALIZACAO', max(c.fim), 'estatutario'
      from gov.ciclo_mandato c
     where extract(year from c.fim) = p_ano
    having count(*) > 0
  )
  insert into gov.obrigacao (modelo_codigo, titulo, base_estatutaria, prazo, prazo_tipo, responsavel_cargo, exercicio)
  select m.codigo, m.titulo, m.base_estatutaria, i.prazo, i.tipo, m.responsavel, p_ano
    from itens i
    join gov.obrigacao_modelo m on m.codigo = i.codigo and m.ativo
   where i.prazo >= current_date
  on conflict (modelo_codigo, exercicio, prazo) do nothing;
  get diagnostics v_n = row_count;
  return v_n;
end $$;

select gov.gerar_obrigacoes(extract(year from current_date)::int);

-- ---------------------------------------------------------------------
-- ALERTAS: só o texto dos prazos disciplinares muda (o estatuto não fixa 5 e 30 dias; ficam como padrão do sistema)
-- ---------------------------------------------------------------------
create or replace view gov.v_alertas as
select 'obrigacao'::text as origem,
       o.titulo           as descricao,
       o.prazo            as prazo,
       o.id               as referencia_id,
       case when o.prazo < current_date then 'vencida' else 'proxima' end as situacao
  from gov.obrigacao o
  join gov.obrigacao_modelo m on m.codigo = o.modelo_codigo
 where o.status = 'pendente'
   and o.prazo - current_date <= m.antecedencia_alerta_dias
union all
select 'mandato',
       'Mandato termina: ' || a.nome || ' (' || m.cargo::text || ')',
       m.fim, m.id,
       case when m.fim < current_date then 'vencida' else 'proxima' end
  from gov.mandato m
  join gov.associado a on a.id = m.associado_id
 where m.situacao = 'ativo' and m.fim - current_date <= 90
union all
select 'disciplinar_recurso',
       'Prazo padrão de recurso (5 dias) em aberto: ' || a.nome,
       p.prazo_recurso, p.id,
       case when p.prazo_recurso < current_date then 'vencida' else 'proxima' end
  from gov.processo_disciplinar p
  join gov.associado a on a.id = p.associado_id
 where p.status = 'aplicada' and p.recurso_em is null and p.prazo_recurso is not null
union all
select 'disciplinar_assembleia',
       'Assembleia do recurso (prazo padrão de 30 dias) pendente: ' || a.nome,
       p.prazo_assembleia, p.id,
       case when p.prazo_assembleia < current_date then 'vencida' else 'proxima' end
  from gov.processo_disciplinar p
  join gov.associado a on a.id = p.associado_id
 where p.status = 'em_recurso' and p.assembleia_id is null and p.prazo_assembleia is not null
union all
select 'frequencia',
       'Frequência abaixo de 75%: ' || f.nome || ' (' || f.percentual || '%)',
       make_date(f.ano, 12, 31), f.associado_id, 'proxima'
  from gov.v_frequencia_anual f
 where f.abaixo_do_minimo and f.ano = extract(year from current_date)::int
union all
select 'financeiro',
       'Lançamento sem comprovante: ' || l.descricao,
       l.data, l.id, 'proxima'
  from gov.lancamento l
 where l.comprovante_documento_id is null;

-- ---------------------------------------------------------------------
-- CANDIDATURAS (Art. 14, 16 §1, 17 §1 e 30): o Presidente não é eleito; os cargos de Coordenador Geral, Vice e
-- Tesoureiro seguem a regra da Forania de Santo Amaro. Os prazos de indicação (1 mês) e de apresentação (15 dias)
-- do estatuto anterior não constam mais: o sistema só os sugere.
-- ---------------------------------------------------------------------
create or replace function gov.fn_valida_candidatura() returns trigger language plpgsql as $$
declare
  v_a gov.associado%rowtype;
  v_e gov.eleicao%rowtype;
  v_cargo text := new.cargo::text;
begin
  select * into v_e from gov.eleicao where id = new.eleicao_id;
  if tg_op = 'INSERT' and v_e.status <> 'candidaturas' then
    raise exception 'A eleição não está recebendo candidaturas (situação: %)', v_e.status;
  end if;
  if v_cargo = 'presidente' then
    raise exception 'Art. 14: o Presidente não é eleito; assume por provisão canônica (registre em Mandatos)';
  end if;
  select * into v_a from gov.associado where id = new.associado_id;
  if v_a.status <> 'associado' then
    raise exception 'Candidatura exige associado ativo (% está com status %)', v_a.nome, v_a.status;
  end if;
  if v_cargo not in ('fiscal_titular','fiscal_suplente') and not v_a.participou_missao_senior then
    raise exception 'Art. 16 par. 1: para a Diretoria é obrigatório ter participado da missão do sênior (%)', v_a.nome;
  end if;
  if v_cargo = 'coordenador_geral' and coalesce(v_a.condicao_eclesial, '') not in ('leigo','diacono_permanente') then
    raise exception 'Art. 17 par. 1: o Coordenador Geral deve ser associado leigo ou diácono permanente. Informe a condição eclesial no cadastro de % (Associados).', v_a.nome;
  end if;
  if v_cargo in ('coordenador_geral','vice_coordenador_geral','tesoureiro') and not coalesce(v_a.forania_santo_amaro, false) then
    raise exception 'Art. 30 par. 4: este cargo deve ser exercido por associado da Forania de Santo Amaro (% não consta como tal). Marque a Forania no cadastro; em situação excepcional, a Assembleia delibera (par. 5) e a posse é registrada com essa deliberação.', v_a.nome;
  end if;
  return new;
end $$;

-- ---------------------------------------------------------------------
-- CONSELHO GERAL (Art. 21): além de associados, o Pároco e o Arcebispo (membros natos) e outros convidados do Regimento
-- ---------------------------------------------------------------------
alter table gov.conselho_geral_membro add column if not exists nome_externo text;
alter table gov.conselho_geral_membro alter column associado_id drop not null;
alter table gov.conselho_geral_membro drop constraint if exists ck_conselho_membro_quem;
alter table gov.conselho_geral_membro add constraint ck_conselho_membro_quem check (associado_id is not null or nome_externo is not null);

create or replace function gov.fn_valida_conselho_membro() returns trigger language plpgsql as $$
declare v_status text; v_nome text;
begin
  if new.associado_id is not null then
    select status::text, nome into v_status, v_nome from gov.associado where id = new.associado_id;
    if new.encerrado_em is null and v_status <> 'associado' then
      raise exception 'Art. 21: o integrante associado do Conselho Geral deve estar ativo (% esta com status %)', v_nome, v_status;
    end if;
  end if;
  if new.encerrado_em is not null and new.encerrado_em < new.designado_em then
    raise exception 'A data de encerramento nao pode ser anterior a designacao';
  end if;
  return new;
end $$;

-- A aprovação do coordenador de missão pelo Conselho Geral deixou de ser texto do estatuto: segue como regra interna
create or replace function gov.fn_valida_missao() returns trigger language plpgsql as $$
declare v_status text; v_nome text;
begin
  if new.data_inicio is not null and new.data_fim is not null and new.data_fim < new.data_inicio then
    raise exception 'O fim da missao nao pode ser anterior ao inicio';
  end if;
  if new.coordenador_id is null and new.coordenador_aprovado_em is not null then
    raise exception 'Nao ha coordenador para aprovar';
  end if;
  if new.coordenador_id is not null then
    select status::text, nome into v_status, v_nome from gov.associado where id = new.coordenador_id;
    if v_status <> 'associado' then
      raise exception 'O coordenador precisa ser associado ativo (% esta com status %)', v_nome, v_status;
    end if;
  end if;
  if new.status in ('em_andamento','concluida') and (new.coordenador_id is null or new.coordenador_aprovado_em is null) then
    raise exception 'Regra interna: o coordenador da missao precisa ser aprovado antes de iniciar';
  end if;
  if tg_op = 'UPDATE' and new.coordenador_id is distinct from old.coordenador_id
     and new.coordenador_aprovado_em is not distinct from old.coordenador_aprovado_em then
    new.coordenador_aprovado_em := null;
    if new.status in ('em_andamento','concluida') then
      raise exception 'Regra interna: novo coordenador precisa de nova aprovacao';
    end if;
  end if;
  return new;
end $$;
