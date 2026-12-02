#!/bin/sh
set -e

echo "[kobo-backend] Running Medusa database migrations..."
pnpm db:migrate

echo "[kobo-backend] Starting Medusa v2 production server..."
cd /app/.medusa/server
exec pnpm start