param([switch]$NoBrowser)

if ($PSVersionTable.PSVersion -lt [version]'7.4') {
  throw 'Open PowerShell 7.4+ (pwsh). Install with winget install Microsoft.PowerShell and reopen Terminal.'
}
$ErrorActionPreference = 'Stop'
. "$PSScriptRoot/RigWorks.ps1"
Push-Location -LiteralPath (Join-Path $PSScriptRoot '..')

$api = 'https://localhost:7443'
$web = 'https://localhost:5173'
$services = @{}
$streams = @()
$client = $null

function Assert-RigRunning {
  foreach ($name in $services.Keys) {
    if ($services[$name].HasExited) {
      throw "$name exited (code $($services[$name].ExitCode)). Check artifacts/logs/$name.log and $name.err.log."
    }
  }
}

function Get-RigResponse($Label, $Url) {
  $timer = [Diagnostics.Stopwatch]::StartNew()
  if (!$rigTTY) { Write-RigLine INFO $Label }
  try {
    while ($timer.Elapsed.TotalSeconds -lt 90) {
      Assert-RigRunning
      $request = $client.GetStringAsync($Url)
      while (!$request.IsCompleted) {
        Assert-RigRunning
        Show-RigActivity $Label
        Start-Sleep -Milliseconds 100
      }
      try { return $request.GetAwaiter().GetResult() }
      catch [System.Net.Http.HttpRequestException] {
        $reason = $_.Exception.GetBaseException()
        if ($reason -isnot [Net.Sockets.SocketException]) {
          throw "$Label failed. Check HTTPS trust, migrations and artifacts/logs."
        }
        # The listener is still starting.
        Show-RigActivity $Label
        Start-Sleep -Milliseconds 150
      }
    }
    throw "$Label timed out. Check artifacts/logs and run Setup.bat if the checkout is new."
  } finally { Show-RigActivity -Clear }
}

