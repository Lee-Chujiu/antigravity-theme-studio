# Antigravity Theme Studio — Windows Floating Busy Clawd Widget
# Copyright (c) 2026 Lee-Chujiu (初九) · CC BY-NC-SA 4.0 (Non-Commercial): https://github.com/Lee-Chujiu/antigravity-theme-studio
param(
  [string]$CapturePreviewDir = ''
)

$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName PresentationFramework, PresentationCore, WindowsBase, System.Windows.Forms, System.Drawing

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$PluginRoot = Split-Path -Parent $ScriptDir
$RuntimeDir = Join-Path $PluginRoot '.runtime'
$CliPath = Join-Path $ScriptDir 'studio-cli.mjs'
$WorkerPath = Join-Path $ScriptDir 'clawd-worker.mjs'
$PrefsFile = Join-Path $RuntimeDir 'prefs.json'
$ModelStateFile = Join-Path $RuntimeDir 'model-state.json'
$LiveStatusFile = Join-Path $RuntimeDir 'live-status.json'
$UsageCacheFile = Join-Path $RuntimeDir 'usage-cache.json'
$PosFile = Join-Path $RuntimeDir 'float-pos.json'

if (-not (Test-Path $RuntimeDir)) { New-Item -ItemType Directory -Path $RuntimeDir -Force | Out-Null }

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

$NodeExe = (Get-Command node.exe -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty Source)
if (-not $NodeExe) { $NodeExe = 'node' }

function Read-JsonFile {
  param([string]$Path, $Fallback = $null)
  try {
    if (-not (Test-Path $Path)) { return $Fallback }
    $raw = [System.IO.File]::ReadAllText($Path, [System.Text.Encoding]::UTF8)
    if ([string]::IsNullOrWhiteSpace($raw)) { return $Fallback }
    return ($raw | ConvertFrom-Json)
  } catch { return $Fallback }
}

function Write-JsonFile {
  param([string]$Path, $Obj)
  try {
    $json = $Obj | ConvertTo-Json -Depth 6
    [System.IO.File]::WriteAllText($Path, $json, (New-Object System.Text.UTF8Encoding($false)))
  } catch {}
}

