# syntax=docker/dockerfile:1

# PHP + web server (FrankenPHP/Caddy) beserta ekstensi yang dibutuhkan
FROM dunglas/frankenphp:1-php8.4-bookworm AS base
RUN install-php-extensions pdo_pgsql intl zip opcache pcntl bcmath
RUN cp "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"
COPY --chmod=755 docker/entrypoint.sh /usr/local/bin/siabsen-entrypoint
WORKDIR /app

FROM base AS composer-base
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
ENV COMPOSER_ALLOW_SUPERUSER=1
COPY composer.json composer.lock ./

# Dependensi produksi
FROM composer-base AS vendor
RUN composer install --no-dev --no-scripts --no-autoloader --no-interaction --prefer-dist
COPY . .
RUN composer dump-autoload --no-dev --optimize

# Build aset frontend. Butuh PHP karena plugin Wayfinder memanggil artisan.
# Memuat dependensi dev (Faker), sehingga juga dipakai untuk mengisi data contoh.
FROM composer-base AS build
COPY --from=node:22-bookworm-slim /usr/local/bin/node /usr/local/bin/node
COPY --from=node:22-bookworm-slim /usr/local/lib/node_modules /usr/local/lib/node_modules
RUN ln -s ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm
RUN composer install --no-scripts --no-autoloader --no-interaction --prefer-dist
COPY package.json package-lock.json .npmrc ./
RUN npm ci
COPY . .
RUN composer dump-autoload --optimize && npm run build

# Image aplikasi (target default)
FROM base AS app
COPY --from=vendor /app /app
COPY --from=build /app/public/build /app/public/build
ENTRYPOINT ["siabsen-entrypoint"]
CMD ["frankenphp", "run", "--config", "/etc/frankenphp/Caddyfile", "--adapter", "caddyfile"]
