#!/usr/bin/env bash
# Atalho: ./instalador.sh  (pede sudo sozinho). Instala o Sistema de Governança neste servidor.
# Modos: rede interna com HTTPS, domínio público, Cloudflare Tunnel (cloudflared) ou HTTP de teste.
# Sem perguntas:  GOV_MODO=tunel GOV_HOST=governanca.exemplo.org GOV_CF_TOKEN=... GOV_ADMIN_EMAIL=... ./instalador.sh
AQUI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
chmod +x "$AQUI"/onprem/*.sh "$AQUI"/onprem/governanca 2>/dev/null
if [ "$(id -u)" -ne 0 ]; then exec sudo -E bash "$AQUI/onprem/instalar.sh" "$@"; fi
exec bash "$AQUI/onprem/instalar.sh" "$@"
