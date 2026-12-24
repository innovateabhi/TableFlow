# TableFlow — MilesWeb Shared PHP Hosting Deployment & Operations Guide

**Target Domain:** `https://tableflow.softrenix.com`

## 1. Hosting Compatibility Checklist
- PHP 8.3+ with extensions: `pdo_mysql`, `mbstring`, `openssl`, `bcmath`, `gd`, `xml`, `curl`, `zip`, `fileinfo`
- MySQL 8.0+ (InnoDB, `utf8mb4`)
- SSL/HTTPS enabled via AutoSSL / Let's Encrypt
- Apache `mod_rewrite` enabled for `.htaccess`

## 2. Production Build & File Placement
1. Build frontend assets locally or in CI:
   ```bash
   cd frontend
   VITE_API_URL=https://tableflow.softrenix.com/api/v1 npm run build
   ```
2. Deploy `backend/` outside `public_html` (e.g., `/home/<user>/tableflow-backend/`).
3. Copy `frontend/dist/*` and `backend/public/index.php` + `.htaccess` routing into `public_html/` (ensure `/api/*` and `/sanctum/*` route to Laravel `index.php`, while `/robots.txt`, `/sitemap.xml`, `/site.webmanifest`, and `/assets/*` are served directly before the React SPA fallback).
4. Ensure `storage/` and `bootstrap/cache/` are writable (`0755`/`0775`) and `storage/app/private/` is never exposed via web root.

## 3. Production `.env` Checklist (Backend)
- `APP_ENV=production`
- `APP_DEBUG=false`
- `APP_URL=https://tableflow.softrenix.com`
- `SANCTUM_STATEFUL_DOMAINS=tableflow.softrenix.com`
- `SESSION_SECURE_COOKIE=true`
- `MAIL_MAILER=smtp` with real verified SMTP credentials
- Remove/rotate any local seeded demo accounts prior to onboarding paying restaurants.

## 4. Database Migrations & Cron Scheduler
```bash
php artisan migrate --force
php artisan config:cache
php artisan route:cache
```
Configure cPanel Cron Job (every minute):
```cron
* * * * * /usr/local/bin/php /home/<user>/tableflow-backend/artisan schedule:run >> /dev/null 2>&1
```

## 5. Backup, Isolated Restore & Rollback Procedure
- **Backup:**
  ```bash
  mysqldump --single-transaction -u <db_user> -p <db_name> > tableflow_backup_$(date +%F).sql
  ```
- **Isolated Restoration Test:** Always restore into a separate staging database (`tableflow_restore_test`) and verify row counts before touching production.
- **Rollback:** Restore previous `public_html/` release archive and `tableflow_backend` tag, then run `php artisan migrate:rollback --step=1` only if a schema rollback is safe and verified.
