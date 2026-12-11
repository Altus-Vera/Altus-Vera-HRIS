# Creates the local PostgreSQL database and a dedicated, least-privilege login for the HRIS server.
#   - database altusvera_hris, owned by the login hris_app (no superuser, no create-role, no create-db)
#   - a random 40-character password, written straight into server/.env (never printed)
#   - other logins cannot connect to the database
# Asks once for the PostgreSQL superuser (postgres) password. Safe to re-run: it only resets the password.

$ErrorActionPreference = 'Stop'
$psql = Get-ChildItem 'C:\Program Files\PostgreSQL\*\bin\psql.exe' | Sort-Object FullName -Descending | Select-Object -First 1
if (-not $psql) { throw 'psql.exe not found under C:\Program Files\PostgreSQL.' }

$envFile = Join-Path $PSScriptRoot '..\.env'
$chars = [char[]]'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'
$bytes = New-Object byte[] 40
[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
$password = -join ($bytes | ForEach-Object { $chars[$_ % $chars.Length] })

$sql = @"
DO `$`$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'hris_app') THEN
    CREATE ROLE hris_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
  END IF;
END `$`$;
ALTER ROLE hris_app WITH LOGIN PASSWORD '$password';
SELECT 'CREATE DATABASE altusvera_hris OWNER hris_app ENCODING ''UTF8'' TEMPLATE template0'
  WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'altusvera_hris')\gexec
REVOKE ALL ON DATABASE altusvera_hris FROM PUBLIC;
GRANT CONNECT, TEMPORARY ON DATABASE altusvera_hris TO hris_app;
\c altusvera_hris
REVOKE ALL ON SCHEMA public FROM PUBLIC;
ALTER SCHEMA public OWNER TO hris_app;
"@

Write-Host 'Enter the password of the PostgreSQL "postgres" superuser when asked.'
$sql | & $psql.FullName -U postgres -h localhost -d postgres -v ON_ERROR_STOP=1 -q
if ($LASTEXITCODE -ne 0) { throw 'psql failed; nothing was written to .env.' }

$lines = Get-Content $envFile | ForEach-Object { if ($_ -match '^DB_PASSWORD=') { "DB_PASSWORD=$password" } else { $_ } }
[System.IO.File]::WriteAllLines((Resolve-Path $envFile), [string[]]$lines, (New-Object System.Text.UTF8Encoding $false))
Write-Host 'Done: database altusvera_hris and login hris_app are ready; the password is saved in server/.env.'
