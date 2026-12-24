#!/bin/sh
# Restaura um backup, SUBSTITUINDO todos os dados atuais. Uso: ./scripts/restore.sh arquivo.dump [--sim]
set -eu
file="${1:-}"
if [ ! -f "$file" ]; then
  echo "Uso: ./scripts/restore.sh arquivo.dump [--sim]" >&2
  exit 1
fi
file="$(cd "$(dirname "$file")" && pwd)/$(basename "$file")"
cd "$(dirname "$0")/.."
docker compose up -d --wait db
docker compose exec -T db pg_restore --list < "$file" > /dev/null || {
  echo "O arquivo não é um backup válido do CRM Lite." >&2
  exit 1
}
if [ "${2:-}" != "--sim" ]; then
  printf 'Todos os dados atuais serão substituídos. Digite "restaurar" para continuar: '
  read -r answer
  [ "$answer" = "restaurar" ] || { echo "Nada foi alterado."; exit 1; }
fi
docker compose stop app
# Uma transação só: se algo falhar, os dados atuais continuam como estavam.
if docker compose exec -T db pg_restore -U crmlite -d crmlite --clean --if-exists --no-owner --single-transaction < "$file"; then
  # Encerra as sessões que o backup trouxe de volta, inclusive as revogadas depois dele.
  docker compose exec -T db psql -q -U crmlite -d crmlite -c \
    'UPDATE "Users" SET "SecurityStamp" = md5(gen_random_uuid()::text)' > /dev/null
  echo "Backup restaurado. Todos precisam entrar de novo."
else
  echo "A restauração falhou e os dados anteriores foram mantidos." >&2
  docker compose start app
  exit 1
fi
docker compose up -d --wait app
