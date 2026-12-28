param(
  [string]$CapturePreviewDir = ''
)

$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName PresentationFramework, PresentationCore, WindowsBase, System.Windows.Forms, System.Drawing

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$PluginRoot = Split-Path -Parent $ScriptDir
$RuntimeDir = Join-Path $PluginRoot '.runtime'
$CliPath = Join-Path $ScriptDir 'studio-cli.mjs'
$PrefsFile = Join-Path $RuntimeDir 'prefs.json'
$ModelStateFile = Join-Path $RuntimeDir 'model-state.json'
$UsageCacheFile = Join-Path $RuntimeDir 'usage-cache.json'
$PosFile = Join-Path $RuntimeDir 'float-pos.json'

if (-not (Test-Path $RuntimeDir)) {
  New-Item -ItemType Directory -Path $RuntimeDir -Force | Out-Null
}

# Single-instance guard (skipped only in automated preview capture mode)
$mutex = $null
$wakeEvent = $null
$isCapture = [bool]$CapturePreviewDir
if (-not $isCapture) {
  $createdNew = $false
  $mutex = New-Object System.Threading.Mutex($true, 'Local\AntigravityThemeStudioFloatFox', [ref]$createdNew)
  $wakeEvent = New-Object System.Threading.EventWaitHandle($false, [System.Threading.EventResetMode]::AutoReset, 'Local\AntigravityThemeStudioFloatFoxWake')
  if (-not $createdNew) {
    try { $wakeEvent.Set() | Out-Null } catch {}
    exit 0
  }
}

# Resolve node executable once
$NodeExe = (Get-Command node.exe -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty Source)
if (-not $NodeExe) { $NodeExe = 'node' }

function Read-JsonFile {
  param([string]$Path, $Fallback = $null)
  try {
    if (-not (Test-Path $Path)) { return $Fallback }
    $raw = [System.IO.File]::ReadAllText($Path, [System.Text.Encoding]::UTF8)
    if ([string]::IsNullOrWhiteSpace($raw)) { return $Fallback }
    return ($raw | ConvertFrom-Json)
  } catch {
    return $Fallback
  }
}

function Write-JsonFile {
  param([string]$Path, $Obj)
  try {
    $json = $Obj | ConvertTo-Json -Depth 6
    [System.IO.File]::WriteAllText($Path, $json, (New-Object System.Text.UTF8Encoding($false)))
  } catch {}
}

