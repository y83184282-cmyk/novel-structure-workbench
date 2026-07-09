param(
  [int]$Port = 3000,
  [string]$Path = "/outlines?split=1"
)

$ErrorActionPreference = "Stop"
$projectRoot = Split-Path -Parent $PSScriptRoot
$baseUrl = "http://localhost:{0}" -f $Port
$url = "{0}{1}" -f $baseUrl, $Path

function Test-WorkbenchServer {
  param([int]$ServerPort)

  $healthUrl = "http://localhost:{0}" -f $ServerPort

  try {
    Invoke-WebRequest -UseBasicParsing -Uri $healthUrl -TimeoutSec 2 | Out-Null
    return $true
  } catch {
    return $false
  }
}

Set-Location $projectRoot

if (Test-WorkbenchServer -ServerPort $Port) {
  Write-Host "Novel Structure Workbench is already running."
  Write-Host "Opening: $url"
  Start-Process $url
  return
}

Write-Host "Starting Novel Structure Workbench..."
Write-Host "Project: $projectRoot"
Write-Host "URL: $url"
Write-Host "Keep this window open. Closing it will stop the website."
Write-Host ""

$env:NEXT_TELEMETRY_DISABLED = "1"

Start-Job -ScriptBlock {
  param([int]$ServerPort, [string]$TargetUrl)

  $healthUrl = "http://localhost:{0}" -f $ServerPort

  for ($i = 0; $i -lt 90; $i++) {
    try {
      Invoke-WebRequest -UseBasicParsing -Uri $healthUrl -TimeoutSec 2 | Out-Null
      Start-Process $TargetUrl
      break
    } catch {
      Start-Sleep -Seconds 1
    }
  }
} -ArgumentList $Port, $url | Out-Null

npm.cmd run dev
