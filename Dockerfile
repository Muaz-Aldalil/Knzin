# ==============================================================================
# KNZiN — Unified Single-Hoster Dockerfile (Frontend + Backend + MySQL/MariaDB)
# Hosts Next.js 16 + Laravel 12 (PHP 8.4-FPM) + MariaDB (MySQL) + Nginx + Queue
# inside a single container under one domain ($PORT, default 10000).
# ==============================================================================

# ------------------------------------------------------------------------------
# Stage 1: Build Next.js 16 Frontend (Standalone Mode, Single-Domain /api/v1)
# ------------------------------------------------------------------------------
FROM node:20-bookworm-slim AS frontend-builder

WORKDIR /app/frontend

COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY frontend/ ./

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV NEXT_STANDALONE=true
ENV NEXT_PUBLIC_API_URL=/api/v1
ENV BACKEND_API_URL=http://127.0.0.1:8000
ENV NEXT_PUBLIC_ENABLE_GOOGLE_AUTH=true
ENV NEXT_PUBLIC_GOOGLE_CLIENT_ID=118096304294-3vikmbr2diolhadj2q6lbo4647umueav.apps.googleusercontent.com

RUN npm run build

# ------------------------------------------------------------------------------
# Stage 2: Install Laravel 12 Composer Dependencies
# ------------------------------------------------------------------------------
FROM composer:2 AS backend-vendor

WORKDIR /app/backend
COPY backend/composer.json backend/composer.lock ./
RUN composer install \
    --no-dev \
    --no-scripts \
    --no-autoloader \
    --prefer-dist \
    --no-interaction \
    --ignore-platform-reqs

# ------------------------------------------------------------------------------
# Stage 3: Unified Production Runtime (Nginx + PHP 8.4-FPM + Node 20 + MariaDB)
# ------------------------------------------------------------------------------
FROM php:8.4-fpm-bookworm AS unified-runner

COPY --from=composer:2 /usr/bin/composer /usr/local/bin/composer
COPY --from=frontend-builder /usr/local/bin/node /usr/local/bin/node

RUN apt-get update && apt-get install -y --no-install-recommends \
        ca-certificates \
        curl \
        nginx \
        mariadb-server \
        mariadb-client \
        libzip-dev \
        libonig-dev \
        libicu-dev \
        libpng-dev \
        libjpeg62-turbo-dev \
        libfreetype6-dev \
        libwebp-dev \
        unzip \
    && docker-php-ext-configure gd --with-freetype --with-jpeg --with-webp \
    && docker-php-ext-install -j"$(nproc)" \
        pdo_mysql \
        mbstring \
        bcmath \
        zip \
        intl \
        gd \
        opcache \
    && rm -rf /var/lib/apt/lists/*

# Production PHP.ini + OPcache + Upload/Session Hardening
RUN cp "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini" \
    && { \
        echo 'opcache.enable=1'; \
        echo 'opcache.memory_consumption=96'; \
        echo 'opcache.interned_strings_buffer=12'; \
        echo 'opcache.max_accelerated_files=10000'; \
        echo 'opcache.validate_timestamps=0'; \
        echo 'opcache.save_comments=1'; \
    } > /usr/local/etc/php/conf.d/opcache-recommended.ini \
    && { \
        echo 'expose_php = Off'; \
        echo 'display_errors = Off'; \
        echo 'display_startup_errors = Off'; \
        echo 'log_errors = On'; \
        echo 'upload_max_filesize = 64M'; \
        echo 'post_max_size = 64M'; \
        echo 'memory_limit = 256M'; \
        echo 'session.cookie_httponly = 1'; \
        echo 'session.use_strict_mode = 1'; \
        echo 'session.cookie_samesite = Lax'; \
    } > /usr/local/etc/php/conf.d/zz-knzin-security.ini \
    && { \
        echo '[www]'; \
        echo 'listen = 127.0.0.1:9000'; \
        echo 'pm = dynamic'; \
        echo 'pm.max_children = 6'; \
        echo 'pm.start_servers = 2'; \
        echo 'pm.min_spare_servers = 2'; \
        echo 'pm.max_spare_servers = 4'; \
        echo 'pm.max_requests = 500'; \
        echo 'clear_env = no'; \
    } > /usr/local/etc/php-fpm.d/zz-knzin-fpm.conf

# Low-memory MariaDB tuning (~40MB RAM footprint for 512MB Free Tier containers)
RUN { \
        echo '[mysqld]'; \
        echo 'innodb_buffer_pool_size = 32M'; \
        echo 'innodb_log_file_size = 16M'; \
        echo 'key_buffer_size = 8M'; \
        echo 'max_connections = 25'; \
        echo 'performance_schema = OFF'; \
        echo 'skip_name_resolve = ON'; \
        echo 'character-set-server = utf8mb4'; \
        echo 'collation-server = utf8mb4_unicode_ci'; \
    } > /etc/mysql/mariadb.conf.d/99-knzin-lowmem.cnf

# Copy Laravel 12 Backend
WORKDIR /var/www/knzin/backend
COPY backend/ /var/www/knzin/backend/
COPY --from=backend-vendor /app/backend/vendor /var/www/knzin/backend/vendor

RUN mkdir -p \
        storage/framework/cache/data \
        storage/framework/sessions \
        storage/framework/views \
        storage/logs \
        bootstrap/cache \
    && composer dump-autoload --no-dev --optimize --no-interaction \
    && chown -R www-data:www-data storage bootstrap/cache \
    && chmod -R 775 storage bootstrap/cache

# Copy Next.js 16 Standalone Frontend
WORKDIR /var/www/knzin/frontend
COPY --from=frontend-builder /app/frontend/.next/standalone ./
RUN if [ -f /var/www/knzin/frontend/frontend/server.js ] && [ ! -f /var/www/knzin/frontend/server.js ]; then \
        cp -a /var/www/knzin/frontend/frontend/. /var/www/knzin/frontend/ && rm -rf /var/www/knzin/frontend/frontend; \
    fi
COPY --from=frontend-builder /app/frontend/.next/static ./.next/static
COPY --from=frontend-builder /app/frontend/public ./public

# Configure Nginx Unified Single-Domain Server
COPY deploy/single-hoster/nginx-unified.conf /etc/nginx/sites-available/knzin-unified.conf
RUN rm -f /etc/nginx/sites-enabled/default \
    && ln -s /etc/nginx/sites-available/knzin-unified.conf /etc/nginx/sites-enabled/knzin-unified.conf

# Copy Unified Entrypoint
COPY deploy/single-hoster/entrypoint.sh /usr/local/bin/knzin-entrypoint.sh
RUN sed -i 's/\r$//' /usr/local/bin/knzin-entrypoint.sh \
    && chmod +x /usr/local/bin/knzin-entrypoint.sh

ENV PORT=10000
ENV NODE_OPTIONS="--max-old-space-size=192"

EXPOSE 10000

ENTRYPOINT ["/usr/local/bin/knzin-entrypoint.sh"]
