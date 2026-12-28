$ErrorActionPreference = 'Stop'

$source = Split-Path -Parent $PSScriptRoot
$pluginsRoot = Join-Path $env:USERPROFILE '.gemini\config\plugins'
$target = Join-Path $pluginsRoot 'antigravity-theme-studio'

New-Item -ItemType Directory -Force -Path $pluginsRoot | Out-Null

if ((Test-Path $target) -and ((Resolve-Path $source).Path -ieq (Resolve-Path $target).Path)) {
  Write-Host "Already installed directly inside $target."
  exit 0
}

New-Item -ItemType Directory -Force -Path $target | Out-Null

function Sync-DirectoryInPlace($srcDir, $dstDir) {
  New-Item -ItemType Directory -Force -Path $dstDir | Out-Null
  $srcEntries = @{}
  Get-ChildItem -Force $srcDir | ForEach-Object {
    $srcEntries[$_.Name] = $true
    $dstChild = Join-Path $dstDir $_.Name
    if ($_.PSIsContainer) {
      Sync-DirectoryInPlace $_.FullName $dstChild
    } else {
      Copy-Item -Force $_.FullName $dstChild
    }
  }
  Get-ChildItem -Force $dstDir | Where-Object { -not $srcEntries.ContainsKey($_.Name) } | ForEach-Object {
    Remove-Item -Recurse -Force $_.FullName -ErrorAction SilentlyContinue
  }
}

$files = @('plugin.json', 'hooks.json', 'LICENSE', 'THIRD_PARTY_NOTICES.md', 'README.md', 'README.zh-CN.md')
foreach ($f in $files) {
  $sp = Join-Path $source $f
  if (Test-Path $sp) { Copy-Item -Force $sp (Join-Path $target $f) }
}

foreach ($dir in @('themes', 'assets', 'sidecars', 'skills', 'scripts')) {
  $sp = Join-Path $source $dir
  if (Test-Path $sp) { Sync-DirectoryInPlace $sp (Join-Path $target $dir) }
}

Write-Host "Installed Antigravity Theme Studio to: $target"
Write-Host "Tip: Type /theme-studio in chat or open '+' -> 'DIY 主题工坊' in the right side panel."
