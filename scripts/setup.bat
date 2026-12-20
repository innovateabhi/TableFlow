@echo off
echo ===================================================
echo   TableFlow QR - Full System Setup Script
echo ===================================================

cd /d "%~dp0\.."

echo [1/5] Checking MySQL tableflow_db...
C:\xampp\mysql\bin\mysql.exe -u root -e "CREATE DATABASE IF NOT EXISTS tableflow_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

echo [2/5] Installing Backend Composer Packages...
cd backend
if not exist .env copy .env.example .env
C:\xampp\php\php.exe C:\xampp\php\composer.phar install --no-interaction
C:\xampp\php\php.exe artisan key:generate

echo [3/5] Migrating and Seeding Database...
C:\xampp\php\php.exe artisan migrate:fresh --seed

echo [4/5] Installing Frontend Dependencies...
cd ..\frontend
call npm install

echo [5/5] Building Frontend for Production...
call npm run build

echo.
echo ===================================================
echo   TableFlow QR Setup Complete!
echo   Run scripts\start-dev.bat to launch servers.
echo ===================================================
pause
