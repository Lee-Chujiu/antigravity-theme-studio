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

$items = @('plugin.json', 'LICENSE', 'THIRD_PARTY_NOTICES.md', 'README.md', 'README.zh-CN.md', 'themes', 'assets', 'sidecars', 'scripts')
foreach ($item in $items) {
  $srcPath = Join-Path $source $item
  $dstPath = Join-Path $target $item
  if (Test-Path $srcPath) {
    if (Test-Path $dstPath) { Remove-Item -Recurse -Force $dstPath }
    Copy-Item -Recurse -Force $srcPath $dstPath
  }
}

Write-Host "Installed Antigravity Theme Studio to: $target"
Write-Host "Open Antigravity -> Plugins -> Antigravity Theme Studio to apply themes, or open 'DIY 主题工坊' in the right side panel."
