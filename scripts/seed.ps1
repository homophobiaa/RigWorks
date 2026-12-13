param([switch]$FromSetup)

if ($PSVersionTable.PSVersion -lt [version]'7.4') {
  throw 'Open PowerShell 7.4+ (pwsh). Install with winget install Microsoft.PowerShell and reopen Terminal.'
}
$ErrorActionPreference = 'Stop'
. "$PSScriptRoot/RigWorks.ps1"
Push-Location -LiteralPath (Join-Path $PSScriptRoot '..')
try {
  . "$PSScriptRoot/RigWorks.Database.ps1"
  if (!$FromSetup) {
    Show-RigBanner 'DATABASE'
    Show-RigStage '01' 'Local target'
    Assert-RigTools
    Assert-RigEf
  }
  $connection = Get-RigConnection -Configure:$FromSetup

  Show-RigStage $(if ($FromSetup) { '05' } else { '02' }) 'Catalog files'
  $manifest = Get-Content catalog/products.json -Raw | ConvertFrom-Json
  if (!$manifest.Count) { throw 'Empty catalog. Check catalog/products.json in this checkout.' }
  $images = 0
  foreach ($part in $manifest) {
    if (!$part.image) { continue }
    $path = $part.image.path
    if ($path -cnotmatch '^/api/catalog-images/[a-f0-9]{64}\.webp$' -or
        !(Test-Path -LiteralPath "backend/RigWorks.Api/wwwroot$path" -PathType Leaf)) {
      throw "Invalid or missing image $path. Restore the tracked assets before importing. See catalog/README.md."
    }
    $images++
  }
  Write-RigLine OK "$($manifest.Count) listings   /   $images local WebPs"

  Show-RigStage $(if ($FromSetup) { '06' } else { '03' }) 'Migrations and hardware import'
  $api = 'backend/RigWorks.Api'
  $null = Invoke-RigStep 'Build API' @('build',$api,'-c','Release','--no-restore') 'Run dotnet build backend/RigWorks.Api -c Release to see diagnostics.'
  $ef = @('tool','run','dotnet-ef','--','database','update','--project','backend/RigWorks.Infrastructure',
    '--startup-project',$api,'--configuration','Release','--no-build')
  $migration = Invoke-RigStep 'Apply pending migrations' $ef 'Check SQL create/alter permissions and run the manual EF command in README.md.' $connection
  $import = @('run','--project',$api,'-c','Release','--no-build','--launch-profile','https','--','--import-catalog','--remove-samples')
  $result = Invoke-RigStep 'Verify hashes and import' $import 'Check catalog/README.md and run the manual import for details. Migrations may already be applied.' $connection

  $upToDate = $false
  if ($result -match 'Added = (\d+), Updated = (\d+), Unchanged = (\d+), Protected = (\d+), RemovedSamples = (\d+)') {
    $upToDate = $migration -like '*database is already up to date*' -and
      [int]$Matches[1] -eq 0 -and [int]$Matches[2] -eq 0 -and [int]$Matches[5] -eq 0
    Write-RigLine OK "Added $($Matches[1])   Updated $($Matches[2])   Unchanged $($Matches[3])"
    Write-RigLine INFO "Protected edits $($Matches[4])   Removed samples $($Matches[5])"
  } else {
    Write-RigLine WARN 'Importer exited successfully without recognizable change counts.'
  }
  Write-RigLine OK (Get-RigStats $connection)
  if ($upToDate) { Write-RigLine SKIP 'Database and catalog already up to date.' }
  if ($FromSetup) { Write-Output $upToDate }
  else { Complete-RigTask 'Database ready.' }
  exit 0
} catch {
  Write-RigLine FAIL $_.Exception.Message
  exit 1
} finally {
  Pop-Location
}