try {
  . "$PSScriptRoot/RigWorks.Database.ps1"
  Show-RigBanner 'DEVELOPMENT'
  Show-RigStage '01' 'Preflight'
  $ports = [Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners().Port
  $busy = @(7443, 5173 | Where-Object { $_ -in $ports })
  $handler = [Net.Http.HttpClientHandler]::new()
  $handler.UseProxy = $false
  $handler.AllowAutoRedirect = $false
  $client = [Net.Http.HttpClient]::new($handler)
  $client.Timeout = [TimeSpan]::FromSeconds(3)
  if ($busy.Count -eq 2) {
    try {
      $page = $client.GetStringAsync("$web/").GetAwaiter().GetResult()
      $direct = $client.GetStringAsync("$api/api/components/categories").GetAwaiter().GetResult() | ConvertFrom-Json
      $proxied = $client.GetStringAsync("$web/api/components/categories").GetAwaiter().GetResult() | ConvertFrom-Json
      $expected = 'Cpu,Gpu,Motherboard,Memory,Storage,PowerSupply,Case,CpuCooler,CaseFan'
      if ($page -match '<title>RigWorks</title>' -and $page -match '/src/main.tsx' -and
          ($direct -join ',') -ceq $expected -and ($proxied -join ',') -ceq $expected) {
        Complete-RigTask 'RigWorks is already running.'
        Write-Host "  Frontend    $web"
        Write-Host "  API         $api"
        return
      }
    } catch {
      # A listener failed the RigWorks probes. Report the occupied ports below.
    }
  }
  if ($busy) {
    throw "Port(s) $($busy -join ', ') already in use. Inspect Get-NetTCPConnection -State Listen -LocalPort $($busy -join ',') and stop the conflicting server first."
  }
  # HttpClient settings cannot be changed after its first request. The occupied-port branch always returns or throws.
  $client.Timeout = [TimeSpan]::FromSeconds(15)
  Assert-RigTools -Frontend
  if (!(Test-Path frontend/node_modules/vite/bin/vite.js) -or
      !(Test-Path backend/RigWorks.Api/obj/project.assets.json) -or !(Test-RigPem)) {
    throw 'Dependencies or trusted Vite certificate missing. Run Setup.bat.'
  }
  $connection = Get-RigConnection
  $null = New-Item -ItemType Directory -Force artifacts/logs

  Show-RigStage '02' 'Launch services'
  # Share the foreground console for Ctrl+C. Redirect the streams independently to avoid pipe deadlocks.
  foreach ($name in 'api','web') {
    if ($name -eq 'api') {
      $arguments = @('run','--project','backend/RigWorks.Api','--no-restore','--launch-profile','https')
      $services[$name] = New-RigProcess 'dotnet.exe' $arguments -Connection $connection
    } else {
      # Same local entry point as npm run dev, without an extra npm/cmd process tree.
      $services[$name] = New-RigProcess 'node.exe' @('node_modules/vite/bin/vite.js') 'frontend'
    }
    $child = $services[$name]
    foreach ($suffix in '','err.') {
      $source = if ($suffix) { $child.StandardError } else { $child.StandardOutput }
      $file = [IO.FileStream]::new("$PWD/artifacts/logs/$name.$($suffix)log", 'Create', 'Write', 'ReadWrite', 1)
      $streams += @{ File = $file; Copy = $source.BaseStream.CopyToAsync($file) }
    }
    Write-RigLine INFO "$name   /   artifacts/logs/$name.log   +   $name.err.log"
  }

  Show-RigStage '03' 'HTTPS and SQL readiness'
  $health = Get-RigResponse 'Waiting for ASP.NET' "$api/api/health" | ConvertFrom-Json
  if ($health.status -ne 'Running') { throw 'Unexpected API health response. Check artifacts/logs/api.log.' }
  Write-RigLine OK 'API health check passed.'
  if ((Get-RigResponse 'Waiting for Vite' "$web/") -notmatch '/src/main.tsx') {
    throw 'Unexpected frontend response. Check artifacts/logs/web.log.'
  }
  Write-RigLine OK 'Frontend entry point served.'
  try {
    $catalog = Get-RigResponse 'Checking catalog through Vite' "$web/api/components?pageSize=1" | ConvertFrom-Json
    $brands = Get-RigResponse 'Reading brands' "$web/api/components/brands" | ConvertFrom-Json -NoEnumerate
    if ($null -eq $catalog.totalCount -or $brands -isnot [array]) { throw 'Unexpected catalog response.' }
  } catch {
    throw 'Catalog unavailable through Vite. Check SQL Server, run Seed.bat and inspect artifacts/logs/api.log.'
  }
  Assert-RigRunning
  Write-RigLine OK "Proxy and SQL connected   /   $($catalog.totalCount) products   /   $($brands.Count) brands"
  if (!$catalog.totalCount) { Write-RigLine WARN 'Catalog empty. Run Seed.bat to import the hardware.' }

  Complete-RigTask 'Everything is running. The rig works.'
  Write-Host ("`n  Frontend    " + (Format-RigText Brand $web))
  Write-Host "  API         $api"
  Write-Host (Format-RigText Muted '  Logs        artifacts/logs/       Ctrl+C to stop both services')
  if (!$NoBrowser) {
    try { Start-Process $web }
    catch { Write-RigLine WARN "Open $web in your browser." }
  }
  while ($true) {
    Start-Sleep -Milliseconds 500
    Assert-RigRunning
  }
} catch {
  Write-RigLine FAIL $_.Exception.Message
  exit 1
} finally {
  if ($client) { $client.Dispose() }
  # Ctrl+C also reaches the console children. Give them time to shut down before the fallback.
  foreach ($child in $services.Values) {
    if (!$child.HasExited) { $child.StandardInput.Close() }
  }
  foreach ($child in $services.Values) {
    if (!$child.WaitForExit(2500)) {
      $child.Kill($true)
      $null = $child.WaitForExit(3000)
    }
    $child.Dispose()
  }
  foreach ($stream in $streams) {
    try { $null = $stream.Copy.Wait(1000) } finally { $stream.File.Dispose() }
  }
  if ($services.Count) { Write-RigLine INFO 'Development session stopped.' }
  Pop-Location
}
