# Sistema de Governança — instalação on-premises

Roda tudo no seu próprio servidor, em contêineres Docker: o sistema (Next.js), o banco (PostgreSQL 17), o proxy com HTTPS (Caddy) e um backup diário automático. Nada depende de Vercel nem de Supabase.

## 1. O que você precisa

- Um servidor **Linux** (Ubuntu Server 22.04/24.04 ou Debian 12), físico ou **máquina virtual**, com:
  2 CPUs, 4 GB de RAM (mínimo 2 GB), 30 GB de disco, rede com **IP fixo**.
- Acesso à internet **durante a instalação** (baixa o Docker e as imagens). Depois, em uso normal, não precisa de internet
  (só para e-mail e, no modo domínio público, para renovar o certificado).
- Um usuário com `sudo`.

### Criando a máquina virtual (Proxmox, VMware, VirtualBox, Hyper-V)

1. Baixe o **Ubuntu Server 24.04 LTS** (ISO) em ubuntu.com/download/server.
2. Crie uma VM nova: 2 CPUs, 4 GB de RAM, disco de 30 GB ou mais, **rede em modo "bridge"/"ponte"** (para ter um IP da sua rede, e não um IP escondido atrás do NAT do hipervisor).
3. Instale o Ubuntu pelo assistente: idioma e teclado em português, marque **"Install OpenSSH server"**, não precisa instalar nenhum item extra da lista.
4. Depois de instalar e reiniciar, descubra o IP com `ip a` e **reserve esse IP para a VM no seu roteador** (ou configure IP fixo no Ubuntu). O endereço não pode mudar.
5. (Recomendado) Configure o fuso horário: `sudo timedatectl set-timezone America/Sao_Paulo`.
6. Configure a VM para **iniciar sozinha** quando o servidor físico ligar (opção "start at boot" / "iniciar automaticamente" do hipervisor).

## 2. Instalando

**Direto do GitHub (mais simples)** — no servidor, uma linha só:

```bash
curl -fsSL https://raw.githubusercontent.com/ecruz-acamps/governanca_acampamento/main/instalador.sh | sudo bash
```

Para **atualizar** depois, com o código novo já no GitHub: `governanca atualizar` (sem argumentos; baixa a versão mais recente, faz backup, aplica as migrações e reinicia).

**Ou com um arquivo/pacote** (sem internet no servidor):

Copie o arquivo `governanca-onprem-….tar.gz` para o servidor (por exemplo com `scp`, ou com um pendrive) e rode:

```bash
tar -xzf governanca-onprem-*.tar.gz
cd governanca-onprem
sudo ./instalador.sh
```

(`./instalador.sh` sem `sudo` também funciona: ele pede a senha sozinho.)

O instalador pergunta:

| Pergunta | O que responder |
|---|---|
| Como será acessado | **1** = rede interna com HTTPS (recomendado) · **2** = domínio público com Let's Encrypt (precisa abrir 80/443) · **3** = internet por **Cloudflare Tunnel** (cloudflared, sem abrir portas) · **4** = só HTTP (apenas teste) |
| Endereço | O IP ou nome do servidor na rede (ex.: `192.168.0.50` ou `governanca.intranet`). No modo 2, o domínio (o DNS já deve apontar para o servidor e as portas 80/443 devem estar abertas para a internet) |
| E-mail e nome do administrador | Será o **superadmin** do sistema |
| E-mail (SMTP) | Opcional. Serve para recuperação de senha e avisos. Pode ficar para depois (veja a seção 7) |

No fim ele mostra o endereço, o e-mail e uma **senha temporária** (aparece uma única vez; o sistema pede para trocá-la no primeiro acesso).
A primeira instalação leva alguns minutos, porque constrói o sistema.

Instalação sem perguntas (automatizada): defina `GOV_MODO` (`interno`, `publico`, `tunel` ou `http`; no túnel, também `GOV_CF_TOKEN`), `GOV_HOST`, `GOV_ADMIN_EMAIL`, `GOV_ADMIN_NOME` e `GOV_SEM_EMAIL=1` antes de chamar o script.

