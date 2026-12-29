#!/usr/bin/env bash
# Instalador do Sistema de Governança (on-premises) — Ubuntu/Debian com Docker.
# Uso:  sudo ./onprem/instalar.sh          (a partir da pasta onde o pacote foi extraído)
# Para instalar sem perguntas, defina as variáveis GOV_MODO (interno|publico|tunel|http), GOV_HOST,
# GOV_ADMIN_EMAIL e GOV_ADMIN_NOME antes de chamar o script.
set -euo pipefail

ORIGEM="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RAIZ="${GOV_DIR:-/opt/governanca}"
APP="$RAIZ/app"

c_ok()  { printf '\033[32m%s\033[0m\n' "$*"; }
c_av()  { printf '\033[33m%s\033[0m\n' "$*"; }
c_err() { printf '\033[31m%s\033[0m\n' "$*" >&2; }
titulo() { printf '\n\033[1m== %s ==\033[0m\n' "$*"; }
perguntar() { # perguntar VAR "texto" "padrão"
  local var="$1" texto="$2" padrao="${3:-}" r
  if [ -n "${!var:-}" ]; then return; fi
  if [ ! -t 0 ]; then printf -v "$var" '%s' "$padrao"; return; fi
  read -r -p "$texto${padrao:+ [$padrao]}: " r
  printf -v "$var" '%s' "${r:-$padrao}"
}

[ "$(id -u)" -eq 0 ] || { c_err "Execute como administrador:  sudo $0"; exit 1; }
[ -f "$ORIGEM/onprem/docker-compose.yml" ] || { c_err "Rode este script dentro do pacote do sistema (onprem/docker-compose.yml não encontrado)."; exit 1; }

titulo "Sistema de Governança — Associação dos Campistas São Padre Pio"
if [ -f "$RAIZ/.env" ] && [ "${GOV_FORCAR:-}" != "1" ]; then
  c_err "Já existe uma instalação em $RAIZ."
  echo "Para atualizar use:  governanca atualizar PACOTE.tar.gz"
  echo "Para reinstalar do zero (APAGA OS DADOS), defina GOV_FORCAR=1 e apague o volume com:  docker compose -p governanca down -v"
  exit 1
fi

# ---------------------------------------------------------------- Docker
titulo "1/6  Docker e dependências"
if ! command -v openssl >/dev/null 2>&1 || ! command -v curl >/dev/null 2>&1 || ! command -v tar >/dev/null 2>&1; then
  c_av "Instalando dependências básicas (curl, openssl, tar)…"
  if command -v apt-get >/dev/null 2>&1; then apt-get update -qq && apt-get install -y -qq curl openssl tar gzip ca-certificates
  else c_err "Instale curl, openssl e tar e rode de novo."; exit 1; fi
fi
if ! command -v docker >/dev/null 2>&1; then
  c_av "Docker não encontrado. Instalando (script oficial get.docker.com)…"
  command -v curl >/dev/null 2>&1 || { apt-get update -qq && apt-get install -y -qq curl ca-certificates; }
  curl -fsSL https://get.docker.com | sh
fi
systemctl enable --now docker >/dev/null 2>&1 || true
docker compose version >/dev/null 2>&1 || { c_err "O plugin 'docker compose' não está disponível. Instale o Docker Compose v2 e rode de novo."; exit 1; }
c_ok "Docker pronto: $(docker --version)"

# ---------------------------------------------------------------- Perguntas
titulo "2/6  Configuração"
IP_LOCAL="$(hostname -I 2>/dev/null | awk '{print $1}')"
if [ -z "${GOV_MODO:-}" ]; then
  cat <<TXT
Como o sistema será acessado?
  1) Rede interna, com HTTPS por certificado interno   (recomendado)
  2) Domínio público na internet, com certificado Let's Encrypt
  3) Internet por Cloudflare Tunnel (cloudflared) — não precisa abrir portas no roteador
  4) Rede interna, só HTTP (sem criptografia — apenas para testes)
TXT
  perguntar OP "Escolha" "1"
  case "$OP" in 2) GOV_MODO=publico ;; 3) GOV_MODO=tunel ;; 4) GOV_MODO=http ;; *) GOV_MODO=interno ;; esac
