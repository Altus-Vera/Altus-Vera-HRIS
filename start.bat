@echo off
title Altus Vera HRIS — Startup

echo.
echo  ======================================================
echo    ALTUS VERA HRIS  ^|  Learn . Innovate . Transform
echo  ======================================================
echo.

:: ── 1. Apply EF Core migrations ────────────────────────
echo [1/3] Applying database migrations...
cd /d "%~dp0"
dotnet ef database update --project src\AltuVera.HRIS.Infrastructure --startup-project src\AltuVera.HRIS.API
if errorlevel 1 (
  echo ERROR: Database migration failed. Check your connection string in appsettings.json
  pause
  exit /b 1
)
echo       Done.
echo.

:: ── 2. Start API in background ──────────────────────────
echo [2/3] Starting API server on http://localhost:5000 ...
start "Altus Vera API" /min cmd /c "cd /d "%~dp0src\AltuVera.HRIS.API" && dotnet run --urls http://localhost:5000"
timeout /t 3 /nobreak >nul
echo       Done.
echo.

:: ── 3. Start React dev server ───────────────────────────
echo [3/3] Starting React frontend on http://localhost:5173 ...
start "Altus Vera Web" /min cmd /c "cd /d "%~dp0web" && npm run dev"
timeout /t 4 /nobreak >nul
echo       Done.
echo.

:: ── Open browser ────────────────────────────────────────
echo  Opening http://localhost:5173 in your browser...
start "" "http://localhost:5173"
echo.
echo  ======================================================
echo    System is running.
echo    API  : http://localhost:5000/api/v1
echo    Web  : http://localhost:5173
echo    Login: use the credentials you created in the DB
echo  ======================================================
echo.
echo  Close this window to keep servers running in background.
echo  To stop: close the "Altus Vera API" and "Altus Vera Web" windows.
echo.
pause