### Acesso pela internet com Cloudflare Tunnel (opção 3)

1. No painel da Cloudflare: **Zero Trust → Networks → Tunnels → Create a tunnel → Cloudflared**. Dê um nome e, na tela de instalação, escolha **Docker**: copie só o **token** (texto longo depois de `--token`).
2. Na aba **Public Hostname** do túnel, crie o domínio (ex.: `governanca.suaassociacao.org.br`) com **Service: HTTP** e **URL: `caddy:80`**.
3. Rode `./instalador.sh`, escolha **3**, informe esse domínio e cole o token.

A Cloudflare cuida do HTTPS (não precisa instalar certificado nos computadores) e nenhuma porta é aberta no roteador; a porta 80 do servidor fica visível só nele mesmo (127.0.0.1). Para proteger mais, crie no Zero Trust uma política de **Access** (por e-mail ou grupo) na frente do domínio. Sem instalar nada, o túnel também pode ser trocado depois: edite `CLOUDFLARE_TUNNEL_TOKEN` em `/opt/governanca/.env` e rode `governanca reiniciar`.

## 3. Certificado de HTTPS (modo 1, rede interna)

O instalador cria uma autoridade de certificação interna. Para os navegadores **não avisarem "conexão não segura"**, instale o certificado dela **uma vez em cada computador** que vai usar o sistema:

1. Em cada computador, baixe `http://ENDERECO/ca.crt` (use o endereço que você escolheu na instalação).
2. **Windows:** dê dois cliques no arquivo → *Instalar certificado* → *Computador local* → *Colocar todos os certificados no repositório a seguir* → **Autoridades de Certificação Raiz Confiáveis**.
3. **macOS:** abra o arquivo (Chaveiro) → duplo clique no certificado → *Confiar* → *Sempre confiar*.
4. **Android / iPhone:** instale o certificado nas configurações de segurança (no iPhone, ainda ative-o em *Ajustes → Geral → Sobre → Ajustes de confiança de certificado*).
5. Firefox usa um repositório próprio: *Configurações → Privacidade e segurança → Certificados → Ver certificados → Autoridades → Importar*.

Sem instalar, o sistema funciona do mesmo jeito: o navegador só mostra um aviso que pode ser ignorado.

## 4. Dia a dia

Tudo é feito pelo comando `governanca` (no servidor):

| Comando | Para que serve |
|---|---|
| `governanca status` | Mostra se os serviços estão no ar |
| `governanca logs [app\|db\|caddy\|backup]` | Acompanha os registros (Ctrl+C sai) |
| `governanca iniciar` / `parar` / `reiniciar` | Controla o sistema |
| `governanca senha email@dominio.com` | Gera nova senha temporária para qualquer usuário (útil se o superadmin esquecer a senha) |
| `governanca backup` | Faz um backup agora |
| `governanca backups` | Lista os backups |
| `governanca restaurar ARQUIVO.dump` | Restaura um backup |
| `governanca atualizar PACOTE.tar.gz` | Instala uma nova versão (faz backup antes) |

O sistema volta sozinho depois de uma queda de energia ou reinício do servidor.

## 5. Backups (importante)

- Um backup completo do banco é feito **todo dia às 02:00 (Brasília)** e fica em `/opt/governanca/backups` (guarda os últimos 14 dias; altere `BACKUP_DIAS` em `/opt/governanca/.env`).
- **Essa pasta está no mesmo servidor.** Se o disco quebrar, os backups vão junto. **Copie-os regularmente para outro lugar** (outro computador, HD externo, nuvem). Exemplo, copiando para outro computador por SSH todo dia às 03:00 (`sudo crontab -e`):
  `0 3 * * * rsync -a /opt/governanca/backups/ usuario@outro-servidor:/pasta/backups-governanca/`
- Para testar que o backup funciona, restaure-o numa instalação de teste de vez em quando.

## 6. Trazer os dados que estão hoje no Supabase