fi
case "$GOV_MODO" in
  publico) perguntar GOV_HOST "Domínio do sistema (ex.: governanca.suaassociacao.org.br — o DNS já deve apontar para este servidor)" "" ;;
  tunel)   perguntar GOV_HOST "Domínio público do túnel (o 'Public hostname' que você criou na Cloudflare, ex.: governanca.suaassociacao.org.br)" "" ;;
  *)       perguntar GOV_HOST "Endereço (IP ou nome na rede interna)" "${IP_LOCAL:-localhost}" ;;
esac
[ -n "${GOV_HOST:-}" ] || { c_err "Endereço não informado."; exit 1; }
GOV_HOST="${GOV_HOST#http*://}"; GOV_HOST="${GOV_HOST%%/*}"
CF_TOKEN="${GOV_CF_TOKEN:-}"
if [ "$GOV_MODO" = "tunel" ]; then
  if [ -z "$CF_TOKEN" ] && [ -t 0 ]; then
    echo "Cole o token do túnel (Cloudflare Zero Trust → Networks → Tunnels → seu túnel → Docker; é o texto longo depois de '--token')."
    read -r -s -p "Token do túnel: " CF_TOKEN; echo
  fi
  CF_TOKEN="${CF_TOKEN##* }"
  [ "${#CF_TOKEN}" -ge 40 ] || { c_err "Token do túnel ausente ou inválido (defina GOV_CF_TOKEN para instalar sem perguntas)."; exit 1; }
fi
perguntar GOV_ADMIN_EMAIL "E-mail do administrador (superadmin)" ""
[[ "${GOV_ADMIN_EMAIL:-}" =~ ^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$ ]] || { c_err "E-mail do administrador inválido."; exit 1; }
GOV_ADMIN_NOME="${GOV_ADMIN_NOME:-Administrador}"

SMTP_HOST=""; SMTP_PORT=465; SMTP_USER=""; SMTP_PASS=""; EMAIL_FROM=""
# E-mail (SMTP) é opcional e fica para depois (edite /opt/governanca/.env). Para perguntar na instalação: GOV_SMTP=1.
if [ -t 0 ] && [ "${GOV_SMTP:-}" = "1" ]; then
  read -r -p "Configurar envio de e-mail agora (recuperação de senha, avisos)? [s/N]: " r
  if [[ "${r:-n}" =~ ^[sS] ]]; then
    read -r -p "Servidor SMTP (ex.: smtp.gmail.com): " SMTP_HOST
    read -r -p "Porta [465]: " SMTP_PORT; SMTP_PORT="${SMTP_PORT:-465}"
    read -r -p "Usuário: " SMTP_USER
    read -r -s -p "Senha (ou senha de app): " SMTP_PASS; echo
    read -r -p "Remetente (ex.: Governança <governanca@seudominio.org.br>): " EMAIL_FROM
  fi
fi

case "$GOV_MODO" in
  interno|publico|tunel) URL_PUBLICA="https://$GOV_HOST" ;;
  http)            URL_PUBLICA="http://$GOV_HOST" ;;
  *) c_err "Modo inválido: $GOV_MODO"; exit 1 ;;
esac

# ---------------------------------------------------------------- Arquivos
titulo "3/6  Copiando o sistema para $RAIZ"
mkdir -p "$RAIZ"/{backups,certs}
rm -rf "$APP"
mkdir -p "$APP"
tar -C "$ORIGEM" --exclude=.git --exclude=node_modules --exclude=.next --exclude='*.tar.gz' -cf - . | tar -C "$APP" -xf -
cp "$APP/onprem/Caddyfile.$GOV_MODO" "$RAIZ/Caddyfile"

