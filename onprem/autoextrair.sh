#!/usr/bin/env bash
# Instalador único do Sistema de Governança (arquivo autoextraível: o sistema inteiro vai dentro deste .sh).
# Uso:  sudo bash instalador.sh        (ou ./instalador.sh)
set -euo pipefail
if [ "$(id -u)" -ne 0 ]; then exec sudo -E bash "$0" "$@"; fi
echo "Preparando o instalador…"
command -v tar >/dev/null 2>&1 || { apt-get update -qq && apt-get install -y -qq tar gzip; }
TMP="$(mktemp -d /tmp/governanca-inst.XXXXXX)"
trap 'rm -rf "$TMP"' EXIT
LINHA="$(awk '/^__ARQUIVO_A_SEGUIR__$/ { print NR + 1; exit }' "$0")"
tail -n +"$LINHA" "$0" | tar -xz -C "$TMP"
bash "$TMP/governanca-onprem/onprem/instalar.sh" "$@"
exit $?
__ARQUIVO_A_SEGUIR__
