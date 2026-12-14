#!/bin/sh
set -e

# Buat APP_KEY sekali lalu simpan di volume storage agar tetap sama setelah restart.
if [ -z "$APP_KEY" ]; then
    key_file=storage/app/.app_key
    if [ ! -s "$key_file" ]; then
        php artisan key:generate --show --no-ansi > "$key_file"
        chmod 600 "$key_file"
    fi
    APP_KEY="$(cat "$key_file")"
    export APP_KEY
fi

# Hanya saat menjalankan web server: migrasi dan cache konfigurasi.
if [ "$1" = "frankenphp" ]; then
    php artisan migrate --force
    php artisan optimize
fi

exec "$@"