function Invoke-StudioCli {
  param([string[]]$CliArgs)
  try {
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $NodeExe
    $escaped = @("`"$CliPath`"") + ($CliArgs | ForEach-Object { "`"$_`"" })
    $psi.Arguments = ($escaped -join ' ')
    $psi.UseShellExecute = $false
    $psi.CreateNoWindow = $true
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $psi.StandardOutputEncoding = [System.Text.Encoding]::UTF8
    $psi.StandardErrorEncoding = [System.Text.Encoding]::UTF8
    $p = [System.Diagnostics.Process]::Start($psi)
    $stdout = $p.StandardOutput.ReadToEnd()
    $p.WaitForExit(6000) | Out-Null
    if ($p.ExitCode -eq 0 -and -not [string]::IsNullOrWhiteSpace($stdout)) {
      return ($stdout | ConvertFrom-Json)
    }
  } catch {}
  return $null
}

function Hex-Brush {
  param([string]$Hex)
  $c = [System.Windows.Media.ColorConverter]::ConvertFromString($Hex)
  $b = New-Object System.Windows.Media.SolidColorBrush($c)
  $b.Freeze()
  return $b
}

function Load-ThumbImage {
  param([string]$FilePath)
  try {
    if (-not $FilePath -or -not (Test-Path $FilePath)) { return $null }
    $bi = New-Object System.Windows.Media.Imaging.BitmapImage
    $bi.BeginInit()
    $bi.UriSource = New-Object System.Uri($FilePath)
    $bi.DecodePixelWidth = 180
    $bi.CacheOption = [System.Windows.Media.Imaging.BitmapCacheOption]::OnLoad
    $bi.EndInit()
    $bi.Freeze()
    return $bi
  } catch {
    return $null
  }
}

function Format-TokCount {
  param([double]$n)
  if ($n -ge 1000000) { return ('{0:N1}M' -f ($n / 1000000.0)) }
  if ($n -ge 1000) { return ('{0:N1}K' -f ($n / 1000.0)) }
  return [string]([math]::Round($n))
}

# =====================================================================
#  SHARED STATE
# =====================================================================
$State = [hashtable]::Synchronized(@{
  Paper        = 'dark'
  Costume      = 'none'
  Anim         = 'idle'
  AnimUntil    = [DateTime]::MinValue
  DemoSquad    = 0
  LiveSquad    = 0
  ManualCocoa  = $false
  QuotaDeplete = $false
  QuotaPct     = -1
  StepsToday   = 0
  TokensToday  = 0
  AutoSwitch   = $false
  ActiveElem   = 'atelier'
  Topmost      = $true
  Frame        = 0
  PlaneStep    = -1
  LastPlaneAt  = 0L
  StatusNote   = ''
  StatusUntil  = [DateTime]::MinValue
  ModelName    = ''
  WorkPhase    = 'coding'
  WorkRunning  = $false
  Gallery      = @()
  Elements     = @()
  ElemExpanded = $false
})

# Initial state hydrate via shared CLI
$initData = Invoke-StudioCli @('state')
if ($initData -and $initData.ok) {
  if ($initData.prefs.studioPaper -eq 'light') { $State.Paper = 'light' }
  if ($initData.prefs.foxCostume) { $State.Costume = [string]$initData.prefs.foxCostume }
  $State.AutoSwitch = [bool]$initData.prefs.autoSwitchByModel
  if ($initData.prefs.activeElement) { $State.ActiveElem = [string]$initData.prefs.activeElement }
  if ($initData.gallery) { $State.Gallery = @($initData.gallery) }
  if ($initData.elements) { $State.Elements = @($initData.elements) }
  if ($initData.activity) {
    $State.StepsToday = [int]$initData.activity.steps
    $State.TokensToday = [double]$initData.activity.totalTokens
  }
}

# =====================================================================
#  WINDOW 1: TRANSPARENT HAND-INKED FLOATING DESK FOX (XAML)
# =====================================================================
$FoxXaml = @'
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="小奇点悬浮窗"
        Width="248" Height="132"
        WindowStyle="None" AllowsTransparency="True" Background="Transparent"
        Topmost="True" ShowInTaskbar="False" ResizeMode="NoResize"
        UseLayoutRounding="True" SnapsToDevicePixels="True">
  <Grid x:Name="FoxRoot" Background="Transparent" Cursor="Hand">
    <Canvas x:Name="StageCanvas" Width="248" Height="132" Background="Transparent">
      <!-- Invisible soft click target over main fox & horizon so transparent pixels stay easy to click/drag -->
      <Border x:Name="HitPad" Canvas.Left="10" Canvas.Top="14" Width="108" Height="96" CornerRadius="16" Background="#01000000" />

      <!-- Hand-drawn horizon line -->
      <Path x:Name="HorizonLine" StrokeThickness="1.45" StrokeStartLineCap="Round" StrokeEndLineCap="Round" Opacity="0.82"
            Data="M 10,104 Q 68,102.5 130,104.5 T 236,103.5" />
      <Path x:Name="HorizonDash" StrokeThickness="1.1" StrokeStartLineCap="Round" StrokeEndLineCap="Round" Opacity="0.45"
            Data="M 38,108 Q 56,107.2 72,108 M 162,107.5 Q 178,108.2 192,107.4" />

      <!-- Flying hand-inked paper airplane (8 stepped frames along arc) -->
      <Canvas x:Name="PaperPlane" Canvas.Left="86" Canvas.Top="34" Width="28" Height="22" Visibility="Collapsed">
        <Canvas.RenderTransform>
          <TransformGroup>
            <RotateTransform x:Name="PlaneRot" Angle="-12" CenterX="14" CenterY="11" />
            <TranslateTransform x:Name="PlaneMove" X="0" Y="0" />
          </TransformGroup>
        </Canvas.RenderTransform>
        <Path x:Name="PlaneFill" Data="M 4.4,12.6 L 23.6,4.8 L 13.8,15.2 Z" Opacity="0.85" />
        <Path x:Name="PlaneInk" StrokeThickness="1.65" StrokeLineJoin="Round" StrokeStartLineCap="Round" StrokeEndLineCap="Round"
              Data="M 3.0,11.8 L 23.4,4.0 L 17.2,20.0 L 11.4,14.8 L 3.0,11.8 M 22.8,4.4 L 11.6,14.6 L 11.2,19.4" />
      </Canvas>

      <!-- MAIN HAND-INKED DESK FOX -->
      <Canvas x:Name="MainFox" Canvas.Left="8" Canvas.Top="8" Width="116" Height="100">
        <Canvas.RenderTransform>
          <TranslateTransform x:Name="MainFoxBob" X="0" Y="0" />
        </Canvas.RenderTransform>

        <!-- Tail -->
        <Path x:Name="FoxTailPaper" Data="M 48,79 C 28,83 14,72 15,57 C 16,47 25,43 32,49 C 36,56 32,69 48,74 Z" />
        <Path x:Name="FoxTailSpot" Data="M 16,56 C 17,48 25,45 31,50 Q 26,56 20,58 Z" Opacity="0.88" />
        <Path x:Name="FoxTailInk" StrokeThickness="1.9" StrokeLineJoin="Round" StrokeStartLineCap="Round" StrokeEndLineCap="Round"
              Data="M 48,79 C 28,83 14,72 15,57 C 16,47 25,43 32,49 C 36,56 32,69 48,74" />

        <!-- Legs -->
        <Path x:Name="FoxLegsInk" StrokeThickness="1.9" StrokeLineJoin="Round" StrokeStartLineCap="Round" StrokeEndLineCap="Round"
              Data="M 52,82 L 50,94 L 46,94.5 M 65,82 L 68,94 L 72,94.5" />

        <!-- Body -->
        <Path x:Name="FoxBodyPaper" Data="M 48,59 L 45,82 Q 58,86 71,82 L 68,59 Z" />
        <Path x:Name="FoxBodyInk" StrokeThickness="1.9" StrokeLineJoin="Round" StrokeStartLineCap="Round" StrokeEndLineCap="Round"
              Data="M 48,59 L 45,82 Q 58,86 71,82 L 68,59" />

        <!-- Scarf -->
        <Path x:Name="FoxScarfSpot" Data="M 47,60 Q 58,64 70,60 L 69,66 Q 58,69 48,65 L 38,71 L 42,63 Z" Opacity="0.88" />
        <Path x:Name="FoxScarfInk" StrokeThickness="1.75" StrokeLineJoin="Round" StrokeStartLineCap="Round" StrokeEndLineCap="Round"
              Data="M 46,59 Q 58,63 69,59 L 68,65 Q 58,68 47,64 L 37,70 L 41,62" />

        <!-- Resting arms / Wave arm -->
        <Path x:Name="FoxArmsIdle" StrokeThickness="1.8" StrokeStartLineCap="Round" StrokeEndLineCap="Round"
              Data="M 47,66 Q 40,71 39,77 M 68,66 Q 75,71 76,77" />
        <Path x:Name="FoxArmWave" Visibility="Collapsed" StrokeThickness="1.85" StrokeStartLineCap="Round" StrokeEndLineCap="Round"
              Data="M 47,66 Q 40,71 39,77 M 68,64 Q 82,53 88,38" />
        <Path x:Name="FoxWaveSpark" Visibility="Collapsed" StrokeThickness="1.65" StrokeStartLineCap="Round"
              Data="M 88,31 L 92,28 M 92,38 L 96,37" />

        <!-- Head with sharp ears -->
        <Path x:Name="FoxHeadPaper" Data="M 43,43 L 36,19 L 53,36 Q 58,35 63,36 L 78,19 L 73,43 L 79,50 L 74,54 L 77,57 Q 67,62 58,62 Q 47,62 39,56 L 42,53 L 37,50 Z" />
        <Path x:Name="FoxEarLSpot" Data="M 45,40 L 40,25 L 50,38 Z" Opacity="0.65" />
        <Path x:Name="FoxEarRSpot" Data="M 66,38 L 75,25 L 71,40 Z" Opacity="0.65" />
        <Path x:Name="FoxHeadInk" StrokeThickness="1.95" StrokeLineJoin="Round" StrokeStartLineCap="Round" StrokeEndLineCap="Round"
              Data="M 53,36 L 36,19 L 43,43 L 37,50 L 42,53 L 39,56 Q 47,62 58,62 Q 67,62 77,57 L 74,54 L 79,50 L 73,43 L 78,19 L 63,36 Q 58,35 53,36" />

        <!-- Eyes: Open / Blink / Peaceful Cocoa -->
        <Canvas x:Name="EyesOpen">
          <Ellipse x:Name="EyeL" Canvas.Left="49" Canvas.Top="45" Width="4" Height="4.4" />
          <Ellipse x:Name="EyeR" Canvas.Left="63" Canvas.Top="45" Width="4" Height="4.4" />
        </Canvas>
        <Path x:Name="EyesClosed" Visibility="Collapsed" StrokeThickness="1.75" StrokeStartLineCap="Round"
              Data="M 48,48 Q 51,50.5 54,48 M 62,48 Q 65,50.5 68,48" />

        <!-- Nose & Smile -->
        <Path x:Name="FoxNose" Data="M 56.5,51.5 L 60.5,51.5 L 58.5,53.8 Z" />
        <Path x:Name="FoxSmile" StrokeThickness="1.5" StrokeStartLineCap="Round" Data="M 55.5,56 Q 58.5,58 61.5,56" />

        <!-- PEEK STATE: Round ink reading glasses -->
        <Canvas x:Name="PeekLayer" Visibility="Collapsed">
          <Ellipse x:Name="GlassL" Canvas.Left="45" Canvas.Top="42.5" Width="11.5" Height="9.5" StrokeThickness="1.55" Fill="Transparent" />
          <Ellipse x:Name="GlassR" Canvas.Left="60" Canvas.Top="42.5" Width="11.5" Height="9.5" StrokeThickness="1.55" Fill="Transparent" />
          <Path x:Name="GlassBridge" StrokeThickness="1.45" Data="M 56.5,47 L 60,47 M 45,46 L 41,44 M 71.5,46 L 75,44" />
        </Canvas>

        <!-- CODING STATE: Laptop + typing arms + terracotta code sparks -->
        <Canvas x:Name="CodingLayer" Visibility="Collapsed">
          <Path x:Name="CodeArms" StrokeThickness="1.75" StrokeStartLineCap="Round"
                Data="M 67,66 Q 74,73 80,82 M 58,70 Q 67,76 75,84" />
          <Path x:Name="LaptopPaper" Data="M 73,94 L 103,94 L 98,88 L 76,88 Z M 94,88 L 103,69 L 109,71 L 100,94" />
          <Path x:Name="LaptopScreen" Data="M 96,87 L 102,73 L 106,74 L 100,88 Z" Opacity="0.72" />
          <Path x:Name="LaptopInk" StrokeThickness="1.75" StrokeLineJoin="Round" StrokeStartLineCap="Round" StrokeEndLineCap="Round"
                Data="M 73,94 L 103,94 L 98,88 L 76,88 Z M 94,88 L 103,69 L 108,71 L 100,94" />
          <Path x:Name="CodeSparkA" StrokeThickness="1.6" StrokeStartLineCap="Round" Data="M 85,72 L 82,75 L 85,78 M 92,72 L 95,75 L 92,78" />
          <Path x:Name="CodeSparkB" Visibility="Collapsed" StrokeThickness="1.6" StrokeStartLineCap="Round" Data="M 86,69 L 83,72 L 86,75 M 93,69 L 96,72 L 93,75 M 89,70 L 88,76" />
        </Canvas>

        <!-- COCOA STATE: Striped sleeping nightcap + steaming mug -->
        <Canvas x:Name="CocoaLayer" Visibility="Collapsed">
          <Path x:Name="CapPaper" Data="M 42,37 Q 58,31 74,37 Q 69,17 51,12 Q 36,10 26,21 Q 38,20 43,28 Z" />
          <Path x:Name="CapStripe1" Data="M 45,32 Q 58,28 71,32 L 69,26 Q 57,23 46,27 Z" Opacity="0.86" />
          <Path x:Name="CapStripe2" Data="M 38,20 Q 48,16 56,18 L 52,13 Q 42,12 34,16 Z" Opacity="0.76" />
          <Path x:Name="CapInk" StrokeThickness="1.8" StrokeLineJoin="Round" StrokeStartLineCap="Round" StrokeEndLineCap="Round"
                Data="M 42,37 Q 58,31 74,37 Q 69,17 51,12 Q 36,10 26,21 Q 38,20 43,28" />
          <Ellipse x:Name="CapPomSpot" Canvas.Left="20.5" Canvas.Top="17.5" Width="8" Height="8" />
          <Ellipse x:Name="CapPomInk" Canvas.Left="20.5" Canvas.Top="17.5" Width="8" Height="8" StrokeThickness="1.6" Fill="Transparent" />
          <Path x:Name="MugPaper" Data="M 73,74 L 90,74 L 88,90 Q 81,92 74,90 Z" />
          <Path x:Name="MugBand" Data="M 74,78 L 89,78 L 88.5,83.5 L 74.5,83.5 Z" Opacity="0.82" />
          <Path x:Name="MugInk" StrokeThickness="1.75" StrokeLineJoin="Round" StrokeStartLineCap="Round" StrokeEndLineCap="Round"
                Data="M 73,74 Q 81,72.5 90,74 L 88,90 Q 81,92 74,90 Z M 89.5,77 Q 96,77 95.5,82.5 Q 95,87 88.5,86.5 M 67,71 Q 72,77 74,81" />
          <Path x:Name="SteamA" StrokeThickness="1.55" StrokeStartLineCap="Round" Data="M 78,67 Q 76,62 79,57 M 85,68 Q 87,63 84,57" />
          <Path x:Name="SteamB" Visibility="Collapsed" StrokeThickness="1.55" StrokeStartLineCap="Round" Data="M 79,66 Q 81,61 78,56 M 84,67 Q 82,62 86,56" />
        </Canvas>

        <!-- WHOLE-SQUAD COSTUME LAYER ON MAIN FOX -->
        <Canvas x:Name="MainCostumeLayer">
          <!-- Wizard -->
          <Canvas x:Name="CostumeWizard" Visibility="Collapsed">
            <Path x:Name="WizBrimPaper" Data="M 33,34 Q 58,30 83,34 Q 72,38 58,37.5 Q 44,38 33,34 Z" />
            <Path x:Name="WizConePaper" Data="M 45,33 Q 51,14 61,3 Q 67,11 71,33 Z" />
            <Path x:Name="WizBand" Data="M 46,33 Q 58,30 70.5,33 L 69.5,28 Q 58,26 47,28.5 Z" Opacity="0.88" />
            <Path x:Name="WizInk" StrokeThickness="1.8" StrokeLineJoin="Round" StrokeStartLineCap="Round" StrokeEndLineCap="Round"
                  Data="M 33,34 Q 58,30 83,34 Q 72,38 58,37.5 Q 44,38 33,34 M 45,33 Q 51,14 61,3 Q 67,11 71,33" />
            <Path x:Name="WizStar" StrokeThickness="1.55" StrokeStartLineCap="Round" Data="M 57,15 L 57,21 M 54,18 L 60,18" />
          </Canvas>
          <!-- Pirate -->
          <Canvas x:Name="CostumePirate" Visibility="Collapsed">
            <Path x:Name="PirHatPaper" Data="M 34,32 Q 45,15 58,17 Q 72,15 82,32 Q 70,37 58,36 Q 46,37 34,32 Z" />
            <Path x:Name="PirBand" Data="M 38,32 Q 58,35 79,31.5 L 77,28 Q 58,31 40,28.5 Z" Opacity="0.86" />
            <Path x:Name="PirInk" StrokeThickness="1.85" StrokeLineJoin="Round" StrokeStartLineCap="Round" StrokeEndLineCap="Round"
                  Data="M 34,32 Q 45,15 58,17 Q 72,15 82,32 Q 70,37 58,36 Q 46,37 34,32 M 54.5,23 L 62,27.5 M 62,23 L 54.5,27.5" />
            <Ellipse x:Name="PirSkull" Canvas.Left="56" Canvas.Top="19.5" Width="4.4" Height="4.4" />
            <Path x:Name="PirStrap" StrokeThickness="1.35" Opacity="0.85" Data="M 44,41 L 73,47.5" />
            <Ellipse x:Name="PirPatch" Canvas.Left="61" Canvas.Top="43.5" Width="8.2" Height="6.6" />
          </Canvas>
          <!-- Detective -->
          <Canvas x:Name="CostumeDetective" Visibility="Collapsed">
            <Path x:Name="DetBrimPaper" Data="M 35,35 Q 58,31 81,35 Q 74,38 58,37.5 Q 42,38 35,35 Z" />
            <Path x:Name="DetCrownPaper" Data="M 42,33.5 Q 45,18 58,17.5 Q 71,18 74,33.5 Z" />
            <Path x:Name="DetBand" Data="M 43.5,33.2 Q 58,30.2 72.5,33.2 L 71.5,29.4 Q 58,26.8 44.5,29.4 Z" Opacity="0.84" />
            <Path x:Name="DetInk" StrokeThickness="1.8" StrokeLineJoin="Round" StrokeStartLineCap="Round" StrokeEndLineCap="Round"
                  Data="M 35,35 Q 58,31 81,35 M 42,33.5 Q 45,18 58,17.5 Q 71,18 74,33.5 M 58,17.5 L 58,29 M 56,15.5 Q 58,13.8 60,15.5" />
          </Canvas>
          <!-- Chef -->
          <Canvas x:Name="CostumeChef" Visibility="Collapsed">
            <Path x:Name="ChefPaper" Data="M 44.5,34 L 43.5,25 C 37.5,23 38.5,14 46.5,14 C 49.5,8 66.5,8 69.5,14 C 77.5,14 78.5,23 72.5,25 L 71.5,34 Q 58,36.5 44.5,34 Z" />
            <Path x:Name="ChefBand" Data="M 44.8,33.8 Q 58,36 71.2,33.8 L 71.6,29.5 Q 58,31.8 44.4,29.5 Z" Opacity="0.84" />
            <Path x:Name="ChefInk" StrokeThickness="1.8" StrokeLineJoin="Round" StrokeStartLineCap="Round" StrokeEndLineCap="Round"
                  Data="M 44.5,34 L 43.5,25 C 37.5,23 38.5,14 46.5,14 C 49.5,8 66.5,8 69.5,14 C 77.5,14 78.5,23 72.5,25 L 71.5,34 Q 58,36.5 44.5,34 M 52,17 L 52.5,27.5 M 58,15.5 L 58,27.8 M 64.5,17 L 64,27.5" />
          </Canvas>
          <!-- Astronaut -->
          <Canvas x:Name="CostumeAstronaut" Visibility="Collapsed">
            <Ellipse x:Name="AstroHelmet" Canvas.Left="31.5" Canvas.Top="14.5" Width="53" Height="53" StrokeThickness="1.75" StrokeDashArray="18 2 6 2" Fill="Transparent" />
            <Path x:Name="AstroGlint" StrokeThickness="1.5" Opacity="0.6" Data="M 40,28 Q 45,22 52,19.5" />
            <Path x:Name="AstroAnt" StrokeThickness="1.7" StrokeStartLineCap="Round" Data="M 58,14.5 Q 59.5,8.2 63,5.4" />
            <Ellipse x:Name="AstroBall" Canvas.Left="61" Canvas.Top="2" Width="6.2" Height="6.2" />
          </Canvas>
        </Canvas>
      </Canvas>

      <!-- MINI SUBAGENT FOXES CONTAINER (up to 2 side-by-side right on the horizon) -->
      <Canvas x:Name="SquadLayer" Canvas.Left="116" Canvas.Top="48" Width="126" Height="58" Visibility="Collapsed" />

      <!-- Quiet Warm-Paper Floating Status Pill below horizon -->
      <Border x:Name="StatusPill" Canvas.Left="12" Canvas.Top="109" Padding="7,2,7,2" CornerRadius="7" BorderThickness="1" Opacity="0.82">
        <TextBlock x:Name="StatusText" Text="小奇点 · 点我开迷你工坊" FontFamily="Microsoft YaHei UI" FontSize="10.5" />
      </Border>
    </Canvas>
  </Grid>
</Window>
'@

# =====================================================================
#  WINDOW 2: CLICK-TO-EXPAND MINI THEME STUDIO POPOVER (XAML)
# =====================================================================
$StudioXaml = @'
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="DIY 主题工坊 · 悬浮台"
        Width="346" Height="496"
        WindowStyle="None" AllowsTransparency="True" Background="Transparent"
        Topmost="True" ShowInTaskbar="False" ResizeMode="NoResize"
        UseLayoutRounding="True" SnapsToDevicePixels="True">
  <Window.Resources>
    <Style TargetType="ScrollBar">
      <Setter Property="Width" Value="6" />
      <Setter Property="MinWidth" Value="6" />
      <Setter Property="Background" Value="Transparent" />
      <Setter Property="Template">
        <Setter.Value>
          <ControlTemplate TargetType="ScrollBar">
            <Grid Background="Transparent" Margin="2,2,0,2">
              <Track x:Name="PART_Track" IsDirectionReversed="True">
                <Track.Thumb>
                  <Thumb>
                    <Thumb.Template>
                      <ControlTemplate TargetType="Thumb">
                        <Border Background="#6B6558" Opacity="0.55" CornerRadius="3" />
                      </ControlTemplate>
                    </Thumb.Template>
                  </Thumb>
                </Track.Thumb>
              </Track>
            </Grid>
          </ControlTemplate>
        </Setter.Value>
      </Setter>
    </Style>
  </Window.Resources>
  <Border x:Name="StudioFrame" CornerRadius="12" BorderThickness="1.25" Padding="12,10,12,10">
    <Grid>
      <Grid.RowDefinitions>
        <RowDefinition Height="Auto" />
        <RowDefinition Height="Auto" />
        <RowDefinition Height="Auto" />
        <RowDefinition Height="Auto" />
        <RowDefinition Height="*" />
        <RowDefinition Height="Auto" />
        <RowDefinition Height="Auto" />
      </Grid.RowDefinitions>

      <!-- Header -->
      <Grid Grid.Row="0" Margin="0,0,0,7">
        <Grid.ColumnDefinitions>
          <ColumnDefinition Width="*" />
          <ColumnDefinition Width="Auto" />
        </Grid.ColumnDefinitions>
        <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
          <TextBlock x:Name="HdrTitle" Text="主题工坊" FontFamily="Songti SC, SimSun, Serif" FontSize="16" FontWeight="Bold" VerticalAlignment="Bottom" />
          <TextBlock x:Name="HdrSub" Text="桌面悬浮台" FontFamily="Microsoft YaHei UI" FontSize="11" Margin="7,0,0,1" VerticalAlignment="Bottom" />
        </StackPanel>
        <StackPanel Grid.Column="1" Orientation="Horizontal" VerticalAlignment="Center">
          <Button x:Name="BtnPaper" Content="浅色纸" Cursor="Hand" Margin="0,0,8,0" Padding="4,1" FontSize="11" BorderThickness="0" Background="Transparent" />
          <Button x:Name="BtnClose" Content="收起" Cursor="Hand" Padding="4,1" FontSize="11" BorderThickness="0" Background="Transparent" />
        </StackPanel>
      </Grid>

      <!-- Divider + Live Telemetry + Shuffle Primary Button -->
      <Border x:Name="Rule1" Grid.Row="1" BorderThickness="0,1,0,0" Padding="0,8,0,8">
        <Grid>
          <Grid.ColumnDefinitions>
            <ColumnDefinition Width="*" />
            <ColumnDefinition Width="Auto" />
          </Grid.ColumnDefinitions>
          <StackPanel VerticalAlignment="Center">
            <TextBlock x:Name="StatPrimary" Text="今日 0 步 · 额度读取中" FontFamily="Microsoft YaHei UI" FontSize="12" FontWeight="SemiBold" />
            <TextBlock x:Name="StatSecondary" Text="点击下方任意 4K 壁纸直接写入 DIY 主题工坊" FontFamily="Microsoft YaHei UI" FontSize="10.5" Margin="0,2,0,0" />
          </StackPanel>
          <Button x:Name="BtnShuffle" Grid.Column="1" Content="随缘 4K" Cursor="Hand" Padding="12,6" FontFamily="Microsoft YaHei UI" FontSize="11.5" FontWeight="SemiBold" BorderThickness="0">
            <Button.Template>
              <ControlTemplate TargetType="Button">
                <Border Background="{TemplateBinding Background}" CornerRadius="9" Padding="{TemplateBinding Padding}">
                  <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center" />
                </Border>
              </ControlTemplate>
            </Button.Template>
          </Button>
        </Grid>
      </Border>

      <!-- Quick Fox Costume + Actions -->
      <Border x:Name="Rule2" Grid.Row="2" BorderThickness="0,1,0,0" Padding="0,7,0,7">
        <StackPanel>
          <Grid Margin="0,0,0,5">
            <TextBlock x:Name="LblCostume" Text="整队换装与小墨狐互动" FontFamily="Microsoft YaHei UI" FontSize="11" FontWeight="SemiBold" />
            <StackPanel Orientation="Horizontal" HorizontalAlignment="Right">
              <Button x:Name="BtnSquad" Content="小队" Cursor="Hand" Margin="0,0,8,0" Padding="2,0" FontSize="11" BorderThickness="0" Background="Transparent" />
              <Button x:Name="BtnPlane" Content="纸飞机" Cursor="Hand" Margin="0,0,8,0" Padding="2,0" FontSize="11" BorderThickness="0" Background="Transparent" />
              <Button x:Name="BtnCocoa" Content="热可可" Cursor="Hand" Padding="2,0" FontSize="11" BorderThickness="0" Background="Transparent" />
            </StackPanel>
          </Grid>
          <UniformGrid x:Name="CostumeGrid" Columns="6" />
        </StackPanel>
      </Border>

      <!-- Toast / Feedback Banner -->
      <Border x:Name="ToastBar" Grid.Row="3" Visibility="Collapsed" Margin="0,0,0,6" Padding="8,4" CornerRadius="6" BorderThickness="1">
        <TextBlock x:Name="ToastText" FontFamily="Microsoft YaHei UI" FontSize="11" TextWrapping="Wrap" />
      </Border>

      <!-- 4K Wallpaper Quick Switch Grid -->
      <ScrollViewer Grid.Row="4" VerticalScrollBarVisibility="Auto" HorizontalScrollBarVisibility="Disabled" Padding="0,0,2,0">
        <UniformGrid x:Name="WallpaperGrid" Columns="2" />
      </ScrollViewer>

      <!-- Optional 6-Element Strip -->
      <Border x:Name="Rule3" Grid.Row="5" BorderThickness="0,1,0,0" Margin="0,7,0,0" Padding="0,6,0,4">
        <StackPanel>
          <Grid>
            <TextBlock x:Name="LblElem" Text="元素套装（可选配色）" FontFamily="Microsoft YaHei UI" FontSize="11" VerticalAlignment="Center" />
            <StackPanel Orientation="Horizontal" HorizontalAlignment="Right">
              <Button x:Name="BtnElemFold" Content="展开" Cursor="Hand" Margin="0,0,10,0" Padding="2,0" FontSize="11" BorderThickness="0" Background="Transparent" />
              <Button x:Name="BtnAutoModel" Content="随模型换装：关" Cursor="Hand" Padding="2,0" FontSize="11" BorderThickness="0" Background="Transparent" />
            </StackPanel>
          </Grid>
          <UniformGrid x:Name="ElemGrid" Columns="6" Visibility="Collapsed" Margin="0,5,0,0" />
        </StackPanel>
      </Border>

      <!-- Footer Hint -->
      <TextBlock x:Name="FooterHint" Grid.Row="6" Margin="0,4,0,0" FontFamily="Microsoft YaHei UI" FontSize="10" TextWrapping="Wrap"
                 Text="预设选「DIY 主题工坊」生效 · 若主窗口未重绘请切一下预设再切回 · 右键小狐可退出" />
    </Grid>
  </Border>
</Window>
'@

$FoxWin = [Windows.Markup.XamlReader]::Parse($FoxXaml)
$StudioWin = [Windows.Markup.XamlReader]::Parse($StudioXaml)

# Lookup helper
function Find-El { param($Win, [string]$Name) return $Win.FindName($Name) }

# =====================================================================
#  BUILD MINI SUBAGENT FOX CANVASES (matching main fox + squad costumes!)
# =====================================================================
$MiniFoxRefs = @()
function New-MiniFoxCanvas {
  param([double]$LeftPos)
  $c = New-Object System.Windows.Controls.Canvas
  $c.Width = 58; $c.Height = 56
  [System.Windows.Controls.Canvas]::SetLeft($c, $LeftPos)
  [System.Windows.Controls.Canvas]::SetTop($c, 0)
  $tf = New-Object System.Windows.Media.TranslateTransform(0, 0)
  $c.RenderTransform = $tf

  $mkPath = {
    param([string]$Data, [double]$StrokeW = 1.55)
    $p = New-Object System.Windows.Shapes.Path
    $p.Data = [System.Windows.Media.Geometry]::Parse($Data)
    if ($StrokeW -gt 0) {
      $p.StrokeThickness = $StrokeW
      $p.StrokeLineJoin = 'Round'
      $p.StrokeStartLineCap = 'Round'
      $p.StrokeEndLineCap = 'Round'
    }
    return $p
  }

  $tailP = & $mkPath 'M 19,43 C 10,46 5,40 6,33 C 6,28 11,26 14,29 C 16,33 14,38 20,41 Z' 0
  $tailS = & $mkPath 'M 7,32 C 7,28 11,27 14,30 Q 11,33 9,34 Z' 0
  $tailI = & $mkPath 'M 19,43 C 10,46 5,40 6,33 C 6,28 11,26 14,29 C 16,33 14,38 20,41' 1.5
  $bodyP = & $mkPath 'M 20,33 L 18,48 Q 26,50 34,48 L 32,33 Z' 0
  $bodyI = & $mkPath 'M 20,33 L 18,48 Q 26,50 34,48 L 32,33' 1.55
  $scarf = & $mkPath 'M 20,34 Q 26,37 33,34 L 32,38 Q 26,40 21,37 Z' 0
  $headP = & $mkPath 'M 17,24 L 14,12 L 23,21 Q 26,20 30,21 L 38,12 L 35,24 L 39,29 L 36,32 Q 26,36 16,32 L 14,29 Z' 0
  $headI = & $mkPath 'M 23,21 L 14,12 L 17,24 L 14,29 L 16,32 Q 26,36 36,32 L 39,29 L 35,24 L 38,12 L 30,21 Q 26,20 23,21' 1.55
  $e1 = New-Object System.Windows.Shapes.Ellipse; $e1.Width = 2.6; $e1.Height = 2.6; [System.Windows.Controls.Canvas]::SetLeft($e1, 21.5); [System.Windows.Controls.Canvas]::SetTop($e1, 26)
  $e2 = New-Object System.Windows.Shapes.Ellipse; $e2.Width = 2.6; $e2.Height = 2.6; [System.Windows.Controls.Canvas]::SetLeft($e2, 29.5); [System.Windows.Controls.Canvas]::SetTop($e2, 26)
  $armI = & $mkPath 'M 32,38 L 41,43 M 29,40 L 38,45' 1.4
  $lapP = & $mkPath 'M 37,48 L 54,48 L 50,44 L 39,44 Z M 48,44 L 54,32 L 57,33 L 52,48' 0
  $lapS = & $mkPath 'M 49,43 L 53,35 L 55,36 L 51,44 Z' 0; $lapS.Opacity = 0.72
  $lapI = & $mkPath 'M 37,48 L 53,48 L 50,44 L 39,44 Z M 49,44 L 54,32 L 56.5,33 L 52,48' 1.45
  $spark = & $mkPath 'M 45,35 L 48,33' 1.4

  foreach ($el in @($tailP,$tailS,$tailI,$bodyP,$bodyI,$scarf,$headP,$headI,$e1,$e2,$armI,$lapP,$lapS,$lapI,$spark)) { $c.Children.Add($el) | Out-Null }

  # Mini squad costumes
  $cWiz = New-Object System.Windows.Controls.Canvas; $cWiz.Visibility = 'Collapsed'
  $wP1 = & $mkPath 'M 12,19 Q 26,16 40,19 Q 33,22 26,21.5 Q 19,22 12,19 Z' 0
  $wP2 = & $mkPath 'M 19,18 Q 23,7 28,2 Q 31,7 34,18 Z' 0
  $wB  = & $mkPath 'M 20,18 Q 26,16 33,18 L 32,15 Q 26,13.5 21,15 Z' 0
  $wI  = & $mkPath 'M 12,19 Q 26,16 40,19 Q 33,22 26,21.5 Q 19,22 12,19 M 19,18 Q 23,7 28,2 Q 31,7 34,18' 1.4
  foreach ($el in @($wP1,$wP2,$wB,$wI)) { $cWiz.Children.Add($el) | Out-Null }

  $cPir = New-Object System.Windows.Controls.Canvas; $cPir.Visibility = 'Collapsed'
  $pP = & $mkPath 'M 13,18 Q 20,8 26,9 Q 33,8 40,18 Q 26,22 13,18 Z' 0
  $pB = & $mkPath 'M 15,18 Q 26,20 38,18 L 37,15 Q 26,17 16,15 Z' 0
  $pI = & $mkPath 'M 13,18 Q 20,8 26,9 Q 33,8 40,18 Q 26,22 13,18 M 19,24 L 35,28.5' 1.35
  $pE = New-Object System.Windows.Shapes.Ellipse; $pE.Width = 5; $pE.Height = 4.4; [System.Windows.Controls.Canvas]::SetLeft($pE, 28.5); [System.Windows.Controls.Canvas]::SetTop($pE, 25.2)
  foreach ($el in @($pP,$pB,$pI,$pE)) { $cPir.Children.Add($el) | Out-Null }

  $cDet = New-Object System.Windows.Controls.Canvas; $cDet.Visibility = 'Collapsed'
  $dP = & $mkPath 'M 14,19 Q 26,16 39,19 M 18,18 Q 20,10 26,10 Q 33,10 35,18 Z' 0
  $dB = & $mkPath 'M 19,18 Q 26,16 34,18 L 33,15.5 Q 26,14 20,15.5 Z' 0
  $dI = & $mkPath 'M 14,19 Q 26,16 39,19 M 18,18 Q 20,10 26,10 Q 33,10 35,18' 1.4
  foreach ($el in @($dP,$dB,$dI)) { $cDet.Children.Add($el) | Out-Null }

  $cChf = New-Object System.Windows.Controls.Canvas; $cChf.Visibility = 'Collapsed'
  $chP = & $mkPath 'M 19,18 C 15,15 16,9 21,9 C 23,5 30,5 32,9 C 37,9 38,15 34,18 Q 26,20 19,18 Z' 0
  $chB = & $mkPath 'M 19,18 Q 26,20 34,18 L 34,15.5 Q 26,17.5 19,15.5 Z' 0
  $chI = & $mkPath 'M 19,18 C 15,15 16,9 21,9 C 23,5 30,5 32,9 C 37,9 38,15 34,18 Q 26,20 19,18' 1.4
  foreach ($el in @($chP,$chB,$chI)) { $cChf.Children.Add($el) | Out-Null }

  $cAst = New-Object System.Windows.Controls.Canvas; $cAst.Visibility = 'Collapsed'
  $aH = New-Object System.Windows.Shapes.Ellipse; $aH.Width = 29; $aH.Height = 29; $aH.StrokeThickness = 1.35; $aH.Fill = [System.Windows.Media.Brushes]::Transparent
  $aH.StrokeDashArray = [System.Windows.Media.DoubleCollection]::Parse('14 2 5 2')
  [System.Windows.Controls.Canvas]::SetLeft($aH, 12); [System.Windows.Controls.Canvas]::SetTop($aH, 11)
  $aL = & $mkPath 'M 26,11 L 29,5' 1.3
  $aB = New-Object System.Windows.Shapes.Ellipse; $aB.Width = 4; $aB.Height = 4; [System.Windows.Controls.Canvas]::SetLeft($aB, 27.5); [System.Windows.Controls.Canvas]::SetTop($aB, 3)
  foreach ($el in @($aH,$aL,$aB)) { $cAst.Children.Add($el) | Out-Null }

  foreach ($g in @($cWiz,$cPir,$cDet,$cChf,$cAst)) { $c.Children.Add($g) | Out-Null }

  return @{
    Canvas = $c; Transform = $tf
    PaperEls = @($tailP,$bodyP,$headP,$lapP,$wP1,$wP2,$pP,$dP,$chP)
    SpotEls  = @($tailS,$scarf,$lapS,$wB,$pB,$dB,$chB,$aB)
    InkStrokeEls = @($tailI,$bodyI,$headI,$armI,$lapI,$wI,$pI,$dI,$chI,$aH,$aL)
    InkFillEls   = @($e1,$e2,$pE)
    SparkEl      = $spark
    Costumes     = @{ wizard = $cWiz; pirate = $cPir; detective = $cDet; chef = $cChf; astronaut = $cAst }
  }
}

$SquadLayer = Find-El $FoxWin 'SquadLayer'
$MiniFoxRefs = @(
  (New-MiniFoxCanvas 0),
  (New-MiniFoxCanvas 60)
)
foreach ($m in $MiniFoxRefs) { $SquadLayer.Children.Add($m.Canvas) | Out-Null }

# =====================================================================
#  WARM PAPER PALETTE ENGINE (ZERO NEON, ZERO GRADIENTS, WCAG AA >= 4.5)
# =====================================================================
function Get-Palette {
  if ($State.Paper -eq 'light') {
    return @{
      Bg      = Hex-Brush '#F5F1E8'
      Surface = Hex-Brush '#EBE5D8'
      Ink     = Hex-Brush '#29261F'
      Muted   = Hex-Brush '#6B6558'
      Accent  = Hex-Brush '#C4623F'
      PriBg   = Hex-Brush '#A94B2B'
      PriFg   = Hex-Brush '#F5F1E8'
      Rule    = Hex-Brush '#D8CFBE'
      Line    = Hex-Brush '#B8AD99'
    }
  }
  return @{
    Bg      = Hex-Brush '#262521'
    Surface = Hex-Brush '#312F2A'
    Ink     = Hex-Brush '#EEE9DD'
    Muted   = Hex-Brush '#ABA597'
    Accent  = Hex-Brush '#D97B57'
    PriBg   = Hex-Brush '#D97B57'
    PriFg   = Hex-Brush '#262521'
    Rule    = Hex-Brush '#3D3A33'
    Line    = Hex-Brush '#59554B'
  }
}

function Apply-ThemePalette {
  $p = Get-Palette

  # Main Fox brushes
  foreach ($n in @('FoxTailPaper','FoxBodyPaper','FoxHeadPaper','LaptopPaper','CapPaper','MugPaper','WizBrimPaper','WizConePaper','PirHatPaper','DetBrimPaper','DetCrownPaper','ChefPaper')) {
    (Find-El $FoxWin $n).Fill = $p.Bg
  }
  foreach ($n in @('FoxTailSpot','FoxScarfSpot','FoxEarLSpot','FoxEarRSpot','LaptopScreen','CapStripe1','CapStripe2','CapPomSpot','MugBand','WizBand','PirBand','DetBand','ChefBand','AstroBall','PlaneFill')) {
    (Find-El $FoxWin $n).Fill = $p.Accent
  }
  foreach ($n in @('FoxTailInk','FoxLegsInk','FoxBodyInk','FoxScarfInk','FoxArmsIdle','FoxArmWave','FoxHeadInk','EyesClosed','FoxSmile','GlassL','GlassR','GlassBridge','CodeArms','LaptopInk','CapInk','CapPomInk','MugInk','WizInk','PirInk','PirStrap','DetInk','ChefInk','AstroHelmet','AstroGlint','AstroAnt','PlaneInk')) {
    (Find-El $FoxWin $n).Stroke = $p.Ink
  }
  foreach ($n in @('EyeL','EyeR','FoxNose','PirSkull','PirPatch')) {
    (Find-El $FoxWin $n).Fill = $p.Ink
  }
  foreach ($n in @('FoxWaveSpark','CodeSparkA','CodeSparkB','SteamA','SteamB','WizStar')) {
    (Find-El $FoxWin $n).Stroke = $p.Accent
  }
  (Find-El $FoxWin 'HorizonLine').Stroke = $p.Muted
  (Find-El $FoxWin 'HorizonDash').Stroke = $p.Muted

  $pill = Find-El $FoxWin 'StatusPill'
  $pill.Background = $p.Bg
  $pill.BorderBrush = $p.Line
  (Find-El $FoxWin 'StatusText').Foreground = $p.Ink

  # Mini foxes
  foreach ($m in $MiniFoxRefs) {
    foreach ($el in $m.PaperEls) { $el.Fill = $p.Bg }
    foreach ($el in $m.SpotEls) { $el.Fill = $p.Accent }
    foreach ($el in $m.InkStrokeEls) { $el.Stroke = $p.Ink }
    foreach ($el in $m.InkFillEls) { $el.Fill = $p.Ink }
    $m.SparkEl.Stroke = $p.Accent
  }

  # Studio Popover brushes
  $frame = Find-El $StudioWin 'StudioFrame'
  $frame.Background = $p.Bg
  $frame.BorderBrush = $p.Line
  (Find-El $StudioWin 'HdrTitle').Foreground = $p.Ink
  (Find-El $StudioWin 'HdrSub').Foreground = $p.Muted
  $btnPaper = Find-El $StudioWin 'BtnPaper'
  $btnPaper.Content = if ($State.Paper -eq 'light') { '深色纸' } else { '浅色纸' }
  $btnPaper.Foreground = $p.Ink
  (Find-El $StudioWin 'BtnClose').Foreground = $p.Muted

  foreach ($rn in @('Rule1','Rule2','Rule3')) { (Find-El $StudioWin $rn).BorderBrush = $p.Rule }
  (Find-El $StudioWin 'StatPrimary').Foreground = $p.Ink
  (Find-El $StudioWin 'StatSecondary').Foreground = $p.Muted
  (Find-El $StudioWin 'LblCostume').Foreground = $p.Ink
  (Find-El $StudioWin 'LblElem').Foreground = $p.Ink
  (Find-El $StudioWin 'FooterHint').Foreground = $p.Muted

  $shuf = Find-El $StudioWin 'BtnShuffle'
  $shuf.Background = $p.PriBg
  $shuf.Foreground = $p.PriFg

  foreach ($bn in @('BtnSquad','BtnPlane','BtnCocoa','BtnElemFold','BtnAutoModel')) {
    (Find-El $StudioWin $bn).Foreground = $p.Ink
  }

  $tb = Find-El $StudioWin 'ToastBar'
  $tb.Background = $p.Surface
  $tb.BorderBrush = $p.Accent
  (Find-El $StudioWin 'ToastText').Foreground = $p.Ink

  Rebuild-CostumeButtons
  Rebuild-ElementButtons
  Rebuild-WallpaperGrid
}

# =====================================================================
#  FOX POSE, COSTUME, SQUAD & PAPER PLANE RENDERER
# =====================================================================
function Show-Toast {
  param([string]$Msg, [int]$Seconds = 4)
  $State.StatusNote = $Msg
  $State.StatusUntil = (Get-Date).AddSeconds($Seconds)
  $tb = Find-El $StudioWin 'ToastBar'
  (Find-El $StudioWin 'ToastText').Text = $Msg
  $tb.Visibility = 'Visible'
  Update-StatusPill
}

function Launch-PaperPlane {
  $State.PlaneStep = 0
  (Find-El $FoxWin 'PaperPlane').Visibility = 'Visible'
}

function Trigger-Wave {
  param([int]$Ms = 1500)
  $State.Anim = 'wave'
  $State.AnimUntil = (Get-Date).AddMilliseconds($Ms)
  Render-FoxVisuals
}

function Resolve-RestingAnim {
  if ($State.WorkRunning) { return $State.WorkPhase }
  if ($State.ManualCocoa -or $State.QuotaDeplete) { return 'cocoa' }
  return 'idle'
}

function Update-StatusPill {
  $txt = Find-El $FoxWin 'StatusText'
  $pill = Find-El $FoxWin 'StatusPill'
  $now = Get-Date
  if ($State.StatusNote -and $now -lt $State.StatusUntil) {
    $txt.Text = $State.StatusNote
    $pill.Opacity = 0.96
    return
  }
  $squadN = [math]::Max($State.LiveSquad, $State.DemoSquad)
  $qStr = if ($State.QuotaPct -ge 0) { " · $($State.QuotaPct)%" } else { '' }
  if ($State.WorkRunning) {
    $act = if ($State.WorkPhase -eq 'peek') { '查资料中' } else { '敲代码中' }
    if ($squadN -gt 0) { $txt.Text = "$act · $squadN 分身$qStr" } else { $txt.Text = "$act$qStr" }
    $pill.Opacity = 0.94
  } elseif ($State.ManualCocoa -or $State.QuotaDeplete) {
    $txt.Text = if ($State.QuotaDeplete) { "额度见底 · 喝热可可$qStr" } else { '戴睡帽喝热可可中' }
    $pill.Opacity = 0.92
  } elseif ($squadN -gt 0) {
    $txt.Text = "$squadN 只迷你分身演练中$qStr"
    $pill.Opacity = 0.92
  } else {
    $txt.Text = "小奇点$qStr · 点我开工坊"
    $pill.Opacity = if ($FoxWin.IsMouseOver) { 0.95 } else { 0.72 }
  }
}

function Render-FoxVisuals {
  $now = Get-Date
  if ($State.AnimUntil -gt [DateTime]::MinValue -and $now -ge $State.AnimUntil) {
    $State.AnimUntil = [DateTime]::MinValue
    $State.Anim = Resolve-RestingAnim
  }
  $anim = $State.Anim
  $f = $State.Frame

  $isCoding = ($anim -eq 'coding')
  $isPeek   = ($anim -eq 'peek')
  $isCocoa  = ($anim -eq 'cocoa')
  $isWave   = ($anim -eq 'wave')

  (Find-El $FoxWin 'CodingLayer').Visibility = if ($isCoding) { 'Visible' } else { 'Collapsed' }
  (Find-El $FoxWin 'PeekLayer').Visibility   = if ($isPeek)   { 'Visible' } else { 'Collapsed' }
  (Find-El $FoxWin 'CocoaLayer').Visibility  = if ($isCocoa)  { 'Visible' } else { 'Collapsed' }
  (Find-El $FoxWin 'FoxArmsIdle').Visibility = if ($isCoding -or $isWave -or $isCocoa) { 'Collapsed' } else { 'Visible' }
  (Find-El $FoxWin 'FoxArmWave').Visibility  = if ($isWave) { 'Visible' } else { 'Collapsed' }
  (Find-El $FoxWin 'FoxWaveSpark').Visibility = if ($isWave -and ($f % 2 -eq 0)) { 'Visible' } else { 'Collapsed' }

  # Blink occasionally during idle; peaceful closed eyes in cocoa
  $blink = ($anim -eq 'idle' -and ($f % 17 -eq 0))
  (Find-El $FoxWin 'EyesOpen').Visibility   = if ($isCocoa -or $blink) { 'Collapsed' } else { 'Visible' }
  (Find-El $FoxWin 'EyesClosed').Visibility = if ($isCocoa -or $blink) { 'Visible' } else { 'Collapsed' }

  # Stepped sparks / steam alternating
  if ($isCoding) {
    (Find-El $FoxWin 'CodeSparkA').Visibility = if ($f % 2 -eq 0) { 'Visible' } else { 'Collapsed' }
    (Find-El $FoxWin 'CodeSparkB').Visibility = if ($f % 2 -eq 1) { 'Visible' } else { 'Collapsed' }
  }
  if ($isCocoa) {
    (Find-El $FoxWin 'SteamA').Visibility = if ($f % 2 -eq 0) { 'Visible' } else { 'Collapsed' }
    (Find-El $FoxWin 'SteamB').Visibility = if ($f % 2 -eq 1) { 'Visible' } else { 'Collapsed' }
  }

  # Gentle stepped stop-motion bob (0px or -1.5px, hop -4px on wave)
  $bob = Find-El $FoxWin 'MainFoxBob'
  if ($isWave) { $bob.Y = if ($f % 2 -eq 0) { -4.5 } else { 0 } }
  elseif ($isCoding) { $bob.Y = if ($f % 2 -eq 0) { -1.2 } else { 0.4 } }
  else { $bob.Y = if (($f % 6) -lt 3) { 0 } else { -1.0 } }

  # Costumes (hidden cleanly while wearing sleeping nightcap in cocoa)
  $cos = $State.Costume
  (Find-El $FoxWin 'MainCostumeLayer').Visibility = if ($isCocoa) { 'Collapsed' } else { 'Visible' }
  foreach ($pair in @(@('wizard','CostumeWizard'),@('pirate','CostumePirate'),@('detective','CostumeDetective'),@('chef','CostumeChef'),@('astronaut','CostumeAstronaut'))) {
    (Find-El $FoxWin $pair[1]).Visibility = if (-not $isCocoa -and $cos -eq $pair[0]) { 'Visible' } else { 'Collapsed' }
  }

  # Mini Subagent Foxes + matching squad costumes!
  $squadN = [math]::Min(2, [math]::Max($State.LiveSquad, $State.DemoSquad))
  $SquadLayer.Visibility = if ($squadN -gt 0) { 'Visible' } else { 'Collapsed' }
  for ($i = 0; $i -lt $MiniFoxRefs.Count; $i++) {
    $m = $MiniFoxRefs[$i]
    $m.Canvas.Visibility = if ($i -lt $squadN) { 'Visible' } else { 'Collapsed' }
    if ($i -lt $squadN) {
      $m.Transform.Y = if ((($f + $i) % 2) -eq 0) { -1.4 } else { 0.3 }
      $m.SparkEl.Visibility = if ((($f + $i) % 2) -eq 0) { 'Visible' } else { 'Collapsed' }
      foreach ($ck in $m.Costumes.Keys) {
        $m.Costumes[$ck].Visibility = if ($cos -eq $ck) { 'Visible' } else { 'Collapsed' }
      }
    }
  }

  # Flying stepped paper plane arc (8 frames)
  $pl = Find-El $FoxWin 'PaperPlane'
  if ($State.PlaneStep -ge 0) {
    $pts = @(
      @(0, 4, -18), @(18, -6, -12), @(40, -14, -6), @(64, -17, -2),
      @(88, -14, 4), @(110, -7, 10), @(128, 2, 16), @(142, 10, 22)
    )
    if ($State.PlaneStep -lt $pts.Count) {
      $pt = $pts[$State.PlaneStep]
      (Find-El $FoxWin 'PlaneMove').X = $pt[0]
      (Find-El $FoxWin 'PlaneMove').Y = $pt[1]
      (Find-El $FoxWin 'PlaneRot').Angle = $pt[2]
      $pl.Visibility = 'Visible'
      $State.PlaneStep++
    } else {
      $State.PlaneStep = -1
      $pl.Visibility = 'Collapsed'
    }
  } else {
    $pl.Visibility = 'Collapsed'
  }
  Update-StatusPill
}

# =====================================================================
#  MINI STUDIO POPOVER DYNAMIC CONTROLS
# =====================================================================
$CostumeDefs = @(
  @{ Key='none'; Label='原版' },
  @{ Key='wizard'; Label='巫师' },
  @{ Key='pirate'; Label='海盗' },
  @{ Key='detective'; Label='侦探' },
  @{ Key='chef'; Label='主厨' },
  @{ Key='astronaut'; Label='宇航' }
)

function Set-SquadCostume {
  param([string]$Key)
  $State.Costume = $Key
  if ($State.ManualCocoa) { $State.ManualCocoa = $false; $State.Anim = Resolve-RestingAnim }
  Invoke-StudioCli @('set-pref', 'foxCostume', $Key) | Out-Null
  Rebuild-CostumeButtons
  Trigger-Wave 1200
  $lbl = ($CostumeDefs | Where-Object { $_.Key -eq $Key } | Select-Object -First 1).Label
  Show-Toast $(if ($Key -eq 'none') { '整支小队已换回原版红围巾' } else { "整支小队已换上「$lbl」装扮" })
}

function Rebuild-CostumeButtons {
  $p = Get-Palette
  $grid = Find-El $StudioWin 'CostumeGrid'
  $grid.Children.Clear()
  foreach ($cd in $CostumeDefs) {
    $isAct = ($State.Costume -eq $cd.Key)
    $b = New-Object System.Windows.Controls.Button
    $b.Content = $cd.Label
    $b.Tag = $cd.Key
    $b.Cursor = [System.Windows.Input.Cursors]::Hand
    $b.Margin = New-Object System.Windows.Thickness(2, 0, 2, 0)
    $b.Padding = New-Object System.Windows.Thickness(2, 4, 2, 4)
    $b.FontFamily = New-Object System.Windows.Media.FontFamily('Microsoft YaHei UI')
    $b.FontSize = 11
    $b.BorderThickness = New-Object System.Windows.Thickness(1)
    $b.Background = if ($isAct) { $p.Surface } else { [System.Windows.Media.Brushes]::Transparent }
    $b.BorderBrush = if ($isAct) { $p.Accent } else { $p.Line }
    $b.Foreground = $p.Ink
    $b.FontWeight = if ($isAct) { 'SemiBold' } else { 'Normal' }
    $b.Add_Click({ param($s, $e) Set-SquadCostume ([string]$s.Tag) })
    $grid.Children.Add($b) | Out-Null
  }
}

function Rebuild-ElementButtons {
  $p = Get-Palette
  $grid = Find-El $StudioWin 'ElemGrid'
  $grid.Children.Clear()
  $elems = if ($State.Elements.Count -gt 0) { $State.Elements } else {
    @(
      @{ key='hydrogen'; symbol='H'; cnName='氢' },
      @{ key='helium'; symbol='He'; cnName='氦' },
      @{ key='carbon'; symbol='C'; cnName='碳' },
      @{ key='neon'; symbol='Ne'; cnName='氖' },
      @{ key='orchestrator'; symbol='Or'; cnName='合奏' },
      @{ key='atelier'; symbol='At'; cnName='画室' }
    )
  }
  foreach ($el in $elems) {
    $isAct = ($State.ActiveElem -eq $el.key)
    $b = New-Object System.Windows.Controls.Button
    $b.Content = "$($el.symbol)"
    $b.ToolTip = "$($el.cnName) · 点击直接写入 DIY 主题工坊"
    $b.Tag = $el.key
    $b.Cursor = [System.Windows.Input.Cursors]::Hand
    $b.Margin = New-Object System.Windows.Thickness(2, 0, 2, 0)
    $b.Padding = New-Object System.Windows.Thickness(2, 4, 2, 4)
    $b.FontFamily = New-Object System.Windows.Media.FontFamily('Songti SC, SimSun, Serif')
    $b.FontSize = 12
    $b.FontWeight = 'Bold'
    $b.BorderThickness = New-Object System.Windows.Thickness(1)
    $b.Background = if ($isAct) { $p.Surface } else { [System.Windows.Media.Brushes]::Transparent }
    $b.BorderBrush = if ($isAct) { $p.Accent } else { $p.Line }
    $b.Foreground = $p.Ink
    $b.Add_Click({
      param($s, $e)
      $k = [string]$s.Tag
      $res = Invoke-StudioCli @('apply-element', $k)
      if ($res -and $res.ok) {
        $State.ActiveElem = $k
        Rebuild-ElementButtons
        Trigger-Wave 1200
        Launch-PaperPlane
        Show-Toast "已切至「$($res.symbol) · $($res.cnName)」→ DIY 主题工坊"
      }
    })
    $grid.Children.Add($b) | Out-Null
  }
  (Find-El $StudioWin 'BtnAutoModel').Content = if ($State.AutoSwitch) { '随模型换装：开' } else { '随模型换装：关' }
  (Find-El $StudioWin 'BtnElemFold').Content = if ($State.ElemExpanded) { '收起' } else { '展开' }
  $grid.Visibility = if ($State.ElemExpanded) { 'Visible' } else { 'Collapsed' }
}

$ThumbCache = @{}
function Rebuild-WallpaperGrid {
  $p = Get-Palette
  $grid = Find-El $StudioWin 'WallpaperGrid'
  $grid.Children.Clear()
  foreach ($wp in $State.Gallery) {
    $isAct = [bool]$wp.active
    $card = New-Object System.Windows.Controls.Border
    $card.Margin = New-Object System.Windows.Thickness(3)
    $card.CornerRadius = New-Object System.Windows.CornerRadius(7)
    $card.BorderThickness = New-Object System.Windows.Thickness($(if ($isAct) { 1.6 } else { 1.0 }))
    $card.BorderBrush = if ($isAct) { $p.Accent } else { $p.Rule }
    $card.Background = if ($isAct) { $p.Surface } else { $p.Bg }
    $card.Cursor = [System.Windows.Input.Cursors]::Hand
    $card.ClipToBounds = $true
    $card.Tag = $wp.id

    $sp = New-Object System.Windows.Controls.StackPanel
    $img = New-Object System.Windows.Controls.Image
    $img.Height = 72
    $img.Stretch = 'UniformToFill'
    $tPath = [string]$wp.thumbPath
    if (-not $ThumbCache.ContainsKey($tPath)) {
      $ThumbCache[$tPath] = Load-ThumbImage $tPath
    }
    if ($ThumbCache[$tPath]) { $img.Source = $ThumbCache[$tPath] }
    $sp.Children.Add($img) | Out-Null

    $meta = New-Object System.Windows.Controls.StackPanel
    $meta.Margin = New-Object System.Windows.Thickness(6, 4, 6, 5)
    $t1 = New-Object System.Windows.Controls.TextBlock
    $t1.Text = [string]$wp.title
    $t1.FontFamily = New-Object System.Windows.Media.FontFamily('Microsoft YaHei UI')
    $t1.FontSize = 11
    $t1.FontWeight = 'SemiBold'
    $t1.Foreground = $p.Ink
    $t1.TextTrimming = 'CharacterEllipsis'
    $t2 = New-Object System.Windows.Controls.TextBlock
    $t2.Text = if ($isAct) { "$($wp.category) · 当前" } else { [string]$wp.category }
    $t2.FontFamily = New-Object System.Windows.Media.FontFamily('Microsoft YaHei UI')
    $t2.FontSize = 9.5
    $t2.Foreground = if ($isAct) { $p.Accent } else { $p.Muted }
    $meta.Children.Add($t1) | Out-Null
    $meta.Children.Add($t2) | Out-Null
    $sp.Children.Add($meta) | Out-Null
    $card.Child = $sp

    $card.Add_MouseLeftButtonUp({
      param($s, $e)
      $id = [string]$s.Tag
      $res = Invoke-StudioCli @('apply-wp', $id, 'both', 'true')
      if ($res -and $res.ok) {
        foreach ($g in $State.Gallery) { $g.active = ($g.id -eq $id) }
        Rebuild-WallpaperGrid
        Trigger-Wave 1300
        Launch-PaperPlane
        Show-Toast "已换「$($res.title)」→ DIY 主题工坊（主页+聊天）"
      }
    })
    $grid.Children.Add($card) | Out-Null
  }
}

function Update-TelemetryUI {
  $qText = if ($State.QuotaPct -ge 0) { "周额度 $($State.QuotaPct)%" } else { '额度同步中' }
  $tokStr = Format-TokCount $State.TokensToday
  (Find-El $StudioWin 'StatPrimary').Text = "今日 $($State.StepsToday) 步 · $tokStr tok · $qText"
}

# =====================================================================
#  POSITIONING & POPOVER TOGGLE
# =====================================================================
function Position-StudioBesideFox {
  $wa = [System.Windows.SystemParameters]::WorkArea
  $left = $FoxWin.Left - $StudioWin.Width + 112
  if ($left -lt ($wa.Left + 8)) { $left = $FoxWin.Left }
  if (($left + $StudioWin.Width) -gt ($wa.Right - 8)) { $left = $wa.Right - $StudioWin.Width - 8 }
  $top = $FoxWin.Top - $StudioWin.Height - 6
  if ($top -lt ($wa.Top + 8)) { $top = $FoxWin.Top + $FoxWin.Height + 4 }
  if (($top + $StudioWin.Height) -gt ($wa.Bottom - 8)) { $top = $wa.Bottom - $StudioWin.Height - 8 }
  $StudioWin.Left = [math]::Max($wa.Left + 6, $left)
  $StudioWin.Top  = [math]::Max($wa.Top + 6, $top)
}

function Toggle-StudioPopover {
  param([switch]$ForceOpen)
  if ($StudioWin.Visibility -eq 'Visible' -and -not $ForceOpen) {
    $StudioWin.Hide()
  } else {
    Position-StudioBesideFox
    Update-TelemetryUI
    $StudioWin.Topmost = $State.Topmost
    $StudioWin.Show()
    $StudioWin.Activate() | Out-Null
  }
}

# Restore saved desktop coordinates safely within current WorkArea
$wa = [System.Windows.SystemParameters]::WorkArea
$savedPos = Read-JsonFile $PosFile $null
$initLeft = $wa.Right - $FoxWin.Width - 22
$initTop  = $wa.Bottom - $FoxWin.Height - 28
if ($savedPos -and $null -ne $savedPos.left -and $null -ne $savedPos.top) {
  $initLeft = [math]::Min([math]::Max($wa.Left, [double]$savedPos.left), $wa.Right - 80)
  $initTop  = [math]::Min([math]::Max($wa.Top,  [double]$savedPos.top),  $wa.Bottom - 60)
}
$FoxWin.Left = $initLeft
$FoxWin.Top  = $initTop

# =====================================================================
#  MOUSE DRAG vs SINGLE-CLICK ON TRANSPARENT DESK FOX
# =====================================================================
$script:isDragging = $false
$script:dragMoved  = $false
$script:downScreen = New-Object System.Windows.Point(0, 0)
$script:winStart   = New-Object System.Windows.Point(0, 0)

$FoxRoot = Find-El $FoxWin 'FoxRoot'
$FoxRoot.Add_MouseEnter({ Update-StatusPill })
$FoxRoot.Add_MouseLeave({ Update-StatusPill })

$FoxRoot.Add_MouseLeftButtonDown({
  param($s, $e)
  $script:isDragging = $true
  $script:dragMoved = $false
  $pt = $FoxWin.PointToScreen($e.GetPosition($FoxWin))
  $script:downScreen = $pt
  $script:winStart = New-Object System.Windows.Point($FoxWin.Left, $FoxWin.Top)
  $FoxRoot.CaptureMouse() | Out-Null
})

$FoxRoot.Add_MouseMove({
  param($s, $e)
  if (-not $script:isDragging) { return }
  $pt = $FoxWin.PointToScreen($e.GetPosition($FoxWin))
  $dx = $pt.X - $script:downScreen.X
  $dy = $pt.Y - $script:downScreen.Y
  if (-not $script:dragMoved -and ([math]::Sqrt($dx*$dx + $dy*$dy) -ge 6)) {
    $script:dragMoved = $true
  }
  if ($script:dragMoved) {
    $FoxWin.Left = $script:winStart.X + $dx
    $FoxWin.Top  = $script:winStart.Y + $dy
    if ($StudioWin.Visibility -eq 'Visible') { Position-StudioBesideFox }
  }
})

$FoxRoot.Add_MouseLeftButtonUp({
  param($s, $e)
  if (-not $script:isDragging) { return }
  $script:isDragging = $false
  $FoxRoot.ReleaseMouseCapture()
  if ($script:dragMoved) {
    Write-JsonFile $PosFile @{ left = [math]::Round($FoxWin.Left); top = [math]::Round($FoxWin.Top) }
  } else {
    Trigger-Wave 900
    Toggle-StudioPopover
  }
})

# =====================================================================
#  RIGHT-CLICK CONTEXT MENU & SYSTEM TRAY ICON
# =====================================================================
function Exit-FloatApp {
  try { $Script:Tray.Visible = $false; $Script:Tray.Dispose() } catch {}
  try { $StudioWin.Close() } catch {}
  try { $FoxWin.Close() } catch {}
  try { if ($mutex) { $mutex.ReleaseMutex(); $mutex.Dispose() } } catch {}
  [System.Windows.Application]::Current.Shutdown()
}

$ctx = New-Object System.Windows.Controls.ContextMenu
$addMenuItem = {
  param([string]$Header, [scriptblock]$Action)
  $mi = New-Object System.Windows.Controls.MenuItem
  $mi.Header = $Header
  $mi.Add_Click($Action)
  return $mi
}
$ctx.Items.Add((& $addMenuItem '打开 / 收起迷你主题工坊' { Toggle-StudioPopover })) | Out-Null
$ctx.Items.Add((& $addMenuItem '随缘换一张 4K 壁纸' {
  $res = Invoke-StudioCli @('shuffle')
  if ($res -and $res.ok) {
    foreach ($g in $State.Gallery) { $g.active = ($g.id -eq $res.id) }
    Rebuild-WallpaperGrid; Trigger-Wave 1300; Launch-PaperPlane
    Show-Toast "已随缘换上「$($res.title)」"
  }
})) | Out-Null

$cosMenu = New-Object System.Windows.Controls.MenuItem
$cosMenu.Header = '整支小队换装'
foreach ($cd in $CostumeDefs) {
  $sub = New-Object System.Windows.Controls.MenuItem
  $sub.Header = $cd.Label; $sub.Tag = $cd.Key
  $sub.Add_Click({ param($s,$e) Set-SquadCostume ([string]$s.Tag) })
  $cosMenu.Items.Add($sub) | Out-Null
}
$ctx.Items.Add($cosMenu) | Out-Null
$ctx.Items.Add((& $addMenuItem '演练：召唤迷你分身 + 扔纸飞机' {
  $State.ManualCocoa = $false
  $State.DemoSquad = if ($State.DemoSquad -gt 0) { 0 } else { 2 }
  if ($State.DemoSquad -gt 0) { $State.Anim = 'coding'; $State.AnimUntil = (Get-Date).AddSeconds(6); Launch-PaperPlane }
  else { $State.Anim = Resolve-RestingAnim }
  Render-FoxVisuals
})) | Out-Null
$ctx.Items.Add((& $addMenuItem '预览：戴睡帽喝热可可' {
  $State.ManualCocoa = -not $State.ManualCocoa
  if ($State.ManualCocoa) { $State.DemoSquad = 0; $State.Anim = 'cocoa'; $State.AnimUntil = [DateTime]::MinValue }
  else { $State.Anim = Resolve-RestingAnim }
  Render-FoxVisuals
})) | Out-Null
$ctx.Items.Add((& $addMenuItem '切换深色纸 / 浅色纸' {
  $State.Paper = if ($State.Paper -eq 'light') { 'dark' } else { 'light' }
  Invoke-StudioCli @('set-pref', 'studioPaper', $State.Paper) | Out-Null
  Apply-ThemePalette
})) | Out-Null
$ctx.Items.Add((& $addMenuItem '保持置顶（开关）' {
  $State.Topmost = -not $State.Topmost
  $FoxWin.Topmost = $State.Topmost
  $StudioWin.Topmost = $State.Topmost
  Show-Toast $(if ($State.Topmost) { '已恢复桌面置顶' } else { '已取消置顶' }) 2
})) | Out-Null
$ctx.Items.Add((New-Object System.Windows.Controls.Separator)) | Out-Null
$ctx.Items.Add((& $addMenuItem '退出桌面悬浮小墨狐' { Exit-FloatApp })) | Out-Null
$FoxRoot.ContextMenu = $ctx

# Wire Mini Studio Buttons
(Find-El $StudioWin 'BtnClose').Add_Click({ $StudioWin.Hide() })
(Find-El $StudioWin 'BtnPaper').Add_Click({
  $State.Paper = if ($State.Paper -eq 'light') { 'dark' } else { 'light' }
  Invoke-StudioCli @('set-pref', 'studioPaper', $State.Paper) | Out-Null
  Apply-ThemePalette
})
(Find-El $StudioWin 'BtnShuffle').Add_Click({
  $res = Invoke-StudioCli @('shuffle')
  if ($res -and $res.ok) {
    foreach ($g in $State.Gallery) { $g.active = ($g.id -eq $res.id) }
    Rebuild-WallpaperGrid; Trigger-Wave 1300; Launch-PaperPlane
    Show-Toast "已随缘换上「$($res.title)」→ DIY 主题工坊"
  }
})
(Find-El $StudioWin 'BtnSquad').Add_Click({
  $State.ManualCocoa = $false
  $State.DemoSquad = if ($State.DemoSquad -gt 0) { 0 } else { 2 }
  (Find-El $StudioWin 'BtnSquad').Content = if ($State.DemoSquad -gt 0) { '收队' } else { '小队' }
  if ($State.DemoSquad -gt 0) {
    $State.Anim = 'coding'; $State.AnimUntil = (Get-Date).AddSeconds(6)
    Launch-PaperPlane
    Show-Toast '召唤 2 只迷你分身一起敲代码，纸飞机出发！'
  } else {
    $State.Anim = Resolve-RestingAnim
    Show-Toast '迷你分身收工啦' 2
  }
  Render-FoxVisuals
})
(Find-El $StudioWin 'BtnPlane').Add_Click({ Launch-PaperPlane; Show-Toast '手绘纸飞机出发！' 2 })
(Find-El $StudioWin 'BtnCocoa').Add_Click({
  $State.ManualCocoa = -not $State.ManualCocoa
  if ($State.ManualCocoa) {
    $State.DemoSquad = 0; (Find-El $StudioWin 'BtnSquad').Content = '小队'
    $State.Anim = 'cocoa'; $State.AnimUntil = [DateTime]::MinValue
    Show-Toast '戴上睡帽喝杯热可可，歇一会儿吧'
  } else {
    $State.Anim = Resolve-RestingAnim
    Show-Toast '喝完可可，精神满满！' 2
  }
  Render-FoxVisuals
})
(Find-El $StudioWin 'BtnElemFold').Add_Click({
  $State.ElemExpanded = -not $State.ElemExpanded
  Rebuild-ElementButtons
})
(Find-El $StudioWin 'BtnAutoModel').Add_Click({
  $State.AutoSwitch = -not $State.AutoSwitch
  Invoke-StudioCli @('set-pref', 'autoSwitchByModel', $(if ($State.AutoSwitch) { 'true' } else { 'false' })) | Out-Null
  if ($State.AutoSwitch) { $State.ElemExpanded = $true }
  Rebuild-ElementButtons
  Show-Toast $(if ($State.AutoSwitch) { '已开启随模型自动换装' } else { '已关闭随模型换装' })
})
$StudioWin.Add_KeyDown({ param($s,$e) if ($e.Key -eq 'Escape') { $StudioWin.Hide() } })

# =====================================================================
#  LIVE POLLING & STEPPED STOP-MOTION TIMERS
# =====================================================================
function Poll-RuntimeFiles {
  $nowMs = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
  $prefs = Read-JsonFile $PrefsFile $null
  if ($prefs) {
    $paper = if ($prefs.studioPaper -eq 'light') { 'light' } else { 'dark' }
    $cos = if ($prefs.foxCostume) { [string]$prefs.foxCostume } else { 'none' }
    if ($paper -ne $State.Paper) { $State.Paper = $paper; Apply-ThemePalette }
    if ($cos -ne $State.Costume) { $State.Costume = $cos; Rebuild-CostumeButtons }
    $State.AutoSwitch = [bool]$prefs.autoSwitchByModel
    if ($prefs.activeElement) { $State.ActiveElem = [string]$prefs.activeElement }
  }

  $ms = Read-JsonFile $ModelStateFile $null
  if ($ms) {
    $fresh = ($ms.updatedAt -and (($nowMs - [long]$ms.updatedAt) -lt 18000))
    $wasRunning = $State.WorkRunning
    $State.WorkRunning = ($fresh -and $ms.workState -eq 'running')
    $State.WorkPhase = if ($ms.workPhase -eq 'peek') { 'peek' } else { 'coding' }
    $subs = 0
    if ($ms.subagents) {
      foreach ($p in $ms.subagents.PSObject.Properties) {
        if ($p.Value -and $p.Value.updatedAt -and (($nowMs - [long]$p.Value.updatedAt) -lt 60000)) { $subs++ }
      }
    }
    $State.LiveSquad = $subs
    if ($ms.lastPaperPlaneAt -and ([long]$ms.lastPaperPlaneAt -gt $State.LastPlaneAt)) {
      $first = ($State.LastPlaneAt -eq 0)
      $State.LastPlaneAt = [long]$ms.lastPaperPlaneAt
      if (-not $first -and (($nowMs - $State.LastPlaneAt) -lt 15000)) { Launch-PaperPlane }
    }
    if ($State.WorkRunning) {
      $State.Anim = $State.WorkPhase
      $State.AnimUntil = [DateTime]::MinValue
    } elseif ($wasRunning) {
      Trigger-Wave 1400
    } elseif ($State.AnimUntil -eq [DateTime]::MinValue) {
      $State.Anim = Resolve-RestingAnim
    }
  }

  $uc = Read-JsonFile $UsageCacheFile $null
  if ($uc -and $uc.groups) {
    $minPct = 100
    $primaryPct = -1
    foreach ($g in $uc.groups) {
      foreach ($b in $g.buckets) {
        $pct = -1
        if ($null -ne $b.fraction) { $pct = [int][math]::Round([double]$b.fraction * 100) }
        elseif ($null -ne $b.remainingPercent) { $pct = [int]$b.remainingPercent }
        if ($pct -ge 0) {
          if ($primaryPct -lt 0) { $primaryPct = $pct }
          if ($pct -lt $minPct) { $minPct = $pct }
        }
      }
    }
    $State.QuotaPct = $primaryPct
    $State.QuotaDeplete = ($minPct -le 5)
  }

  # Wake signal from second launch attempt -> pop open Mini Studio & wave!
  if ($wakeEvent -and $wakeEvent.WaitOne(0)) {
    Trigger-Wave 1200
    Toggle-StudioPopover -ForceOpen
  }
}

Apply-ThemePalette
Update-TelemetryUI
Render-FoxVisuals

# =====================================================================
#  OPTIONAL HEADLESS PREVIEW CAPTURE MODE (for visual QA!)
# =====================================================================
if ($isCapture) {
  if (-not (Test-Path $CapturePreviewDir)) { New-Item -ItemType Directory -Path $CapturePreviewDir -Force | Out-Null }

  function Save-VisualPng {
    param([System.Windows.FrameworkElement]$El, [int]$W, [int]$H, [string]$OutPath)
    $El.Measure((New-Object System.Windows.Size($W, $H)))
    $El.Arrange((New-Object System.Windows.Rect(0, 0, $W, $H)))
    $El.UpdateLayout()
    $rtb = New-Object System.Windows.Media.Imaging.RenderTargetBitmap($W, $H, 96, 96, [System.Windows.Media.PixelFormats]::Pbgra32)
    $rtb.Render($El)
    $enc = New-Object System.Windows.Media.Imaging.PngBitmapEncoder
    $enc.Frames.Add([System.Windows.Media.Imaging.BitmapFrame]::Create($rtb))
    $fs = [System.IO.File]::Create($OutPath)
    $enc.Save($fs)
    $fs.Close()
  }

  # 1. Floating Transparent Wizard Fox + 2 Mini Wizard Foxes + Paper Plane (Dark)
  $State.Paper = 'dark'; $State.Costume = 'wizard'; $State.DemoSquad = 2; $State.Anim = 'coding'; $State.PlaneStep = 3; $State.QuotaPct = 67
  Apply-ThemePalette; Render-FoxVisuals
  Save-VisualPng (Find-El $FoxWin 'FoxRoot') 248 132 (Join-Path $CapturePreviewDir 'v27_float_fox_wizard.png')

  # 2. Floating Transparent Cocoa Nightcap Fox (Light)
  $State.Paper = 'light'; $State.DemoSquad = 0; $State.ManualCocoa = $true; $State.Anim = 'cocoa'; $State.PlaneStep = -1
  Apply-ThemePalette; Render-FoxVisuals
  Save-VisualPng (Find-El $FoxWin 'FoxRoot') 248 132 (Join-Path $CapturePreviewDir 'v27_float_fox_cocoa_light.png')

  # 3. Click-to-Expand Mini Theme Studio Popover (Dark)
  $State.Paper = 'dark'; $State.Costume = 'wizard'; $State.ElemExpanded = $true
  Apply-ThemePalette; Update-TelemetryUI
  Show-Toast '已换上「午夜画室」→ DIY 主题工坊（主页+聊天）' 10
  Save-VisualPng (Find-El $StudioWin 'StudioFrame') 346 496 (Join-Path $CapturePreviewDir 'v27_float_studio_dark.png')

  Write-Output 'CAPTURE_DONE'
  exit 0
}

# =====================================================================
#  SYSTEM TRAY ICON + APP LOOP
# =====================================================================
$Script:Tray = New-Object System.Windows.Forms.NotifyIcon
$Script:Tray.Text = 'Antigravity 小奇点悬浮窗（左键开迷你工坊）'
$bmp = New-Object System.Drawing.Bitmap(16, 16)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = 'AntiAlias'
$g.Clear([System.Drawing.Color]::Transparent)
$brBg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(38, 37, 33))
$brAc = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(217, 123, 87))
$penI = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(238, 233, 221), 1.4)
$g.FillEllipse($brBg, 1, 1, 14, 14)
$g.DrawPolygon($penI, [System.Drawing.Point[]]@(
  (New-Object System.Drawing.Point(3, 9)), (New-Object System.Drawing.Point(4, 3)),
  (New-Object System.Drawing.Point(7, 6)), (New-Object System.Drawing.Point(9, 6)),
  (New-Object System.Drawing.Point(12, 3)), (New-Object System.Drawing.Point(13, 9)),
  (New-Object System.Drawing.Point(8, 13))
))
$g.FillEllipse($brAc, 6, 10, 4, 3)
$g.Dispose()
$Script:Tray.Icon = [System.Drawing.Icon]::FromHandle($bmp.GetHicon())
$Script:Tray.Visible = $true

