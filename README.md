# Antigravity Theme Studio v3.0 — Chujiu Edition (Daily 4K Feed & Authentic Busy Clawd)

**English** · [简体中文](README.zh-CN.md) · **Author: [Lee-Chujiu (初九)](https://github.com/Lee-Chujiu)** · **License: [CC BY-NC-SA 4.0](LICENSE) (Non-Commercial)**

> **Original Author**: **[Lee-Chujiu (初九)](https://github.com/Lee-Chujiu)**  
> **License Notice**: All original code, hand-inked UI, Windows floating widget shell, Daily 4K engine, and original themes/wallpapers are licensed under **[CC BY-NC-SA 4.0](LICENSE)** (Attribution-NonCommercial-ShareAlike 4.0). Free for personal use and learning; **strictly prohibited from commercial resale, paid bundles, or monetization**, and attribution to `Lee-Chujiu (初九)` must be preserved.

An open-source **Google Antigravity** all-in-one customization plugin crafted by **Lee-Chujiu (初九)** in a **warm-paper hand-inked editorial style** with **vermilion signature seal colophons** and **stepped stop-motion animations**. All **Zero-Server Daily 4K Wallpapers + Permanent Star Favorites**, 13 built-in 4K Spotlight wallpapers, Elements Atelier themes, optional model-driven switching, custom mascots, and color tweaks converge onto **ONE unified live canvas preset — `DIY 主题工坊`** (paired Dark & Light, plus 3 classic **Gemini · Carbon / Neon / Helium** presets = 5 clean presets total). Powered by the authentic MIT-licensed **Busy Clawd** pixel engine in both the side panel and a clean Windows transparent floating widget, alongside an **Analog Quota Dial + Local Steps & Token Ledger (`K/M` & `亿/万`)**, **Focus Pomodoro**, and **Web / API / Scratchpad Workspace**.

---

## What's New in v2.9: Zero-Server Daily 4K Feed + Auto-Expiry + Permanent Favorites + Auto-Launch Clawd

- **Zero-Server "Today's 4K" Infinite Feed (`今日 4K`)**: Pulls fresh true 4K (`≥3840×2160`, `≤4 MiB`) wallpapers straight from **Bing UHD 4K Daily** and **Wallhaven 4K** (`Daily Mix`, `Bing UHD`, `Landscapes`, `Anime`, `Random`) with infinite **`换一批`** browsing — zero server costs, zero API keys, available in **BOTH** the side panel and the Windows Floating Mini Studio.
- **Auto Next-Day Expiry + Permanent Star Favorites (`我的收藏`)**:
  - Ephemeral daily online wallpapers download into `assets/wallpapers/daily/` and **automatically purge unfavorited files the next day** (while protecting whichever image is currently active on your canvas).
  - Click the **hand-drawn Star** on any online or built-in wallpaper to permanently keep it in **`我的收藏`** — preserved safely across plugin upgrades!
- **Optional Daily Auto-4K Switch (`每日自动换 4K`)**: Automatically applies today's fresh 4K masterpiece on your first launch each day.
- **Auto-Launch Floating Clawd + Clean Idle Desktop**: Optional **`随反重力自启悬浮窗`** automatically summons Floating Busy Clawd whenever Antigravity starts (surviving PC reboots effortlessly), and the floating bottom status pill hides completely while idle & not hovered so only the crisp pixel Clawd sits on your desktop.

---

## 30-Second Quick Start (3 Steps)

> **Two surfaces in Antigravity:** The **Plugin Detail card** only handles enabling/disabling and docs. The real interactive studio is **`DIY 主题工坊`** in the right auxiliary pane (or `/theme-studio`).

1. **Install & Enable**: Clone this repo into your Antigravity plugins folder (see [Installation](#installation)) and make sure it is enabled.
2. **Bind the Live Canvas Once (One-Time Setup)**:
   - Open **Settings > Appearance > Preset** → select **`DIY 主题工坊`** (also available under Light mode).
   - Set **Contrast** on the same screen to **`Default`** (*Note: `Strong` contrast places a 55% dark veil over chat wallpapers*).
3. **Customize Freely in the Side Panel**:
   - Click **`+`** in the right auxiliary pane and open **`DIY 主题工坊`** (or type `/theme-studio`).
   - Every 4K wallpaper, Elements tile, model auto-sync, custom mascot, and color adjustment writes directly into **`DIY 主题工坊`** — no juggling dozens of presets.

---

## How It Works

```text
┌────────────────────────────┐          ┌──────────────────────────────────────────┐
│  Antigravity Plugin Card   │          │       Right Aux Pane · DIY 主题工坊       │
│  (Enable / Disable / Docs) │          │  Cockpit · 4K Gallery · Mascot · Colors  │
└────────────────────────────┘          └────────────────────┬─────────────────────┘
                                                             │ Live sync (Dark & Light mode-locked)
                                                             ▼
┌────────────────────────────┐          ┌──────────────────────────────────────────┐
│  Official hooks.json       ├─────────▶│  Single Live Canvas: DIY 主题工坊         │
│  · Active model → Elements │          │  + 3 Classic Gemini · Carbon/Neon/Helium │
│  · Tools/Subagents → Fox   │          └────────────────────┬─────────────────────┘
└────────────────────────────┘                               │ Selected once in Settings > Preset
                                                             ▼
                                        ┌──────────────────────────────────────────┐
                                        │        Antigravity Main Window           │
                                        │   4K Home Wallpaper + Calm Chat Layer    │
                                        └──────────────────────────────────────────┘
```

---

## What's New in v2.8: Authentic MIT-Licensed `samyin999/busy-clawd` Pixel Engine

- **Authentic Busy Clawd in BOTH the Side Panel & Windows Transparent Floating Widget**: Integrates the real pixel-art rendering & animation engine from **[samyin999/busy-clawd](https://github.com/samyin999/busy-clawd)** (MIT License):
  - **Real Pixel Workstations**: Mirrors live Antigravity tool calls across syntax-highlighted Code Monitor (`code`), Green Terminal (`command`), File Reader (`read`), Web Browser (`web`), Done Celebration (`done`), and Idle pastimes;
  - **Mini Subagent Clawds & Flying Paper Airplanes**: Spawns mini pixel Clawds carrying mini laptops beside him when subagents run, throwing animated paper airplanes on messages;
  - **Nightcap, Warm Cocoa & Reset Clock** when quota depletes (`≤ 5%`);
  - **13 Whole-Team Crews**: Classic, Pirates, Wizard School, Space Mission, Kitchen, Gentlemen, Royal Court, Builders, Wild West, Dr Clawd, Beehive, Farm, and Sleepover — every mini Clawd wears its own matching team role!

---

## What's New in v2.7: Transparent Always-On-Top Windows Floating Widget + Mini Studio

- **Zero-Dependency Native Floating Pet**: Click **`悬浮窗`** in the side panel header (or run `scripts/launch-float-fox.vbs` / the optional Desktop shortcut via `scripts/create-float-shortcut.ps1`) to summon a transparent, frameless, always-on-top hand-inked Desk Fox right onto your Windows desktop — freely draggable with persisted screen coordinates.
- **Live Agent Mirroring Even When Sidebar Is Closed**: Mirrors live coding/reading poses, spawns Mini Subagent Foxes with mini laptops, launches stepped paper airplanes on messages, puts on a striped sleeping nightcap with warm cocoa when quota drops `≤ 5%`, and syncs all 6 whole-squad costumes in real time.
- **Click-to-Expand Mini Theme Studio**: Left-click the floating fox to pop open a warm-paper Mini Studio right beside it — 1-click 4K wallpaper switcher (all 13 live thumbnails), 1-click shuffle, whole-squad costumes, live steps/tokens/quota telemetry, plus system tray & right-click menu.

---

## What's New in v2.6: Busy Desk Fox Squad (Inspired by busy-clawd)

- **Mirrors Live Agent Activity**: Driven by official Antigravity `hooks.json` lifecycle hooks and local session state — sits at its laptop typing when the Agent writes code/runs commands, puts on round ink glasses when reading/searching files, and leaps up to wave when a turn completes.
- **Spawns Mini Subagent Foxes**: Whenever Antigravity launches child subagents (`invoke_subagent` / `swarm`), up to 3 **Mini Desk Foxes** carrying tiny laptops pop up along the horizon to work alongside the main fox, then pack up automatically when subagents stop.
- **Stepped Paper Airplane on Messages**: Sending inter-agent messages (`send_message` / subagent dispatch / relay-to-Antigravity) launches an 8-frame stepped hand-drawn paper airplane soaring across the horizon.
- **Nightcap & Warm Cocoa on Quota Depletion**: When weekly or 5-hour quota drops to `≤ 5%`, the Desk Fox puts on a striped sleeping nightcap and cradles a steaming mug of cocoa (right-click the **`小队`** button anytime to preview).
- **Whole-Squad Costumes**: Click **`装扮`** to cycle 6 hand-inked costumes — **Classic Scarf / Wizard / Pirate / Detective / Chef / Astronaut** — dressing up both the main Desk Fox and every spawned Mini Subagent Fox together.
- **Calm, Intentional Interaction**: Hovering never grabs your cursor; click ears to pet, click tail to tickle, click body to wave; drag, double-click, or click **`跟我走`** only when you explicitly want it to tag along (click anywhere or press `Esc` to drop it back).

---

## Highlights

### 1. 13 Curated 4K Wallpapers + Windows Spotlight Story Cards
- Includes the **5-piece Elements Atelier gouache series** (`01 H` / `02 He` / `06 C` / `10 Ne` / `∞ Or`) plus **Atelier Sketch**, **Lofoten Aurora Fjord**, **Golden Hour Portrait**, **Kyoto Rain Lanterns**, **Singularity**, **Neon Rain**, **Skyline Overdrive**, and **Cyber Sanctuary**.
- Supports 1-click **`主页 + 聊天同换`** (Home + Chat together), independent Home/Chat application, calm hand-inked Chat fallback, and drag-and-drop local 4K PNG/JPG/WebP import with editable Spotlight story cards.

### 2. Elements Atelier Series & Optional Model-Driven Switching
- Six hand-inked periodic tiles (`01 H`, `02 He`, `06 C`, `10 Ne`, `∞ Or`, `At`) paired with authentic atomic electron-shell seals (`1`, `2`, `2,4`, `2,8`, `3,6`) and visible emission spectrum rulers in Chat SVGs.
- Flip the optional **`随模型换装`** toggle ON in the Cockpit so switching models automatically morphs `DIY 主题工坊` to the matching element; leave it OFF to keep any manually picked wallpaper locked.

### 3. Analog Quota Instrument + Local Steps & Token Ledger
- **Semi-Circular Analog Dial + 10-Block Woodblock Meter**: Reads official `agy usage --json` for Gemini and Claude/GPT weekly + 5-hour quotas, reset timers, and daily pace guidance.
- **Local Steps & Token Ledger (`今日` / `7 日` / `本会话`)**: Scans local Antigravity conversation transcripts (100% offline) to display tool/reply steps, fresh vs. cached tokens, cache hit ratio, a hand-inked activity sparkline, and Top 3 models.

### 4. Open Mascot Studio & 3-in-1 Workspace
- **Mascot Studio**: 4 presets + **12×12 two-frame pixel/doodle painter** + local PNG/WebP/SVG upload, custom quotes, and main-window chat-column placement/scale/paper-grain sync.
- **Workspace Hub**: **Account Web Login** (open Gemini / Claude / ChatGPT right beside your chat with a prompt relay), **Direct API Micro-Chat** (official Gemini `v1beta/interactions` + OpenAI-compatible endpoints; API keys stored strictly in gitignored `.runtime/secrets.json`), **Pocket Ink Scratchpad**, and **Focus Pomodoro (`25 / 15 / 5m`)**.

---

## 4K Wallpaper & Theme Previews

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

## 5 Clean Built-In Theme Presets (WCAG AA Verified)

| File | Preset Name | Mode | Role |
| --- | --- | --- | --- |
| `00-diy-studio.json` | **DIY 主题工坊** | Dark | **Primary Live Canvas**: receives all dark 4K wallpapers, Elements, mascot & color edits |
| `00b-diy-studio-light.json` | **DIY 主题工坊** | Light | **Paired Light Live Canvas**: automatically tracks your tweaks in Light mode |
| `08-gemini-carbon.json` | **Gemini · Carbon** | Dark | Classic: `06 C` Graphite & warm gold — from *Gemini-chan Elements* |
| `09-gemini-neon.json` | **Gemini · Neon** | Dark | Classic: `10 Ne` 640nm coral-neon & violet — from *Gemini-chan Elements* |
| `10-gemini-helium.json` | **Gemini · Helium** | Light | Classic: `02 He` Calm dove-gray & aurora blue — from *Gemini-chan Elements* |

---

## Installation

### Quick Install via Git (Recommended)

**Windows (PowerShell):**
```powershell
git clone https://github.com/Lee-Chujiu/antigravity-theme-studio.git "$env:USERPROFILE\.gemini\config\plugins\antigravity-theme-studio"
```

**macOS / Linux:**
```bash
git clone https://github.com/Lee-Chujiu/antigravity-theme-studio.git ~/.gemini/config/plugins/antigravity-theme-studio
```

### Or Clone Anywhere & Run Installer Script
```powershell
# Windows
.\scripts\install.ps1

# macOS / Linux
bash ./scripts/install.sh
```

### Updating
```powershell
# Windows
git -C "$env:USERPROFILE\.gemini\config\plugins\antigravity-theme-studio" pull

# macOS / Linux
git -C ~/.gemini/config/plugins/antigravity-theme-studio pull
```

---

## Troubleshooting FAQ

- **I clicked a wallpaper in the side panel, why didn't the main window change?**
  Make sure **Settings > Appearance > Preset** is set to **`DIY 主题工坊`**. *(Note: disabling and re-enabling a plugin resets Antigravity's active Preset back to Default, so simply re-select `DIY 主题工坊` once after toggling.)*
- **Home wallpaper shows up, but the chat background looks too dark?**
  Set **Settings > Appearance > Contrast** to **`Default`** (`Strong` contrast adds a 55% dark scrim over chat wallpapers), and use **`主页 + 聊天同换`** in the Gallery.
- **Main window didn't repaint immediately after a wallpaper swap?**
  Antigravity Desktop does not reload on `Ctrl + R`. Briefly switching Preset to `Default` and back to **`DIY 主题工坊`** forces an immediate repaint.

---

## License & Author Attribution

This project uses a multi-license structure (see [LICENSE](LICENSE) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)):

- **Original code, Sidebar DIY Theme Studio UI, Windows Floating Widget shell, Daily 4K & Favorites engine, Open Mascot Studio, scripts, and original 4K themes & wallpapers**: **[CC BY-NC-SA 4.0](LICENSE)** (Attribution-NonCommercial-ShareAlike 4.0 International) — Copyright (c) 2026 **[Lee-Chujiu (初九)](https://github.com/Lee-Chujiu)**. Free for personal use; commercial use is strictly prohibited and attribution must be retained.
- **Bundled Busy Clawd Pixel Engine (`sidecars/theme_studio/clawd-engine.mjs`, `clawd-bundle.js`)**: Sourced from **[samyin999/busy-clawd](https://github.com/samyin999/busy-clawd)** under the **MIT License** — Copyright (c) 2026 samyin999.
- **Bundled Gemini-chan Elements (`assets/gemini-chan/`, `themes/08..10-gemini-*.json`)**: Sourced from [@OrangeOrcaDraws/gemini-chan-theme](https://github.com/OrangeOrcaDraws/gemini-chan-theme).
  - Theme configs & SVG animation code: **MIT License** (OrangeOrcaDraws).
  - Gemini-chan character artwork & wallpapers: **CC BY-NC-SA 4.0** by [@OrangeOrcaDraws](https://x.com/OrangeOrcaDraws) (attribution required, non-commercial, share-alike). LLM-chan character concepts inspired by ZipZipPipe & the open LLM-chan community (CC BY-NC-SA 4.0).
