# Production Readiness & MilesWeb Compatibility (`PRODUCTION_READINESS.md`)

**Target Production Domain:** `https://tableflow.softrenix.com`  
**Planned Hosting:** MilesWeb Shared PHP Hosting (subject to compatibility & capacity verification).

---

## 1. MilesWeb Shared PHP Hosting Compatibility

| Requirement | Local Status (Verified) | MilesWeb Shared Hosting Assessment |
|---|---|---|
| **PHP Version** | PHP `8.2.12` (`composer.json` requires `^8.1`) | **Compatible** (MilesWeb cPanel typically supports PHP 8.1 / 8.2 / 8.3 via MultiPHP Manager). |
| **PHP Extensions** | `bcmath`, `ctype`, `curl`, `dom`, `fileinfo`, `gd`, `mbstring`, `openssl`, `pdo_mysql`, `tokenizer`, `xml`, `zip` all loaded | **Compatible** (standard on MilesWeb cPanel PHP builds; verify `fileinfo` & `gd` enabled in cPanel). |
| **MySQL 8** | MySQL InnoDB UTF8MB4 | **Compatible** (ensure MySQL 8.0+ or MariaDB 10.6+ for JSON columns & `longText`). |
| **Apache & `.htaccess`** | `backend/public/.htaccess` present | **Compatible** (standard `mod_rewrite` + `HTTP_AUTHORIZATION` header forwarding already configured). |
| **Persistent Node.js / WebSockets** | Not used (uses HTTP polling) | **Compatible** — React/Vite compiles to static `dist/` assets served by Apache; no Node.js runtime needed in production. |
| **Cron Jobs & Queues** | `app/Console/Kernel.php` empty; `QUEUE_CONNECTION=sync` | **Needs Attention:** Shared hosting cannot run `php artisan queue:work` daemon reliably. Use **cPanel Cron Jobs** running `* * * * * php artisan schedule:run` and `--stop-when-empty` queue worker. |

---

## 2. Performance & Reliability Bottlenecks on Shared Hosting

1. **Polling Load (`DashboardPage` 15s, `OrdersPage` 10s, `KitchenPage` 8s, `WaiterPage` 8s, `CustomerOrderTrackingPage` 10s):**
   - On shared PHP hosting with limited PHP-FPM/Entry Processes (typically 20–50 concurrent processes), 20 active restaurants with KDS + Waiter + Orders + 10 customers each polling every 8–10s generates **~35–50 HTTP requests/second**, which will hit cPanel CPU/EP limits.
   - **Mitigation:**
     - Consolidate polling into a lightweight `/api/v1/pulse` or `ETag`/`Last-Modified` conditional endpoint returning a tiny hash/timestamp, only fetching full payloads when data changes.
     - Use TanStack Query `refetchIntervalInBackground: false` and `staleTime`.
     - Cache public menu responses (`PublicQrController@resolveToken` & `getMenuBySlug`) using Laravel File/Database Cache (`Cache::remember`) and invalidate on `MenuController` writes.
2. **Large Frontend JS Bundle:**
   - `dist/assets/index-1yWsOSU-.js` is **1,090.43 kB** (302.97 kB gzipped), triggering Vite's chunk size warning.
   - **Mitigation:** Add route-level `React.lazy()` code-splitting in `App.tsx` (separate Marketing, Customer QR, Restaurant Backoffice, and Super Admin chunks) and configure `build.rollupOptions.output.manualChunks` in `vite.config.ts`.
3. **Unoptimized Images & Missing Pagination:**
   - `ReportController@exportOrdersCsv` loads all orders into memory (`->get()`) instead of `->cursor()` or `->chunk()`.
   - `DashboardController@index` loads all today's orders into memory (`->get()`) instead of SQL `COUNT`/`SUM` aggregates.
   - `SuperAdminController@restaurants` eager-loads `tables` and `orders` collections on paginated restaurants (`SuperAdminController.php:70`), causing heavy memory usage as order volume grows; replace with `withCount(['tables', 'orders'])`.

---

## 3. Shared Hosting Deployment Architecture

```text
https://tableflow.softrenix.com/          --> Apache DocumentRoot serving React Vite dist/ (with SPA fallback .htaccess)
https://tableflow.softrenix.com/api/*     --> Routed/proxied (or subdomain api.tableflow.softrenix.com) to backend/public/index.php
```

### Pre-Launch Production Checklist
- Set `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL=https://tableflow.softrenix.com`.
- Configure `SANCTUM_STATEFUL_DOMAINS=tableflow.softrenix.com` and `CORS` `allowed_origins` to `https://tableflow.softrenix.com`.
- Remove demo seed accounts and pre-filled login credentials from production.
- Configure HTTPS redirect, HSTS, `X-Frame-Options: SAMEORIGIN`, and `X-Content-Type-Options: nosniff`.
- Set up automated daily MySQL backups and log rotation (`LOG_CHANNEL=daily`).
- **Capacity Note:** MilesWeb shared hosting is viable for early pilot (5–15 active restaurants). Beyond ~25 concurrent busy restaurants, migrate to a Linux VPS (Nginx + PHP-FPM + Redis + Supervisor).