function Invoke-NodeJson {
  param([string]$ScriptPath, [string[]]$CliArgs)
  try {
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $NodeExe
    $escaped = @("`"$ScriptPath`"") + ($CliArgs | ForEach-Object { "`"$($_ -replace '"','\"')`"" })
    $psi.Arguments = ($escaped -join ' ')
    $psi.UseShellExecute = $false
    $psi.CreateNoWindow = $true
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $psi.StandardOutputEncoding = [System.Text.Encoding]::UTF8
    $psi.StandardErrorEncoding = [System.Text.Encoding]::UTF8
    $p = [System.Diagnostics.Process]::Start($psi)
    $stdout = $p.StandardOutput.ReadToEnd()
    $p.WaitForExit(25000) | Out-Null
    if ($p.ExitCode -eq 0 -and -not [string]::IsNullOrWhiteSpace($stdout)) {
      return ($stdout | ConvertFrom-Json)
    }
  } catch {}
  return $null
}

function Invoke-StudioCli { param([string[]]$CliArgs) return Invoke-NodeJson $CliPath $CliArgs }

$Script:AsyncOps = New-Object System.Collections.ArrayList
$Script:AsyncSeq = 0

function Start-StudioCliAsync {
  param([string[]]$CliArgs, [scriptblock]$OnDone = $null, [string]$Slot = '')
  if ($Slot) {
    for ($i = $Script:AsyncOps.Count - 1; $i -ge 0; $i--) {
      $old = $Script:AsyncOps[$i]
      if ($old.Slot -eq $Slot) {
        try { if ($old.Proc -and -not $old.Proc.HasExited) { $old.Proc.Kill() } } catch {}
        $Script:AsyncOps.RemoveAt($i)
      }
    }
  }
  $Script:AsyncSeq++
  $mySeq = $Script:AsyncSeq
  try {
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $NodeExe
    $escaped = @("`"$CliPath`"") + ($CliArgs | ForEach-Object { "`"$($_ -replace '"','\"')`"" })
    $psi.Arguments = ($escaped -join ' ')
    $psi.UseShellExecute = $false
    $psi.CreateNoWindow = $true
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $psi.StandardOutputEncoding = [System.Text.Encoding]::UTF8
    $psi.StandardErrorEncoding = [System.Text.Encoding]::UTF8
    $p = [System.Diagnostics.Process]::Start($psi)
    $t = $p.StandardOutput.ReadToEndAsync()
    [void]$Script:AsyncOps.Add(@{ Proc = $p; Task = $t; OnDone = $OnDone; Slot = $Slot; Seq = $mySeq; StartedAt = (Get-Date) })
    return $mySeq
  } catch {
    if ($OnDone) { & $OnDone $null }
    return 0
  }
}

$BrushCache = @{}
function Hex-Brush {
  param([string]$Hex)
  if (-not $BrushCache.ContainsKey($Hex)) {
    $c = [System.Windows.Media.ColorConverter]::ConvertFromString($Hex)
    $b = New-Object System.Windows.Media.SolidColorBrush($c)
    $b.Freeze()
    $BrushCache[$Hex] = $b
  }
  return $BrushCache[$Hex]
}

function To-B64Json {
  param($Obj)
  $json = $Obj | ConvertTo-Json -Depth 6 -Compress
  return [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($json))
}

$ThumbCacheDir = Join-Path $RuntimeDir 'thumbs-cache'
if (-not (Test-Path $ThumbCacheDir)) { New-Item -ItemType Directory -Path $ThumbCacheDir -Force | Out-Null }

# Pure local-disk fast decoder (NEVER blocks UI thread with synchronous HTTP!)
function Load-ThumbImage {
  param([string]$FilePath, [string]$CacheId = '')
  try {
    if ($CacheId) {
      $safeKey = ($CacheId -replace '[^a-zA-Z0-9_-]', '')
      $localCache = Join-Path $ThumbCacheDir ($safeKey + '.img')
      if (Test-Path $localCache) { $FilePath = $localCache }
    }
    if (-not $FilePath -or ($FilePath -match '^https?://') -or -not (Test-Path $FilePath)) { return $null }
    $bi = New-Object System.Windows.Media.Imaging.BitmapImage
    $bi.BeginInit()
    $bi.UriSource = New-Object System.Uri($FilePath)
    $bi.DecodePixelWidth = 180
    $bi.CacheOption = [System.Windows.Media.Imaging.BitmapCacheOption]::OnLoad
    $bi.EndInit()
    $bi.Freeze()
    return $bi
  } catch { return $null }
}

function Format-TokCount {
  param([double]$n)
  if ($State.TokenUnit -eq 'yi') {
    if ($n -ge 10000000) {
      if ($n -ge 1000000000) { return ('{0:N1}亿' -f ($n / 100000000.0)) }
      return ('{0:N2}亿' -f ($n / 100000000.0))
    }
    if ($n -ge 10000) {
      if ($n -ge 1000000) { return ('{0:N0}万' -f ($n / 10000.0)) }
      return ('{0:N1}万' -f ($n / 10000.0))
    }
    return [string]([math]::Round($n))
  }
  if ($n -ge 1000000000) { return ('{0:N2}B' -f ($n / 1000000000.0)) }
  if ($n -ge 1000000) { return ('{0:N1}M' -f ($n / 1000000.0)) }
  if ($n -ge 1000) { return ('{0:N1}K' -f ($n / 1000.0)) }
  return [string]([math]::Round($n))
}

# =====================================================================
#  SHARED STATE (with authentic 13 Busy Clawd Crews!)
# =====================================================================
$LegacyCrewMap = @{ wizard='wizards'; pirate='pirates'; detective='gentlemen'; chef='kitchen'; astronaut='space' }
$CrewDefs = @(
  @{ Key='none';      Label='原版' },
  @{ Key='pirates';   Label='海盗' },
  @{ Key='wizards';   Label='巫师' },
  @{ Key='space';     Label='宇航' },
  @{ Key='kitchen';   Label='主厨' },
  @{ Key='gentlemen'; Label='绅士' },
  @{ Key='court';     Label='皇室' },
  @{ Key='builders';  Label='工地' },
  @{ Key='sheriff';   Label='西部' },
  @{ Key='hospital';  Label='医生' },
  @{ Key='bees';      Label='蜜蜂' },
  @{ Key='farm';      Label='农场' },
  @{ Key='sleepover'; Label='睡衣' }
)

$State = [hashtable]::Synchronized(@{
  Paper        = 'dark'
  Costume      = 'none'
  TokenUnit    = 'km'
  Act          = 'idle'
  ActUntil     = [DateTime]::MinValue
  DemoSquad    = 0
  LiveSquad    = 0
  ActiveTasks  = 0
  LastSeenStop = 0
  HideSquad    = $false
  ManualCocoa  = $false
  QuotaDeplete = $false
  QuotaPct     = -1
  StepsToday   = 0
  TokensToday  = 0
  LastTelAt    = [DateTime]::MinValue
  AutoSwitch   = $false
  AutoLaunch   = $false
  AutoDaily    = $false
  AutoFest     = $true
  TodayFest    = $null
  FestIdx      = 0
  ActiveElem   = 'atelier'
  Topmost      = $true
  LastPlaneAt  = 0L
  StatusNote   = ''
  StatusUntil  = [DateTime]::MinValue
  WorkPhase    = 'code'
  WorkRunning  = $false
  Gallery      = @()
  GalleryTab   = 'daily'
  OnlineMode   = 'daily'
  OnlinePage   = 1
  OnlineItems  = @()
  OnlineLoaded = $false
  FeedBusy     = $false
  FavOnlineIds = @()
  Elements     = @()
  ElemExpanded = $false
  DemoActIdx   = 0
})

$initData = Invoke-StudioCli @('state')
if ($initData -and $initData.ok) {
  if ($initData.prefs.studioPaper -eq 'light') { $State.Paper = 'light' }
  if ($initData.prefs.tokenUnit -eq 'yi') { $State.TokenUnit = 'yi' }
  if ($initData.prefs.foxCostume) {
    $rawC = [string]$initData.prefs.foxCostume
    $State.Costume = if ($LegacyCrewMap.ContainsKey($rawC)) { $LegacyCrewMap[$rawC] } else { $rawC }
  }
  $State.AutoSwitch = [bool]$initData.prefs.autoSwitchByModel
  $State.AutoLaunch = [bool]$initData.prefs.autoLaunchFloat
  $State.AutoDaily  = [bool]$initData.prefs.autoDailyWallpaper
  if ($null -ne $initData.prefs.autoFestivalTheme) { $State.AutoFest = [bool]$initData.prefs.autoFestivalTheme }
  if ($initData.todayFestival) { $State.TodayFest = $initData.todayFestival }
  if ($initData.prefs.activeElement) { $State.ActiveElem = [string]$initData.prefs.activeElement }
  if ($initData.gallery) { $State.Gallery = @($initData.gallery) }
  if ($initData.favoritedOnlineIds) { $State.FavOnlineIds = @($initData.favoritedOnlineIds) }
  if ($initData.elements) { $State.Elements = @($initData.elements) }
  if ($initData.activity) {
    $State.StepsToday = [int]$initData.activity.steps
    $State.TokensToday = [double]$initData.activity.totalTokens
  }
}

# =====================================================================
#  WINDOW 1: TRANSPARENT ALWAYS-ON-TOP AUTHENTIC BUSY CLAWD (356 x 124)
# =====================================================================
$FoxXaml = @'
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="Busy Clawd 悬浮窗"
        Width="356" Height="124"
        WindowStyle="None" AllowsTransparency="True" Background="Transparent"
        Topmost="True" ShowInTaskbar="False" ResizeMode="NoResize"
        UseLayoutRounding="True" SnapsToDevicePixels="True">
  <Grid x:Name="FoxRoot" Background="Transparent">
    <Canvas x:Name="StageCanvas" Width="356" Height="124" Background="Transparent">
      <!-- Dynamic tight hitboxes fitted per-frame to actual visible pixel bounds (100% click-through everywhere else!) -->
      <Border x:Name="MainHitPad" Canvas.Left="190" Canvas.Top="52" Width="64" Height="46" CornerRadius="6" Background="#01000000" Cursor="Hand" />
      <Border x:Name="HelperHitPad" Visibility="Collapsed" Canvas.Left="6" Canvas.Top="54" Width="136" Height="44" CornerRadius="6" Background="#01000000" Cursor="Hand" />
      <!-- Crisp 2x pixel-art Busy Clawd frame (172x48 -> 344x96 exact integer pixel rects!) -->
      <Image x:Name="ClawdImage" Canvas.Left="6" Canvas.Top="2" Width="344" Height="96" Stretch="None" IsHitTestVisible="False"
             RenderOptions.BitmapScalingMode="NearestNeighbor" />
      <!-- Minimal horizon line dynamically hugged under active character feet -->
      <Line x:Name="HorizonLine" X1="184" Y1="98" X2="260" Y2="98" StrokeThickness="1.35" StrokeStartLineCap="Round" StrokeEndLineCap="Round" Opacity="0.72" IsHitTestVisible="False" />
      <!-- Quiet Warm-Paper Floating Status Pill (hidden while idle & not hovered for clean desktop!) -->
      <Border x:Name="StatusPill" Visibility="Collapsed" Canvas.Left="160" Canvas.Top="101" Padding="7,1.5,7,2" CornerRadius="7" BorderThickness="1" Opacity="0.88" Cursor="Hand">
        <TextBlock x:Name="StatusText" Text="Clawd · 点我开迷你工坊" FontFamily="Microsoft YaHei UI" FontSize="10.5" />
      </Border>
    </Canvas>
  </Grid>
</Window>
'@

# =====================================================================
#  WINDOW 2: CLICK-TO-EXPAND MINI THEME STUDIO POPOVER (348 x 552)
# =====================================================================
$StudioXaml = @'
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="DIY 主题工坊 · 悬浮台"
        Width="348" Height="552"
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
          <TextBlock x:Name="HdrTitle" Text="主题工坊" FontFamily="Songti SC, SimSun, Serif" FontSize="16" FontWeight="Bold" VerticalAlignment="Center" />
          <Button x:Name="BtnAuthorSeal" Cursor="Hand" Margin="5,1,0,0" Padding="4,1" FontFamily="Songti SC, SimSun, Serif" FontSize="9.5" FontWeight="Bold" BorderThickness="0" ToolTip="作者：Lee-Chujiu · 初九（点击查看作者藏书票与 CC BY-NC-SA 4.0 非商用声明）">
            <Button.Template>
              <ControlTemplate TargetType="Button">
                <Border Background="{TemplateBinding Background}" CornerRadius="3" Padding="{TemplateBinding Padding}">
                  <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center" />
                </Border>
              </ControlTemplate>
            </Button.Template>
            初九
          </Button>
          <TextBlock x:Name="HdrSub" Text="by Lee-Chujiu" FontFamily="Microsoft YaHei UI" FontSize="10.5" Margin="5,0,0,0" VerticalAlignment="Center" />
        </StackPanel>
        <StackPanel Grid.Column="1" Orientation="Horizontal" VerticalAlignment="Center">
          <Button x:Name="BtnTokUnit" Content="单位:K/M" Cursor="Hand" Margin="0,0,6,0" Padding="4,1" FontSize="11" BorderThickness="0" Background="Transparent" ToolTip="切换 Token 单位：K/M 或 亿/万" />
          <Button x:Name="BtnPaper" Cursor="Hand" Margin="0,0,4,0" Width="24" Height="24" BorderThickness="0" Background="Transparent" ToolTip="切换浅色宣纸 / 深色炭纸">
            <Canvas Width="16" Height="16">
              <Path x:Name="IconSun" StrokeThickness="1.45" StrokeStartLineCap="Round" StrokeEndLineCap="Round"
                    Data="M 8,5 A 3,3 0 1 0 8,11 A 3,3 0 1 0 8,5 M 8,1.5 L 8,3 M 8,13 L 8,14.5 M 1.5,8 L 3,8 M 13,8 L 14.5,8 M 3.4,3.4 L 4.5,4.5 M 11.5,11.5 L 12.6,12.6 M 12.6,3.4 L 11.5,4.5 M 4.5,11.5 L 3.4,12.6" />
              <Path x:Name="IconMoon" Visibility="Collapsed" StrokeThickness="1.45" StrokeStartLineCap="Round" StrokeEndLineCap="Round"
                    Data="M 10.6,2.8 A 5.4,5.4 0 1 0 13.4,11.0 A 4.2,4.2 0 0 1 10.6,2.8 Z" />
            </Canvas>
          </Button>
          <Button x:Name="BtnClose" Cursor="Hand" Width="24" Height="24" BorderThickness="0" Background="Transparent" ToolTip="收起悬浮台 (Esc)">
            <Path x:Name="IconClose" Width="12" Height="12" StrokeThickness="1.5" StrokeStartLineCap="Round" Data="M 2,2 L 10,10 M 10,2 L 2,10" />
          </Button>
        </StackPanel>
      </Grid>

      <!-- Live Telemetry + Shuffle Primary Button -->
      <Border x:Name="Rule1" Grid.Row="1" BorderThickness="0,1,0,0" Padding="0,8,0,8">
        <Grid>
          <Grid.ColumnDefinitions>
            <ColumnDefinition Width="*" />
            <ColumnDefinition Width="Auto" />
          </Grid.ColumnDefinitions>
          <StackPanel VerticalAlignment="Center">
            <TextBlock x:Name="StatPrimary" Text="今日 0 步 · 额度读取中" FontFamily="Microsoft YaHei UI" FontSize="12" FontWeight="SemiBold" Cursor="Hand" ToolTip="点击立刻刷新今日步数、Token 与周额度" />
            <TextBlock x:Name="StatSecondary" Text="点任意 4K 壁纸直接写入 DIY 主题工坊" FontFamily="Microsoft YaHei UI" FontSize="10.5" Margin="0,2,0,0" />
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

      <!-- Busy Clawd Whole-Team Wardrobe + Scene Demos -->
      <Border x:Name="Rule2" Grid.Row="2" BorderThickness="0,1,0,0" Padding="0,7,0,7">
        <StackPanel>
          <Grid Margin="0,0,0,5">
            <TextBlock x:Name="LblCostume" Text="Busy Clawd 整队换装" FontFamily="Microsoft YaHei UI" FontSize="11" FontWeight="SemiBold" />
            <StackPanel Orientation="Horizontal" HorizontalAlignment="Right">
              <Button x:Name="BtnWorkDemo" Content="工作演示" Cursor="Hand" Margin="0,0,7,0" Padding="2,0" FontSize="11" BorderThickness="0" Background="Transparent" />
              <Button x:Name="BtnSquad" Content="小队" Cursor="Hand" Margin="0,0,7,0" Padding="2,0" FontSize="11" BorderThickness="0" Background="Transparent" />
              <Button x:Name="BtnPlane" Content="纸飞机" Cursor="Hand" Margin="0,0,7,0" Padding="2,0" FontSize="11" BorderThickness="0" Background="Transparent" />
              <Button x:Name="BtnCocoa" Content="热可可" Cursor="Hand" Padding="2,0" FontSize="11" BorderThickness="0" Background="Transparent" />
            </StackPanel>
          </Grid>
          <WrapPanel x:Name="CostumeWrap" />
        </StackPanel>
      </Border>

      <!-- Feedback Toast, Festival Greeting Strip & Author Bookplate Drawer -->
      <StackPanel Grid.Row="3">
        <Border x:Name="FestivalStrip" Visibility="Collapsed" Margin="0,0,0,5" Padding="8,5" CornerRadius="6" BorderThickness="2.5,1,1,1">
          <Grid>
            <Grid.ColumnDefinitions>
              <ColumnDefinition Width="*" />
              <ColumnDefinition Width="Auto" />
            </Grid.ColumnDefinitions>
            <StackPanel x:Name="FestivalTextWrap" Cursor="Hand" ToolTip="点击换一句节日祝福">
              <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
                <Border x:Name="FestSealBox" CornerRadius="3" Padding="4,0.5" Margin="0,0,5,0">
                  <TextBlock x:Name="FestSealTxt" Text="跨年" FontFamily="Songti SC, SimSun, Serif" FontSize="9.5" FontWeight="Bold" />
                </Border>
                <TextBlock x:Name="FestTitleTxt" Text="跨年夜" FontFamily="Songti SC, SimSun, Serif" FontSize="11.5" FontWeight="Bold" VerticalAlignment="Center" />
              </StackPanel>
              <TextBlock x:Name="FestBlessingTxt" Text="" FontFamily="Microsoft YaHei UI" FontSize="10" Margin="0,3,6,0" TextWrapping="Wrap" />
            </StackPanel>
            <Button x:Name="BtnFestApply" Grid.Column="1" Content="换节日主题" Cursor="Hand" VerticalAlignment="Center" Padding="7,3" FontSize="10.5" BorderThickness="1" Background="Transparent" ToolTip="一键换上今日节日配色、4K 节日壁纸与主窗口祝福落款" />
          </Grid>
        </Border>
        <Border x:Name="AuthorCard" Visibility="Collapsed" Margin="0,0,0,6" Padding="8,6" CornerRadius="6" BorderThickness="2,1,1,1">
          <Grid>
            <Grid.ColumnDefinitions>
              <ColumnDefinition Width="*" />
              <ColumnDefinition Width="Auto" />
            </Grid.ColumnDefinitions>
            <StackPanel>
              <TextBlock x:Name="AuthorCardTitle" Text="Lee-Chujiu · 初九（原创开发者）" FontFamily="Songti SC, SimSun, Serif" FontSize="12" FontWeight="Bold" />
              <TextBlock x:Name="AuthorCardLicense" Text="CC BY-NC-SA 4.0 · 免费开源自用 · 严禁商用倒卖" FontFamily="Microsoft YaHei UI" FontSize="10" Margin="0,2,0,0" TextWrapping="Wrap" />
            </StackPanel>
            <StackPanel Grid.Column="1" VerticalAlignment="Center" Margin="6,0,0,0">
              <Button x:Name="BtnAuthorGitHub" Content="GitHub 主页" Cursor="Hand" Padding="7,3" FontSize="10.5" BorderThickness="1" Background="Transparent" />
            </StackPanel>
          </Grid>
        </Border>
        <Border x:Name="ToastBar" Visibility="Collapsed" Margin="0,0,0,5" Padding="8,4" CornerRadius="6" BorderThickness="1">
          <TextBlock x:Name="ToastText" FontFamily="Microsoft YaHei UI" FontSize="11" TextWrapping="Wrap" />
        </Border>
      </StackPanel>

      <!-- 3-Tab 4K Gallery (今日 4K | 我的收藏 | 内置) + Quick Switch Grid -->
      <Grid Grid.Row="4">
        <Grid.RowDefinitions>
          <RowDefinition Height="Auto" />
          <RowDefinition Height="Auto" />
          <RowDefinition Height="*" />
        </Grid.RowDefinitions>

        <Grid Grid.Row="0" Margin="0,0,0,4">
          <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
            <Button x:Name="BtnTabDaily" Content="今日 4K" Cursor="Hand" Margin="0,0,10,0" Padding="0,0,0,2" FontSize="11.5" BorderThickness="0,0,0,1.5" Background="Transparent" />
            <Button x:Name="BtnTabFavs" Content="我的收藏" Cursor="Hand" Margin="0,0,10,0" Padding="0,0,0,2" FontSize="11.5" BorderThickness="0,0,0,1.5" Background="Transparent" />
            <Button x:Name="BtnTabLocal" Content="内置图库" Cursor="Hand" Padding="0,0,0,2" FontSize="11.5" BorderThickness="0,0,0,1.5" Background="Transparent" />
          </StackPanel>
          <Button x:Name="BtnOnlineNext" Content="换一批" Cursor="Hand" HorizontalAlignment="Right" Padding="3,0" FontSize="11" BorderThickness="0" Background="Transparent" />
        </Grid>

        <Grid x:Name="OnlineBar" Grid.Row="1" Margin="0,0,0,5">
          <StackPanel x:Name="OnlineModeWrap" Orientation="Horizontal" VerticalAlignment="Center" />
          <TextBlock x:Name="OnlineExpiryNote" Text="未收藏次日清空" HorizontalAlignment="Right" VerticalAlignment="Center" FontFamily="Microsoft YaHei UI" FontSize="9.5" />
        </Grid>

        <ScrollViewer x:Name="GalleryScroll" Grid.Row="2" VerticalScrollBarVisibility="Auto" HorizontalScrollBarVisibility="Disabled" Padding="0,0,2,0">
          <UniformGrid x:Name="WallpaperGrid" Columns="2" />
        </ScrollViewer>
      </Grid>

      <!-- Optional 6-Element Strip -->
      <Border x:Name="Rule3" Grid.Row="5" BorderThickness="0,1,0,0" Margin="0,6,0,0" Padding="0,5,0,3">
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

      <!-- Footer: Auto-Launch, Daily Auto-4K & Author Colophon -->
      <Grid Grid.Row="6" Margin="0,4,0,0">
        <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
          <Button x:Name="BtnAutoFloat" Content="随反重力自启：关" Cursor="Hand" Margin="0,0,8,0" Padding="0" FontSize="10" BorderThickness="0" Background="Transparent" ToolTip="开启后每次重启打开 Antigravity 自动弹出桌面 Clawd" />
          <Button x:Name="BtnAutoDaily" Content="每日自动换4K：关" Cursor="Hand" Padding="0" FontSize="10" BorderThickness="0" Background="Transparent" ToolTip="开启后每天首次打开自动换今日最新 4K 鲜图" />
        </StackPanel>
        <Button x:Name="FooterHint" Content="初九制 · 非商用" Cursor="Hand" HorizontalAlignment="Right" VerticalAlignment="Center" Padding="0" FontFamily="Microsoft YaHei UI" FontSize="9.5" BorderThickness="0" Background="Transparent" ToolTip="Lee-Chujiu（初九）· CC BY-NC-SA 4.0 免费开源、禁止商用（右键 Clawd 可退出）" />
      </Grid>
    </Grid>
  </Border>
</Window>
'@

$FoxWin = [Windows.Markup.XamlReader]::Parse($FoxXaml)
$StudioWin = [Windows.Markup.XamlReader]::Parse($StudioXaml)
function Find-El { param($Win, [string]$Name) return $Win.FindName($Name) }

$ClawdImage = Find-El $FoxWin 'ClawdImage'
$MainHitPad = Find-El $FoxWin 'MainHitPad'
$HelperHitPad = Find-El $FoxWin 'HelperHitPad'
$HorizonLineEl = Find-El $FoxWin 'HorizonLine'
$StatusPillEl = Find-El $FoxWin 'StatusPill'

# Render exact BusyClawd [x, y, w, h, color] pixel rectangles into WPF DrawingImage (2x crisp pixels!)
# AND dynamically shrink/fit MainHitPad + HelperHitPad + HorizonLine to the exact visible pixels so empty space is 100% click-through!
function Render-ClawdParts {
  param($Parts)
  if (-not $Parts) { return }
  $dg = New-Object System.Windows.Media.DrawingGroup
  $dc = $dg.Open()
  # Transparent anchor rectangle to lock exact 344x96 bounds
  $dc.DrawRectangle([System.Windows.Media.Brushes]::Transparent, $null, (New-Object System.Windows.Rect(0, 0, 344, 96)))

  $mMinX = 9999.0; $mMinY = 9999.0; $mMaxX = -1.0; $mMaxY = -1.0
  $hMinX = 9999.0; $hMinY = 9999.0; $hMaxX = -1.0; $hMaxY = -1.0
  $squadActive = ($State.DemoSquad -gt 0 -or ((-not $State.HideSquad) -and $State.LiveSquad -gt 0))

  foreach ($part in $Parts) {
    if ($part.Count -lt 5) { continue }
    $x = [math]::Round([double]$part[0] * 2.0)
    $y = [math]::Round([double]$part[1] * 2.0)
    $w = [math]::Max(1, [math]::Round([double]$part[2] * 2.0))
    $h = [math]::Max(1, [math]::Round([double]$part[3] * 2.0))
    $col = [string]$part[4]
    $dc.DrawRectangle((Hex-Brush $col), $null, (New-Object System.Windows.Rect($x, $y, $w, $h)))

    # Partition ground-zone pixels cleanly by geometry: Main Clawd zone (x >= 152) vs Mini Helper zone (x < 152)
    # This lets departing helpers glide smoothly down into the horizon line without distorting MainHitPad!
    $x2 = $x + $w; $y2 = $y + $h
    if ($x2 -ge 152 -and $y2 -ge 20) {
      if ($x -lt $mMinX) { $mMinX = $x }
      if ($y -lt $mMinY) { $mMinY = $y }
      if ($x2 -gt $mMaxX) { $mMaxX = $x2 }
      if ($y2 -gt $mMaxY) { $mMaxY = $y2 }
    } elseif ($x2 -lt 152 -and $y2 -ge 42) {
      if ($x -lt $hMinX) { $hMinX = $x }
      if ($y -lt $hMinY) { $hMinY = $y }
      if ($x2 -gt $hMaxX) { $hMaxX = $x2 }
      if ($y2 -gt $hMaxY) { $hMaxY = $y2 }
    }
  }
  $dc.Close()
  $dg.Freeze()
  $di = New-Object System.Windows.Media.DrawingImage($dg)
  $di.Freeze()
  $ClawdImage.Source = $di

  # Fit MainHitPad tightly around Main Clawd + workstation (only +2px comfort margin; Canvas offset Left=6, Top=2)
  if ($mMaxX -gt $mMinX -and $mMaxY -gt $mMinY) {
    $pad = 2.0
    $ml = [math]::Max(2.0, 6.0 + $mMinX - $pad)
    $mt = [math]::Max(2.0, 2.0 + $mMinY - $pad)
    $mw = [math]::Min(354.0 - $ml, ($mMaxX - $mMinX) + $pad * 2.0)
    $mh = [math]::Min(97.0 - $mt, ($mMaxY - $mMinY) + $pad * 2.0)
    [System.Windows.Controls.Canvas]::SetLeft($MainHitPad, $ml)
    [System.Windows.Controls.Canvas]::SetTop($MainHitPad, $mt)
    $MainHitPad.Width = [math]::Max(24.0, $mw)
    $MainHitPad.Height = [math]::Max(20.0, $mh)
  }

  # Fit HelperHitPad strictly around active Mini Clawds (click-through immediately once dismissed, even while sinking!)
  $hasHelperPixels = ($hMaxX -gt $hMinX -and $hMaxY -gt $hMinY)
  if ($squadActive -and $hasHelperPixels) {
    $pad = 2.0
    $hl = [math]::Max(2.0, 6.0 + $hMinX - $pad)
    $ht = [math]::Max(2.0, 2.0 + $hMinY - $pad)
    $hw = [math]::Min(154.0 - $hl, ($hMaxX - $hMinX) + $pad * 2.0)
    $hh = [math]::Min(97.0 - $ht, ($hMaxY - $hMinY) + $pad * 2.0)
    [System.Windows.Controls.Canvas]::SetLeft($HelperHitPad, $hl)
    [System.Windows.Controls.Canvas]::SetTop($HelperHitPad, $ht)
    $HelperHitPad.Width = [math]::Max(20.0, $hw)
    $HelperHitPad.Height = [math]::Max(18.0, $hh)
    $HelperHitPad.Visibility = 'Visible'
  } else {
    $HelperHitPad.Visibility = 'Collapsed'
  }

  # Hug the horizon line cleanly under ALL visible characters (including departing minis smoothly sinking below it!)
  $mainLeft = [math]::Max(6.0, [System.Windows.Controls.Canvas]::GetLeft($MainHitPad) - 8.0)
  $lineL = if ($hasHelperPixels) { [math]::Max(6.0, [math]::Min($mainLeft, 6.0 + $hMinX - 6.0)) } else { $mainLeft }
  $lineR = [math]::Min(350.0, [System.Windows.Controls.Canvas]::GetLeft($MainHitPad) + $MainHitPad.Width + 8.0)
  $HorizonLineEl.X1 = $lineL
  $HorizonLineEl.X2 = [math]::Max($lineL + 36.0, $lineR)

  # Keep StatusPill neatly anchored near the active character's left edge
  $pillLeft = [math]::Min([math]::Max(8.0, $lineL), 188.0)
  [System.Windows.Controls.Canvas]::SetLeft($StatusPillEl, $pillLeft)
}

# =====================================================================
#  PERSISTENT NODE BUSY-CLAWD FRAME WORKER
# =====================================================================
$Script:WorkerProc = $null
function Send-WorkerCmd {
  param([hashtable]$Payload)
  if ($Script:WorkerProc -and -not $Script:WorkerProc.HasExited) {
    try {
      $line = ($Payload | ConvertTo-Json -Compress)
      $Script:WorkerProc.StandardInput.WriteLine($line)
      $Script:WorkerProc.StandardInput.Flush()
    } catch {}
  }
}

function Sync-WorkerState {
  param([switch]$SendPlane, [switch]$DismissGraceful)
  $act = $State.Act
  if ($State.ActUntil -gt [DateTime]::MinValue -and (Get-Date) -ge $State.ActUntil) {
    $State.ActUntil = [DateTime]::MinValue
    $act = Resolve-RestingAct
    $State.Act = $act
  }
  $visibleLive = if ($State.HideSquad) { 0 } else { $State.LiveSquad }
  $squadN = [math]::Min(2, [math]::Max($visibleLive, $State.DemoSquad))
  $msg = @{
    crew = $State.Costume
    act = $act
    helperCount = $squadN
  }
  if ($SendPlane) { $msg['plane'] = $true }
  if ($DismissGraceful) { $msg['dismiss'] = $true }
  Send-WorkerCmd $msg
}

function Resolve-RestingAct {
  if ($State.WorkRunning) { return $State.WorkPhase }
  if ($State.ManualCocoa -or $State.QuotaDeplete) { return 'spent' }
  return 'idle'
}

# =====================================================================
#  WARM PAPER PALETTE ENGINE (ZERO NEON, ZERO GRADIENTS, WCAG AA >= 4.5)
# =====================================================================
function Get-Palette {
  if ($State.Paper -eq 'light') {
    return @{
      Bg = Hex-Brush '#F5F1E8'; Surface = Hex-Brush '#EBE5D8'; Ink = Hex-Brush '#29261F'
      Muted = Hex-Brush '#6B6558'; Accent = Hex-Brush '#C4623F'; PriBg = Hex-Brush '#A94B2B'
      PriFg = Hex-Brush '#F5F1E8'; Rule = Hex-Brush '#D8CFBE'; Line = Hex-Brush '#B8AD99'
    }
  }
  return @{
    Bg = Hex-Brush '#262521'; Surface = Hex-Brush '#312F2A'; Ink = Hex-Brush '#EEE9DD'
    Muted = Hex-Brush '#ABA597'; Accent = Hex-Brush '#D97B57'; PriBg = Hex-Brush '#D97B57'
    PriFg = Hex-Brush '#262521'; Rule = Hex-Brush '#3D3A33'; Line = Hex-Brush '#59554B'
  }
}

function Apply-ThemePalette {
  $p = Get-Palette
  (Find-El $FoxWin 'HorizonLine').Stroke = $p.Muted
  $pill = Find-El $FoxWin 'StatusPill'
  $pill.Background = $p.Bg; $pill.BorderBrush = $p.Line
  (Find-El $FoxWin 'StatusText').Foreground = $p.Ink

  $frame = Find-El $StudioWin 'StudioFrame'
  $frame.Background = $p.Bg; $frame.BorderBrush = $p.Line
  (Find-El $StudioWin 'HdrTitle').Foreground = $p.Ink
  (Find-El $StudioWin 'HdrSub').Foreground = $p.Muted
  $isLt = ($State.Paper -eq 'light')
  $sunEl = Find-El $StudioWin 'IconSun'
  $moonEl = Find-El $StudioWin 'IconMoon'
  $sunEl.Stroke = $p.Ink; $moonEl.Stroke = $p.Ink
  $sunEl.Visibility = if ($isLt) { 'Collapsed' } else { 'Visible' }
  $moonEl.Visibility = if ($isLt) { 'Visible' } else { 'Collapsed' }
  (Find-El $StudioWin 'IconClose').Stroke = $p.Muted
  $bu = Find-El $StudioWin 'BtnTokUnit'
  $bu.Content = if ($State.TokenUnit -eq 'yi') { '单位:亿' } else { '单位:K/M' }
  $bu.Foreground = $p.Muted
  foreach ($rn in @('Rule1','Rule2','Rule3')) { (Find-El $StudioWin $rn).BorderBrush = $p.Rule }
  (Find-El $StudioWin 'StatPrimary').Foreground = $p.Ink
  (Find-El $StudioWin 'StatSecondary').Foreground = $p.Muted
  (Find-El $StudioWin 'LblCostume').Foreground = $p.Ink
  (Find-El $StudioWin 'LblElem').Foreground = $p.Ink
  (Find-El $StudioWin 'FooterHint').Foreground = $p.Muted
  $seal = Find-El $StudioWin 'BtnAuthorSeal'; $seal.Background = $p.PriBg; $seal.Foreground = $p.PriFg
  $ac = Find-El $StudioWin 'AuthorCard'; $ac.Background = $p.Surface; $ac.BorderBrush = $p.Accent
  (Find-El $StudioWin 'AuthorCardTitle').Foreground = $p.Ink
  (Find-El $StudioWin 'AuthorCardLicense').Foreground = $p.Muted
  $agh = Find-El $StudioWin 'BtnAuthorGitHub'; $agh.Foreground = $p.Ink; $agh.BorderBrush = $p.Line
  $fs = Find-El $StudioWin 'FestivalStrip'; $fs.Background = $p.Surface; $fs.BorderBrush = $p.Accent
  (Find-El $StudioWin 'FestSealBox').Background = $p.PriBg
  (Find-El $StudioWin 'FestSealTxt').Foreground = $p.PriFg
  (Find-El $StudioWin 'FestTitleTxt').Foreground = $p.Ink
  (Find-El $StudioWin 'FestBlessingTxt').Foreground = $p.Ink
  $bfa = Find-El $StudioWin 'BtnFestApply'; $bfa.Foreground = $p.Ink; $bfa.BorderBrush = $p.Line
  Update-FestivalStrip
  $sh = Find-El $StudioWin 'BtnShuffle'; $sh.Background = $p.PriBg; $sh.Foreground = $p.PriFg
  foreach ($bn in @('BtnWorkDemo','BtnSquad','BtnPlane','BtnCocoa','BtnElemFold','BtnAutoModel','BtnOnlineNext')) {
    (Find-El $StudioWin $bn).Foreground = $p.Ink
  }
  (Find-El $StudioWin 'OnlineExpiryNote').Foreground = $p.Muted
  $tb = Find-El $StudioWin 'ToastBar'; $tb.Background = $p.Surface; $tb.BorderBrush = $p.Accent
  (Find-El $StudioWin 'ToastText').Foreground = $p.Ink

  Update-AutoToggleLabels
  Rebuild-CostumeButtons
  Rebuild-ElementButtons
  Rebuild-OnlineModeButtons
  Rebuild-WallpaperGrid
}

function Update-FestivalStrip {
  $fs = Find-El $StudioWin 'FestivalStrip'
  if (-not $State.TodayFest) { $fs.Visibility = 'Collapsed'; return }
  $fs.Visibility = 'Visible'
  $f = $State.TodayFest
  (Find-El $StudioWin 'FestSealTxt').Text = if ($f.shortSeal) { [string]$f.shortSeal } else { '节日' }
  (Find-El $StudioWin 'FestTitleTxt').Text = "$($f.name) · $($f.dateLabel)"
  $lines = @($f.blessings)
  $txt = if ($lines.Count -gt 0) { [string]$lines[$State.FestIdx % $lines.Count] } else { "$($f.name)快乐！" }
  (Find-El $StudioWin 'FestBlessingTxt').Text = $txt
}

function Update-AutoToggleLabels {
  $p = Get-Palette
  $bf = Find-El $StudioWin 'BtnAutoFloat'
  $bd = Find-El $StudioWin 'BtnAutoDaily'
  $bf.Content = if ($State.AutoLaunch) { '随反重力自启：开' } else { '随反重力自启：关' }
  $bf.Foreground = if ($State.AutoLaunch) { $p.Accent } else { $p.Muted }
  $bd.Content = if ($State.AutoDaily) { '每日自动换4K：开' } else { '每日自动换4K：关' }
  $bd.Foreground = if ($State.AutoDaily) { $p.Accent } else { $p.Muted }
}

function Show-Toast {
  param([string]$Msg, [int]$Seconds = 4)
  $State.StatusNote = $Msg
  $State.StatusUntil = (Get-Date).AddSeconds($Seconds)
  (Find-El $StudioWin 'ToastText').Text = $Msg
  (Find-El $StudioWin 'ToastBar').Visibility = 'Visible'
  Update-StatusPill
}

function Update-StatusPill {
  $txt = Find-El $FoxWin 'StatusText'
  $pill = Find-El $FoxWin 'StatusPill'
  if ($State.StatusNote -and (Get-Date) -lt $State.StatusUntil) {
    $txt.Text = $State.StatusNote; $pill.Visibility = 'Visible'; $pill.Opacity = 0.96; return
  }
  $visibleLive = if ($State.HideSquad) { 0 } else { $State.LiveSquad }
  $squadN = [math]::Max($visibleLive, $State.DemoSquad)
  $qStr = if ($State.QuotaPct -ge 0) { " · $($State.QuotaPct)%" } else { '' }
  $actMap = @{ code='写代码中'; command='跑终端中'; read='读文件中'; web='查网页中'; reply='回复中'; done='完成了！'; spent='戴睡帽喝热可可' }
  if ($State.WorkRunning -or $State.Act -ne 'idle') {
    $lbl = if ($actMap.ContainsKey($State.Act)) { $actMap[$State.Act] } else { '工作中' }
    $taskStr = if ($State.WorkRunning -and $State.ActiveTasks -gt 1) { " · $($State.ActiveTasks) 个任务" } else { '' }
    if ($squadN -gt 0 -and $State.Act -ne 'spent') { $txt.Text = "$lbl$taskStr · $squadN 只迷你分身$qStr" } else { $txt.Text = "$lbl$taskStr$qStr" }
    $pill.Visibility = 'Visible'; $pill.Opacity = 0.94
  } elseif ($State.DemoSquad -gt 0) {
    $txt.Text = "$($State.DemoSquad) 只迷你 Clawd 演练中$qStr"; $pill.Visibility = 'Visible'; $pill.Opacity = 0.92
  } elseif ($visibleLive -gt 0) {
    $txt.Text = "后台 $visibleLive 个子代理工作中$qStr"; $pill.Visibility = 'Visible'; $pill.Opacity = 0.92
  } elseif ($FoxWin.IsMouseOver -or $StudioWin.Visibility -eq 'Visible') {
    $txt.Text = "Clawd$qStr · 点我开工坊"
    $pill.Visibility = 'Visible'; $pill.Opacity = 0.92
  } else {
    # Clean desktop mode: hide pill completely while idle & not hovered!
    $pill.Visibility = 'Collapsed'
  }
}

function Set-SquadCostume {
  param([string]$Key)
  $State.Costume = $Key
  if ($State.ManualCocoa) { $State.ManualCocoa = $false; $State.Act = Resolve-RestingAct }
  Invoke-StudioCli @('set-pref', 'foxCostume', $Key) | Out-Null
  Rebuild-CostumeButtons
  Sync-WorkerState
  $lbl = ($CrewDefs | Where-Object { $_.Key -eq $Key } | Select-Object -First 1).Label
  Show-Toast $(if ($Key -eq 'none') { '整支小队已换回原版 Clawd' } else { "整支小队已换上「$lbl」主题装扮！" })
}

function Rebuild-CostumeButtons {
  $p = Get-Palette
  $wrap = Find-El $StudioWin 'CostumeWrap'
  $wrap.Children.Clear()
  foreach ($cd in $CrewDefs) {
    $isAct = ($State.Costume -eq $cd.Key)
    $b = New-Object System.Windows.Controls.Button
    $b.Content = $cd.Label; $b.Tag = $cd.Key
    $b.Cursor = [System.Windows.Input.Cursors]::Hand
    $b.Margin = New-Object System.Windows.Thickness(0, 0, 4, 4)
    $b.Padding = New-Object System.Windows.Thickness(7, 3, 7, 3)
    $b.FontFamily = New-Object System.Windows.Media.FontFamily('Microsoft YaHei UI')
    $b.FontSize = 11
    $b.BorderThickness = New-Object System.Windows.Thickness(1)
    $b.Background = if ($isAct) { $p.Surface } else { [System.Windows.Media.Brushes]::Transparent }
    $b.BorderBrush = if ($isAct) { $p.Accent } else { $p.Line }
    $b.Foreground = $p.Ink
    $b.FontWeight = if ($isAct) { 'SemiBold' } else { 'Normal' }
    $b.Add_Click({ param($s,$e) Set-SquadCostume ([string]$s.Tag) })
    $wrap.Children.Add($b) | Out-Null
  }
}

function Rebuild-ElementButtons {
  $p = Get-Palette
  $grid = Find-El $StudioWin 'ElemGrid'
  $grid.Children.Clear()
  $elems = if ($State.Elements.Count -gt 0) { $State.Elements } else {
    @(@{key='hydrogen';symbol='H';cnName='氢'},@{key='helium';symbol='He';cnName='氦'},@{key='carbon';symbol='C';cnName='碳'},@{key='neon';symbol='Ne';cnName='氖'},@{key='orchestrator';symbol='Or';cnName='合奏'},@{key='atelier';symbol='At';cnName='画室'})
  }
  foreach ($el in $elems) {
    $isAct = ($State.ActiveElem -eq $el.key)
    $b = New-Object System.Windows.Controls.Button
    $b.Content = "$($el.symbol)"; $b.ToolTip = "$($el.cnName) · 点一下写入 DIY 主题工坊"; $b.Tag = $el.key
    $b.Cursor = [System.Windows.Input.Cursors]::Hand
    $b.Margin = New-Object System.Windows.Thickness(2, 0, 2, 0)
    $b.Padding = New-Object System.Windows.Thickness(2, 4, 2, 4)
    $b.FontFamily = New-Object System.Windows.Media.FontFamily('Songti SC, SimSun, Serif')
    $b.FontSize = 12; $b.FontWeight = 'Bold'
    $b.BorderThickness = New-Object System.Windows.Thickness(1)
    $b.Background = if ($isAct) { $p.Surface } else { [System.Windows.Media.Brushes]::Transparent }
    $b.BorderBrush = if ($isAct) { $p.Accent } else { $p.Line }
    $b.Foreground = $p.Ink
    $b.Add_Click({
      param($s,$e)
      $k = [string]$s.Tag
      $res = Invoke-StudioCli @('apply-element', $k)
      if ($res -and $res.ok) {
        $State.ActiveElem = $k; Rebuild-ElementButtons; Sync-WorkerState -SendPlane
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
$OnlineModes = @(
  @{ Key='daily';   Label='精选' },
  @{ Key='bing';    Label='Bing' },
  @{ Key='general'; Label='风景' },
  @{ Key='anime';   Label='动漫' },
  @{ Key='people';  Label='人像' },
  @{ Key='random';  Label='随机' }
)

function New-StarBadgeButton {
  param([bool]$IsFav, $TagObj, [scriptblock]$OnClick)
  $p = Get-Palette
  $btn = New-Object System.Windows.Controls.Button
  $btn.Width = 22; $btn.Height = 22
  $btn.HorizontalAlignment = 'Right'; $btn.VerticalAlignment = 'Top'
  $btn.Margin = New-Object System.Windows.Thickness(0, 4, 4, 0)
  $btn.Padding = New-Object System.Windows.Thickness(0)
  $btn.Cursor = [System.Windows.Input.Cursors]::Hand
  $btn.BorderThickness = New-Object System.Windows.Thickness(1)
  $btn.Background = $p.Bg
  $btn.BorderBrush = if ($IsFav) { $p.Accent } else { $p.Line }
  $btn.ToolTip = if ($IsFav) { '已永久收藏（点击取消）' } else { '收藏到「我的收藏」（永久保留不清空）' }
  $btn.Tag = $TagObj

  $cv = New-Object System.Windows.Controls.Canvas; $cv.Width = 14; $cv.Height = 14
  $star = New-Object System.Windows.Shapes.Path
  $star.Data = [System.Windows.Media.Geometry]::Parse('M 7,1.4 L 8.7,4.9 L 12.6,5.4 L 9.8,8.1 L 10.5,12.0 L 7,10.1 L 3.5,12.0 L 4.2,8.1 L 1.4,5.4 L 5.3,4.9 Z')
  $star.Stroke = if ($IsFav) { $p.Accent } else { $p.Ink }
  $star.StrokeThickness = 1.25
  $star.StrokeLineJoin = 'Round'
  $star.Fill = if ($IsFav) { $p.Accent } else { [System.Windows.Media.Brushes]::Transparent }
  $cv.Children.Add($star) | Out-Null
  $btn.Content = $cv

  $btn.Add_MouseLeftButtonUp({ param($s,$e) $e.Handled = $true })
  $btn.Add_Click($OnClick)
  return $btn
}

function Rebuild-OnlineModeButtons {
  $p = Get-Palette
  $wrap = Find-El $StudioWin 'OnlineModeWrap'
  $wrap.Children.Clear()
  foreach ($m in $OnlineModes) {
    $isAct = ($State.OnlineMode -eq $m.Key)
    $b = New-Object System.Windows.Controls.Button
    $b.Content = $m.Label; $b.Tag = $m.Key
    $b.Cursor = [System.Windows.Input.Cursors]::Hand
    $b.Margin = New-Object System.Windows.Thickness(0, 0, 4, 0)
    $b.Padding = New-Object System.Windows.Thickness(4, 1, 4, 1)
    $b.FontFamily = New-Object System.Windows.Media.FontFamily('Microsoft YaHei UI')
    $b.FontSize = 10.5
    $b.BorderThickness = New-Object System.Windows.Thickness(1)
    $b.Background = if ($isAct) { $p.Surface } else { [System.Windows.Media.Brushes]::Transparent }
    $b.BorderBrush = if ($isAct) { $p.Accent } else { $p.Rule }
    $b.Foreground = if ($isAct) { $p.Ink } else { $p.Muted }
    $b.FontWeight = if ($isAct) { 'SemiBold' } else { 'Normal' }
    $b.Add_Click({
      param($s,$e)
      $State.OnlineMode = [string]$s.Tag
      $State.OnlinePage = 1
      Rebuild-OnlineModeButtons
      Load-OnlineFeed ($State.OnlineMode -eq 'random')
    })
    $wrap.Children.Add($b) | Out-Null
  }
}

function Refresh-LocalState {
  $st = Invoke-StudioCli @('state')
  if ($st -and $st.ok) {
    if ($st.gallery) { $State.Gallery = @($st.gallery) }
    if ($st.favoritedOnlineIds) { $State.FavOnlineIds = @($st.favoritedOnlineIds) }
  }
}

function Load-OnlineFeed {
  param([bool]$Force = $false, [bool]$Sync = $false)
  $State.OnlineLoaded = $true
  if ($Sync) {
    $res = Invoke-StudioCli @('online-feed', $State.OnlineMode, [string]$State.OnlinePage, $(if ($Force) { 'true' } else { 'false' }))
    if ($res -and $res.ok -and $res.items) {
      $State.OnlineItems = @($res.items)
      if ($res.favoritedOnlineIds) { $State.FavOnlineIds = @($res.favoritedOnlineIds) }
    }
    Rebuild-WallpaperGrid
    return
  }
  $State.FeedBusy = $true
  $btnNext = Find-El $StudioWin 'BtnOnlineNext'
  $btnNext.IsEnabled = $false
  $btnNext.Content = '加载中…'
  Show-Toast '正在并发拉取今日 4K 鲜图…' 6
  if ($State.OnlineItems.Count -eq 0) { Rebuild-WallpaperGrid }
  Start-StudioCliAsync @('online-feed', $State.OnlineMode, [string]$State.OnlinePage, $(if ($Force) { 'true' } else { 'false' })) -Slot 'feed' -OnDone {
    param($res)
    $State.FeedBusy = $false
    $bn = Find-El $StudioWin 'BtnOnlineNext'
    $bn.IsEnabled = $true
    $bn.Content = '换一批'
    if ($res -and $res.ok -and $res.items) {
      $State.OnlineItems = @($res.items)
      if ($res.favoritedOnlineIds) { $State.FavOnlineIds = @($res.favoritedOnlineIds) }
      if ($res.purged -gt 0) {
        Show-Toast "第 $($State.OnlinePage) 批已就绪（$($res.items.Count) 张 4K），并清理 $($res.purged) 张旧缓存" 3
      } else {
        Show-Toast "已换第 $($State.OnlinePage) 批 · $($res.items.Count) 张全新 4K（5万+图库）" 2
      }
      if ($State.GalleryTab -eq 'daily') {
        Rebuild-WallpaperGrid
        try { (Find-El $StudioWin 'GalleryScroll').ScrollToTop() } catch {}
      }
    } else {
      Show-Toast '拉取超时或网络波动，点「换一批」重试' 3
      if ($State.GalleryTab -eq 'daily') { Rebuild-WallpaperGrid }
    }
  } | Out-Null
}

function Update-GalleryTabVisuals {
  $p = Get-Palette
  $favCount = @($State.Gallery | Where-Object { $_.isFavorite }).Count
  $btnDaily = Find-El $StudioWin 'BtnTabDaily'
  $btnFavs  = Find-El $StudioWin 'BtnTabFavs'
  $btnLocal = Find-El $StudioWin 'BtnTabLocal'
  $btnFavs.Content = if ($favCount -gt 0) { "我的收藏($favCount)" } else { '我的收藏' }

  $tabMap = @(
    @($btnDaily, ($State.GalleryTab -eq 'daily')),
    @($btnFavs,  ($State.GalleryTab -eq 'favs')),
    @($btnLocal, ($State.GalleryTab -eq 'local'))
  )
  foreach ($pair in $tabMap) {
    $btn = $pair[0]; $act = $pair[1]
    $btn.Foreground = if ($act) { $p.Ink } else { $p.Muted }
    $btn.FontWeight = if ($act) { 'SemiBold' } else { 'Normal' }
    $btn.BorderBrush = if ($act) { $p.Accent } else { [System.Windows.Media.Brushes]::Transparent }
  }
  (Find-El $StudioWin 'OnlineBar').Visibility = if ($State.GalleryTab -eq 'daily') { 'Visible' } else { 'Collapsed' }
  (Find-El $StudioWin 'BtnOnlineNext').Visibility = if ($State.GalleryTab -eq 'daily') { 'Visible' } else { 'Collapsed' }
}

function Test-OnlineFav {
  param([string]$OnlineId)
  if (-not $OnlineId) { return $false }
  foreach ($fid in $State.FavOnlineIds) {
    if ($fid -eq $OnlineId -or ($fid.Length -ge 36 -and $OnlineId.StartsWith($fid))) { return $true }
  }
  return $false
}

function Rebuild-WallpaperGrid {
  $p = Get-Palette
  Update-GalleryTabVisuals
  $grid = Find-El $StudioWin 'WallpaperGrid'
  $grid.Children.Clear()

  if ($State.GalleryTab -eq 'daily') {
    $items = @($State.OnlineItems | Select-Object -First 16)
    if ($items.Count -eq 0) {
      $empty = New-Object System.Windows.Controls.TextBlock
      $empty.Text = if ($State.FeedBusy) { '正在并发拉取今日 4K 鲜图，马上好…' } elseif ($State.OnlineLoaded) { '暂未获取到今日 4K，点右上角「换一批」重试' } else { '点「换一批」加载今日 4K 超清鲜图' }
      $empty.FontFamily = New-Object System.Windows.Media.FontFamily('Microsoft YaHei UI'); $empty.FontSize = 11
      $empty.Foreground = $p.Muted; $empty.Margin = New-Object System.Windows.Thickness(6, 14, 6, 10); $empty.TextWrapping = 'Wrap'
      $grid.Children.Add($empty) | Out-Null
      return
    }
    foreach ($item in $items) {
      $isFav = Test-OnlineFav ([string]$item.id)
      $card = New-Object System.Windows.Controls.Border
      $card.Margin = New-Object System.Windows.Thickness(3)
      $card.CornerRadius = New-Object System.Windows.CornerRadius(7)
      $card.BorderThickness = New-Object System.Windows.Thickness($(if ($isFav) { 1.4 } else { 1.0 }))
      $card.BorderBrush = if ($isFav) { $p.Accent } else { $p.Rule }
      $card.Background = $p.Bg
      $card.Cursor = [System.Windows.Input.Cursors]::Hand
      $card.ClipToBounds = $true; $card.Tag = $item

      $sp = New-Object System.Windows.Controls.StackPanel
      $thumbGrid = New-Object System.Windows.Controls.Grid; $thumbGrid.Height = 68; $thumbGrid.Background = $p.Surface
      $img = New-Object System.Windows.Controls.Image; $img.Height = 68; $img.Stretch = 'UniformToFill'
      $tKey = [string]$item.id
      $tLocal = if ($item.thumbLocalPath) { [string]$item.thumbLocalPath } else { '' }
      if (-not $ThumbCache.ContainsKey($tKey) -or -not $ThumbCache[$tKey]) { $ThumbCache[$tKey] = Load-ThumbImage $tLocal $tKey }
      if ($ThumbCache[$tKey]) { $img.Source = $ThumbCache[$tKey] }
      $thumbGrid.Children.Add($img) | Out-Null

      $starBtn = New-StarBadgeButton $isFav $item {
        param($s,$e)
        $e.Handled = $true
        $it = $s.Tag
        $oid = [string]$it.id
        $titleCopy = [string]$it.title
        if (Test-OnlineFav $oid) {
          # Instant optimistic unfavorite (0ms visual update!)
          $State.FavOnlineIds = @($State.FavOnlineIds | Where-Object { $_ -ne $oid -and -not ($_.Length -ge 36 -and $oid.StartsWith($_)) })
          Rebuild-WallpaperGrid
          Start-StudioCliAsync @('toggle-fav', ('fav-' + $oid)) -Slot ('fav-' + $oid) -OnDone ({
            param($res)
            Refresh-LocalState; Rebuild-WallpaperGrid
            Show-Toast "已取消收藏「$titleCopy」" 3
          }.GetNewClosure()) | Out-Null
        } else {
          # Instant optimistic favorite: turn star & border terracotta immediately (0ms!)
          $State.FavOnlineIds = @($State.FavOnlineIds) + @($oid)
          Rebuild-WallpaperGrid
          Show-Toast "正在永久收藏「$titleCopy」…" 8
          Start-StudioCliAsync @('online-fav', (To-B64Json $it)) -Slot ('fav-' + $oid) -OnDone ({
            param($res)
            if ($res -and $res.ok) {
              Refresh-LocalState; Rebuild-WallpaperGrid; Sync-WorkerState -SendPlane
              Show-Toast "已永久收藏「$titleCopy」到「我的收藏」！" 4
            } else {
              $State.FavOnlineIds = @($State.FavOnlineIds | Where-Object { $_ -ne $oid })
              Rebuild-WallpaperGrid
              Show-Toast '收藏失败，请稍后重试' 3
            }
          }.GetNewClosure()) | Out-Null
        }
      }
      $thumbGrid.Children.Add($starBtn) | Out-Null
      $sp.Children.Add($thumbGrid) | Out-Null

      $meta = New-Object System.Windows.Controls.StackPanel; $meta.Margin = New-Object System.Windows.Thickness(6, 4, 6, 5)
      $t1 = New-Object System.Windows.Controls.TextBlock; $t1.Text = [string]$item.title
      $t1.FontFamily = New-Object System.Windows.Media.FontFamily('Microsoft YaHei UI'); $t1.FontSize = 10.5; $t1.FontWeight = 'SemiBold'
      $t1.Foreground = $p.Ink; $t1.TextTrimming = 'CharacterEllipsis'
      $t2 = New-Object System.Windows.Controls.TextBlock
      $catLabel = [string]$item.category
      $t2.Text = if ($isFav) { "$catLabel · 已收藏" } elseif ($catLabel -like '*4K*') { $catLabel } else { "$catLabel · 4K" }
      $t2.FontFamily = New-Object System.Windows.Media.FontFamily('Microsoft YaHei UI'); $t2.FontSize = 9.5
      $t2.Foreground = if ($isFav) { $p.Accent } else { $p.Muted }
      $meta.Children.Add($t1) | Out-Null; $meta.Children.Add($t2) | Out-Null
      $sp.Children.Add($meta) | Out-Null
      $card.Child = $sp

      $card.Add_MouseLeftButtonUp({
        param($s,$e)
        if ($e.Handled) { return }
        $it = $s.Tag
        $titleCopy = [string]$it.title
        Show-Toast "正在后台下载今日 4K「$titleCopy」…" 10
        Start-StudioCliAsync @('online-apply', (To-B64Json $it), 'both') -Slot 'apply' -OnDone ({
          param($res)
          if ($res -and $res.ok) {
            foreach ($g in $State.Gallery) { $g.active = $false }
            Sync-WorkerState -SendPlane
            Show-Toast "已换今日 4K「$titleCopy」· 喜欢请点星标永久收藏" 5
          } else { Show-Toast '下载 4K 壁纸失败，请换一张试试' 3 }
        }.GetNewClosure()) | Out-Null
      })
      $grid.Children.Add($card) | Out-Null
    }
    return
  }

  $pool = if ($State.GalleryTab -eq 'favs') { @($State.Gallery | Where-Object { $_.isFavorite }) } else { @($State.Gallery) }
  if ($pool.Count -eq 0) {
    $empty = New-Object System.Windows.Controls.TextBlock
    $empty.Text = '还没有收藏壁纸。切到「今日 4K」或「内置图库」点卡片右上角星标即可永久留存。'
    $empty.FontFamily = New-Object System.Windows.Media.FontFamily('Microsoft YaHei UI'); $empty.FontSize = 11
    $empty.Foreground = $p.Muted; $empty.Margin = New-Object System.Windows.Thickness(6, 14, 6, 10); $empty.TextWrapping = 'Wrap'
    $grid.Children.Add($empty) | Out-Null
    return
  }

  foreach ($wp in $pool) {
    $isAct = [bool]$wp.active
    $isFav = [bool]$wp.isFavorite
    $card = New-Object System.Windows.Controls.Border
    $card.Margin = New-Object System.Windows.Thickness(3)
    $card.CornerRadius = New-Object System.Windows.CornerRadius(7)
    $card.BorderThickness = New-Object System.Windows.Thickness($(if ($isAct) { 1.6 } else { 1.0 }))
    $card.BorderBrush = if ($isAct) { $p.Accent } else { $p.Rule }
    $card.Background = if ($isAct) { $p.Surface } else { $p.Bg }
    $card.Cursor = [System.Windows.Input.Cursors]::Hand
    $card.ClipToBounds = $true; $card.Tag = $wp.id

    $sp = New-Object System.Windows.Controls.StackPanel
    $thumbGrid = New-Object System.Windows.Controls.Grid; $thumbGrid.Height = 68; $thumbGrid.Background = $p.Surface
    $img = New-Object System.Windows.Controls.Image; $img.Height = 68; $img.Stretch = 'UniformToFill'
    $tPath = [string]$wp.thumbPath
    if (-not $ThumbCache.ContainsKey($tPath)) { $ThumbCache[$tPath] = Load-ThumbImage $tPath }
    if ($ThumbCache[$tPath]) { $img.Source = $ThumbCache[$tPath] }
    $thumbGrid.Children.Add($img) | Out-Null

    $starBtn = New-StarBadgeButton $isFav ([string]$wp.id) {
      param($s,$e)
      $e.Handled = $true
      $wid = [string]$s.Tag
      $res = Invoke-StudioCli @('toggle-fav', $wid)
      if ($res -and $res.ok) {
        Refresh-LocalState; Rebuild-WallpaperGrid
        Show-Toast $(if ($res.favorited) { '已加入「我的收藏」' } else { '已移出「我的收藏」' }) 2
      }
    }
    $thumbGrid.Children.Add($starBtn) | Out-Null
    $sp.Children.Add($thumbGrid) | Out-Null

    $meta = New-Object System.Windows.Controls.StackPanel; $meta.Margin = New-Object System.Windows.Thickness(6, 4, 6, 5)
    $t1 = New-Object System.Windows.Controls.TextBlock; $t1.Text = [string]$wp.title
    $t1.FontFamily = New-Object System.Windows.Media.FontFamily('Microsoft YaHei UI'); $t1.FontSize = 10.5; $t1.FontWeight = 'SemiBold'
    $t1.Foreground = $p.Ink; $t1.TextTrimming = 'CharacterEllipsis'
    $t2 = New-Object System.Windows.Controls.TextBlock
    $t2.Text = if ($isAct) { "$($wp.category) · 当前" } else { [string]$wp.category }
    $t2.FontFamily = New-Object System.Windows.Media.FontFamily('Microsoft YaHei UI'); $t2.FontSize = 9.5
    $t2.Foreground = if ($isAct) { $p.Accent } else { $p.Muted }
    $meta.Children.Add($t1) | Out-Null; $meta.Children.Add($t2) | Out-Null
    $sp.Children.Add($meta) | Out-Null
    $card.Child = $sp
    $card.Add_MouseLeftButtonUp({
      param($s,$e)
      if ($e.Handled) { return }
      $id = [string]$s.Tag
      $res = Invoke-StudioCli @('apply-wp', $id, 'both', 'true')
      if ($res -and $res.ok) {
        foreach ($g in $State.Gallery) { $g.active = ($g.id -eq $id) }
        Rebuild-WallpaperGrid; Sync-WorkerState -SendPlane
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

function Apply-UsageObject {
  param($uc)
  if (-not $uc -or -not $uc.groups) { return $false }
  $minPct = 100; $primaryPct = -1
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
  $wasDep = $State.QuotaDeplete
  $State.QuotaDeplete = ($minPct -le 5)
  return ($State.QuotaDeplete -ne $wasDep)
}

function Refresh-TelemetryAsync {
  param([bool]$ForceUsage = $false, [bool]$Notify = $false)
  if ($isCapture) { return }
  $State.LastTelAt = Get-Date
  $flag = if ($ForceUsage) { 'true' } else { 'false' }
  Start-StudioCliAsync @('telemetry', $flag) -Slot 'telemetry' -OnDone ({
    param($res)
    if ($res -and $res.ok) {
      if ($res.activity) {
        $State.StepsToday = [int]$res.activity.steps
        $State.TokensToday = [double]$res.activity.totalTokens
      }
      if ($res.usage) {
        $depChanged = Apply-UsageObject $res.usage
        if ($depChanged) { Sync-WorkerState }
      }
      Update-TelemetryUI
      Update-StatusPill
      if ($Notify) { Show-Toast '已刷新最新步数、Token 与周额度' 2 }
    }
  }.GetNewClosure()) | Out-Null
}

function Position-StudioBesideFox {
  $wa = [System.Windows.SystemParameters]::WorkArea
  $left = $FoxWin.Left + ($FoxWin.Width - $StudioWin.Width) / 2
  if ($left -lt ($wa.Left + 8)) { $left = $wa.Left + 8 }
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
    Update-StatusPill
  } else {
    Position-StudioBesideFox; Update-TelemetryUI
    $StudioWin.Topmost = $State.Topmost
    $StudioWin.Show(); $StudioWin.Activate() | Out-Null
    Update-StatusPill
    Refresh-TelemetryAsync $false $false
    if ($State.GalleryTab -eq 'daily' -and -not $State.OnlineLoaded) {
      Load-OnlineFeed $false
    }
  }
}

$wa = [System.Windows.SystemParameters]::WorkArea
$savedPos = Read-JsonFile $PosFile $null
$initLeft = $wa.Right - $FoxWin.Width - 18
$initTop  = $wa.Bottom - $FoxWin.Height - 26
if ($savedPos -and $null -ne $savedPos.left -and $null -ne $savedPos.top) {
  $initLeft = [math]::Min([math]::Max($wa.Left, [double]$savedPos.left), $wa.Right - 100)
  $initTop  = [math]::Min([math]::Max($wa.Top,  [double]$savedPos.top),  $wa.Bottom - 60)
}
$FoxWin.Left = $initLeft; $FoxWin.Top = $initTop

# Drag vs Click
$script:isDragging = $false; $script:dragMoved = $false
$script:downScreen = New-Object System.Windows.Point(0, 0)
$script:winStart   = New-Object System.Windows.Point(0, 0)
$script:dragDpiX   = 1.0; $script:dragDpiY = 1.0
$FoxRoot = Find-El $FoxWin 'FoxRoot'
$FoxRoot.Add_MouseEnter({ Update-StatusPill })
$FoxRoot.Add_MouseLeave({ Update-StatusPill })
$FoxRoot.Add_MouseLeftButtonDown({
  param($s,$e)
  $script:isDragging = $true; $script:dragMoved = $false
  $src = [System.Windows.PresentationSource]::FromVisual($FoxWin)
  $script:dragDpiX = if ($src -and $src.CompositionTarget -and $src.CompositionTarget.TransformToDevice.M11 -gt 0) { $src.CompositionTarget.TransformToDevice.M11 } else { 1.0 }
  $script:dragDpiY = if ($src -and $src.CompositionTarget -and $src.CompositionTarget.TransformToDevice.M22 -gt 0) { $src.CompositionTarget.TransformToDevice.M22 } else { 1.0 }
  $cp = [System.Windows.Forms.Cursor]::Position
  $script:downScreen = New-Object System.Windows.Point($cp.X, $cp.Y)
  $script:winStart = New-Object System.Windows.Point($FoxWin.Left, $FoxWin.Top)
  $FoxRoot.CaptureMouse() | Out-Null
})
$FoxRoot.Add_MouseMove({
  param($s,$e)
  if (-not $script:isDragging) { return }
  $cp = [System.Windows.Forms.Cursor]::Position
  $dxPx = $cp.X - $script:downScreen.X; $dyPx = $cp.Y - $script:downScreen.Y
  if (-not $script:dragMoved -and ([math]::Sqrt($dxPx*$dxPx + $dyPx*$dyPx) -ge 6)) { $script:dragMoved = $true }
  if ($script:dragMoved) {
    $FoxWin.Left = $script:winStart.X + ($dxPx / $script:dragDpiX)
    $FoxWin.Top  = $script:winStart.Y + ($dyPx / $script:dragDpiY)
    if ($StudioWin.Visibility -eq 'Visible') { Position-StudioBesideFox }
  }
})
$FoxRoot.Add_MouseLeftButtonUp({
  param($s,$e)
  if (-not $script:isDragging) { return }
  $script:isDragging = $false; $FoxRoot.ReleaseMouseCapture()
  if ($script:dragMoved) {
    Write-JsonFile $PosFile @{ left = [math]::Round($FoxWin.Left); top = [math]::Round($FoxWin.Top) }
  } else {
    $local = $e.GetPosition($ClawdImage)
    Send-WorkerCmd @{ click = @{ x = [math]::Max(0, $local.X / 2.0); y = [math]::Max(0, $local.Y / 2.0) } }
    Toggle-StudioPopover
  }
})

function Exit-FloatApp {
  try {
    foreach ($op in $Script:AsyncOps) {
      try { if ($op.Proc -and -not $op.Proc.HasExited) { $op.Proc.Kill() } } catch {}
    }
    $Script:AsyncOps.Clear()
  } catch {}
  try { if ($Script:WorkerProc -and -not $Script:WorkerProc.HasExited) { $Script:WorkerProc.Kill() } } catch {}
  try { $Script:Tray.Visible = $false; $Script:Tray.Dispose() } catch {}
  try { $StudioWin.Close() } catch {}
  try { $FoxWin.Close() } catch {}
  try { if ($mutex) { $mutex.ReleaseMutex(); $mutex.Dispose() } } catch {}
  [System.Windows.Application]::Current.Shutdown()
}

# Context menu
$ctx = New-Object System.Windows.Controls.ContextMenu
$addMI = { param([string]$Header,[scriptblock]$Act) $mi = New-Object System.Windows.Controls.MenuItem; $mi.Header = $Header; $mi.Add_Click($Act); return $mi }
$ctx.Items.Add((& $addMI '打开 / 收起迷你主题工坊' { Toggle-StudioPopover })) | Out-Null
$ctx.Items.Add((& $addMI '随缘换一张 4K 壁纸' {
  $res = Invoke-StudioCli @('shuffle')
  if ($res -and $res.ok) {
    foreach ($g in $State.Gallery) { $g.active = ($g.id -eq $res.id) }
    Rebuild-WallpaperGrid; Sync-WorkerState -SendPlane; Show-Toast "已随缘换上「$($res.title)」"
  }
})) | Out-Null
$cosMenu = New-Object System.Windows.Controls.MenuItem; $cosMenu.Header = '整支小队换装（13 套）'
foreach ($cd in $CrewDefs) {
  $sub = New-Object System.Windows.Controls.MenuItem; $sub.Header = $cd.Label; $sub.Tag = $cd.Key
  $sub.Add_Click({ param($s,$e) Set-SquadCostume ([string]$s.Tag) })
  $cosMenu.Items.Add($sub) | Out-Null
}
$ctx.Items.Add($cosMenu) | Out-Null
$ctx.Items.Add((& $addMI '演练 / 收起迷你 Clawd 小队' {
  $State.ManualCocoa = $false
  $anyVisible = ($State.DemoSquad -gt 0 -or ((-not $State.HideSquad) -and $State.LiveSquad -gt 0))
  if ($anyVisible) {
    $State.DemoSquad = 0; $State.HideSquad = $true
    if (-not $State.WorkRunning -and -not $State.ManualCocoa) {
      $State.Act = 'done'; $State.ActUntil = (Get-Date).AddMilliseconds(1750)
    } else {
      $State.ActUntil = [DateTime]::MinValue; $State.Act = Resolve-RestingAct
    }
    (Find-El $StudioWin 'BtnSquad').Content = '小队'
    Sync-WorkerState -DismissGraceful
    Show-Toast '小分身叠罗汉跳回大 Clawd 身后收队啦！' 2
  } else {
    $State.HideSquad = $false; $State.DemoSquad = 2
    $State.Act = 'code'; $State.ActUntil = (Get-Date).AddSeconds(12)
    (Find-El $StudioWin 'BtnSquad').Content = '收队'
    Sync-WorkerState -SendPlane
    Show-Toast '摇来 2 只迷你 Clawd 敲代码，纸飞机出发！' 3
  }
  Update-StatusPill
})) | Out-Null
$ctx.Items.Add((& $addMI '预览：戴睡帽喝热可可' {
  $State.ManualCocoa = -not $State.ManualCocoa
  if ($State.ManualCocoa) { $State.DemoSquad = 0; $State.Act = 'spent'; $State.ActUntil = [DateTime]::MinValue }
  else { $State.Act = Resolve-RestingAct }
  Sync-WorkerState; Update-StatusPill
})) | Out-Null
$ctx.Items.Add((& $addMI '切换深色纸 / 浅色纸' {
  $State.Paper = if ($State.Paper -eq 'light') { 'dark' } else { 'light' }
  Invoke-StudioCli @('set-pref', 'studioPaper', $State.Paper) | Out-Null
  Apply-ThemePalette
})) | Out-Null
$ctx.Items.Add((& $addMI '保持置顶（开关）' {
  $State.Topmost = -not $State.Topmost; $FoxWin.Topmost = $State.Topmost; $StudioWin.Topmost = $State.Topmost
  Show-Toast $(if ($State.Topmost) { '已恢复桌面置顶' } else { '已取消置顶' }) 2
})) | Out-Null
$ctx.Items.Add((& $addMI '随反重力启动自动弹出（开关）' {
  $State.AutoLaunch = -not $State.AutoLaunch
  Invoke-StudioCli @('set-pref', 'autoLaunchFloat', $(if ($State.AutoLaunch) { 'true' } else { 'false' })) | Out-Null
  Update-AutoToggleLabels
  Show-Toast $(if ($State.AutoLaunch) { '已开启：重启开反重力会自动弹出 Clawd' } else { '已关闭自动弹出' }) 3
})) | Out-Null
$ctx.Items.Add((& $addMI '节日自动换装：跨年/春节/中秋等（开关）' {
  $State.AutoFest = -not $State.AutoFest
  Invoke-StudioCli @('set-pref', 'autoFestivalTheme', $(if ($State.AutoFest) { 'true' } else { 'false' })) | Out-Null
  Show-Toast $(if ($State.AutoFest) { '已开启节日自动换装（含节日配色、4K壁纸与祝福语）' } else { '已关闭节日自动换装' }) 3
})) | Out-Null
$ctx.Items.Add((& $addMI '每日自动换一张 4K 壁纸（开关）' {
  $State.AutoDaily = -not $State.AutoDaily
  Invoke-StudioCli @('set-pref', 'autoDailyWallpaper', $(if ($State.AutoDaily) { 'true' } else { 'false' })) | Out-Null
  Update-AutoToggleLabels
  Show-Toast $(if ($State.AutoDaily) { '已开启：每天首次打开自动换今日 4K 大片' } else { '已关闭每日自动换壁纸' }) 3
})) | Out-Null
$ctx.Items.Add((& $addMI '在 Windows 桌面生成快捷图标' {
  $sc = Join-Path $ScriptDir 'create-float-shortcut.ps1'
  if (Test-Path $sc) {
    Start-Process -FilePath 'powershell.exe' -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-WindowStyle','Hidden','-File',"`"$sc`"" -WindowStyle Hidden
    Show-Toast '已在桌面创建「小墨狐悬浮窗」快捷图标！' 3
  }
})) | Out-Null
$ctx.Items.Add((New-Object System.Windows.Controls.Separator)) | Out-Null
$ctx.Items.Add((& $addMI '如何打开详细面板？（点右上角 + 号或输 /theme-studio）' {
  Show-Toast '打开详细面板：点 Antigravity 右上角「+」→ DIY 主题工坊，或对话框输入 /theme-studio' 6
})) | Out-Null
$ctx.Items.Add((& $addMI '关于作者：Lee-Chujiu · 初九（CC BY-NC-SA 4.0 非商用）' {
  try { Start-Process 'https://github.com/Lee-Chujiu/antigravity-theme-studio' } catch {}
  Show-Toast '原创作者：Lee-Chujiu（初九）· 免费开源禁止商用' 4
})) | Out-Null
$ctx.Items.Add((New-Object System.Windows.Controls.Separator)) | Out-Null
$ctx.Items.Add((& $addMI '退出桌面悬浮 Clawd' { Exit-FloatApp })) | Out-Null
$FoxRoot.ContextMenu = $ctx

# Studio buttons
(Find-El $StudioWin 'BtnClose').Add_Click({ $StudioWin.Hide(); Update-StatusPill })
$toggleAuthorCard = {
  $ac = Find-El $StudioWin 'AuthorCard'
  $ac.Visibility = if ($ac.Visibility -eq 'Visible') { 'Collapsed' } else { 'Visible' }
}
(Find-El $StudioWin 'BtnAuthorSeal').Add_Click($toggleAuthorCard)
(Find-El $StudioWin 'FooterHint').Add_Click($toggleAuthorCard)
(Find-El $StudioWin 'BtnAuthorGitHub').Add_Click({
  try { Start-Process 'https://github.com/Lee-Chujiu/antigravity-theme-studio' } catch {}
  Show-Toast '已打开作者 Lee-Chujiu（初九）的 GitHub 主页' 3
})
(Find-El $StudioWin 'FestivalTextWrap').Add_MouseLeftButtonUp({
  $State.FestIdx++
  Update-FestivalStrip
  if ($State.TodayFest -and $State.TodayFest.blessings) {
    $ls = @($State.TodayFest.blessings)
    if ($ls.Count -gt 0) { Show-Toast ([string]$ls[$State.FestIdx % $ls.Count]) 4 }
  }
})
(Find-El $StudioWin 'BtnFestApply').Add_Click({
  if (-not $State.TodayFest) { return }
  $fid = [string]$State.TodayFest.id
  $fname = [string]$State.TodayFest.name
  Show-Toast "正在换上「$fname」节日主题与 4K 壁纸…" 8
  Start-StudioCliAsync @('festival-apply', $fid, 'false') -Slot 'festival' -OnDone ({
    param($res)
    if ($res -and $res.ok) {
      Sync-WorkerState -SendPlane
      Show-Toast "$($res.blessing)" 5
    } else { Show-Toast '切换节日主题失败，请稍后重试' 3 }
  }.GetNewClosure()) | Out-Null
})
(Find-El $StudioWin 'StatPrimary').Add_MouseLeftButtonUp({
  Show-Toast '正在刷新步数、Token 与周额度…' 3
  Refresh-TelemetryAsync $true $true
})
(Find-El $StudioWin 'BtnTabDaily').Add_Click({
  $State.GalleryTab = 'daily'
  if (-not $State.OnlineLoaded) { Load-OnlineFeed $false } else { Rebuild-WallpaperGrid }
})
(Find-El $StudioWin 'BtnTabFavs').Add_Click({
  $State.GalleryTab = 'favs'
  Refresh-LocalState
  Rebuild-WallpaperGrid
})
(Find-El $StudioWin 'BtnTabLocal').Add_Click({
  $State.GalleryTab = 'local'
  Refresh-LocalState
  Rebuild-WallpaperGrid
})
(Find-El $StudioWin 'BtnOnlineNext').Add_Click({
  if ($State.FeedBusy) { return }
  $State.OnlinePage++
  Load-OnlineFeed ($State.OnlineMode -eq 'random')
})
(Find-El $StudioWin 'BtnAutoFloat').Add_Click({
  $State.AutoLaunch = -not $State.AutoLaunch
  Invoke-StudioCli @('set-pref', 'autoLaunchFloat', $(if ($State.AutoLaunch) { 'true' } else { 'false' })) | Out-Null
  Update-AutoToggleLabels
  Show-Toast $(if ($State.AutoLaunch) { '已开启：重启电脑开反重力会自动弹出 Clawd' } else { '已关闭随反重力自启悬浮窗' }) 3
})
(Find-El $StudioWin 'BtnAutoDaily').Add_Click({
  $State.AutoDaily = -not $State.AutoDaily
  Invoke-StudioCli @('set-pref', 'autoDailyWallpaper', $(if ($State.AutoDaily) { 'true' } else { 'false' })) | Out-Null
  Update-AutoToggleLabels
  Show-Toast $(if ($State.AutoDaily) { '已开启：每天首次打开自动换今日最新 4K' } else { '已关闭每日自动换 4K' }) 3
})
(Find-El $StudioWin 'BtnTokUnit').Add_Click({
  $State.TokenUnit = if ($State.TokenUnit -eq 'yi') { 'km' } else { 'yi' }
  Invoke-StudioCli @('set-pref', 'tokenUnit', $State.TokenUnit) | Out-Null
  (Find-El $StudioWin 'BtnTokUnit').Content = if ($State.TokenUnit -eq 'yi') { '单位:亿' } else { '单位:K/M' }
  Update-TelemetryUI
  Show-Toast $(if ($State.TokenUnit -eq 'yi') { 'Token 单位已切换为「亿 / 万」' } else { 'Token 单位已切回「K / M」' }) 2
})
(Find-El $StudioWin 'BtnPaper').Add_Click({
  $State.Paper = if ($State.Paper -eq 'light') { 'dark' } else { 'light' }
  Invoke-StudioCli @('set-pref', 'studioPaper', $State.Paper) | Out-Null
  Apply-ThemePalette
})
(Find-El $StudioWin 'BtnShuffle').Add_Click({
  $res = Invoke-StudioCli @('shuffle')
  if ($res -and $res.ok) {
    foreach ($g in $State.Gallery) { $g.active = ($g.id -eq $res.id) }
    Rebuild-WallpaperGrid; Sync-WorkerState -SendPlane
    Show-Toast "已随缘换上「$($res.title)」→ DIY 主题工坊"
  }
})
$DemoWorkList = @(@('code','写代码'),@('command','跑终端命令'),@('read','翻看文件'),@('web','查网页资料'))
(Find-El $StudioWin 'BtnWorkDemo').Add_Click({
  $item = $DemoWorkList[$State.DemoActIdx % $DemoWorkList.Count]
  $State.DemoActIdx++
  $State.ManualCocoa = $false; $State.Act = $item[0]; $State.ActUntil = (Get-Date).AddSeconds(10)
  Sync-WorkerState; Show-Toast "Clawd 正在演示「$($item[1])」…"
})
(Find-El $StudioWin 'BtnSquad').Add_Click({
  $State.ManualCocoa = $false
  $anyVisible = ($State.DemoSquad -gt 0 -or ((-not $State.HideSquad) -and $State.LiveSquad -gt 0))
  if ($anyVisible) {
    $State.DemoSquad = 0
    $State.HideSquad = $true
    if (-not $State.WorkRunning -and -not $State.ManualCocoa) {
      $State.Act = 'done'
      $State.ActUntil = (Get-Date).AddMilliseconds(1750)
    } else {
      $State.ActUntil = [DateTime]::MinValue
      $State.Act = Resolve-RestingAct
    }
    (Find-El $StudioWin 'BtnSquad').Content = '小队'
    Sync-WorkerState -DismissGraceful
    Update-StatusPill
    Show-Toast '小分身叠罗汉跳回大 Clawd 身后收队啦！' 2
  } else {
    $State.HideSquad = $false
    $State.DemoSquad = 2
    (Find-El $StudioWin 'BtnSquad').Content = '收队'
    $State.Act = 'code'; $State.ActUntil = (Get-Date).AddSeconds(12)
    Sync-WorkerState -SendPlane
    Update-StatusPill
    Show-Toast '摇来 2 只迷你 Clawd 敲代码，纸飞机出发！' 3
  }
})
(Find-El $StudioWin 'BtnPlane').Add_Click({ Sync-WorkerState -SendPlane; Show-Toast '手绘纸飞机出发！' 2 })
(Find-El $StudioWin 'BtnCocoa').Add_Click({
  $State.ManualCocoa = -not $State.ManualCocoa
  if ($State.ManualCocoa) {
    $State.DemoSquad = 0; (Find-El $StudioWin 'BtnSquad').Content = '小队'
    $State.Act = 'spent'; $State.ActUntil = [DateTime]::MinValue
    Sync-WorkerState; Show-Toast '戴上睡帽喝杯热可可，歇一会儿吧'
  } else {
    $State.Act = Resolve-RestingAct; Sync-WorkerState; Show-Toast '喝完可可，精神满满！' 2
  }
})
(Find-El $StudioWin 'BtnElemFold').Add_Click({ $State.ElemExpanded = -not $State.ElemExpanded; Rebuild-ElementButtons })
(Find-El $StudioWin 'BtnAutoModel').Add_Click({
  $State.AutoSwitch = -not $State.AutoSwitch
  Invoke-StudioCli @('set-pref', 'autoSwitchByModel', $(if ($State.AutoSwitch) { 'true' } else { 'false' })) | Out-Null
  if ($State.AutoSwitch) { $State.ElemExpanded = $true }
  Rebuild-ElementButtons
  Show-Toast $(if ($State.AutoSwitch) { '已开启随模型自动换装' } else { '已关闭随模型换装' })
})
$StudioWin.Add_KeyDown({ param($s,$e) if ($e.Key -eq 'Escape') { $StudioWin.Hide() } })

function Poll-RuntimeFiles {
  $nowMs = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
  $dirty = $false
  $sendPlane = $false
  $prefs = Read-JsonFile $PrefsFile $null
  if ($prefs) {
    $paper = if ($prefs.studioPaper -eq 'light') { 'light' } else { 'dark' }
    $tu = if ($prefs.tokenUnit -eq 'yi') { 'yi' } else { 'km' }
    $rawC = if ($prefs.foxCostume) { [string]$prefs.foxCostume } else { 'none' }
    $cos = if ($LegacyCrewMap.ContainsKey($rawC)) { $LegacyCrewMap[$rawC] } else { $rawC }
    if ($paper -ne $State.Paper) { $State.Paper = $paper; Apply-ThemePalette }
    if ($tu -ne $State.TokenUnit) {
      $State.TokenUnit = $tu
      (Find-El $StudioWin 'BtnTokUnit').Content = if ($tu -eq 'yi') { '单位:亿' } else { '单位:K/M' }
      Update-TelemetryUI
    }
    if ($cos -ne $State.Costume) { $State.Costume = $cos; Rebuild-CostumeButtons; $dirty = $true }
    $State.AutoSwitch = [bool]$prefs.autoSwitchByModel
    $al = [bool]$prefs.autoLaunchFloat
    $ad = [bool]$prefs.autoDailyWallpaper
    $af = ($null -eq $prefs.autoFestivalTheme -or [bool]$prefs.autoFestivalTheme)
    if ($al -ne $State.AutoLaunch -or $ad -ne $State.AutoDaily) {
      $State.AutoLaunch = $al; $State.AutoDaily = $ad
      Update-AutoToggleLabels
    }
    $State.AutoFest = $af
    if ($prefs.activeElement) { $State.ActiveElem = [string]$prefs.activeElement }
  }
  $ms = Read-JsonFile $ModelStateFile $null
  $ls = Read-JsonFile $LiveStatusFile $null
  $lsFresh = ($ls -and $ls.available -and $ls.updatedAt -and (($nowMs - [long]$ls.updatedAt) -lt 10000))
  $wasRunning = $State.WorkRunning
  $nextRunning = $false
  $nextActiveTasks = 0
  $explicitStop = $false

  if ($ms) {
    $rawPhase = [string]($ms.workPhase)
    $State.WorkPhase = switch ($rawPhase) {
      'command' { 'command' }; 'read' { 'read' }; 'peek' { 'read' }; 'web' { 'web' }; 'reply' { 'reply' }; default { 'code' }
    }
    $subs = 0
    if ($ms.subagents) {
      foreach ($p in $ms.subagents.PSObject.Properties) {
        if ($p.Value -and $p.Value.updatedAt -and (($nowMs - [long]$p.Value.updatedAt) -lt 90000)) { $subs++ }
      }
    }
    if ($subs -eq 0 -and $State.HideSquad) { $State.HideSquad = $false }
    if ($subs -ne $State.LiveSquad) { $State.LiveSquad = $subs; $dirty = $true }
    $anyShown = ($State.DemoSquad -gt 0 -or ((-not $State.HideSquad) -and $State.LiveSquad -gt 0))
    (Find-El $StudioWin 'BtnSquad').Content = if ($anyShown) { '收队' } else { '小队' }
    if ($ms.lastPaperPlaneAt -and ([long]$ms.lastPaperPlaneAt -gt $State.LastPlaneAt)) {
      $first = ($State.LastPlaneAt -eq 0)
      $State.LastPlaneAt = [long]$ms.lastPaperPlaneAt
      if (-not $first -and (($nowMs - $State.LastPlaneAt) -lt 15000)) { $sendPlane = $true }
    }
    if ($ms.lastExplicitStopAt -and ([long]$ms.lastExplicitStopAt -gt $State.LastSeenStop)) {
      $firstStop = ($State.LastSeenStop -eq 0)
      $State.LastSeenStop = [long]$ms.lastExplicitStopAt
      if (-not $firstStop -and (($nowMs - $State.LastSeenStop) -lt 15000)) { $explicitStop = $true }
    } elseif ($ms.event -eq 'Stop' -and $ms.updatedAt -and (($nowMs - [long]$ms.updatedAt) -lt 5000)) {
      $explicitStop = $true
    }
  }

  $hookJustStarted = ($ms -and $ms.workState -eq 'running' -and $ms.updatedAt -and (($nowMs - [long]$ms.updatedAt) -lt 3000))
  if ($lsFresh) {
    # Authoritative live truth from Antigravity ConversationService (never times out mid-thinking!)
    $nextRunning = ([bool]$ls.running -or $hookJustStarted)
    $nextActiveTasks = if ($ls.running) { [int]$ls.activeCount } elseif ($hookJustStarted) { 1 } else { 0 }
  } elseif ($ms) {
    # Fallback when sidecar live-status is absent: per-conversation activeSessions with 10-min safety TTL
    $sessCount = 0
    if ($ms.activeSessions) {
      foreach ($p in $ms.activeSessions.PSObject.Properties) {
        if ($p.Value -and $p.Value.updatedAt -and (($nowMs - [long]$p.Value.updatedAt) -lt 600000)) { $sessCount++ }
      }
    } elseif ($ms.workState -eq 'running' -and $ms.updatedAt -and (($nowMs - [long]$ms.updatedAt) -lt 180000)) {
      $sessCount = 1
    }
    $nextRunning = ($sessCount -gt 0)
    $nextActiveTasks = $sessCount
  }

  $State.WorkRunning = $nextRunning
  $State.ActiveTasks = $nextActiveTasks

  if ($State.WorkRunning) {
    if ($State.Act -ne $State.WorkPhase) { $State.Act = $State.WorkPhase; $State.ActUntil = [DateTime]::MinValue; $dirty = $true }
  } elseif ($wasRunning) {
    if ($lsFresh -or $explicitStop) {
      # Only celebrate "完成了！" when Antigravity genuinely finished (never on a stale timeout!)
      $State.Act = 'done'; $State.ActUntil = (Get-Date).AddSeconds(3); $dirty = $true
    } else {
      $State.ActUntil = [DateTime]::MinValue
      $rest = Resolve-RestingAct
      if ($State.Act -ne $rest) { $State.Act = $rest; $dirty = $true }
    }
    Refresh-TelemetryAsync $false $false
  } elseif ($State.ActUntil -eq [DateTime]::MinValue) {
    $rest = Resolve-RestingAct
    if ($State.Act -ne $rest) { $State.Act = $rest; $dirty = $true }
  }
  if ($State.ActUntil -gt [DateTime]::MinValue -and (Get-Date) -ge $State.ActUntil) {
    $State.ActUntil = [DateTime]::MinValue
    $rest = Resolve-RestingAct
    if ($State.Act -ne $rest) { $State.Act = $rest; $dirty = $true }
  }
  $uc = Read-JsonFile $UsageCacheFile $null
  if ($uc -and $uc.groups) {
    if (Apply-UsageObject $uc) { $dirty = $true }
  }
  # Periodic non-blocking refresh: every 15s while Mini Studio is open, or every 60s in background
  $telInterval = if ($StudioWin.Visibility -eq 'Visible') { 15 } else { 60 }
  if (((Get-Date) - $State.LastTelAt).TotalSeconds -ge $telInterval) {
    Refresh-TelemetryAsync $false $false
  }
  if ($dirty -or $sendPlane) { Sync-WorkerState -SendPlane:$sendPlane }
  if ($StudioWin.Visibility -eq 'Visible') { Update-TelemetryUI }
  Update-StatusPill
  if ($wakeEvent -and $wakeEvent.WaitOne(0)) {
    Send-WorkerCmd @{ click = @{ x = 104; y = 30 } }
    Toggle-StudioPopover -ForceOpen
  }
}

Apply-ThemePalette
Update-TelemetryUI
Update-StatusPill

# =====================================================================
#  HEADLESS VISUAL CAPTURE MODE (for pixel-by-pixel visual QA!)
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
    $fs = [System.IO.File]::Create($OutPath); $enc.Save($fs); $fs.Close()
  }

  # 1. Clean Idle Floating Clawd (confirming StatusPill is HIDDEN when idle & not hovered!)
  $State.Paper = 'dark'; $State.Costume = 'none'; $State.DemoSquad = 0; $State.Act = 'idle'; $State.StatusNote = ''; $State.StatusUntil = [DateTime]::MinValue
  Apply-ThemePalette; Update-StatusPill
  $parts0 = Invoke-NodeJson $WorkerPath @('--snapshot', '{"crew":"none","act":"idle","helperCount":0,"frames":16}')
  Render-ClawdParts $parts0
  Save-VisualPng (Find-El $FoxWin 'FoxRoot') 356 124 (Join-Path $CapturePreviewDir 'v29_float_clawd_clean.png')

  # 2. Floating Authentic Busy Clawd — Pirates Crew + 2 Mini Pirates + Coding Monitor + Paper Plane!
  $State.Paper = 'dark'; $State.Costume = 'pirates'; $State.DemoSquad = 2; $State.Act = 'code'; $State.QuotaPct = 67
  Apply-ThemePalette; Update-StatusPill
  $parts1 = Invoke-NodeJson $WorkerPath @('--snapshot', '{"crew":"pirates","act":"code","helperCount":2,"plane":true,"frames":95}')
  Render-ClawdParts $parts1
  Save-VisualPng (Find-El $FoxWin 'FoxRoot') 356 124 (Join-Path $CapturePreviewDir 'v29_float_clawd_pirates.png')

  # 3. Expanded Mini Studio Popover on 「今日 4K」 Tab with 「初九」 Vermilion Seal & Author Card!
  $State.Paper = 'dark'; $State.Costume = 'pirates'; $State.ElemExpanded = $false; $State.GalleryTab = 'daily'; $State.AutoLaunch = $true; $State.AutoDaily = $true
  Load-OnlineFeed $false $true
  Apply-ThemePalette; Update-TelemetryUI
  (Find-El $StudioWin 'AuthorCard').Visibility = 'Visible'
  (Find-El $StudioWin 'ToastBar').Visibility = 'Collapsed'
  Save-VisualPng (Find-El $StudioWin 'StudioFrame') 348 552 (Join-Path $CapturePreviewDir 'v30_float_studio_author.png')

  # 4. v3.2 Expanded Mini Studio showing Festival Strip (跨年夜 + blessing + 换节日主题)
  (Find-El $StudioWin 'AuthorCard').Visibility = 'Collapsed'
  Update-FestivalStrip
  Save-VisualPng (Find-El $StudioWin 'StudioFrame') 348 560 (Join-Path $CapturePreviewDir 'v32_float_studio_festival.png')

  Write-Output 'V32_CAPTURE_DONE'
  exit 0
}

# Run daily expiry & festival/daily auto-wallpaper check asynchronously right after launch (0ms startup block!)
Start-StudioCliAsync @('daily-auto-check') -Slot 'daily-check' -OnDone {
  param($res)
  if ($res -and $res.festivalApplied) {
    Sync-WorkerState -SendPlane
    Show-Toast "$($res.festivalApplied)快乐！$($res.blessing)" 6
  }
} | Out-Null

# Draw immediate first frame synchronously so Clawd appears in 0ms!
$initSpec = (@{ crew=$State.Costume; act=$State.Act; helperCount=0; frames=6 } | ConvertTo-Json -Compress)
$initParts = Invoke-NodeJson $WorkerPath @('--snapshot', $initSpec)
if ($initParts) { Render-ClawdParts $initParts }

# =====================================================================
#  LAUNCH PERSISTENT BUSY-CLAWD NODE FRAME WORKER (PS 5.1 safe ReadLineAsync!)
# =====================================================================
$psi = New-Object System.Diagnostics.ProcessStartInfo
$psi.FileName = $NodeExe
$psi.Arguments = "`"$WorkerPath`""
$psi.UseShellExecute = $false
$psi.CreateNoWindow = $true
$psi.RedirectStandardInput = $true
$psi.RedirectStandardOutput = $true
$psi.RedirectStandardError = $true
$psi.StandardOutputEncoding = [System.Text.Encoding]::UTF8
$Script:WorkerProc = [System.Diagnostics.Process]::Start($psi)

# Pure .NET Task<string> ReadLineAsync polled cleanly on WPF UI thread (NEVER uses ThreadPool PS scriptblock!)
$Script:ReadTask = $Script:WorkerProc.StandardOutput.ReadLineAsync()
$Script:RenderedJson = ''
$frameTimer = New-Object System.Windows.Threading.DispatcherTimer
$frameTimer.Interval = [TimeSpan]::FromMilliseconds(40)
$frameTimer.Add_Tick({
  if (-not $Script:ReadTask) { return }
  $latest = $null
  $guard = 0
  while ($Script:ReadTask -and $Script:ReadTask.IsCompleted -and $guard -lt 8) {
    $guard++
    if ($Script:ReadTask.IsFaulted -or $Script:ReadTask.IsCanceled) { $Script:ReadTask = $null; break }
    $line = $Script:ReadTask.Result
    if ($null -eq $line) { $Script:ReadTask = $null; break }
    if (-not [string]::IsNullOrWhiteSpace($line)) { $latest = $line }
    $Script:ReadTask = $Script:WorkerProc.StandardOutput.ReadLineAsync()
  }
  if ($latest -and $latest -ne $Script:RenderedJson) {
    $Script:RenderedJson = $latest
    try {
      $parts = $latest | ConvertFrom-Json
      Render-ClawdParts $parts
    } catch {}
  }
  # Drain completed non-blocking CLI async tasks right on WPF UI thread (0ms freeze!)
  if ($Script:AsyncOps.Count -gt 0) {
    for ($i = $Script:AsyncOps.Count - 1; $i -ge 0; $i--) {
      $op = $Script:AsyncOps[$i]
      $timedOut = (((Get-Date) - $op.StartedAt).TotalSeconds -ge 25)
      if (-not $op.Task.IsCompleted -and -not $timedOut) { continue }
      $Script:AsyncOps.RemoveAt($i)
      $parsed = $null
      if ($timedOut -and -not $op.Task.IsCompleted) {
        try { if ($op.Proc -and -not $op.Proc.HasExited) { $op.Proc.Kill() } } catch {}
      } elseif (-not $op.Task.IsFaulted -and -not $op.Task.IsCanceled) {
        try {
          $rawOut = $op.Task.Result
          if ($op.Proc) { $op.Proc.WaitForExit(200) | Out-Null }
          if (-not [string]::IsNullOrWhiteSpace($rawOut)) { $parsed = ($rawOut | ConvertFrom-Json) }
        } catch {}
      }
      try { if ($op.Proc) { $op.Proc.Dispose() } } catch {}
      if ($op.OnDone) {
        try { & $op.OnDone $parsed } catch {}
      }
    }
  }
})
$frameTimer.Start()

# System Tray Icon (terracotta pixel Clawd)
$Script:Tray = New-Object System.Windows.Forms.NotifyIcon
$Script:Tray.Text = '主题工坊 Busy Clawd · by Lee-Chujiu (初九) · 非商用'
$bmp = New-Object System.Drawing.Bitmap(16, 16)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.Clear([System.Drawing.Color]::Transparent)
$brClay = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(217, 119, 87))
$brInk  = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(31, 30, 29))
$g.FillRectangle($brClay, 3, 3, 10, 8)
$g.FillRectangle($brClay, 1, 6, 2, 3)
$g.FillRectangle($brClay, 13, 6, 2, 3)
$g.FillRectangle($brClay, 4, 11, 2, 3)
$g.FillRectangle($brClay, 10, 11, 2, 3)
$g.FillRectangle($brInk, 5, 5, 2, 3)
$g.FillRectangle($brInk, 9, 5, 2, 3)
$g.Dispose()
$Script:Tray.Icon = [System.Drawing.Icon]::FromHandle($bmp.GetHicon())
$Script:Tray.Visible = $true

$trayMenu = New-Object System.Windows.Forms.ContextMenuStrip
$trayMenu.Items.Add('打开 / 收起迷你主题工坊', $null, { Toggle-StudioPopover }) | Out-Null
$trayMenu.Items.Add('随缘换一张 4K 壁纸', $null, {
  $res = Invoke-StudioCli @('shuffle')
  if ($res -and $res.ok) { Show-Toast "已换上「$($res.title)」"; Sync-WorkerState -SendPlane }
}) | Out-Null
$trayMenu.Items.Add('退出悬浮 Clawd', $null, { Exit-FloatApp }) | Out-Null
$Script:Tray.ContextMenuStrip = $trayMenu
$Script:Tray.Add_MouseClick({
  param($s,$e)
  if ($e.Button -eq [System.Windows.Forms.MouseButtons]::Left) { Toggle-StudioPopover }
})

$pollTimer = New-Object System.Windows.Threading.DispatcherTimer
$pollTimer.Interval = [TimeSpan]::FromMilliseconds(1100)
$pollTimer.Add_Tick({ Poll-RuntimeFiles })
$pollTimer.Start()

Sync-WorkerState
$app = New-Object System.Windows.Application
$app.ShutdownMode = 'OnExplicitShutdown'
$FoxWin.Show()
$app.Run() | Out-Null
