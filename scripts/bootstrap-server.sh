#!/usr/bin/env bash
set -Eeuo pipefail

REPO_ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

if [[ ! -f .env ]]; then
    cp .env.example .env
fi

if ! command -v openssl >/dev/null 2>&1; then
    echo "ERROR: openssl is required to generate deployment secrets" >&2
    exit 1
fi

set_if_blank() {
    local key="$1"
    local value="$2"

    if grep -q "^${key}=$" .env; then
        sed -i "s|^${key}=.*|${key}=${value}|" .env
    elif ! grep -q "^${key}=" .env; then
        printf '%s=%s\n' "$key" "$value" >> .env
    fi
}

set_if_blank DB_PASSWORD "$(openssl rand -hex 24)"
set_if_blank MARIADB_ROOT_PASSWORD "$(openssl rand -hex 24)"
set_if_blank APP_KEY "base64:$(openssl rand -base64 32 | tr -d '\r\n')"

chmod 600 .env
echo "Server environment is ready. Existing non-blank values were preserved."
