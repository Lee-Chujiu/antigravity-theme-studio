# Antigravity Theme Studio v2.3 — Elements Atelier, 4K Wallpapers & Hand-Inked Studio

**English** · [简体中文](README.zh-CN.md)

An open-source **Google Antigravity** all-in-one customization plugin crafted in a **warm-paper hand-inked editorial style** with **stepped stop-motion animations**. It bundles **19 WCAG-AA themes** (including the cohesive **Elements Atelier** periodic series with **optional automatic model-driven switching** via official hooks), **13 curated 4K (`3840×2160`) Spotlight wallpapers**, a **38-frame Hand-Inked Desk Fox** companion with Focus Pomodoro, a bespoke **Analog Dial + Woodblock Quota Instrument**, an **Open Mascot Studio**, and a **Web / API / Scratchpad Workspace**.

> **About the two screens in Antigravity:** This page is Antigravity's built-in **Plugin Detail & Management card** (enabling/disabling the plugin & reading docs), while **`DIY 主题工坊`** in the right auxiliary panel (or `/theme-studio`) is the live interactive studio panel. Apply **`Elements · 随模型换装`** or **`Atelier · 手绘炭纸`** in **Settings > Appearance > Preset** to activate the main-window themes.

---

## What's New in v2.3

- **Cohesive Elements Atelier Series (`01 H` · `02 He` · `06 C` · `10 Ne` · `∞ Or` · `At`)**: 5 brand-new matching arched-window editorial gouache 4K illustrations paired with authentic atomic electron-shell seals (`1`, `2`, `2,4`, `2,8`, `3,6`) and real visible emission spectrum bars in the Chat layers.
- **Optional Automatic Model-Driven Theme Switching**: Toggle **随模型换装** ON in the Cockpit and select Preset **`Elements · 随模型换装`** (paired Dark & Light). Switching between Gemini 4 Hydrogen, Helium, Carbon, Neon, Orchestrator, and Claude automatically morphs the main window via official Antigravity lifecycle hooks (`hooks.json`).
- **Compact Single-Screen Editorial Cockpit**: Bespoke semi-circular **Analog Quota Dial** + **10-block Woodblock Ink Meter** with daily pace insights, **Focus Pomodoro Timer (`25/15/5m`)**, **Pocket Ink Scratchpad (`便签`)**, and **live main-window theme sync indicator**.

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

## What's New in v2.0

### 1. Hand-Drawn Editorial UI & Stepped Stop-Motion
- **Warm Charcoal & Warm Linen Paper Modes**: Defaults to warm charcoal paper (`#1B1917` / `#24211E` / `#EFE9DF` / terracotta `#DE7356`) with a 1-click toggle to warm linen paper (`#F4EFE6`), subtle SVG paper grain, hand-drawn card borders, and editorial serif headings.
- **On-Demand Stepped Motion**: Calm by default while idle; comes alive with crisp cel-stepped stop-motion (`steps(2..4)` / ~7–11 FPS charcoal particles & warm marimba/kalimba acoustics) when you hover, poke the mascot, swap wallpapers, or chat.

### 2. 8 Curated 4K Wallpapers + Windows Spotlight Story Card
- Covers **Hand-Drawn Illustration**, **Nature Landscape** (Lofoten Aurora Fjord), **Cinematic Editorial Portrait** (Golden Hour Sea Breeze), **Humanistic Street Photography** (Kyoto Rain Lanterns), **Deep-Space Sci-Fi**, and **Cyberpunk Rain**.
- **Spotlight Story Popover**: Dwell/hover (`~360 ms`) or click the `📍 聚焦故事` pin on the mascot stage to inspect the active wallpaper's location, mood, time of day, story blurb, and credit — or 1-click shuffle (`🎲 换一张 4K`) and apply (`⚡ 设为当前主页`). You can also edit or author stories for any wallpaper (including imported local 4K photos) right inside the **4K Gallery** tab.

### 3. Open Mascot & Desktop Customization (`🐾 吉祥物`)
- **4 Built-In Presets**: Charcoal Spark Spirit (`炭笔小灵`), Pixel Astronaut (`宇航员`), Ink Studio Cat (`画室黑猫`), and Starlight Ghost (`星尘幽灵`).
- **12×12 Two-Frame Pixel / Doodle Painter**: Draw Frame A and Frame B directly in the sidebar with 1-click frame copy/swap to create your own stop-motion character.
- **Custom Image Upload**: Import any local PNG, WebP, or SVG avatar.
- **Full Personality & Main-Window Sync**: Customize the mascot's name, multi-line dialogue quotes, motion mode (`action` / `boil` / `still`), and main-window placement (show/hide in the chat column, `bottom-left` / `bottom-right` / `top-right`, `0.7×–1.45×` scale, paper grain intensity). Saving syncs your mascot straight into Antigravity's main-window theme SVGs.

### 4. Dual-Mode Chat Hub (`🌐 账号网页版` + `🔑 API 微聊天`)
- **Account Web Login (`🌐 账号网页版`)**: Opens **Gemini**, **Claude**, or **ChatGPT** directly in Antigravity's built-in auxiliary browser tab (using your own account login, plus external browser fallback) with a quick relay box to copy prompts or send them to the active Antigravity conversation.
- **Direct API Micro-Chat (`🔑 API 微聊天`)**: Chat right inside the sidebar using either the **Official Gemini REST API** (`v1beta/interactions` with automatic `:generateContent` fallback) or any **OpenAI-compatible endpoint** (`/chat/completions`). Every assistant reply includes a 1-click `📤 转交反重力` button to hand results directly to Antigravity.
- **Local-Only Key Security**: API keys are stored exclusively in `.runtime/secrets.json` (gitignored and never pushed to Git or exposed in theme files).

