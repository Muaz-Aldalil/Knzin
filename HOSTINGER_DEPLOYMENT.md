# KNZiN — Hostinger Production Deployment Guide (`VPS` & `Cloud / Business hPanel`)

This guide provides copy-pasteable `KEY = VALUE` environment configurations and step-by-step instructions to deploy **KNZiN** on **Hostinger**, supporting both:

- **Option 1: Hostinger VPS (KVM 1 / KVM 2 / KVM 4 — Ubuntu 24.04 LTS)** *(Recommended for full single-domain or subdomain control with Nginx, PHP 8.4-FPM, MySQL 8, PM2, and Supervisor)*
- **Option 2: Hostinger Cloud / Business Web Hosting (hPanel)** *(Using hPanel Node.js Web App for Next.js + PHP `public_html` for Laravel + MySQL + Cron Jobs)*

---

## 1. Environment Variables (`KEY = VALUE`)

### 1.1 Backend (`backend/.env`)

Copy `backend/.env.example` to `backend/.env` and set the following values:

```ini
APP_NAME=KNZiN
APP_ENV=production
APP_KEY=base64:GENERATE_VIA_PHP_ARTISAN_KEY_GENERATE
APP_DEBUG=false
APP_TIMEZONE=UTC

# --- Domain Mode ---
# Single-Domain on Hostinger VPS where Nginx proxies /api & /storage (Recommended — zero CORS):
APP_URL=https://knzin.com
FRONTEND_URL=https://knzin.com
CORS_ALLOWED_ORIGINS=https://knzin.com,https://www.knzin.com

# (Or if using a dedicated API Subdomain — api.knzin.com for Backend + knzin.com for Frontend):
# APP_URL=https://api.knzin.com
# FRONTEND_URL=https://knzin.com
# CORS_ALLOWED_ORIGINS=https://knzin.com,https://www.knzin.com

# --- Hostinger MySQL Database ---
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=u123456789_knzin
DB_USERNAME=u123456789_knzin_user
DB_PASSWORD=YOUR_STRONG_MYSQL_PASSWORD

# --- Queue & Scheduler ---
# On Hostinger VPS (Supervisor): set QUEUE_WORK_VIA_SCHEDULER=false
# On Hostinger hPanel (Cron Jobs): set QUEUE_WORK_VIA_SCHEDULER=true
QUEUE_CONNECTION=database
QUEUE_WORK_VIA_SCHEDULER=false

# --- Google Auth (Single Runtime Source of Truth via GET /api/v1/auth/google/config) ---
GOOGLE_AUTH_MOCK=false
GOOGLE_CLIENT_ID=YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=YOUR_GOOGLE_CLIENT_SECRET
GOOGLE_REDIRECT_URI="${FRONTEND_URL}"

# --- Gmail / Google Workspace SMTP ---
MAIL_MAILER=smtp
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=your.email@gmail.com
MAIL_PASSWORD=your_16_char_google_app_password
MAIL_ENCRYPTION=tls
MAIL_FROM_ADDRESS=your.email@gmail.com
MAIL_FROM_NAME="كنزين | KNZiN"

# --- Stripe Payments ---
PAYMENT_DEFAULT_GATEWAY=stripe
KNZIN_PAYMENT_SIMULATOR=false
STRIPE_KEY=pk_live_YOUR_KEY
STRIPE_SECRET=sk_live_YOUR_SECRET
STRIPE_WEBHOOK_SECRET=whsec_YOUR_WEBHOOK_SECRET
STRIPE_CURRENCY=usd
```

### 1.2 Frontend (`frontend/.env.production`)

Create `frontend/.env.production` before running `npm run build`:

```ini
NEXT_PUBLIC_SITE_URL=https://knzin.com

# Single-Domain Mode on Hostinger VPS where Nginx proxies /api/v1 & /storage (Recommended — zero CORS):
NEXT_PUBLIC_API_URL=/api/v1
BACKEND_API_URL=http://127.0.0.1:8000

# (Or Subdomain Mode when Backend is at https://api.knzin.com):
# NEXT_PUBLIC_API_URL=https://api.knzin.com/api/v1
# BACKEND_API_URL=https://api.knzin.com

# Google OAuth (Frontend reads authoritative GOOGLE_CLIENT_ID at runtime from /api/v1/auth/google/config)
NEXT_PUBLIC_ENABLE_GOOGLE_AUTH=true
NEXT_PUBLIC_GOOGLE_CLIENT_ID=YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com
```

---

## 2. Option 1: Hostinger VPS (KVM — Ubuntu 24.04 LTS)

### Step 1: Install Stack Packages (Nginx, PHP 8.4, MySQL 8, Node.js 20, PM2, Supervisor)

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y nginx mysql-server supervisor unzip git curl software-properties-common
sudo add-apt-repository ppa:ondrej/php -y
sudo apt update
sudo apt install -y php8.4-fpm php8.4-cli php8.4-mysql php8.4-mbstring php8.4-xml php8.4-curl php8.4-zip php8.4-bcmath php8.4-intl php8.4-gd

# Install Composer
curl -sS https://getcomposer.org/installer | sudo php -- --install-dir=/usr/local/bin --filename=composer

