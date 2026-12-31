param([switch]$Initialize)
$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath (Join-Path $PSScriptRoot '..')
try {
  $directory = Join-Path $env:LOCALAPPDATA 'CetePluginPublisher'
  $key = Join-Path $directory 'ed25519.dpapi'
  $scope = [System.Security.Cryptography.DataProtectionScope]::CurrentUser
  if ($Initialize) {
    if (Test-Path -LiteralPath $key) { throw 'Signing key already exists' }
    [void][IO.Directory]::CreateDirectory($directory)
    $encoded = node scripts/channel.mjs init
    if ($LASTEXITCODE) { throw 'Key creation failed' }
    $sealed = [System.Security.Cryptography.ProtectedData]::Protect([Convert]::FromBase64String($encoded), $null, $scope)
    [IO.File]::WriteAllBytes($key, $sealed)
  }
  pnpm run build
  if ($LASTEXITCODE) { throw 'Build failed' }
  $bytes = [System.Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes($key), $null, $scope)
  try {
    [Convert]::ToBase64String($bytes) | node scripts/channel.mjs sign
    if ($LASTEXITCODE) { throw 'Signing failed' }
  } finally { [Array]::Clear($bytes, 0, $bytes.Length) }
  node scripts/channel.mjs check
  if ($LASTEXITCODE) { throw 'Invalid channel' }
} finally { Pop-Location }
