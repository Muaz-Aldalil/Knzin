FROM php:8.4.27-apache-trixie@sha256:c6527b06c772a2c3cae648ce58c23a2a12ed2fed41cdfb0619ea64be008cc601

COPY --from=composer:2 /usr/bin/composer /usr/local/bin/composer

RUN apt-get update && apt-get install -y --no-install-recommends \
        ca-certificates \
        libzip-dev \
        libonig-dev \
        unzip \
    && docker-php-ext-install pdo_mysql mbstring bcmath zip opcache \
    && a2enmod rewrite headers \
    && rm -rf /var/lib/apt/lists/*

# Use official production php.ini baseline
RUN cp "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"

# Production OPcache optimization (opcache.fast_shutdown removed as deprecated/removed in PHP 7.2+)
RUN { \
    echo 'opcache.enable=1'; \
    echo 'opcache.memory_consumption=128'; \
    echo 'opcache.interned_strings_buffer=16'; \
    echo 'opcache.max_accelerated_files=10000'; \
    echo 'opcache.validate_timestamps=0'; \
    echo 'opcache.save_comments=1'; \
} > /usr/local/etc/php/conf.d/opcache-recommended.ini

# Production PHP security & upload hardening (proc_open/popen preserved for Symfony Process, Queue & Scheduler)
RUN { \
    echo 'expose_php = Off'; \
    echo 'display_errors = Off'; \
    echo 'display_startup_errors = Off'; \
    echo 'log_errors = On'; \
    echo 'session.upload_progress.enabled = 0'; \
    echo 'upload_max_filesize = 64M'; \
    echo 'post_max_size = 64M'; \
    echo 'session.cookie_secure = 1'; \
    echo 'session.cookie_httponly = 1'; \
    echo 'session.use_strict_mode = 1'; \
    echo 'session.cookie_samesite = Lax'; \
} > /usr/local/etc/php/conf.d/zz-knzin-security.ini

# Harden Apache headers and forbid PHP execution inside public/storage
RUN { \
    echo 'ServerTokens Prod'; \
    echo 'ServerSignature Off'; \
    echo '<Directory "/var/www/html/public/storage">'; \
    echo '    Options -ExecCGI -Includes'; \
    echo '    AllowOverride None'; \
    echo '    RemoveHandler .php .phtml .php3 .php4 .php5 .php7 .php8 .phar'; \
    echo '    RemoveType .php .phtml .php3 .php4 .php5 .php7 .php8 .phar'; \
    echo '    php_admin_flag engine off'; \
    echo '    <FilesMatch "\.(?:php[0-9]?|phtml|phar)$">'; \
    echo '        Require all denied'; \
    echo '    </FilesMatch>'; \
    echo '</Directory>'; \
} > /etc/apache2/conf-available/disable-storage-php.conf \
    && a2enconf disable-storage-php

ENV APACHE_DOCUMENT_ROOT=/var/www/html/public
RUN sed -ri "s#/var/www/html#${APACHE_DOCUMENT_ROOT}#g" /etc/apache2/sites-available/*.conf /etc/apache2/apache2.conf /etc/apache2/conf-available/*.conf
WORKDIR /var/www/html

COPY composer.json composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --prefer-dist --no-interaction

COPY . .
RUN mkdir -p storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs bootstrap/cache \
    && composer dump-autoload --no-dev --optimize --no-interaction \
    && php artisan package:discover --ansi \
    && chown -R www-data:www-data storage bootstrap/cache \
    && chmod -R 775 storage bootstrap/cache

COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

# Default container port; entrypoint rewires Apache to $PORT.
EXPOSE 10000
ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["apache2-foreground"]
