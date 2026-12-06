#!/usr/bin/env bash
# Instalador do Sistema de Governança. Instalação direto do GitHub, num servidor Ubuntu/Debian:
#   curl -fsSL https://raw.githubusercontent.com/ecruz-acamps/governanca_acampamento/main/instalador.sh | sudo bash
# Ou, com o repositório clonado:  sudo ./instalador.sh
# Sem perguntas: GOV_MODO=tunel GOV_HOST=gov.exemplo.org GOV_CF_TOKEN=... GOV_ADMIN_EMAIL=... (veja onprem/LEIA-ME.md)
# Outra versão: GOV_REF=nome-do-branch-ou-tag   |   outro repositório: GOV_REPO=dono/repo
set -euo pipefail
AQUI="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")" 2>/dev/null && pwd || echo)"
if [ "$(id -u)" -ne 0 ]; then
  [ -f "$AQUI/onprem/instalar.sh" ] || { echo "Execute com sudo:  curl -fsSL <url> | sudo bash" >&2; exit 1; }
  exec sudo -E bash "$AQUI/instalador.sh" "$@"
fi
if [ -f "$AQUI/onprem/instalar.sh" ]; then
  chmod +x "$AQUI"/onprem/*.sh "$AQUI"/onprem/governanca 2>/dev/null || true
  exec bash "$AQUI/onprem/instalar.sh" "$@"
fi
# Executado sem o repositório ao lado (ex.: via curl | bash): baixa do GitHub.
REPO="${GOV_REPO:-ecruz-acamps/governanca_acampamento}"; REF="${GOV_REF:-main}"
command -v curl >/dev/null 2>&1 || { apt-get update -qq && apt-get install -y -qq curl ca-certificates tar gzip; }
TMP="$(mktemp -d /tmp/governanca-inst.XXXXXX)"; trap 'rm -rf "$TMP"' EXIT
echo "Baixando $REPO ($REF) do GitHub…"
curl -fsSL "https://codeload.github.com/$REPO/tar.gz/$REF" | tar -xz -C "$TMP"
SRC="$(find "$TMP" -mindepth 1 -maxdepth 1 -type d | head -1)"
[ -f "$SRC/onprem/instalar.sh" ] || { echo "Repositório inesperado: onprem/instalar.sh não encontrado." >&2; exit 1; }
# Com "curl | bash" o teclado vem do terminal, não do pipe:
if [ ! -t 0 ] && [ -r /dev/tty ]; then exec bash "$SRC/onprem/instalar.sh" "$@" </dev/tty; fi
exec bash "$SRC/onprem/instalar.sh" "$@"
