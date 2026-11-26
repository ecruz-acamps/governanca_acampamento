#!/bin/sh
# Backup do banco no formato custom do pg_dump (restaurável com pg_restore).
#   backup.sh once   -> faz um backup agora
#   backup.sh loop   -> faz um por dia, às 05:00 UTC (02:00 em Brasília), e apaga os mais antigos que BACKUP_DIAS
set -eu
DIAS="${BACKUP_DIAS:-14}"

fazer() {
  arq="/backups/governanca-$(date +%Y%m%d-%H%M%S).dump"
  pg_dump -Fc -f "$arq.parcial"
  mv "$arq.parcial" "$arq"
  find /backups -name 'governanca-*.dump' -mtime +"$DIAS" -delete
  echo "Backup criado: $arq"
}

case "${1:-loop}" in
  once) fazer ;;
  loop)
    while true; do
      if [ "$(date -u +%H%M)" = "0500" ]; then fazer || echo "FALHA no backup" >&2; sleep 61; fi
      sleep 20
    done ;;
  *) echo "uso: backup.sh once|loop" >&2; exit 1 ;;
esac
