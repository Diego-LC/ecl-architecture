#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/" && pwd)"

cd "$REPO_ROOT"

if ! docker compose version >/dev/null 2>&1 && ! docker-compose version >/dev/null 2>&1; then
  echo "Docker Compose no está disponible. Instálalo antes de continuar." >&2
  exit 1
fi

COMPOSE_CMD="docker compose"
if ! command -v docker compose >/dev/null 2>&1; then
  COMPOSE_CMD="docker-compose"
fi

$COMPOSE_CMD pull
$COMPOSE_CMD up -d --build

# Reiniciar el proxy para asegurar que resuelva correctamente las IPs de los contenedores recreados
echo "Reiniciando proxy para actualizar DNS..."
$COMPOSE_CMD restart reverse-proxy
