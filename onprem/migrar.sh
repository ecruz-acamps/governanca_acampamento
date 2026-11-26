#!/bin/sh
# Aplica as migrações de /db em ordem, uma só vez cada, e registra em public.governanca_migracoes.
# Cada arquivo roda numa única transação: se falhar, nada dele fica pela metade.
set -eu
export PGOPTIONS="${PGOPTIONS:--c client_min_messages=warning}"
P="psql -v ON_ERROR_STOP=1 -q"

$P -c "create table if not exists public.governanca_migracoes (arquivo text primary key, aplicada_em timestamptz not null default now())"
$P -f /sql/00_papeis.sql

for f in $(ls /db/*.sql | sort); do
  n=$(basename "$f")
  ja=$($P -tA -c "select 1 from public.governanca_migracoes where arquivo = '$n'")
  if [ -n "$ja" ]; then continue; fi
  echo "Aplicando migração $n"
  $P --single-transaction -f "$f" -c "insert into public.governanca_migracoes (arquivo) values ('$n')"
done
echo "Banco em dia."
