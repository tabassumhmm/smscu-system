#!/bin/sh
# Runs every time the server starts on Railway.
set -e
cd /app

# Folders Laravel needs. storage/app is a Railway volume (it keeps uploaded photos and logos),
# and it is empty the first time, so the sub-folders are made here.
mkdir -p storage/app/public storage/app/private \
         storage/framework/cache storage/framework/sessions storage/framework/views \
         storage/logs

# /storage/... addresses show files from storage/app/public (photos, school logo)
php artisan storage:link --force >/dev/null 2>&1 || true

# Speed: read the settings and routes once
php artisan config:cache
php artisan route:cache
php artisan view:cache

# Create any new tables. Existing data is never deleted.
php artisan migrate --force

# Start the web server on the port Railway gives us
exec frankenphp php-server --listen ":${PORT:-8080}" --root /app/public
