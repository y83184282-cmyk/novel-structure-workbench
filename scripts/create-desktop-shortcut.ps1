$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
$starterScript = Join-Path $PSScriptRoot "start-workbench.ps1"
$desktop = [Environment]::GetFolderPath("Desktop")
$shortcutName = (-join @(
  [char]0x5C0F,
  [char]0x8BF4,
  [char]0x7ED3,
  [char]0x6784,
  [char]0x5DE5,
  [char]0x4F5C,
  [char]0x53F0
)) + ".lnk"
$shortcutPath = Join-Path $desktop $shortcutName
$powershellPath = Join-Path $env:SystemRoot "System32\WindowsPowerShell\v1.0\powershell.exe"

$shell = New-Object -ComObject WScript.Shell
$shortcut = $shell.CreateShortcut($shortcutPath)
$shortcut.TargetPath = $powershellPath
$shortcut.Arguments = "-NoExit -ExecutionPolicy Bypass -File `"$starterScript`""
$shortcut.WorkingDirectory = $projectRoot
$shortcut.Description = "Start Novel Structure Workbench"
$shortcut.IconLocation = (Join-Path $env:SystemRoot "System32\imageres.dll") + ",109"
$shortcut.Save()

Write-Host "Created desktop shortcut: $shortcutPath"
