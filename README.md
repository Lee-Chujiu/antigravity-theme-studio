# Antigravity Theme Studio — 4K Wallpaper Gallery & All-in-One Theme Pack

**English** · [简体中文](README.zh-CN.md)

An open-source **Google Antigravity** plugin bundling **4K Ultra-HD sci-fi & cyberpunk wallpapers**, **native CSS-animated SVG themes**, the **Gemini-chan Elements trilogy** (`Carbon`, `Neon`, `Helium`), and a built-in **Sidebar DIY Theme Studio** for effortless one-click wallpaper & theme customization.

---

## Previews

| Cyber Horizon · 深空奇点 | Neon Rain · 赛博雨巷 |
| :---: | :---: |
| ![Cyber Horizon](previews/01-cyber-horizon.webp) | ![Neon Rain Canyon](previews/02-neon-rain-canyon.webp) |

| Skyline Overdrive · 摩天超载 | Cyber Sanctuary · 云端雨夜 |
| :---: | :---: |
| ![Skyline Overdrive](previews/03-skyline-overdrive.webp) | ![Cyber Sanctuary](previews/04-cyber-observatory.webp) |

---

## Highlights

- **7 Built-In Themes (6 Dark + 1 Light, WCAG AA Checked)**:
  | # | Theme | Mode | Style |
  | --- | --- | --- | --- |
  | 01 | **Cyber Horizon · 深空奇点** | Dark | Deep-space black hole singularity + Dyson orbital ring (`#0B0F1A` / `#2FD4F0`) |
  | 02 | **Neon Rain · 赛博雨巷** | Dark | Cyberpunk rainstorm canyon with magenta & cyan light blades (`#090713` / `#FF4DA6`) |
  | 03 | **Skyline Overdrive · 摩天超载** | Dark | Rain-soaked megacity arcologies & sky-lasers (`#070A14` / `#22D3EE`) |
  | 04 | **Cyber Sanctuary · 云端雨夜** | Dark | High-altitude rain-streaked observatory with warm amber glow (`#0A0D16` / `#F5C26B`) |
  | 05 | **Gemini · Carbon** | Dark | `06 C` Graphite & warm gold — from *Gemini-chan Elements* |
  | 06 | **Gemini · Neon** | Dark | `10 Ne` 640nm coral-neon & violet — from *Gemini-chan Elements* |
  | 07 | **Gemini · Helium** | Light | `02 He` Calm dove-gray & aurora blue — from *Gemini-chan Elements* |

- **Built-In Sidebar "DIY 主题工坊" (4K Wallpaper Gallery + Theme Editor)**:
  - **🚀 Cockpit (new in v1.2)**:
    - **Original pixel companion "Xiao Qidian"**: floats, blinks, wanders and naps; poke it to make it hop, drop hearts and collect stardust levels. While applying wallpapers it shows a Claude-Code-style `✻ Warping… 1.2s` spinner, cheers on success and sulks on errors. Its visor follows your theme, and it also appears in the main-window wallpapers and chat column of the 4 cyber themes.
    - **📡 Usage radar**: live Gemini and Claude/GPT weekly + 5-hour quotas with reset countdowns via the official `agy usage --json` (requires the [Antigravity CLI](https://antigravity.google/docs/install)).
    - **✨ Gemini web side-by-side**: opens Gemini in an Antigravity built-in browser tab next to your conversation (sign in with your own account), plus a quick "relay" box to copy a prompt to Gemini or send it to the current Antigravity conversation.
    - **Tactile feedback**: springy presses, ripples and synthesized sounds on every button, pixel confetti on success, a micro-shake on errors; sound and particles can be toggled.
  - **🖼️ 4K Wallpaper Gallery (`assets/wallpapers/`)**: Store unlimited `3840×2160` 4K WebP wallpapers (up to 4 MiB each, bypassing the 32-theme preset cap). Click any thumbnail to **hot-swap your active theme's Home or Chat wallpaper in 1 click** — either as **native 4K raster** or **wrapped in a CSS-animated SVG overlay** — with optional 1-click palette sync.
  - **Drag & Drop Local 4K Importer**: Drop any local PNG/JPG/WebP into the sidebar to auto-encode a crisp 4K WebP + fast thumbnail directly into your library.
  - **🎨 Full Palette & Theme Editor**: Create, clone, edit, or delete themes (up to 32 presets), tune 8 core colors with real-time **WCAG AA contrast checks**, and adjust Home/Chat opacity with live hot reload.
- **Home vs. Chat Readability Split**: Full visual spectacle on the **New Chat** Home view; calm orbital arcs + animated corner emblem during conversations so prose and code stay razor-sharp.
- **Seamless Sidebar Pet Sync**: Works out of the box with **[Gemini-chan & Claude-chan Antigravity Pet](https://github.com/OrangeOrcaDraws/gemini-chan-antigravity-pet)** — the sidebar pet and quota tracker automatically inherit your active theme colors.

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

1. Open **Plugins** (or **Settings > Appearance > Preset**) in Antigravity and click **Apply** on any theme under **Antigravity Theme Studio · 4K 主题工坊**.
2. Open a **New Chat** to enjoy the Home wallpaper and animations; enter any conversation to see the clean orbital Chat background.
3. Click **`+`** in the right auxiliary pane and open **DIY 主题工坊** to browse/import 4K wallpapers, switch wallpapers live, or craft new themes.
   *(If the new plugin or side panel does not appear immediately after first install, refresh the UI or restart the Antigravity desktop app.)*
4. Revert anytime under **Settings > Appearance > Preset > Default**.

---

## Adding More 4K Wallpapers

- **From the Sidebar**: Open **DIY 主题工坊 → 🖼️ 4K 壁纸库** and drag-and-drop any local 4K PNG/JPG/WebP image.
- **Manually in Git**: Drop a `3840×2160` WebP (`<= 4 MiB`) into `assets/wallpapers/`, add a compact thumbnail in `assets/wallpapers/thumbs/`, and register an entry in `assets/wallpapers.json`.

---

## License & Credits

This project uses a dual-license model (see [LICENSE](LICENSE) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)):

- **Original code, Sidebar DIY Theme Studio, scripts, and original 4K Cyber/Sci-Fi themes & wallpapers**: **MIT License** — Copyright (c) 2026 Lee-Chujiu.
- **Bundled Gemini-chan Elements (`assets/gemini-chan/`, `themes/05..07-gemini-*.json`)**: Sourced from [@OrangeOrcaDraws/gemini-chan-theme](https://github.com/OrangeOrcaDraws/gemini-chan-theme).
  - Theme configs & SVG animation code: **MIT License** (OrangeOrcaDraws).
  - Gemini-chan character artwork & wallpapers: **CC BY-NC-SA 4.0** by [@OrangeOrcaDraws](https://x.com/OrangeOrcaDraws) (attribution required, non-commercial, share-alike). LLM-chan character concepts inspired by ZipZipPipe & the open LLM-chan community (CC BY-NC-SA 4.0).
