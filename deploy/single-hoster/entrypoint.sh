#!/bin/sh
# ==============================================================================
# KNZiN — Unified Single-Hoster Container Entrypoint
# Starts:
#   1. Embedded MariaDB/MySQL (when DB_HOST=127.0.0.1/localhost) OR External MySQL
#   2. Laravel 12 Migrations, Storage Link & Optional Test Seeding
#   3. PHP 8.4-FPM + Background Queue Worker + 1-Minute Cron Scheduler
#   4. Next.js 16 Standalone Server (127.0.0.1:3000)
#   5. Nginx Single-Domain Reverse Proxy (0.0.0.0:$PORT & 127.0.0.1:8000)
# ==============================================================================
set -e

BACKEND_DIR="/var/www/knzin/backend"
FRONTEND_DIR="/var/www/knzin/frontend"

cd "$BACKEND_DIR"

# 1. Auto-detect single public domain if hosted on Render, Railway, Koyeb, or HF Spaces
if [ -z "$PUBLIC_ORIGIN" ]; then
    if [ -n "$RENDER_EXTERNAL_URL" ]; then
        PUBLIC_ORIGIN="$RENDER_EXTERNAL_URL"
    elif [ -n "$RAILWAY_PUBLIC_DOMAIN" ]; then
        PUBLIC_ORIGIN="https://${RAILWAY_PUBLIC_DOMAIN}"
    elif [ -n "$KOYEB_PUBLIC_DOMAIN" ]; then
        PUBLIC_ORIGIN="https://${KOYEB_PUBLIC_DOMAIN}"
    elif [ -n "$SPACE_HOST" ]; then
        PUBLIC_ORIGIN="https://${SPACE_HOST}"
    fi
fi

if [ -n "$PUBLIC_ORIGIN" ]; then
    export APP_URL="${APP_URL:-$PUBLIC_ORIGIN}"
    export FRONTEND_URL="${FRONTEND_URL:-$PUBLIC_ORIGIN}"
    export NEXT_PUBLIC_SITE_URL="${NEXT_PUBLIC_SITE_URL:-$PUBLIC_ORIGIN}"
    export CORS_ALLOWED_ORIGINS="${CORS_ALLOWED_ORIGINS:-$PUBLIC_ORIGIN}"
fi

export APP_NAME="${APP_NAME:-KNZiN}"
export APP_ENV="${APP_ENV:-staging}"
export APP_DEBUG="${APP_DEBUG:-false}"
export APP_URL="${APP_URL:-http://localhost:10000}"
export FRONTEND_URL="${FRONTEND_URL:-$APP_URL}"
export CORS_ALLOWED_ORIGINS="${CORS_ALLOWED_ORIGINS:-$FRONTEND_URL}"

# 2. Default Database & Runtime settings (Embedded MariaDB/MySQL unless overridden)
export DB_CONNECTION="${DB_CONNECTION:-mysql}"
export DB_HOST="$(printf '%s' "${DB_HOST:-127.0.0.1}" | tr -d '\r\n')"
export DB_PORT="${DB_PORT:-3306}"
export DB_DATABASE="${DB_DATABASE:-knzin}"
export DB_USERNAME="$(printf '%s' "${DB_USERNAME:-knzin}" | tr -d '\r\n')"
export DB_PASSWORD="$(printf '%s' "${DB_PASSWORD:-knzin_secret}" | tr -d '\r\n')"
export QUEUE_CONNECTION="${QUEUE_CONNECTION:-database}"
export SESSION_DRIVER="${SESSION_DRIVER:-file}"
export CACHE_STORE="${CACHE_STORE:-file}"
export PAYMENT_DEFAULT_GATEWAY="${PAYMENT_DEFAULT_GATEWAY:-simulator}"
export KNZIN_PAYMENT_SIMULATOR="${KNZIN_PAYMENT_SIMULATOR:-true}"
export KNZIN_ALLOW_DEMO_ADMIN="${KNZIN_ALLOW_DEMO_ADMIN:-true}"
export KNZIN_EXPOSE_DEV_OTP="${KNZIN_EXPOSE_DEV_OTP:-true}"
export DB_PERSISTENT="${DB_PERSISTENT:-true}"
export DB_CONNECT_TIMEOUT="${DB_CONNECT_TIMEOUT:-5}"

# 2b. Materialize optional SSL CA certificate BEFORE generating backend/.env & config:cache
mkdir -p "$BACKEND_DIR/storage"
if [ -n "$MYSQL_SSL_CA_CONTENT" ]; then
    printf "%b\n" "$MYSQL_SSL_CA_CONTENT" > "$BACKEND_DIR/storage/ca.pem"
    chmod 644 "$BACKEND_DIR/storage/ca.pem"
    chown www-data:www-data "$BACKEND_DIR/storage/ca.pem" || true
    export MYSQL_ATTR_SSL_CA="$BACKEND_DIR/storage/ca.pem"
