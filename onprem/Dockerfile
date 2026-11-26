# Imagem do sistema de Governança (instalação on-premises). Contexto de build: a raiz do projeto.
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_OUTPUT=standalone NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# Ferramentas de linha de comando (criar admin / redefinir senha) com as dependências nativas já instaladas
FROM node:22-alpine AS tools
WORKDIR /tools
RUN npm init -y >/dev/null && npm i --omit=dev --no-audit --no-fund postgres@3 @node-rs/argon2@2

FROM node:22-alpine AS run
RUN apk add --no-cache tzdata wget && addgroup -S app && adduser -S app -G app
WORKDIR /app
ENV NODE_ENV=production TZ=America/Sao_Paulo PORT=3000 HOSTNAME=0.0.0.0 NEXT_TELEMETRY_DISABLED=1
COPY --from=build --chown=app:app /app/.next/standalone ./
COPY --from=build --chown=app:app /app/.next/static ./.next/static
COPY --from=build --chown=app:app /app/public ./public
COPY --from=tools --chown=app:app /tools/node_modules /app/tools/node_modules
COPY --chown=app:app onprem/criar-admin.mjs /app/tools/criar-admin.mjs
USER app
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=6 CMD wget -q --spider http://127.0.0.1:3000/login || exit 1
CMD ["node", "server.js"]
