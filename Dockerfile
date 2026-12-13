# syntax=docker/dockerfile:1

# -- Stage 1: build the Angular application ------------------------------
FROM node:22-bookworm-slim AS frontend-builder

WORKDIR /build/frontend

COPY frontend/package*.json ./
RUN npm ci --no-audit --no-fund

COPY frontend/ ./
RUN npm run build -- --configuration production

# -- Stage 2: install PHP extensions and Composer ------------------------
FROM php:8.2-apache AS php-base

RUN apt-get update && apt-get install -y --no-install-recommends \
        ca-certificates \
        curl \
        libonig-dev \
        unzip \
    && docker-php-ext-install -j"$(nproc)" mbstring pdo_mysql opcache \
    && rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/local/bin/composer

# Keep dependency installation in its own layer so source-only changes do not
# download Composer packages again.
FROM php-base AS backend-dependencies

WORKDIR /build/backend

COPY backend/composer.json backend/composer.lock ./
RUN composer install \
        --no-dev \
        --no-interaction \
        --no-progress \
        --prefer-dist \
        --no-scripts \
        --optimize-autoloader

# -- Stage 3: serve Angular and Laravel from one public origin ------------
FROM php-base AS runtime

RUN a2enmod rewrite setenvif
RUN echo 'ServerName release-control' >> /etc/apache2/apache2.conf

WORKDIR /var/www/html

COPY backend/ /opt/release-control/backend/
COPY --from=backend-dependencies /build/backend/vendor /opt/release-control/backend/vendor
COPY --from=frontend-builder /build/frontend/dist/frontend/browser/ /var/www/html/
COPY docker/apache/release-control.conf /etc/apache2/sites-available/000-default.conf
COPY --chmod=755 docker/entrypoint.sh /usr/local/bin/release-control-entrypoint

RUN mkdir -p \
        /opt/release-control/backend/storage/framework/cache \
        /opt/release-control/backend/storage/framework/sessions \
        /opt/release-control/backend/storage/framework/views \
        /opt/release-control/backend/storage/logs \
        /opt/release-control/backend/bootstrap/cache \
    && cd /opt/release-control/backend \
    && php artisan package:discover --ansi \
    && chown -R www-data:www-data \
        /opt/release-control/backend/storage \
        /opt/release-control/backend/bootstrap/cache

ENV APP_ENV=production \
    APP_DEBUG=false

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
    CMD curl -fsS http://localhost/api/health >/dev/null || exit 1

ENTRYPOINT ["/usr/local/bin/release-control-entrypoint"]
CMD ["apache2-foreground"]
