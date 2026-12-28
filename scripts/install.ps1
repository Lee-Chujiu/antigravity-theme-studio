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

# Replace top-level files and non-locked directories cleanly
$replaceItems = @('plugin.json', 'LICENSE', 'THIRD_PARTY_NOTICES.md', 'README.md', 'README.zh-CN.md', 'themes', 'assets', 'scripts')
foreach ($item in $replaceItems) {
  $srcPath = Join-Path $source $item
  $dstPath = Join-Path $target $item
  if (Test-Path $srcPath) {
    if (Test-Path $dstPath) { Remove-Item -Recurse -Force $dstPath }
    Copy-Item -Recurse -Force $srcPath $dstPath
  }
}

# Sync sidecars in-place so an active Windows sidecar CWD lock never breaks upgrades
$srcSidecars = Join-Path $source 'sidecars'
$dstSidecars = Join-Path $target 'sidecars'
if (Test-Path $srcSidecars) {
  Get-ChildItem -Directory $srcSidecars | ForEach-Object {
    $srcDir = $_.FullName
    $dstDir = Join-Path $dstSidecars $_.Name
    New-Item -ItemType Directory -Force -Path $dstDir | Out-Null
    $srcNames = @{}
    Get-ChildItem -File $srcDir | ForEach-Object {
      $srcNames[$_.Name] = $true
      Copy-Item -Force $_.FullName (Join-Path $dstDir $_.Name)
    }
    # Remove obsolete files that are no longer in source (e.g. astro.mjs)
    Get-ChildItem -File $dstDir | Where-Object { -not $srcNames.ContainsKey($_.Name) } | ForEach-Object {
      Remove-Item -Force $_.FullName -ErrorAction SilentlyContinue
    }
  }
}

Write-Host "Installed Antigravity Theme Studio to: $target"
Write-Host "Open Antigravity -> Plugins -> Antigravity Theme Studio to apply themes, or open 'DIY 主题工坊' in the right side panel."
