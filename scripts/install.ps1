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

# Stop any older running Floating Clawd process so the upgraded UI loads cleanly next launch
try {
  Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Where-Object {
    $_.ProcessId -ne $PID -and (
      ($_.Name -ieq 'powershell.exe' -and $_.CommandLine -notmatch '-Command' -and $_.CommandLine -match '-File\s+["'']?[^"'']*float-fox\.ps1') -or
      ($_.Name -ieq 'node.exe' -and $_.CommandLine -match 'clawd-worker\.mjs')
    )
  } | ForEach-Object {
    Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
  }
} catch {}

function Sync-DirectoryInPlace($srcDir, $dstDir, [bool]$PreserveUserAssets = $false) {
  New-Item -ItemType Directory -Force -Path $dstDir | Out-Null
  $srcEntries = @{}
  Get-ChildItem -Force $srcDir | ForEach-Object {
    $srcEntries[$_.Name] = $true
    $dstChild = Join-Path $dstDir $_.Name
    if ($_.PSIsContainer) {
      Sync-DirectoryInPlace $_.FullName $dstChild $PreserveUserAssets
    } else {
      Copy-Item -Force $_.FullName $dstChild
    }
  }
  Get-ChildItem -Force $dstDir | Where-Object { -not $srcEntries.ContainsKey($_.Name) } | ForEach-Object {
    if ($PreserveUserAssets -and ($_.Name -eq 'daily' -or $_.Name -like 'fav-*' -or $_.Name -like 'custom-*')) {
      return
    }
    Remove-Item -Recurse -Force $_.FullName -ErrorAction SilentlyContinue
  }
}

# Preserve user-favorited / custom imported wallpapers in wallpapers.json across upgrades
$existingUserWps = @()
$dstManifest = Join-Path $target 'assets\wallpapers.json'
if (Test-Path $dstManifest) {
  try {
    $oldJson = Get-Content -Raw -Encoding UTF8 $dstManifest | ConvertFrom-Json
    $oldList = if ($oldJson -is [System.Array]) { $oldJson } elseif ($oldJson.wallpapers) { $oldJson.wallpapers } else { @() }
    $existingUserWps = @($oldList | Where-Object { $_.favorited -eq $true -or $_.custom -eq $true -or ($_.id -like 'fav-*') -or ($_.id -like 'custom-*') })
  } catch {}
}

$files = @('plugin.json', 'hooks.json', 'LICENSE', 'THIRD_PARTY_NOTICES.md', 'README.md', 'README.zh-CN.md')
foreach ($f in $files) {
  $sp = Join-Path $source $f
  if (Test-Path $sp) { Copy-Item -Force $sp (Join-Path $target $f) }
}

foreach ($dir in @('themes', 'assets', 'sidecars', 'skills', 'scripts')) {
  $sp = Join-Path $source $dir
  if (Test-Path $sp) { Sync-DirectoryInPlace $sp (Join-Path $target $dir) ($dir -eq 'assets') }
}

if ($existingUserWps.Count -gt 0 -and (Test-Path $dstManifest)) {
  try {
    $newJson = Get-Content -Raw -Encoding UTF8 $dstManifest | ConvertFrom-Json
    $newList = if ($newJson -is [System.Array]) { @($newJson) } elseif ($newJson.wallpapers) { @($newJson.wallpapers) } else { @() }
    $seen = @{}
    $merged = New-Object System.Collections.ArrayList
    foreach ($u in $existingUserWps) {
      if ($u.id -and -not $seen.ContainsKey($u.id)) {
        $seen[$u.id] = $true
        [void]$merged.Add($u)
      }
    }
    foreach ($n in $newList) {
      if ($n.id -and -not $seen.ContainsKey($n.id)) {
        $seen[$n.id] = $true
        [void]$merged.Add($n)
      }
    }
    $outObj = @{ wallpapers = $merged }
    [System.IO.File]::WriteAllText($dstManifest, ($outObj | ConvertTo-Json -Depth 8) + "`n", (New-Object System.Text.UTF8Encoding($false)))
  } catch {}
}

Write-Host "Installed Antigravity Theme Studio to: $target"
Write-Host "Tip: Type /theme-studio in chat or open '+' -> 'DIY 主题工坊' in the right side panel."
