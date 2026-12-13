if ($PSVersionTable.PSVersion -lt [version]'7.4') {
  throw 'Open PowerShell 7.4+ (pwsh). Install with winget install Microsoft.PowerShell and reopen Terminal.'
}
$ErrorActionPreference = 'Stop'
. "$PSScriptRoot/RigWorks.ps1"
Push-Location -LiteralPath (Join-Path $PSScriptRoot '..')
try {
  Show-RigBanner 'SETUP'
  Show-RigStage '01' 'Windows development tools'
  Assert-RigTools -Frontend
  Assert-RigEf -Restore

  Show-RigStage '02' 'Project dependencies'
  $null = Invoke-RigStep 'Restore .NET solution' @('restore','RigWorks.sln') 'Retry dotnet restore RigWorks.sln and check NuGet access.'
  $installed = Get-Item frontend/node_modules/.package-lock.json -ErrorAction SilentlyContinue
  $current = $installed -and (Test-Path frontend/node_modules/vite/bin/vite.js) -and
    $installed.LastWriteTimeUtc -ge (Get-Item frontend/package-lock.json).LastWriteTimeUtc -and
    $installed.LastWriteTimeUtc -ge (Get-Item frontend/package.json).LastWriteTimeUtc
  if ($current) {
    npm.cmd --prefix frontend ls --depth=0 --offline *> $null
    $current = $LASTEXITCODE -eq 0
  }
  if ($current) {
    Write-RigLine SKIP 'Frontend dependencies already installed.'
  } else {
    $null = Invoke-RigStep 'Install from package-lock.json' @('/d','/c','npm.cmd ci') 'Stop Vite and run npm.cmd ci in frontend to see diagnostics.' -Exe $env:ComSpec -Directory frontend
  }

  $alreadyConfigured = [bool]$current

  Show-RigStage '03' 'Local HTTPS'
  dotnet dev-certs https --check --trust *> $null
  if ($LASTEXITCODE) {
    $alreadyConfigured = $false
    Confirm-RigAction 'Trust the ASP.NET localhost certificate for this Windows user? Windows may ask for confirmation.'
    $null = Invoke-RigStep 'Trust localhost certificate' @('dev-certs','https','--trust') 'Run dotnet dev-certs https --trust and approve the Windows prompt.'
    dotnet dev-certs https --check --trust *> $null
    if ($LASTEXITCODE) { throw 'Trust check failed. Run dotnet dev-certs https --trust, then retry.' }
  } else {
    Write-RigLine SKIP 'ASP.NET certificate already trusted.'
  }
  if (Test-RigPem) {
    Write-RigLine SKIP 'Vite certificate and private key verified.'
  } else {
    $alreadyConfigured = $false
    if ((Test-Path frontend/.cert/localhost.pem) -or (Test-Path frontend/.cert/localhost.key)) {
      Confirm-RigAction 'Vite certificate files are incomplete, expired or untrusted. Replace this pair in frontend/.cert?'
    }
    $null = New-Item -ItemType Directory -Force frontend/.cert
    $export = @('dev-certs','https','--export-path','frontend/.cert/localhost.pem','--format','Pem','--no-password')
    $null = Invoke-RigStep 'Export Vite certificate' $export 'Check write access to frontend/.cert and the manual HTTPS instructions.'
    if (!(Test-RigPem)) { throw 'Vite certificate validation failed. Check the trusted localhost certificate and PEM pair.' }
  }

  Show-RigStage '04' 'Local SQL Server'
  $databaseCurrent = & "$PSScriptRoot/seed.ps1" -FromSetup
  if ($LASTEXITCODE) { throw 'Database preparation failed. Resolve the error above and retry Seed.bat.' }
  $message = if ($alreadyConfigured -and $databaseCurrent) { 'Setup is already up to date.' } else { 'Setup complete.' }
  Complete-RigTask $message
  Write-Host '  Dependencies, HTTPS, database and catalog ready.'
  Write-Host (Format-RigText Brand '  Next    Start.bat')
} catch {
  Write-RigLine FAIL $_.Exception.Message
  exit 1
} finally {
  Pop-Location
}
