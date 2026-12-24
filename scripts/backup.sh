#!/bin/sh
# Gera um backup do banco do CRM Lite. Uso: ./scripts/backup.sh [pasta]
set -eu
cd "$(dirname "$0")/.."
dir="${1:-backups}"
mkdir -p "$dir"
file="$dir/crm-lite-$(date +%Y%m%d-%H%M%S).dump"
umask 077
if ! docker compose exec -T db pg_dump -U crmlite -d crmlite -Fc > "$file.tmp"; then
  rm -f "$file.tmp"
  echo "O backup falhou. O CRM está no ar? Confira com: docker compose ps" >&2
  exit 1
fi
# Confere se o arquivo pode ser lido antes de considerar o backup pronto.
docker compose exec -T db pg_restore --list < "$file.tmp" > /dev/null
mv "$file.tmp" "$file"
echo "Backup criado: $file"
