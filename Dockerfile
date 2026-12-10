# SMSCU - one container: React website + portals built into Laravel's public folder,
# served by FrankenPHP (PHP 8.4). Used by Railway (it finds this file automatically).

# ---------- Stage 1: build the React app (website + portals) ----------
FROM node:22-bookworm-slim AS frontend
WORKDIR /frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# ---------- Stage 2: Laravel on FrankenPHP ----------
FROM dunglas/frankenphp:1-php8.4-bookworm

# PHP extensions: MySQL, images (photos and logo), and the usual Laravel ones
RUN install-php-extensions pdo_mysql gd intl zip bcmath opcache pcntl

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /app

# Install PHP packages first (cached between deploys when composer.lock is unchanged)
COPY backend/composer.json backend/composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --prefer-dist --no-interaction --no-progress

# The Laravel code (vendor, .env, logs are excluded by .dockerignore)
COPY backend/ ./
RUN composer dump-autoload --optimize --no-dev \
    && php artisan package:discover --ansi

# The built React files go into Laravel's public folder.
# index.html is renamed so that Laravel (routes/web.php) serves it for every page address.
COPY --from=frontend /frontend/dist/ ./public/
RUN mv public/index.html public/spa.html

COPY deploy/start.sh /usr/local/bin/smscu-start
# Remove Windows line endings (if any), then make it runnable
RUN sed -i 's/\r$//' /usr/local/bin/smscu-start && chmod +x /usr/local/bin/smscu-start

ENV APP_ENV=production \
    APP_DEBUG=false \
    LOG_CHANNEL=stderr

CMD ["smscu-start"]
