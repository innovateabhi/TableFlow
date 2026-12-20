# TableFlow QR — Local Windows Development Setup Guide

---

## 1. Prerequisites
- **OS:** Windows 10 or 11
- **Local PHP & MySQL:** XAMPP (Installed at `C:\xampp` with PHP 8.2+ and MySQL running)
- **Node.js:** v18+ LTS
- **Composer:** Available in `C:\xampp\php`

---

## 2. One-Click Setup
Run the included setup script from PowerShell or Command Prompt:

```cmd
scripts\setup.bat
```

Or execute steps manually:
```cmd
# 1. Create MySQL database
C:\xampp\mysql\bin\mysql.exe -u root -e "CREATE DATABASE IF NOT EXISTS tableflow_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# 2. Setup backend
cd backend
copy .env.example .env
C:\xampp\php\php.exe C:\xampp\php\composer.phar install
C:\xampp\php\php.exe artisan key:generate
C:\xampp\php\php.exe artisan migrate:fresh --seed

# 3. Setup frontend
cd ..\frontend
npm install
npm run build
```

---

## 3. Starting Local Servers

```cmd
scripts\start-dev.bat
```

Or in separate terminal tabs:
- **Backend API:**
  ```cmd
  cd backend && C:\xampp\php\php.exe artisan serve --port=8000
  ```
- **Frontend App:**
  ```cmd
  cd frontend && npm run dev
  ```

---

## 4. Local URLs
- **Marketing Homepage:** `http://localhost:5173/`
- **Login Portal:** `http://localhost:5173/login`
- **Customer QR Order Demo (Table T-01):** `http://localhost:5173/q/olive-t1-qr-token`
- **Backend REST API:** `http://localhost:8000/api/v1`
