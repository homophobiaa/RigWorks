# Windows authentication only. Pin the validated target on the EF and API child processes.
function Get-RigConnection([switch]$Configure) {
  $key = 'ConnectionStrings:RigWorks'
  $value = $env:ConnectionStrings__RigWorks
  $source = 'environment'
  if (!$value) {
    $source = 'user secrets'
    $json = dotnet user-secrets list --project backend/RigWorks.Api --json 2>$null
    if ($LASTEXITCODE) { throw 'Cannot read API user secrets. Check the SDK and the API project.' }
    try { $value = ($json | Where-Object { $_ -notmatch '^//' } | ConvertFrom-Json).$key }
    catch { throw 'Cannot parse API user secrets. Check the existing secrets file before retrying.' }
  }

  $new = $null -eq $value
  if ($new) {
    if (!$Configure -or [Console]::IsInputRedirected -or $env:CI) {
      throw 'Missing ConnectionStrings:RigWorks. Run Setup.bat interactively or see README.md.'
    }
    Write-RigLine INFO 'Use a local SQL Server instance with Windows authentication.'
    $server = (Read-Host '  SQL instance [.\SQLEXPRESS]').Trim()
    if (!$server) { $server = '.\SQLEXPRESS' }
    $builder = [System.Data.SqlClient.SqlConnectionStringBuilder]::new(
      'Database=RigWorks;Integrated Security=True;Encrypt=True;TrustServerCertificate=True')
    $builder['Data Source'] = $server
  } else {
    try { $builder = [System.Data.SqlClient.SqlConnectionStringBuilder]::new($value) }
    catch { throw 'Cannot read the SQL settings. See the local Windows connection example in README.md.' }
  }

  $hostName, $instance = $builder.DataSource -split '\\', 2
  if ($hostName -notin @('.', '(local)', 'localhost', '127.0.0.1', $env:COMPUTERNAME) -or
      ($instance -and $instance -notmatch '^[\w$]+$') -or $builder.InitialCatalog -ne 'RigWorks' -or
      !$builder.IntegratedSecurity -or $builder.AttachDBFilename -or $builder.FailoverPartner -or
      $builder.UserID -or $builder.Password) {
    throw 'Expected a local RigWorks database with Windows authentication. Check the environment and API user secrets. Nothing was overwritten.'
  }
  $connection = $builder.ConnectionString
  $builder['Initial Catalog'] = 'master'
  $builder['Connect Timeout'] = 5
  $sql = [System.Data.SqlClient.SqlConnection]::new($builder.ConnectionString)
  try {
    $sql.Open()
    $version = $sql.ServerVersion
  } catch {
    throw 'SQL Server is unreachable. Install SQL Server Express or start the selected service, then check Windows login permissions and the instance name.'
  } finally { $sql.Dispose() }
  Write-RigLine OK "SQL Server $version   /   $($builder.DataSource)   /   RigWorks"
  if ($new) {
    Confirm-RigAction 'Save this connection in API user secrets and allow setup to migrate and import RigWorks?'
    @{ $key = $connection } | ConvertTo-Json -Compress | dotnet user-secrets set --project backend/RigWorks.Api 1>$null 2>$null
    if ($LASTEXITCODE) { throw 'Could not save API user secrets. See the manual setup in README.md.' }
    Write-RigLine OK 'Saved the local connection for this Windows user.'
  } else {
    Write-RigLine SKIP "Keeping existing connection from $source."
  }
  return $connection
}

function Get-RigStats($Connection) {
  $sql = [System.Data.SqlClient.SqlConnection]::new($Connection)
  try {
    $sql.Open()
    $query = $sql.CreateCommand()
    $query.CommandText = @"
SELECT COUNT(*), COUNT(DISTINCT Category), (SELECT COUNT(*) FROM Brands),
       (SELECT COUNT(*) FROM ProductImages), (SELECT COUNT(*) FROM __EFMigrationsHistory)
FROM Components
"@
    $reader = $query.ExecuteReader()
    $null = $reader.Read()
    return "$($reader[0]) products   /   $($reader[2]) brands   /   $($reader[1]) categories   /   $($reader[3]) images   /   $($reader[4]) migrations"
  } catch { throw 'Cannot read catalog statistics. Check SQL permissions and the applied migrations.' }
  finally { $sql.Dispose() }
}
