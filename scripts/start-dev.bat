@echo off
echo ===================================================
echo   TableFlow QR - Softrenix Technologies
echo   Starting Local Development Environment
echo ===================================================

cd /d "%~dp0\.."

echo Starting Laravel Backend on http://localhost:8000...
start "TableFlow Backend (Port 8000)" cmd /k "cd backend && C:\xampp\php\php.exe artisan serve --port=8000"

echo Starting Vite React Frontend on http://localhost:5173...
start "TableFlow Frontend (Port 5173)" cmd /k "cd frontend && npm run dev"

echo.
echo Both servers started!
echo Frontend: http://localhost:5173
echo Backend API: http://localhost:8000/api/v1
echo.
pause
