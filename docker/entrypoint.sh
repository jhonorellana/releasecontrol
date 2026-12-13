#!/usr/bin/env bash
set -Eeuo pipefail

APP_DIR="/opt/release-control/backend"

cd "$APP_DIR"

if [[ ! -f .env ]]; then
    cp .env.example .env
fi

# APP_KEY is normally supplied by the server's Compose .env. Generate a
# development-safe fallback when the container is started manually.
if [[ -z "${APP_KEY:-}" ]]; then
    if ! grep -Eq '^APP_KEY=.+$' .env; then
        php artisan key:generate --force --no-interaction
    fi
    # An empty Compose variable would otherwise prevent Laravel from reading
    # the generated value from .env.
    unset APP_KEY
fi

mkdir -p \
    storage/framework/cache \
    storage/framework/sessions \
    storage/framework/views \
    storage/logs \
    bootstrap/cache

chown -R www-data:www-data storage bootstrap/cache

# Run additive pending migrations safely on startup (preserves existing data)
php artisan migrate --force --no-interaction

exec "$@"