A instalação começa **limpa** (só o administrador). Para trazer tudo que já existe (associados, assembleias, fichas, usuários e senhas):

1. No Supabase, em *Project Settings → Database → Connection string*, copie a URL do modo **"Session pooler" (porta 5432)** ou a conexão direta. Rode em qualquer computador que tenha o `pg_dump` 17 instalado:

   ```bash
   pg_dump "postgresql://postgres.xxxx:SENHA@aws-0-sa-east-1.pooler.supabase.com:5432/postgres" \
     --schema=gov --data-only --no-owner --disable-triggers -f gov-dados.sql
   ```
2. Copie `gov-dados.sql` para o servidor e rode: `governanca importar gov-dados.sql`
   (ele pede confirmação, faz um backup antes e **substitui** os dados da instalação pelos do arquivo).
3. Entre com o e-mail e a senha que você usava antes.

Faça isso **uma vez**, na virada: depois que o sistema novo entrar em uso, o antigo deve ser desligado (os dois não se sincronizam).

## 7. Ajustes

Edite `/opt/governanca/.env` e depois rode `governanca reiniciar`:

- **E-mail (SMTP):** `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`.
- **Integração de pré-fichas:** `PREFICHAS_API_URL` e `PREFICHAS_API_TOKEN` (aba API do superadmin).
- **Cadezão (respostas vindas do Quadrante):** `CADEZAO_API_TOKEN`. Instalações novas já geram um; numa instalação antiga, acrescente `CADEZAO_API_TOKEN=` com o valor de `openssl rand -hex 32` no `.env` e reinicie. No Quadrante, em *Configurações › Cadezão*, informe o endereço desta Governança e o mesmo token.
- **Trocar o endereço do sistema:** altere `HOST_ACESSO` e `URL_PUBLICA`, e ajuste `/opt/governanca/Caddyfile` se mudar de modo.

O arquivo `.env` guarda as senhas e chaves do sistema: não o compartilhe. **Faça uma cópia dele junto com os backups**, porque sem as chaves antigas as sessões e links de SSO existentes deixam de valer (os dados continuam intactos).

## 8. Segurança

- Só as portas **80 e 443** ficam abertas. O banco não é acessível pela rede, apenas pelo sistema.
- Mantenha o Ubuntu atualizado (`sudo apt update && sudo apt upgrade`) e libere no firewall só o necessário.
- Se o sistema for acessível pela internet (modo 2), use sempre senhas fortes e considere restringir o acesso por IP/VPN.
- Fontes de texto: o sistema tenta carregar as fontes do Google; sem internet nos computadores, usa fontes padrão do sistema (só muda o visual).

## 9. Se algo der errado

| Sintoma | O que fazer |
|---|---|
| Página não abre | `governanca status`; se algo estiver parado, `governanca iniciar`. Veja `governanca logs app` |
| "Conexão não segura" | Instale o certificado (seção 3) ou ignore o aviso |
| Esqueci a senha do administrador | `governanca senha email@do-admin` |
| Instalação parou no meio | Rode `sudo ./onprem/instalar.sh` de novo; se pedir, apague `/opt/governanca` e `docker compose -p governanca down -v` antes (apaga dados) |
| Disco cheio | `docker system prune -f` e remova backups antigos de `/opt/governanca/backups` |

## 10. Para quem mantém o código

- `onprem/empacotar.sh` gera o pacote `governanca-onprem-AAAA.MM.DD-hash.tar.gz` a partir do repositório.
- Para uma versão nova: gere o pacote, copie para o servidor e rode `governanca atualizar PACOTE.tar.gz`.
  As migrações do banco (`db/*.sql`) são aplicadas sozinhas, na ordem, uma única vez cada.
- Estrutura: `docker-compose.yml` (serviços), `Dockerfile` (imagem do app), `migrar.sh` (migrações), `backup.sh`, `criar-admin.mjs`, `Caddyfile.*` (modos de acesso), `instalar.sh` e `governanca` (comando de manutenção).
