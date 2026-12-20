@echo off
echo Resetting and Seeding TableFlow Database...
cd /d "%~dp0\..\backend"
C:\xampp\php\php.exe artisan migrate:fresh --seed
pause
