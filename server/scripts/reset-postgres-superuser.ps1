# Recovers a forgotten PostgreSQL "postgres" password on this PC, then sets up the HRIS database.
# Run in PowerShell **as Administrator**.
#
#  1. Backs up pg_hba.conf and, for a few seconds, lets only this PC (127.0.0.1 / ::1) sign in without a password.
#  2. Sets a new random 32-character password for "postgres" and shows it ONCE: save it in your password manager.
#  3. Puts pg_hba.conf back exactly as it was (password sign-in) and restarts PostgreSQL, even if a step failed.
#  4. Runs setup-local-postgres.ps1 to create the altusvera_hris database and its hris_app login.
# The LMS and ICU databases and logins are not changed.

$ErrorActionPreference = 'Stop'
$principal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) { throw 'Run this in PowerShell opened as Administrator.' }

$service = Get-Service 'postgresql-x64-*' | Select-Object -First 1
$root = Get-ChildItem 'C:\Program Files\PostgreSQL\*' -Directory | Sort-Object Name -Descending | Select-Object -First 1
$hba = Join-Path $root.FullName 'data\pg_hba.conf'
$psql = Join-Path $root.FullName 'bin\psql.exe'
if (-not $service -or -not (Test-Path $hba)) { throw 'PostgreSQL service or pg_hba.conf not found.' }

$backup = "$hba.bak-$(Get-Date -Format yyyyMMddHHmmss)"
Copy-Item $hba $backup

$chars = [char[]]'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'
$bytes = New-Object byte[] 32
[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
$newPassword = -join ($bytes | ForEach-Object { $chars[$_ % $chars.Length] })

try {
  # Temporary: trust only local TCP connections from this machine.
  $trust = "host all postgres 127.0.0.1/32 trust`r`nhost all postgres ::1/128 trust`r`n"
  Set-Content -Path $hba -Value ($trust + (Get-Content $backup -Raw)) -Encoding ascii -NoNewline
  Restart-Service $service.Name
  Start-Sleep -Seconds 3
  "ALTER ROLE postgres WITH PASSWORD '$newPassword';" | & $psql -U postgres -h 127.0.0.1 -d postgres -v ON_ERROR_STOP=1 -q
  if ($LASTEXITCODE -ne 0) { throw 'Could not set the new password.' }
}
finally {
  Copy-Item $backup $hba -Force
  Restart-Service $service.Name
  Start-Sleep -Seconds 3
}

Write-Host ''
Write-Host '=== New password for the PostgreSQL "postgres" superuser (shown once; save it in a password manager) ===' -ForegroundColor Yellow
Write-Host $newPassword -ForegroundColor Yellow
Write-Host "pg_hba.conf is back to password sign-in (backup: $backup)."
Write-Host ''

$env:PGPASSWORD = $newPassword
try { & (Join-Path $PSScriptRoot 'setup-local-postgres.ps1') } finally { Remove-Item Env:PGPASSWORD }
