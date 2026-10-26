# KNZiN — Single-Hoster Deployment Guide (1–2 Day Free Test Phase → Hostinger MVP)

This repository is configured to run **Frontend (`Next.js 16`) + Backend (`Laravel 12 PHP 8.4`) + Database (`MySQL / MariaDB`) + Queue Worker + 1-Minute Scheduler** on **one single hoster** under **one single domain** (`https://...`), with **zero CORS overhead**:

- `/` (`https://your-domain.com/ar` & `/en`) → **Next.js 16 Frontend**
- `/api/v1/*`, `/sanctum/*`, `/up` → **Laravel 12 PHP 8.4-FPM Backend**
- `/storage/*` → **Public Media Storage** (with executable script protection)
- `127.0.0.1:3306` → **Embedded MariaDB/MySQL Database** (auto-initialized inside the container, or overridden via `DB_HOST` if using an external MySQL service)

---

## Option A (Recommended for 1–2 Day Free Test): Render.com Free Single Web Service

Render's Free Web Service deploys the root [`Dockerfile`](file:///d:/Work%20Projects/Knzin%20Project/Dockerfile) and [`render.yaml`](file:///d:/Work%20Projects/Knzin%20Project/render.yaml) as **one unified container** on a single `.onrender.com` URL for **$0.00**.

### Step-by-Step Setup (3 Minutes)
1. Push your latest commit to GitHub.
2. Go to **[dashboard.render.com](https://dashboard.render.com)** → click **New +** → **Blueprint** (or **Web Service**).
3. Connect your GitHub repository:
   - If using **Blueprint**, Render automatically reads [`render.yaml`](file:///d:/Work%20Projects/Knzin%20Project/render.yaml) and provisions the `knzin-test` Free Docker Web Service with all environment variables pre-filled.
   - If using **New Web Service** manually:
     - **Runtime**: `Docker`
     - **Dockerfile Path**: `./Dockerfile`
     - **Instance Type**: `Free`
4. Copy-paste these `KEY = VALUE` environment variables (if not using Blueprint):

```ini
APP_NAME=KNZiN
APP_ENV=staging
APP_DEBUG=false
NEXT_PUBLIC_API_URL=/api/v1
BACKEND_API_URL=http://127.0.0.1:8000
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=knzin
DB_USERNAME=knzin
DB_PASSWORD=knzin_secret
SEED_TEST_DATA=true
KNZIN_ALLOW_DEMO_ADMIN=true
KNZIN_EXPOSE_DEV_OTP=true
PAYMENT_DEFAULT_GATEWAY=simulator
KNZIN_PAYMENT_SIMULATOR=true
MAIL_MAILER=log
```

---

## Option B (Fastest No-Sleep Alternative for 1–2 Days): Railway.com Free Trial ($5 Credit)

Railway reads [`railway.json`](file:///d:/Work%20Projects/Knzin%20Project/railway.json) and builds the root [`Dockerfile`](file:///d:/Work%20Projects/Knzin%20Project/Dockerfile) with zero cold-start sleep during your 1–2 day test window.

### Step-by-Step Setup
1. Go to **[railway.com](https://railway.com)** → **New Project** → **Deploy from GitHub repo**.
2. Select your repository — Railway automatically detects [`railway.json`](file:///d:/Work%20Projects/Knzin%20Project/railway.json) and builds [`Dockerfile`](file:///d:/Work%20Projects/Knzin%20Project/Dockerfile).
3. Go to the service's **Settings → Networking** → click **Generate Domain** (e.g., `https://knzin-test.up.railway.app`).
   - [`deploy/single-hoster/entrypoint.sh`](file:///d:/Work%20Projects/Knzin%20Project/deploy/single-hoster/entrypoint.sh) automatically detects `RAILWAY_PUBLIC_DOMAIN` and configures `APP_URL`, `FRONTEND_URL`, and `CORS_ALLOWED_ORIGINS` to that single domain!
4. *(Optional)* If you want data to persist across container restarts during testing, attach a Railway **Volume** mounted to `/var/lib/mysql` (or add a Railway MySQL service and set `DB_HOST=${{MySQL.MYSQLHOST}}`, `DB_PORT=${{MySQL.MYSQLPORT}}`, `DB_DATABASE=${{MySQL.MYSQLDATABASE}}`, `DB_USERNAME=${{MySQL.MYSQLUSER}}`, `DB_PASSWORD=${{MySQL.MYSQLPASSWORD}}`).

---

## Option C: Pre-Seeded Test Credentials (When `SEED_TEST_DATA=true`)

On first boot, [`deploy/single-hoster/entrypoint.sh`](file:///d:/Work%20Projects/Knzin%20Project/deploy/single-hoster/entrypoint.sh) automatically runs migrations, seeds the course catalog, 5,000 reserve tickets, active & concluded promotional draws, and provisions the test Admin account:

- **Admin Portal URL**: `https://<your-single-domain>/ar/admin/login` (or `/en/admin/login`)
- **Admin Email**: `admin@knzin.com`
- **Admin Password**: `Admin@123456`
- **Admin Security Questions**:
  1. Codename (`ما هو الاسم الرمزي لمشروع كَنزين؟`): `knzin-vault`
  2. Founding City (`ما هي مدينة التأسيس الإدارية؟`): `baghdad`
  3. Security PIN (`ما هو رقم المفتاح الأمني للمشرف؟`): `778899`

---

## Phase 2: Moving to Hostinger for the MVP Launch

All Hostinger MVP deployment files remain 100% preserved and ready:
- Full Hostinger KVM VPS & Cloud/Business hPanel guide: [`HOSTINGER_DEPLOYMENT.md`](file:///d:/Work%20Projects/Knzin%20Project/HOSTINGER_DEPLOYMENT.md)
- Automated Hostinger deployment script: [`deploy/hostinger/deploy-hostinger.sh`](file:///d:/Work%20Projects/Knzin%20Project/deploy/hostinger/deploy-hostinger.sh)
- Hostinger VPS Single-Domain Nginx config: [`deploy/hostinger/nginx-knzin.conf`](file:///d:/Work%20Projects/Knzin%20Project/deploy/hostinger/nginx-knzin.conf)
- Hostinger VPS Supervisor Queue Worker config: [`deploy/hostinger/supervisor-knzin-worker.conf`](file:///d:/Work%20Projects/Knzin%20Project/deploy/hostinger/supervisor-knzin-worker.conf)
