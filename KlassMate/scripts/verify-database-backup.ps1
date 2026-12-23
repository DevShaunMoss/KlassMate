param(
  [Parameter(Mandatory=$true)][string]$PostgresBin,
  [Parameter(Mandatory=$true)][string]$BackupDirectory
)
$ErrorActionPreference='Stop'
$archive=Join-Path $BackupDirectory 'klassmate-full.dump'
$saved=Get-Content (Join-Path $BackupDirectory 'sha256.json') -Raw | ConvertFrom-Json
$actual=Get-FileHash $archive -Algorithm SHA256
if($saved.Algorithm -ne 'SHA256' -or $actual.Hash -ne $saved.Hash){throw 'Backup checksum mismatch'}
foreach($log in 'dump.log','roles.log'){
  if((Get-Item (Join-Path $BackupDirectory $log)).Length -ne 0){throw "Review nonempty protected $log before proceeding"}
}
$roles=Get-Content (Join-Path $BackupDirectory 'roles.sql') -Raw
if($roles -match '(?im)^ALTER ROLE .*\bPASSWORD\b'){throw 'Role backup unexpectedly contains role passwords'}
foreach($role in 'anon','authenticated','authenticator','postgres','service_role','supabase_admin','supabase_auth_admin'){
  if($roles -notmatch "(?m)^CREATE ROLE $role;"){throw "Required role missing: $role"}
}
$list=(& (Join-Path $PostgresBin 'pg_restore.exe') --list $archive) -join "`n"
if($LASTEXITCODE -ne 0){throw 'Archive catalogue unreadable'}
foreach($entry in 'auth users','auth identities','public learner_profiles','public lessons','public questions',
  'public quiz_attempts','public quiz_attempt_questions','public quiz_answers','public lesson_progress',
  'private question_answer_keys','supabase_migrations schema_migrations','vault secrets'){
  if($list -notmatch ('TABLE DATA '+[regex]::Escape($entry)+' ')){throw "Required archived table data missing: $entry"}
}
& (Join-Path $PostgresBin 'pg_restore.exe') -f NUL $archive
if($LASTEXITCODE -ne 0){throw 'Archive schema/data decompression failed'}
Write-Output ('Backup checksum, complete archive streams, required tables and password-free role definitions verified. SHA256: '+$actual.Hash)
Write-Output 'An error-free local restore and row/schema comparison are still required.'