---

## 12 Built-In Themes (10 Dark + 2 Light, WCAG AA Checked)

| # | Theme | Mode | Category & Style |
| --- | --- | --- | --- |
| 00 | **Atelier · 手绘炭纸** | Dark | Claude-inspired warm charcoal sketchbook & terracotta accents (`#1B1917` / `#DE7356`) |
| 00b | **Atelier · 宣纸手帐** | Light | Warm linen editorial sketchbook with vermilion ink (`#F4EFE6` / `#B24727`) |
| 01 | **Cyber Horizon · 深空奇点** | Dark | Deep-space black hole singularity + Dyson orbital ring (`#0B0F1A` / `#2FD4F0`) |
| 02 | **Neon Rain · 赛博雨巷** | Dark | Cyberpunk rainstorm canyon with magenta & cyan light blades (`#090713` / `#FF4DA6`) |
| 03 | **Skyline Overdrive · 摩天超载** | Dark | Rain-soaked megacity arcologies & sky-lasers (`#070A14` / `#22D3EE`) |
| 04 | **Cyber Sanctuary · 云端雨夜** | Dark | High-altitude rain-streaked observatory with warm amber glow (`#0A0D16` / `#F5C26B`) |
| 05 | **Lofoten · 极光峡湾** | Dark | Norwegian arctic fjord, snowy peaks, aurora emerald & cozy cabin (`#0B1218` / `#5BE0B3`) |
| 06 | **Golden Hour · 暮光海风** | Dark | Warm Mediterranean sunset editorial portrait & amber sea breeze (`#1A1412` / `#E89B63`) |
| 07 | **Kyoto Rain · 祇园灯雨** | Dark | Rain-slicked Kyoto alleyway, warm paper lanterns & crimson lacquer (`#161213` / `#E06E55`) |
| 08 | **Gemini · Carbon** | Dark | `06 C` Graphite & warm gold — from *Gemini-chan Elements* |
| 09 | **Gemini · Neon** | Dark | `10 Ne` 640nm coral-neon & violet — from *Gemini-chan Elements* |
| 10 | **Gemini · Helium** | Light | `02 He` Calm dove-gray & aurora blue — from *Gemini-chan Elements* |

- **📡 Usage Radar**: Live Gemini and Claude/GPT weekly + 5-hour quota bars with reset countdowns via official `agy usage --json` (requires [Antigravity CLI](https://antigravity.google/docs/install)).
- **🎨 Full Palette & Theme Editor**: Create, clone, edit, or delete up to 32 presets, tune 8 core colors with live **WCAG AA contrast checks**, and adjust Home/Chat wallpaper opacity.
- **Drag & Drop Local 4K Importer**: Drop any local PNG/JPG/WebP into **4K Gallery** to auto-encode a 4K WebP + thumbnail permanently into your collection.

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

## Usage in Antigravity

1. Open **Plugins** (or **Settings > Appearance > Preset**) in Antigravity and click **Apply** on any theme under **Antigravity Theme Studio · 4K 主题工坊** (try **Atelier · 手绘炭纸** or **Atelier · 宣纸手帐** for the v2.0 hand-drawn look!).
2. Open a **New Chat** to enjoy the full 4K Home wallpaper; enter any conversation to see your custom mascot & calm background in the chat column.
3. Click **`+`** in the right auxiliary pane and open **DIY 主题工坊** to explore the 4 tabs: **🚀 驾驶舱** (Mascot + Spotlight + Usage + Dual Chat), **🖼️ 4K库**, **🐾 吉祥物**, and **🎨 主题**.
   *(After editing/syncing a theme or mascot, re-select the theme in **Settings > Appearance > Preset** or click **Apply** on its plugin card to refresh the main window. If the side panel does not update after an upgrade, close & reopen it or restart Antigravity.)*
4. Revert anytime under **Settings > Appearance > Preset > Default**.

---

## License & Credits

This project uses a dual-license model (see [LICENSE](LICENSE) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)):

- **Original code, Sidebar DIY Theme Studio, Open Mascot Studio, scripts, and original 4K themes & wallpapers (`themes/00-*` through `themes/07-*`)**: **MIT License** — Copyright (c) 2026 Lee-Chujiu.
- **Bundled Gemini-chan Elements (`assets/gemini-chan/`, `themes/08..10-gemini-*.json`)**: Sourced from [@OrangeOrcaDraws/gemini-chan-theme](https://github.com/OrangeOrcaDraws/gemini-chan-theme).
  - Theme configs & SVG animation code: **MIT License** (OrangeOrcaDraws).
  - Gemini-chan character artwork & wallpapers: **CC BY-NC-SA 4.0** by [@OrangeOrcaDraws](https://x.com/OrangeOrcaDraws) (attribution required, non-commercial, share-alike). LLM-chan character concepts inspired by ZipZipPipe & the open LLM-chan community (CC BY-NC-SA 4.0).
