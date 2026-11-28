#!/usr/bin/env bash
# ==============================================================================
# KNZiN — Hostinger Production Deployment & Update Script
# Usage: bash deploy/hostinger/deploy-hostinger.sh
# Works on both Hostinger VPS (KVM) and Hostinger Cloud/Business SSH
# ==============================================================================
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
BACKEND_DIR="${ROOT_DIR}/backend"
FRONTEND_DIR="${ROOT_DIR}/frontend"

echo "==> [1/6] Deploying KNZiN Backend (${BACKEND_DIR})..."
cd "${BACKEND_DIR}"

if [ ! -f .env ]; then
  echo "ERROR: backend/.env is missing. Copy backend/.env.example to backend/.env and configure your credentials first."
  exit 1
fi

if ! grep -Eq '^GOOGLE_CLIENT_ID=.+' .env; then
  echo "WARNING: GOOGLE_CLIENT_ID is empty in backend/.env — Google Sign-In buttons will stay hidden until set and config:cache is re-run."
fi

composer install --no-dev --prefer-dist --optimize-autoloader --no-interaction

echo "==> [2/6] Running Database Migrations & Linking Storage..."
php artisan migrate --force
php artisan storage:link || true

echo "==> [3/6] Caching Laravel Configuration, Routes & Views..."
php artisan optimize:clear
php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan queue:restart || true

echo "==> [4/6] Building KNZiN Frontend (${FRONTEND_DIR})..."
cd "${FRONTEND_DIR}"

if [ ! -f .env.production ] && [ ! -f .env.local ] && [ ! -f .env ]; then
  echo "WARNING: No frontend .env.production/.env file found. Make sure NEXT_PUBLIC_API_URL is set."
fi

npm ci
npm run build

echo "==> [5/6] Reloading Frontend Process (PM2 if installed)..."
if command -v pm2 >/dev/null 2>&1; then
  pm2 reload ecosystem.config.cjs --update-env || pm2 start ecosystem.config.cjs
  pm2 save
else
  echo "INFO: PM2 not detected (Hostinger hPanel Node.js Web App manages the process via hPanel UI)."
fi

echo "==> [6/6] Hostinger Deployment Complete!"
