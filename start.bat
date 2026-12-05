@echo off
title Altus Vera HRIS - Startup

echo.
echo  ======================================================
echo    ALTUS VERA HRIS  ^|  Learn . Innovate . Transform
echo  ======================================================
echo.
cd /d "%~dp0"

:: 1. Apply database migrations (needs server\.env, see server\.env.example)
echo [1/3] Applying database migrations...
pushd server
call npm run migrate
set MIGRATE_ERR=%errorlevel%
popd
if not "%MIGRATE_ERR%"=="0" (
  echo ERROR: Database migration failed. Check the DB_* settings in server\.env
  pause
  exit /b 1
)
echo       Done.
echo.

:: 2. Start the API
echo [2/3] Starting API server on http://localhost:5000 ...
start "Altus Vera API" /min cmd /c "cd /d "%~dp0server" && npm run dev"
timeout /t 4 /nobreak >nul
echo       Done.
echo.

:: 3. Start the React dev server
echo [3/3] Starting React frontend on http://localhost:5173 ...
start "Altus Vera Web" /min cmd /c "cd /d "%~dp0web" && npm run dev"
timeout /t 4 /nobreak >nul
echo       Done.
echo.

echo  Opening http://localhost:5173 in your browser...
start "" "http://localhost:5173"
echo.
echo  ======================================================
echo    System is running.
echo    API  : http://localhost:5000/api/v1
echo    Web  : http://localhost:5173
echo  ======================================================
echo.
echo  To stop: close the "Altus Vera API" and "Altus Vera Web" windows.
echo.
pause
