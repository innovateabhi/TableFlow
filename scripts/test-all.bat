@echo off
echo ===================================================
echo   TableFlow QR - Running Full Automated Test Suite
echo ===================================================

cd /d "%~dp0\.."

echo Running Backend PHPUnit Tests...
cd backend
C:\xampp\php\php.exe artisan test
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Backend tests failed!
    exit /b %ERRORLEVEL%
)

echo.
echo Running Frontend Type Checks and Production Build...
cd ..\frontend
call npm run build
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Frontend build failed!
    exit /b %ERRORLEVEL%
)

echo.
echo ===================================================
echo   ALL TESTS PASSED SUCCESSFULLY!
echo ===================================================
pause
