# Shared console and process helpers. Keep redirected output plain and line-oriented.
$rigClock = [Diagnostics.Stopwatch]::StartNew()
$rigTTY = $Host.UI.SupportsVirtualTerminal -and ![Console]::IsOutputRedirected -and
  !$env:NO_COLOR -and $env:TERM -ne 'dumb' -and !$env:CI
$rigColors = @{
  Brand = '38;2;163;230;53'; Text = '38;2;244;244;245'; Muted = '38;2;201;205;213'
  Badge = '48;2;163;230;53;38;2;11;13;18'; Panel = '48;2;31;35;44;38;2;244;244;245'
  OK = '38;2;52;211;153'; WARN = '38;2;251;146;60'; FAIL = '38;2;248;113;113'
  SKIP = '38;2;139;145;157'; INFO = '38;2;96;165;250'
}

function Format-RigText($Color, $Text) {
  if ($rigTTY) { return "`e[$($rigColors[$Color])m$Text`e[0m" }
  return $Text
}

function Show-RigBanner($Task) {
  Write-Host
  $wordmark = (Format-RigText Text 'RIG') + (Format-RigText Brand 'WORKS')
  Write-Host ((Format-RigText Brand '     ///') + "  $wordmark   " + (Format-RigText Panel "  $Task  "))
  Write-Host ((Format-RigText Brand '    /// ') + (Format-RigText Muted '  Build a rig that works.'))
  Write-Host (Format-RigText Brand '   ///')
}

function Show-RigStage($Number, $Title) {
  Write-Host ("`n  " + (Format-RigText Badge " $Number ") + '  ' + (Format-RigText Text $Title))
}

function Write-RigLine($State, $Message) {
  Write-Host ("  " + (Format-RigText $State ('[{0,-4}]' -f $State)) + "  $Message")
}

function Complete-RigTask($Title) {
  Write-Host ("`n  " + (Format-RigText Badge ' /// ') + "  $Title  " +
    (Format-RigText Muted ('{0:n1}s' -f $rigClock.Elapsed.TotalSeconds)))
}

function Show-RigActivity($Label, [switch]$Clear) {
  if (!$rigTTY) { return }
  $line = "`r`e[2K"
  if (!$Clear) {
    $frame = '|/-\'[[int]($rigClock.ElapsedMilliseconds / 120) % 4]
    $line += '    ' + (Format-RigText Brand $frame) + "     $Label"
  }
  Write-Host $line -NoNewline
}

function Confirm-RigAction($Question) {
  if ([Console]::IsInputRedirected -or $env:CI -or
      (Read-Host "  $Question [y/N]") -notmatch '^(y|yes)$') {
    throw 'No change made for this step. Run Setup.bat interactively or follow the manual steps in README.md.'
  }
}

function Assert-RigTools([switch]$Frontend) {
  if (!(Get-Command dotnet.exe -ErrorAction SilentlyContinue)) {
    throw 'Install the .NET 10 SDK from https://dotnet.microsoft.com/download/dotnet/10.0 and reopen Terminal.'
  }
  $sdk = dotnet --version 2>$null
  if ($LASTEXITCODE -or $sdk -notmatch '^10\.0\.') {
    throw 'Install the .NET 10 SDK matching global.json. Check dotnet --list-sdks.'
  }
  Write-RigLine OK ".NET SDK $sdk   /   PowerShell $($PSVersionTable.PSVersion)"
  if (!$Frontend) { return }
  if (!(Get-Command node.exe -ErrorAction SilentlyContinue) -or !(Get-Command npm.cmd -ErrorAction SilentlyContinue)) {
    throw 'Install Node.js LTS with npm from https://nodejs.org and reopen Terminal.'
  }
  $node = node.exe -p process.versions.node
  if ($LASTEXITCODE -or !(([version]$node -ge [version]'22.12.0' -and [version]$node -lt [version]'23.0.0') -or
      [version]$node -ge [version]'24.0.0')) { throw "Node $node is unsupported. Install Node 22.12+ on 22.x or 24+." }
  $npm = npm.cmd --version 2>$null
  if ($LASTEXITCODE -or $npm -notmatch '^\d+\.') { throw 'Repair npm using the Node.js LTS installer.' }
  Write-RigLine OK "Node $node   /   npm $npm"
}

# Use argument lists so repository paths containing spaces work. Keep SQL settings out of command lines.
function New-RigProcess($Exe, $Arguments, $Directory = '.', $Connection = $null) {
  $info = [Diagnostics.ProcessStartInfo]::new($Exe)
  $info.WorkingDirectory = (Resolve-Path -LiteralPath $Directory).Path
  $info.UseShellExecute = $false
  $info.WindowStyle = 'Hidden'
  $info.RedirectStandardOutput = $info.RedirectStandardError = $info.RedirectStandardInput = $true
  foreach ($argument in $Arguments) { $info.ArgumentList.Add($argument) }
  if ($Connection) {
    $info.Environment['ConnectionStrings__RigWorks'] = $Connection
    $info.Environment['DOTNET_ENVIRONMENT'] = 'Development'
  }
  return [Diagnostics.Process]::Start($info)
}

function Invoke-RigStep($Label, $Arguments, $Hint, $Connection = $null, $Exe = 'dotnet.exe', $Directory = '.') {
  if (!$rigTTY) { Write-RigLine INFO $Label }
  $watch = [Diagnostics.Stopwatch]::StartNew()
  $process = New-RigProcess $Exe $Arguments $Directory $Connection
  try {
    $stdout = $process.StandardOutput.ReadToEndAsync()
    $stderr = $process.StandardError.ReadToEndAsync()
    $process.StandardInput.Close()
    while (!$process.WaitForExit(100)) { Show-RigActivity $Label }
    $output = $stdout.GetAwaiter().GetResult() + $stderr.GetAwaiter().GetResult()
    if ($process.ExitCode) { throw "$Label failed (exit $($process.ExitCode)). $Hint" }
  } finally {
    Show-RigActivity -Clear
    if (!$process.HasExited) { $process.Kill($true) }
    $process.Dispose()
  }
  Write-RigLine OK ('{0,-30} {1,5:n1}s' -f $Label, $watch.Elapsed.TotalSeconds)
  return $output
}

function Assert-RigEf([switch]$Restore) {
  $expected = (Get-Content dotnet-tools.json -Raw | ConvertFrom-Json).tools.'dotnet-ef'.version
  $installed = dotnet tool run dotnet-ef -- --version 2>$null
  if ($LASTEXITCODE -or $installed -notcontains $expected) {
    if (!$Restore) { throw "Local EF Core $expected is missing. Run dotnet tool restore or Setup.bat." }
    $null = Invoke-RigStep 'Restore local .NET tools' @('tool','restore') 'Retry dotnet tool restore and check NuGet access.'
    $installed = dotnet tool run dotnet-ef -- --version 2>$null
    if ($LASTEXITCODE -or $installed -notcontains $expected) { throw "Check dotnet-tools.json and restore EF Core $expected." }
  }
  Write-RigLine OK "EF Core CLI $expected   /   repository manifest"
}

function Test-RigPem {
  $cert = $null
  try {
    $cert = [Security.Cryptography.X509Certificates.X509Certificate2]::CreateFromPemFile(
      "$PWD/frontend/.cert/localhost.pem", "$PWD/frontend/.cert/localhost.key")
    return $cert.HasPrivateKey -and $cert.MatchesHostname('localhost') -and $cert.Verify()
  } catch { return $false }
  finally { if ($cert) { $cert.Dispose() } }
}
