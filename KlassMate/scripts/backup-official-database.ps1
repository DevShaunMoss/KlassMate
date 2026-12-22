param(
  [Parameter(Mandatory=$true)][string]$PostgresBin,
  [string]$RootCertificate = 'system'
)
$ErrorActionPreference = 'Stop'
# Run interactively. The password is never passed as a command argument or saved.
$backupRoot = Join-Path $env:USERPROFILE ('.klassmate-backups\' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
New-Item -ItemType Directory -Path $backupRoot | Out-Null
& icacls $backupRoot /inheritance:r /grant:r "${env:USERNAME}:(OI)(CI)F" | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Could not restrict backup directory access' }
foreach ($tool in 'pg_dump.exe','pg_dumpall.exe','pg_restore.exe','psql.exe') {
  if (!(Test-Path (Join-Path $PostgresBin $tool))) { throw "Missing PostgreSQL tool: $tool" }
}
$password = Read-Host 'Official KlassMate database password (secure input; never paste into chat)' -AsSecureString
$pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($password)
$names = 'PGHOST','PGPORT','PGUSER','PGDATABASE','PGPASSWORD','PGSSLMODE','PGSSLROOTCERT','PGCONNECT_TIMEOUT'
$previous = @{}
foreach ($name in $names) { $previous[$name] = [Environment]::GetEnvironmentVariable($name,'Process') }
try {
  $env:PGHOST = 'aws-0-eu-west-3.pooler.supabase.com'
  $env:PGPORT = '5432'
  $env:PGUSER = 'postgres.uccycvuumjhfrxfnvyzo'
  $env:PGDATABASE = 'postgres'
  $env:PGPASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
  $env:PGSSLMODE = 'verify-full'
  $env:PGSSLROOTCERT = $RootCertificate
  $env:PGCONNECT_TIMEOUT = '20'
  & (Join-Path $PostgresBin 'psql.exe') -X -v ON_ERROR_STOP=1 -Atc 'select current_database()' > (Join-Path $backupRoot 'connection.log') 2>&1
  if ($LASTEXITCODE -ne 0) { throw 'Connection verification failed; inspect the protected connection.log' }
  & (Join-Path $PostgresBin 'pg_dump.exe') --format=custom --file=(Join-Path $backupRoot 'klassmate-full.dump') 2> (Join-Path $backupRoot 'dump.log')
  if ($LASTEXITCODE -ne 0) { throw 'Full backup failed; inspect the protected dump.log' }
  & (Join-Path $PostgresBin 'pg_dumpall.exe') --roles-only --no-role-passwords --file=(Join-Path $backupRoot 'roles.sql') 2> (Join-Path $backupRoot 'roles.log')
  if ($LASTEXITCODE -ne 0) { throw 'Role backup failed; inspect the protected roles.log' }
  & (Join-Path $PostgresBin 'pg_restore.exe') --list (Join-Path $backupRoot 'klassmate-full.dump') > (Join-Path $backupRoot 'archive.list')
  if ($LASTEXITCODE -ne 0) { throw 'Archive listing failed' }
  Get-FileHash (Join-Path $backupRoot 'klassmate-full.dump') -Algorithm SHA256 | ConvertTo-Json | Set-Content (Join-Path $backupRoot 'sha256.json')
  Write-Output "Backup and archive listing saved in $backupRoot. A successful restore rehearsal is still required."
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
  foreach ($name in $names) { [Environment]::SetEnvironmentVariable($name,$previous[$name],'Process') }
}