gerar() { openssl rand -hex "$1"; }
umask 077
cat > "$RAIZ/.env" <<ENV
# Gerado por instalar.sh em $(date -Is). Contém segredos: não compartilhe este arquivo.
HOST_ACESSO=$GOV_HOST
URL_PUBLICA=$URL_PUBLICA
DB_SENHA=$(gerar 24)
NEXTAUTH_SECRET=$(gerar 32)
SSO_SECRET=$(gerar 32)
SETUP_TOKEN=$(gerar 16)
BACKUP_DIAS=14
SMTP_HOST=$SMTP_HOST
SMTP_PORT=$SMTP_PORT
SMTP_USER=$SMTP_USER
SMTP_PASS=$SMTP_PASS
EMAIL_FROM=$EMAIL_FROM
PREFICHAS_API_URL=
PREFICHAS_API_TOKEN=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_WORKSPACE_DOMAIN=
GOOGLE_PAPEIS=
CADEZAO_API_TOKEN=$(gerar 32)
BIND_IP=$([ "$GOV_MODO" = tunel ] && echo 127.0.0.1 || echo 0.0.0.0)
COMPOSE_PROFILES=$([ "$GOV_MODO" = tunel ] && echo tunel || true)
CLOUDFLARE_TUNNEL_TOKEN=$CF_TOKEN
ENV
umask 022
chmod 600 "$RAIZ/.env"
ln -sf "$APP/onprem/governanca" /usr/local/bin/governanca
chmod +x "$APP/onprem/governanca" "$APP/onprem/migrar.sh" "$APP/onprem/backup.sh"
set -a; . "$RAIZ/.env"; set +a
dc() { docker compose --project-directory "$APP/onprem" -f "$APP/onprem/docker-compose.yml" --env-file "$RAIZ/.env" "$@"; }

# ---------------------------------------------------------------- Build e subida
titulo "4/6  Construindo o sistema (a primeira vez leva alguns minutos)"
dc build
titulo "5/6  Subindo os serviços e criando o banco"
dc up -d
echo -n "Aguardando o sistema ficar pronto"
pronto=0
for _ in $(seq 1 80); do
  if [ "$(docker inspect -f '{{.State.Health.Status}}' "$(dc ps -q app)" 2>/dev/null || true)" = "healthy" ]; then pronto=1; break; fi
  echo -n "."; sleep 3
done
echo
[ "$pronto" = 1 ] || { c_err "O sistema não ficou pronto. Veja os logs com:  governanca logs app"; exit 1; }

titulo "6/6  Criando o administrador"
SAIDA="$(dc exec -T app node /app/tools/criar-admin.mjs criar "$GOV_ADMIN_EMAIL" "$GOV_ADMIN_NOME")"
SENHA_TEMP="$(printf '%s\n' "$SAIDA" | sed -n 's/^SENHA_TEMPORARIA=//p')"
[ -n "$SENHA_TEMP" ] || { c_err "Não foi possível criar o administrador: $SAIDA"; exit 1; }

if [ "$GOV_MODO" = "interno" ]; then
  for _ in $(seq 1 30); do
    dc cp caddy:/data/caddy/pki/authorities/local/root.crt "$RAIZ/certs/root.crt" >/dev/null 2>&1 && break
    sleep 2
  done
  cp -f "$RAIZ/certs/root.crt" "$RAIZ/certs/ca.crt" 2>/dev/null || true
fi

if [ "$GOV_MODO" != "tunel" ] && command -v ufw >/dev/null 2>&1 && ufw status 2>/dev/null | grep -q "Status: active"; then
  ufw allow 80/tcp >/dev/null; ufw allow 443/tcp >/dev/null; c_ok "Firewall (ufw): portas 80 e 443 liberadas."
fi

# ---------------------------------------------------------------- Resumo
cat <<FIM

$(c_ok "Instalação concluída!")

  Endereço:        $URL_PUBLICA
  Administrador:   $GOV_ADMIN_EMAIL
  Senha temporária: $SENHA_TEMP
  (anote agora: ela não será mostrada de novo e deve ser trocada no primeiro acesso)

FIM
if [ "$GOV_MODO" = "interno" ]; then
cat <<FIM
  Certificado interno: para o navegador não avisar "conexão não segura", instale uma vez em cada
  computador o certificado baixando  http://$GOV_HOST/ca.crt  (veja o passo a passo em onprem/LEIA-ME.md).

FIM
fi
if [ "$GOV_MODO" = "tunel" ]; then
cat <<FIM
  Cloudflare Tunnel: no painel da Cloudflare, o "Public hostname" $GOV_HOST deve apontar para o
  serviço  HTTP  caddy:80  (se já estava configurado de outro jeito, ajuste e salve).
  Nenhuma porta precisa ser aberta no roteador. Veja o status: governanca status

FIM
fi
cat <<FIM
  Pasta da instalação: $RAIZ        Backups diários: $RAIZ/backups (guarde cópias fora deste servidor!)
  Comandos:            governanca ajuda
FIM