$trayMenu = New-Object System.Windows.Forms.ContextMenuStrip
$trayMenu.Items.Add('打开 / 收起迷你主题工坊', $null, { Toggle-StudioPopover }) | Out-Null
$trayMenu.Items.Add('随缘换一张 4K 壁纸', $null, {
  $res = Invoke-StudioCli @('shuffle')
  if ($res -and $res.ok) { Show-Toast "已换上「$($res.title)」"; Trigger-Wave 1200; Launch-PaperPlane }
}) | Out-Null
$trayMenu.Items.Add('退出悬浮小墨狐', $null, { Exit-FloatApp }) | Out-Null
$Script:Tray.ContextMenuStrip = $trayMenu
$Script:Tray.Add_MouseClick({
  param($s, $e)
  if ($e.Button -eq [System.Windows.Forms.MouseButtons]::Left) { Toggle-StudioPopover }
})

# Stepped ~5fps animation timer (200ms)
$animTimer = New-Object System.Windows.Threading.DispatcherTimer
$animTimer.Interval = [TimeSpan]::FromMilliseconds(200)
$animTimer.Add_Tick({
  $State.Frame++
  Render-FoxVisuals
})
$animTimer.Start()

# Live runtime state poll (1100ms)
$pollTimer = New-Object System.Windows.Threading.DispatcherTimer
$pollTimer.Interval = [TimeSpan]::FromMilliseconds(1100)
$pollTimer.Add_Tick({ Poll-RuntimeFiles })
$pollTimer.Start()

$app = New-Object System.Windows.Application
$app.ShutdownMode = 'OnExplicitShutdown'
$FoxWin.Show()
$app.Run() | Out-Null
