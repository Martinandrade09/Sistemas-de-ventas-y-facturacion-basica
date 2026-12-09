FROM node:22-bookworm-slim AS frontend
WORKDIR /build
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY index.html vite.config.ts tsconfig.json ./
COPY src/ ./src/
COPY public/ ./public/
ENV VITE_API_BASE_URL=/api
RUN npm run build

FROM php:8.3-apache
RUN docker-php-ext-install pdo_mysql \
    && cp "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"
ENV APP_ENV=production DB_PORT=3306

COPY deploy/techpos.conf /etc/apache2/conf-available/techpos.conf
RUN a2enconf techpos
COPY --from=frontend /build/dist/ /var/www/html/
COPY backend/api/ /opt/techpos/backend/api/
COPY backend/config/ /opt/techpos/backend/config/
COPY backend/controllers/ /opt/techpos/backend/controllers/
COPY backend/models/ /opt/techpos/backend/models/
COPY deploy/healthz.php /var/www/html/healthz.php
COPY deploy/create-admin.php /opt/techpos/deploy/create-admin.php
COPY deploy/initialize-database.php /opt/techpos/deploy/initialize-database.php
COPY database/schema.sql /opt/techpos/database/schema.sql
EXPOSE 80
