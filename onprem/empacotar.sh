#!/usr/bin/env bash
# Gera o pacote de instalação (tar.gz) com o código atual do repositório: onprem/governanca-onprem-AAAA.MM.DD.tar.gz
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
versao="$(date +%Y.%m.%d)-$(git rev-parse --short HEAD)"
echo "$versao" > onprem/VERSAO
nome="governanca-onprem-$versao"
git ls-files -z -c -o --exclude-standard | grep -zv '^\(node_modules\|\.next\)/' | tar --null -T - --transform "s,^,governanca-onprem/," -czf "onprem/$nome.tar.gz" onprem/VERSAO
echo "Pacote criado: onprem/$nome.tar.gz"

# Instalador único (autoextraível): um só arquivo .sh com o sistema dentro.
unico="onprem/instalador-$versao.sh"
cat onprem/autoextrair.sh "onprem/$nome.tar.gz" > "$unico"
chmod +x "$unico"
echo "Instalador único: $unico"