fi

# 3. Ensure backend/.env exists & auto-generate APP_KEY if missing
if [ ! -f "$BACKEND_DIR/.env" ]; then
    cp "$BACKEND_DIR/.env.example" "$BACKEND_DIR/.env"
fi

if [ -z "$APP_KEY" ]; then
    GENERATED_KEY="$(php artisan key:generate --show --no-interaction)"
    export APP_KEY="$GENERATED_KEY"
    echo "[entrypoint] Generated runtime APP_KEY."
else
    case "$APP_KEY" in
        base64:*) ;;
        *)
            if [ ${#APP_KEY} -eq 44 ]; then
                export APP_KEY="base64:$APP_KEY"
            fi
            ;;
    esac
fi

# 4. Sync active environment variables into backend/.env for PHP-FPM & Queue Workers
cat > "$BACKEND_DIR/.env" <<EOF
APP_NAME="${APP_NAME}"
APP_ENV=${APP_ENV}
APP_KEY=${APP_KEY}
APP_DEBUG=${APP_DEBUG}
APP_TIMEZONE=UTC
APP_URL=${APP_URL}
FRONTEND_URL=${FRONTEND_URL}
CORS_ALLOWED_ORIGINS=${CORS_ALLOWED_ORIGINS}
APP_LOCALE=ar
APP_FALLBACK_LOCALE=en
DB_CONNECTION=${DB_CONNECTION}
DB_HOST=${DB_HOST}
DB_PORT=${DB_PORT}
DB_DATABASE=${DB_DATABASE}
DB_USERNAME=${DB_USERNAME}
DB_PASSWORD=${DB_PASSWORD}
MYSQL_ATTR_SSL_CA=${MYSQL_ATTR_SSL_CA:-}
DB_PERSISTENT=${DB_PERSISTENT:-true}
DB_CONNECT_TIMEOUT=${DB_CONNECT_TIMEOUT:-5}
SESSION_DRIVER=${SESSION_DRIVER}
CACHE_STORE=${CACHE_STORE}
QUEUE_CONNECTION=${QUEUE_CONNECTION}
FILESYSTEM_DISK=local
PAYOUT_RECEIPTS_DISK=local
GOOGLE_AUTH_MOCK=${GOOGLE_AUTH_MOCK:-false}
GOOGLE_CLIENT_ID=${GOOGLE_CLIENT_ID:-118096304294-3vikmbr2diolhadj2q6lbo4647umueav.apps.googleusercontent.com}
GOOGLE_CLIENT_SECRET=${GOOGLE_CLIENT_SECRET:-}
GOOGLE_REDIRECT_URI="${FRONTEND_URL}"
MAIL_MAILER=${MAIL_MAILER:-smtp}
MAIL_HOST=${MAIL_HOST:-smtp.hostinger.com}
MAIL_PORT=${MAIL_PORT:-465}
MAIL_USERNAME=${MAIL_USERNAME:-info@knzin.com}
MAIL_PASSWORD=${MAIL_PASSWORD:-}
MAIL_ENCRYPTION=${MAIL_ENCRYPTION:-ssl}
MAIL_FROM_ADDRESS=${MAIL_FROM_ADDRESS:-info@knzin.com}
MAIL_FROM_NAME="${MAIL_FROM_NAME:-كنزين | KNZiN}"
PAYMENT_DEFAULT_GATEWAY=${PAYMENT_DEFAULT_GATEWAY}
KNZIN_PAYMENT_SIMULATOR=${KNZIN_PAYMENT_SIMULATOR}
KNZIN_ALLOW_DEMO_ADMIN=${KNZIN_ALLOW_DEMO_ADMIN}
KNZIN_EXPOSE_DEV_OTP=${KNZIN_EXPOSE_DEV_OTP}
STRIPE_KEY=${STRIPE_KEY:-}
STRIPE_SECRET=${STRIPE_SECRET:-}
STRIPE_WEBHOOK_SECRET=${STRIPE_WEBHOOK_SECRET:-}
STRIPE_CURRENCY=${STRIPE_CURRENCY:-usd}
REVALIDATE_SECRET=${REVALIDATE_SECRET:-}
FRONTEND_INTERNAL_URL=${FRONTEND_INTERNAL_URL:-http://127.0.0.1:3000}
EOF

# 5. Start Embedded MariaDB Server if DB_HOST points to localhost / 127.0.0.1
if [ "$DB_HOST" = "127.0.0.1" ] || [ "$DB_HOST" = "localhost" ]; then
    echo "[entrypoint] Starting embedded MariaDB (MySQL) server on 127.0.0.1:${DB_PORT}..."
    mkdir -p /run/mysqld /var/lib/mysql
    chown -R mysql:mysql /run/mysqld /var/lib/mysql

    if [ ! -d "/var/lib/mysql/mysql" ]; then
        echo "[entrypoint] Initializing MariaDB data directory..."
        mariadb-install-db --user=mysql --datadir=/var/lib/mysql --auth-root-authentication-method=normal >/dev/null
    fi

    mysqld_safe --datadir=/var/lib/mysql --socket=/run/mysqld/mysqld.sock --bind-address=127.0.0.1 --port="${DB_PORT}" >/var/log/mariadb.log 2>&1 &

    attempt=0
    until mariadb-admin ping -h 127.0.0.1 -P "${DB_PORT}" --silent >/dev/null 2>&1 || mariadb-admin --socket=/run/mysqld/mysqld.sock ping --silent >/dev/null 2>&1; do
        attempt=$((attempt + 1))
        if [ "$attempt" -ge 30 ]; then
            echo "[entrypoint] ERROR: Embedded MariaDB failed to start within 30s." >&2
            cat /var/log/mariadb.log >&2 || true
            exit 1
        fi
        sleep 1
    done

    echo "[entrypoint] Configuring local MySQL database (${DB_DATABASE}) and user (${DB_USERNAME})..."
    mariadb --socket=/run/mysqld/mysqld.sock -u root <<EOSQL
CREATE DATABASE IF NOT EXISTS \`${DB_DATABASE}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS '${DB_USERNAME}'@'127.0.0.1' IDENTIFIED BY '${DB_PASSWORD}';
CREATE USER IF NOT EXISTS '${DB_USERNAME}'@'localhost' IDENTIFIED BY '${DB_PASSWORD}';
ALTER USER '${DB_USERNAME}'@'127.0.0.1' IDENTIFIED BY '${DB_PASSWORD}';
ALTER USER '${DB_USERNAME}'@'localhost' IDENTIFIED BY '${DB_PASSWORD}';
GRANT ALL PRIVILEGES ON \`${DB_DATABASE}\`.* TO '${DB_USERNAME}'@'127.0.0.1';
GRANT ALL PRIVILEGES ON \`${DB_DATABASE}\`.* TO '${DB_USERNAME}'@'localhost';
FLUSH PRIVILEGES;
EOSQL
fi

# 6. Support optional SSL CA certificate for external managed MySQL
if [ -n "$MYSQL_SSL_CA_CONTENT" ]; then
    printf "%b\n" "$MYSQL_SSL_CA_CONTENT" > "$BACKEND_DIR/storage/ca.pem"
    chmod 644 "$BACKEND_DIR/storage/ca.pem"
    chown www-data:www-data "$BACKEND_DIR/storage/ca.pem" || true
    export MYSQL_ATTR_SSL_CA="$BACKEND_DIR/storage/ca.pem"
fi

# 7. Ensure writable storage & cache directories
mkdir -p \
    "$BACKEND_DIR/storage/app/public/courses" \
    "$BACKEND_DIR/storage/app/public/draws" \
    "$BACKEND_DIR/storage/app/public/prizes" \
    "$BACKEND_DIR/storage/app/public/general" \
    "$BACKEND_DIR/storage/app/public/course-materials" \
    "$BACKEND_DIR/storage/app/public/course-audio" \
    "$BACKEND_DIR/storage/framework/cache/data" \
    "$BACKEND_DIR/storage/framework/sessions" \
    "$BACKEND_DIR/storage/framework/views" \
    "$BACKEND_DIR/storage/logs" \
    "$BACKEND_DIR/bootstrap/cache"

php artisan storage:link --force || true

# 8. Verify database connectivity, then run migrations once cleanly
echo "[entrypoint] Verifying database connection..."
attempt=0
until php -r "\$o = getenv('MYSQL_ATTR_SSL_CA') ? [PDO::MYSQL_ATTR_SSL_CA => getenv('MYSQL_ATTR_SSL_CA')] : []; new PDO('mysql:host=' . getenv('DB_HOST') . ';port=' . getenv('DB_PORT') . ';dbname=' . getenv('DB_DATABASE'), getenv('DB_USERNAME'), getenv('DB_PASSWORD'), \$o);" >/dev/null 2>&1; do
    attempt=$((attempt + 1))
    if [ "$attempt" -ge 15 ]; then
        echo "[entrypoint] ERROR: Could not connect to MySQL after ${attempt} attempts." >&2
        exit 1
    fi
    echo "[entrypoint] Waiting for MySQL connection (${attempt}/15)..."
    sleep 2
done

echo "[entrypoint] Running database migrations..."
php artisan migrate --force --no-interaction

# 9. Seed initial courses, promotional draws & demo admin when SEED_TEST_DATA=true
if [ "${SEED_TEST_DATA:-true}" = "true" ]; then
    COURSE_COUNT="$(php artisan tinker --execute="echo \App\Models\Course::count();" 2>/dev/null | tr -dc '0-9' || echo "0")"
    if [ "${COURSE_COUNT:-0}" = "0" ]; then
        echo "[entrypoint] Seeding KNZiN course catalog & reserve tickets..."
        php artisan db:seed --force --no-interaction || true
    fi

    DRAW_COUNT="$(php artisan tinker --execute="echo \App\Models\Draw::count();" 2>/dev/null | tr -dc '0-9' || echo "0")"
    if [ "${DRAW_COUNT:-0}" = "0" ]; then
        echo "[entrypoint] Seeding KNZiN promotional draws & prizes..."
        php artisan db:seed --class=Database\\Seeders\\PromotionalDrawSeeder --force --no-interaction || true
    fi

    if [ "$APP_ENV" != "production" ] && [ "${KNZIN_ALLOW_DEMO_ADMIN:-true}" = "true" ]; then
        echo "[entrypoint] Provisioning test admin & protected owner accounts (admin@knzin.com, muazaldalil@gmail.com)..."
        php artisan tinker --execute="app(\App\Services\Admin\AdminAuthService::class)->ensureDemoAdminAccount(); app(\App\Services\Admin\AdminAuthService::class)->ensureProtectedOwnerAccount();" >/dev/null 2>&1 || true
    fi
fi

if [ "$APP_ENV" = "production" ]; then
    echo "[entrypoint] Enforcing production demo-account and capability purge..."
    php artisan tinker --execute="app(\App\Services\Admin\AdminAuthService::class)->purgeDemoPrivilegesInProduction();" >/dev/null 2>&1 || true
fi

# 10. Cache Laravel configuration, routes, and views
php artisan optimize:clear || true
php artisan config:cache || true
php artisan route:cache || true
php artisan view:cache || true

chown -R www-data:www-data "$BACKEND_DIR/storage" "$BACKEND_DIR/bootstrap/cache" "$BACKEND_DIR/.env"

# 11. Start PHP 8.4-FPM (allow runtime PHP_FPM_MAX_CHILDREN override for paid containers)
if [ -n "$PHP_FPM_MAX_CHILDREN" ] && [ -f /usr/local/etc/php-fpm.d/zz-knzin-fpm.conf ]; then
    sed -ri "s/^pm\.max_children = .*/pm.max_children = ${PHP_FPM_MAX_CHILDREN}/" /usr/local/etc/php-fpm.d/zz-knzin-fpm.conf || true
fi
echo "[entrypoint] Starting PHP 8.4-FPM on 127.0.0.1:9000..."
php-fpm -D

# 12. Start Supervised Background Queue Worker & 1-Minute Cron Scheduler
echo "[entrypoint] Starting Laravel background queue worker & 1-minute scheduler..."
(while true; do su -s /bin/sh www-data -c "php $BACKEND_DIR/artisan queue:work --sleep=1 --tries=3 --timeout=120 --max-time=3600" >/dev/null 2>&1; sleep 1; done) &
(while true; do su -s /bin/sh www-data -c "php $BACKEND_DIR/artisan schedule:run --no-interaction" >/dev/null 2>&1; sleep 60; done) &

# 13. Start Next.js 16 Standalone Server on 127.0.0.1:3000
echo "[entrypoint] Starting Next.js 16 Frontend Server on 127.0.0.1:3000..."
cd "$FRONTEND_DIR"
HOSTNAME="127.0.0.1" PORT="3000" NODE_ENV="production" BACKEND_API_URL="http://127.0.0.1:8000" NEXT_PUBLIC_API_URL="/api/v1" node server.js &

# 14. Configure Nginx listening port ($PORT, default 10000) and start Nginx in foreground
PUBLIC_PORT="${PORT:-10000}"
if [ "$PUBLIC_PORT" = "8000" ]; then
    sed -ri "s/listen 127\.0\.0\.1:8000;//g" /etc/nginx/sites-available/knzin-unified.conf
fi
sed -ri "s/__PORT__/${PUBLIC_PORT}/g" /etc/nginx/sites-available/knzin-unified.conf

echo "[entrypoint] KNZiN Single-Hoster Stack ready on port ${PUBLIC_PORT} (Frontend + Backend API + MySQL DB)!"
exec nginx -g "daemon off;"
