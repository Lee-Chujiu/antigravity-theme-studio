# Antigravity Theme Studio v3.2 — Chujiu Edition (Daily 4K, Festival Themes & Busy Clawd)

**English** · **[简体中文完整使用指南 (README.zh-CN.md)](README.zh-CN.md)** · **Author: [Lee-Chujiu (初九)](https://github.com/Lee-Chujiu)** · **License: [CC BY-NC-SA 4.0](LICENSE) (Non-Commercial · TDM Reserved / No Claude)**

> **Original Author & License Notice**: Designed and built by **[Lee-Chujiu (初九)](https://github.com/Lee-Chujiu)**. All original code, hand-inked UI, Windows floating widget shell, Daily 4K & Favorites engine, and original themes/wallpapers are licensed under **[CC BY-NC-SA 4.0](LICENSE)** (Attribution-NonCommercial-ShareAlike 4.0). Free for personal use and learning; **strictly prohibited from commercial resale, paid bundles, monetization, or commercial AI training**, and **all TDM rights are expressly reserved against Anthropic, PBC / Claude** (including Claude, Claude Code, ClaudeBot, and related crawlers/models; see [LICENSE](LICENSE)). Attribution to `Lee-Chujiu (初九)` must be preserved.

An all-in-one **Google Antigravity** theme & wallpaper studio crafted in a **warm-paper hand-inked editorial aesthetic** with **vermilion `初九` seal colophons**. Everything — **Zero-Server Daily 4K Wallpapers + Permanent Star Favorites**, **14 Solar & Lunar Festival Themes with Blessings & Custom Anniversaries**, 14 offline 4K wallpapers, Elements Atelier themes, the authentic MIT-licensed **Busy Clawd** pixel squad (both in the side panel and as a transparent always-on-top Windows desktop widget), **Analog Quota Dial + Real-Time Steps & Token Ledger**, and a **Web / API / Scratchpad Workspace** — converges onto **ONE unified live canvas preset (`DIY 主题工坊`)**.

---

## Live Screenshots

| Side Panel Cockpit & Chujiu Bookplate | Zero-Server Daily 4K & Star Favorites | Windows Floating Busy Clawd Mini Studio |
| :---: | :---: | :---: |
| ![Side Panel Cockpit & Chujiu Seal](previews/studio-cockpit-v3.png) | ![Daily 4K Feed & Favorites](previews/studio-daily4k-v3.png) | ![Windows Floating Mini Studio](previews/float-mini-studio-v3.png) |

<p align="center">
  <img src="previews/float-clawd-pirates-v3.png" alt="Floating Busy Clawd Pirates Squad" width="356" />
  <br />
  <sub>Transparent always-on-top Windows Busy Clawd widget (live coding/terminal monitors, mini subagent Clawds, flying paper airplanes, 13 whole-team crews; hides its status pill automatically while idle)</sub>
</p>

---

## 30-Second Quick Start (3 Steps)

> **Two places in Antigravity:** The Plugin Detail card only enables/disables the plugin. The real interactive studio is **`DIY 主题工坊`** in the right auxiliary pane.

### Step 1: Install via Git

**Windows (PowerShell):**
```powershell
git clone https://github.com/Lee-Chujiu/antigravity-theme-studio.git "$env:USERPROFILE\.gemini\config\plugins\antigravity-theme-studio"
```

**macOS / Linux:**
```bash
git clone https://github.com/Lee-Chujiu/antigravity-theme-studio.git ~/.gemini/config/plugins/antigravity-theme-studio
```

*(Or clone anywhere and run `.\scripts\install.ps1` / `bash ./scripts/install.sh`. Upgrading automatically preserves your starred favorites.)*

### Step 2: Bind the Live Canvas Once (One-Time Setup)
1. Open **Settings → Appearance → Preset** → select **`DIY 主题工坊`** (also available in Light mode).
2. Set **Contrast** on the same screen to **`Default`** (*Note: `Strong` contrast adds a 55% dark veil over chat wallpapers*).

### Step 3: Open the Side Panel or Summon Floating Clawd
Open the full **`DIY 主题工坊`** panel in any of **3 quick ways**:
- **When the right pane is collapsed**: click **`⋮`** at the top-right of the chat pane → **`Plugins (插件)`** → **`DIY 主题工坊`**;
- **When the right pane is open & empty**: click **`Plugins (插件)`** → **`DIY 主题工坊`** (or click **`+`** when tabs are already open);
- **From any chat box**: type **`/theme-studio`** and hit Enter.

> **Windows Floating Widget**: Click the **hand-inked PiP window icon** in the top-right header of the side panel (or run `scripts/launch-float-fox.vbs`) to pop Busy Clawd onto your desktop. Toggle **`随反重力自启悬浮窗`** ON so Clawd automatically returns after PC reboots!

---

## Core Features

### 1. Zero-Server "Today's 4K" Infinite Feed + Auto-Expiry + Permanent Star Favorites
- **Zero backend, zero API keys**: Streams true 4K (`≥3840×2160`, `≤4 MiB`) wallpapers straight from **multi-region Bing UHD 4K Daily** and **Wallhaven's 51,000+ 4K vault** (`Daily Mix`, `Bing UHD`, `Landscapes`, `Anime`, `Portraits`, `Random`) with dual-page parallel fetching (16–18 fresh non-repeating 4K wallpapers per batch) and 16-way parallel thumbnail prefetching (0ms UI lag).
- **Auto Next-Day Cleanup + Star Favorites**: Unfavorited daily images in `assets/wallpapers/daily/` automatically purge the next day (protecting whichever image is actively worn). Click the **hand-drawn Star** on any card to permanently keep it in **`我的收藏`** — synced across both the side panel and Floating Mini Studio, and preserved across upgrades.
- **Optional Daily Auto-4K Switch**: Automatically applies today's fresh 4K masterpiece on your first launch each day.

### 2. Authentic MIT `Busy Clawd` Pixel Squad (Side Panel + Windows Floating Widget)
- Powered by the real pixel rendering & animation engine from **[samyin999/busy-clawd](https://github.com/samyin999/busy-clawd)** (MIT License):
  - **Live Agent Mirroring**: Syntax-highlighted Code Monitor (`code`), Green Terminal (`command`), File Reader (`read`), Web Browser (`web`), Done Celebration (`done`), and Idle pastimes;
  - **Mini Subagent Clawds & Paper Airplanes**: Spawns mini Clawds with mini laptops during subagent runs and throws pixel paper airplanes on messages;
  - **Nightcap & Warm Cocoa** when quota drops to `≤ 5%`;
  - **13 Whole-Team Crews**: Classic, Pirates, Wizard School, Space Mission, Kitchen, Gentlemen, Royal Court, Builders, Wild West, Dr Clawd, Beehive, Farm, and Sleepover.
- **Clean Idle Desktop**: Hides the bottom status pill automatically while idle & not hovered; left-click Clawd to pop open the Mini Studio, right-click for desktop shortcut creation, settings toggles, or exit.

### 3. Analog Quota Dial + Real-Time Steps & Token Ledger
- **Semi-Circular Analog Dial + 10-Block Woodblock Meter**: Reads official `agy usage --json` for Gemini and Claude/GPT weekly & 5-hour quotas, reset timers, and daily pace guidance.
- **Real-Time Local Ledger (`Today` / `7d` / `Session`)**: Parses local Antigravity conversation transcripts offline with 1-click **`K/M` ↔ `亿/万`** unit switching; Floating Mini Studio auto-refreshes asynchronously every 15s while open (or click the telemetry line to force refresh).

### 4. 13 Offline 4K Wallpapers + Elements Series + Mascot Studio + 3-in-1 Workspace
- **13 Bundled 4K Wallpapers + Spotlight Story Cards**: 5 Elements Atelier gouache pieces (`01 H`, `02 He`, `06 C`, `10 Ne`, `∞ Or`) plus Atelier Sketch, Lofoten Aurora, Golden Hour Portrait, Kyoto Rain Lanterns, and Cyberpunk/Sci-Fi originals — works offline and supports drag-and-drop local 4K import.
- **Optional Model-Driven Switching**: Off by default; toggle **`随模型换装`** ON to automatically match Elements themes to your active model.
- **Open Mascot Studio & Workspace Hub**: 12×12 two-frame pixel painter, custom PNG/WebP/SVG mascot upload, Web Login side-by-side relay (Gemini / Claude / ChatGPT), Direct API Micro-Chat (keys stay strictly in gitignored `.runtime/secrets.json`), Pocket Scratchpad, and Focus Pomodoro (`25/15/5m`).

### 5. Festival Themes, 4K Festive Wallpapers, Blessings & Custom Anniversaries (New in v3.2)
- **14 Solar & Chinese Lunar Festivals Built In**: Automatic detection for **New Year's Eve, New Year's Day, Lunar New Year's Eve, Spring Festival, Lantern Festival, Valentine's Day, Qingming, Labor Day, Dragon Boat, Qixi, Mid-Autumn, National Day, 1024 Programmer's Day, and Christmas** — each paired with WCAG AA Dark/Light palettes, editorial blessings, and matching Busy Clawd crew attire.
- **Auto Festival Switch (Toggleable)**: When enabled, automatically applies the day's festival palette, festive 4K wallpaper (including an original New Year's Eve 4K observatory fireworks piece, plus online festive 4K lookup with offline fallback), and a subtle blessing line in the main chat corner colophon.
- **Custom Blessings & Personal Anniversaries**: Open the **节令笺 (Festival Card)** in the side panel to preview any festival, write your own blessings for any holiday, or add personal anniversaries (`MM-DD`) that greet you across both the side panel and Floating Mini Studio.

---

## How It Works

```text
┌────────────────────────────┐          ┌──────────────────────────────────────────┐
│  Right Aux Pane · Studio   │          │   Windows Floating Clawd & Mini Studio   │
│  Cockpit · Daily4K · Edit  │          │  0ms Async 4K · 13 Crews · Live Ledger   │
└─────────────┬──────────────┘          └────────────────────┬─────────────────────┘
              └──────────────────────┬───────────────────────┘
                                     ▼ Live sync (Dark & Light mode-locked)
┌────────────────────────────┐      ┌──────────────────────────────────────────────┐
│  Official hooks.json       ├─────▶│   Single Live Canvas: DIY 主题工坊 (D/L)      │
│  · Model → Optional Elem   │      │   + 3 Classic Gemini · Carbon/Neon/Helium    │
│  · Tools/Subagents → Squad │      └───────────────────────┬──────────────────────┘
└────────────────────────────┘                              │ Selected once in Settings > Preset
                                                            ▼
                                       ┌──────────────────────────────────────────┐
                                       │        Antigravity Main Window           │
                                       │  Clean 4K Home + Calm Chat Colophon Seal │
                                       └──────────────────────────────────────────┘
```

---

## Offline 4K Wallpaper Previews

| Atelier · 手绘炭纸 (Hand-Drawn) | Lofoten · 极光峡湾 (Landscape) |
| :---: | :---: |
| ![Atelier Sketch Dark](previews/00-atelier-sketch-dark.webp) | ![Lofoten Aurora](previews/05-lofoten-aurora.webp) |

| Golden Hour · 暮光海风 (Portrait) | Kyoto Rain · 祇园灯雨 (Humanistic) |
| :---: | :---: |
| ![Golden Hour](previews/06-golden-hour.webp) | ![Kyoto Lanterns](previews/07-kyoto-lanterns.webp) |

| Cyber Horizon · 深空奇点 | Neon Rain · 赛博雨巷 |
| :---: | :---: |
| ![Cyber Horizon](previews/01-cyber-horizon.webp) | ![Neon Rain Canyon](previews/02-neon-rain-canyon.webp) |

| Skyline Overdrive · 摩天超载 | Cyber Sanctuary · 云端雨夜 |
| :---: | :---: |
| ![Skyline Overdrive](previews/03-skyline-overdrive.webp) | ![Cyber Sanctuary](previews/04-cyber-observatory.webp) |

---

## 5 Built-In Theme Presets (WCAG AA Verified)

| File | Preset Name | Mode | Role |
| --- | --- | --- | --- |
| `00-diy-studio.json` | **DIY 主题工坊** | Dark | **Primary Live Canvas**: receives all dark 4K wallpapers, Daily 4K, Elements & color edits |
| `00b-diy-studio-light.json` | **DIY 主题工坊** | Light | **Paired Light Live Canvas**: automatically tracks your tweaks in Light mode |
| `08-gemini-carbon.json` | **Gemini · Carbon** | Dark | Classic: `06 C` Graphite & warm gold — from *Gemini-chan Elements* |
| `09-gemini-neon.json` | **Gemini · Neon** | Dark | Classic: `10 Ne` 640nm coral-neon & violet — from *Gemini-chan Elements* |
| `10-gemini-helium.json` | **Gemini · Helium** | Light | Classic: `02 He` Calm dove-gray & aurora blue — from *Gemini-chan Elements* |

---

## Troubleshooting FAQ

- **Clicked a wallpaper, why didn't the main window update?**
  Verify **Settings → Appearance → Preset** is set to **`DIY 主题工坊`** (toggling plugins resets Antigravity's preset back to Default).
- **Chat background looks too dark?**
  Switch **Settings → Appearance → Contrast** from `Strong` back to **`Default`**.
- **Updating without losing favorites?**
  Run `git pull` inside the plugin directory (or run `.\scripts\install.ps1`) — your starred favorites are automatically preserved.
- **Main window didn't repaint immediately?**
  Briefly toggle Preset to `Default` and back to **`DIY 主题工坊`** to force an instant repaint.

---

## License & Author Attribution

This project uses a multi-license structure (see [LICENSE](LICENSE) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)):

- **Original code, Sidebar DIY Theme Studio UI, Windows Floating Widget shell, Daily 4K & Favorites engine, Open Mascot Studio, scripts, and original 4K themes & wallpapers**: **[CC BY-NC-SA 4.0](LICENSE)** (Attribution-NonCommercial-ShareAlike 4.0 International) — Copyright (c) 2026 **[Lee-Chujiu (初九)](https://github.com/Lee-Chujiu)**. Free for personal use; commercial use and commercial AI training are strictly prohibited, attribution must be retained, and **all TDM rights are expressly reserved against Anthropic, PBC / Claude** (see [LICENSE](LICENSE)).
- **Bundled Busy Clawd Pixel Engine (`sidecars/theme_studio/clawd-engine.mjs`, `clawd-bundle.js`)**: Sourced from **[samyin999/busy-clawd](https://github.com/samyin999/busy-clawd)** under the **MIT License** — Copyright (c) 2026 samyin999.
- **Bundled Gemini-chan Elements (`assets/gemini-chan/`, `themes/08..10-gemini-*.json`)**: Sourced from [@OrangeOrcaDraws/gemini-chan-theme](https://github.com/OrangeOrcaDraws/gemini-chan-theme) (theme config & animation code MIT; character artwork & wallpapers **CC BY-NC-SA 4.0** by [@OrangeOrcaDraws](https://x.com/OrangeOrcaDraws)).