# Install Node.js 20 LTS & PM2
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2
```

### Step 2: Clone Repository & Set Permissions

```bash
sudo mkdir -p /var/www/knzin
sudo chown -R $USER:$USER /var/www/knzin
git clone <YOUR_GIT_REPO_URL> /var/www/knzin
cd /var/www/knzin

cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.production
# Edit backend/.env and frontend/.env.production with your domain, DB, Google Auth, and Stripe keys
```

### Step 3: Run Deployment Script & Set Storage Ownership

```bash
cd /var/www/knzin/backend
php artisan key:generate --force

cd /var/www/knzin
bash deploy/hostinger/deploy-hostinger.sh

sudo chown -R www-data:www-data /var/www/knzin/backend/storage /var/www/knzin/backend/bootstrap/cache
sudo chmod -R 775 /var/www/knzin/backend/storage /var/www/knzin/backend/bootstrap/cache
```

### Step 4: Enable Nginx, SSL (Let's Encrypt), Cron Scheduler & Supervisor

```bash
# 1. Nginx
sudo cp /var/www/knzin/deploy/hostinger/nginx-knzin.conf /etc/nginx/sites-available/knzin.conf
# Verify server_name matches knzin.com www.knzin.com in /etc/nginx/sites-available/knzin.conf
sudo ln -sf /etc/nginx/sites-available/knzin.conf /etc/nginx/sites-enabled/knzin.conf
sudo nginx -t && sudo systemctl reload nginx

# 2. Free SSL via Certbot (Mandatory for Google Sign-In)
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d knzin.com -d www.knzin.com

# 3. Supervisor Queue Worker
sudo cp /var/www/knzin/deploy/hostinger/supervisor-knzin-worker.conf /etc/supervisor/conf.d/knzin-worker.conf
sudo supervisorctl reread
sudo supervisorctl update
sudo supervisorctl start knzin-worker:*

# 4. Laravel Cron Scheduler (runs every minute for automated draws, order expiry & commission maturation)
(crontab -l 2>/dev/null; echo "* * * * * cd /var/www/knzin/backend && php artisan schedule:run >> /dev/null 2>&1") | crontab -
```

---

## 3. Option 2: Hostinger Cloud / Business Web Hosting (hPanel)

1. **Create MySQL Database in hPanel**:
   - Go to **Databases -> Management** in hPanel, create a database, and copy the `DB_DATABASE`, `DB_USERNAME`, and `DB_PASSWORD` into `backend/.env`.
2. **Deploy Laravel Backend on `api.yourdomain.com`**:
   - In hPanel, create subdomain `api.yourdomain.com` pointing to `domains/yourdomain.com/public_html/api` (or upload the contents of `backend/` there).
   - Ensure **PHP Version** in hPanel (**Advanced -> PHP Configuration**) is set to **PHP 8.2, 8.3, or 8.4**.
   - Note: `backend/.htaccess` is already pre-configured to route requests into `public/` and block direct access to `.env` and internal folders.
   - Set `QUEUE_WORK_VIA_SCHEDULER=true` in `backend/.env`.
   - Via SSH in hPanel, run:
     ```bash
     composer install --no-dev --optimize-autoloader
     php artisan key:generate --force
     php artisan migrate --force
     php artisan storage:link
     php artisan config:cache
     php artisan route:cache
     php artisan view:cache
     ```
3. **Configure hPanel Cron Job (Runs Scheduler + Queue Worker)**:
   - In hPanel, go to **Advanced -> Cron Jobs**, choose **Custom**, set schedule to `* * * * *` (Once per minute), and set command:
     ```bash
     /usr/bin/php /home/YOUR_HPANEL_USER/domains/api.yourdomain.com/public_html/artisan schedule:run >> /dev/null 2>&1
     ```
4. **Deploy Next.js Frontend on `yourdomain.com`**:
   - Set `NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api/v1` and `NEXT_PUBLIC_SITE_URL=https://yourdomain.com` in hPanel's Node.js Web App environment variables (or `frontend/.env.production`).
   - Run `npm ci && npm run build`, and set the start command to `npm run start`.

---

## 4. Google OAuth Console Checklist (`knzin.com` — Mandatory Before Testing Google Sign-In)

KNZiN uses **Google Identity Services (GSI)** verified server-side at `POST /api/v1/auth/google/verify` (with runtime Client ID sync via `GET /api/v1/auth/google/config`). It does **not** use `/api/auth/callback/google`.

In **Google Cloud Console -> APIs & Services -> Credentials -> Your OAuth 2.0 Client ID**:
1. **Authorized JavaScript origins** *(exact origins, HTTPS only, no trailing slash)*:
   - `https://knzin.com`
   - `https://www.knzin.com`
   - *(Keep `https://knzin-test.onrender.com` if you still use the Render test deployment)*
2. **Authorized redirect URIs** *(used by the fallback Google button when GSI is blocked)*:
   - `https://knzin.com`
   - `https://www.knzin.com`
3. **OAuth consent screen -> Publishing status**:
   - Set to **In production** (otherwise only emails listed under Test users can sign in).
4. **Refresh Laravel Config Cache on the VPS after editing `backend/.env`**:
   ```bash
   cd /var/www/knzin/backend && php artisan config:clear && php artisan config:cache
   ```
