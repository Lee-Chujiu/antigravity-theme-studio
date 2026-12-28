# Creates a Windows Desktop shortcut for launching the Hand-Inked Floating Desk Fox
$ErrorActionPreference = 'Stop'
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$vbs = Join-Path $scriptDir 'launch-float-fox.vbs'
$desktop = [Environment]::GetFolderPath('Desktop')
$lnkPath = Join-Path $desktop '小墨狐悬浮窗.lnk'

$ws = New-Object -ComObject WScript.Shell
$sc = $ws.CreateShortcut($lnkPath)
$sc.TargetPath = (Get-Command wscript.exe).Source
$sc.Arguments = "//nologo `"$vbs`""
$sc.WorkingDirectory = (Split-Path -Parent $scriptDir)
$sc.Description = 'Antigravity Theme Studio · 桌面悬浮小墨狐与 4K 迷你主题工坊'
$sc.IconLocation = "$env:SystemRoot\System32\shell32.dll,221"
$sc.Save()

Write-Output "Created Desktop shortcut: $lnkPath"
