# TableFlow QR — Production Deployment Guide
**Target Environment:** Linux VPS (Ubuntu 22.04 LTS / Debian 12)  
**Web Server:** Nginx with PHP-FPM 8.2+ & MySQL 8  
**SSL/TLS:** Let's Encrypt Certbot

---

## 1. Server Prerequisites

```bash
# Update system packages
sudo apt update && sudo apt upgrade -y

# Install PHP 8.2 and required extensions
sudo apt install -y php8.2 php8.2-fpm php8.2-mysql php8.2-mbstring php8.2-xml \
    php8.2-bcmath php8.2-curl php8.2-zip php8.2-gd nginx mysql-server certbot python3-certbot-nginx

# Install Composer
curl -sS https://getcomposer.org/installer | php
sudo mv composer.phar /usr/local/bin/composer
```

---

## 2. Nginx Virtual Host Configuration

Create `/etc/nginx/sites-available/tableflow.conf`:

```nginx
server {
    listen 80;
    server_name tableflow.example.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name tableflow.example.com;

    ssl_certificate /etc/letsencrypt/live/tableflow.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/tableflow.example.com/privkey.pem;

    root /var/www/tableflow/backend/public;
    index index.php index.html;

    # Security Headers
    add_header X-Frame-Options "SAMEORIGIN";
    add_header X-Content-Type-Options "nosniff";
    add_header X-XSS-Protection "1; mode=block";
    add_header Referrer-Policy "strict-origin-when-cross-origin";

    # Serve built frontend assets
    location / {
        root /var/www/tableflow/frontend/dist;
        try_files $uri $uri/ /index.html;
    }

    # API and Sanctum routes directed to Laravel
    location ~ ^/(api|sanctum) {
        try_files $uri $uri/ /index.php?$query_string;
    }

    location ~ \.php$ {
        include snippets/fastcgi-php.conf;
        fastcgi_pass unix:/var/run/php/php8.2-fpm.sock;
        fastcgi_param SCRIPT_FILENAME $realpath_root$fastcgi_script_name;
        include fastcgi_params;
    }

    location ~ /\.(?!well-known).* {
        deny all;
    }
}
```

---

## 3. Production Environment Checklist

1. **`APP_DEBUG=false`** in `backend/.env`.
2. **`APP_ENV=production`**.
3. Run optimization commands:
   ```bash
   php artisan config:cache
   php artisan route:cache
   php artisan view:cache
   ```
4. Set up daily automated database backups with `mysqldump`.
5. Set up cron for Laravel scheduler in `crontab -e`:
   ```bash
   * * * * * cd /var/www/tableflow/backend && php artisan schedule:run >> /dev/null 2>&1
   ```
