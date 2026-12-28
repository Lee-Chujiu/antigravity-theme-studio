# Antigravity Theme Studio — 4K 超清壁纸库 & 多主题集合体插件

[English](README.md) · **简体中文**

一款开源的 **Google Antigravity** 全能主题插件集合体：内置 **4K 超清赛博/深空壁纸库**、**原生 CSS 动态 SVG 主题**、**Gemini-chan 三元素主题（Carbon / Neon / Helium）**，以及一个**侧边栏「DIY 主题工坊」面板**，让你在侧边栏一键切换 4K 壁纸、调色与自建主题，无需手改 JSON。

---

## 效果预览

| Cyber Horizon · 深空奇点 | Neon Rain · 赛博雨巷 |
| :---: | :---: |
| ![Cyber Horizon](previews/01-cyber-horizon.webp) | ![Neon Rain Canyon](previews/02-neon-rain-canyon.webp) |

| Skyline Overdrive · 摩天超载 | Cyber Sanctuary · 云端雨夜 |
| :---: | :---: |
| ![Skyline Overdrive](previews/03-skyline-overdrive.webp) | ![Cyber Sanctuary](previews/04-cyber-observatory.webp) |

---

## 核心特性

- **开箱即用 7 套精选主题（6 套深色 + 1 套浅色，全部通过 WCAG AA 护眼对比度校验）**：
  | 编号 | 主题名称 | 模式 | 视觉风格 |
  | --- | --- | --- | --- |
  | 01 | **Cyber Horizon · 深空奇点** | 深色 | 深空黑洞吸积盘 × 戴森星环 × 赛博都市（电光青 `#2FD4F0`） |
  | 02 | **Neon Rain · 赛博雨巷** | 深色 | 赛博朋克霓虹雨夜峡谷 × 品红/青电光刃（霓虹粉 `#FF4DA6`） |
  | 03 | **Skyline Overdrive · 摩天超载** | 深色 | 暴雨摩天巨塔群 × 激光天柱 × 磁悬浮流光（冰青 `#22D3EE`） |
  | 04 | **Cyber Sanctuary · 云端雨夜** | 深色 | 高空雨幕全景观测台 × 暖琥珀光晕（暖金 `#F5C26B`） |
  | 05 | **Gemini · Carbon** | 深色 | `06 C` 深炭灰 × 暖金细线（收录自 *Gemini-chan Elements*） |
  | 06 | **Gemini · Neon** | 深色 | `10 Ne` 640nm 珊瑚霓虹 × 紫罗兰（收录自 *Gemini-chan Elements*） |
  | 07 | **Gemini · Helium** | 浅色 | `02 He` 清透晨雾灰 × 极光蓝（收录自 *Gemini-chan Elements*） |

- **内置侧边栏「DIY 主题工坊」（4K 壁纸库 + 可视化编辑器）**：
  - **🚀 驾驶舱（v1.2 新增）**：
    - **原创像素伙伴「小奇点」**：会漂浮、眨眼、闲逛、打瞌睡；戳它会跳起冒爱心、掉星尘、升级；换壁纸时会显示类 Claude Code 的 `✻ 曲率跃迁… 1.2s` 工作动画，完成后欢呼，出错会沮丧。面罩颜色跟随当前主题，并且也会出现在 4 套赛博主题的主窗口壁纸与聊天栏里。
    - **📡 用量雷达**：通过官方 `agy usage --json` 实时显示 Gemini / Claude·GPT 的周额度与 5 小时额度、重置倒计时，低于 20% 会变红并由小奇点提醒（需安装 [Antigravity CLI](https://antigravity.google/docs/install)）。
    - **✨ Gemini 网页版并排**：一键在 Antigravity 右侧内置浏览器标签打开 Gemini（用你自己的账号登录），配「传话筒」把一句话复制去 Gemini 或直接发给当前反重力对话。
    - **触感反馈**：所有按钮带弹簧按压 + 涟漪 + 合成音效，成功时像素彩屑爆发，出错时面板微震；音效/粒子可一键开关。
  - **🖼️ 4K 超清壁纸库（`assets/wallpapers/`）**：可自由收纳任意数量的 `3840×2160` 真 4K WebP 壁纸（单张最高支持 4 MiB，突破单插件 32 套主题上限）。在侧边栏点选任意缩略图，即可**一键热替换当前主题的主页/聊天壁纸**——支持 **纯 4K 超清原图** 或 **自动套用动态 SVG 特效**，还支持**一键同步推荐配色**！
  - **拖拽导入本地 4K 壁纸**：把任意本地 PNG / JPG / WebP 拖进侧边栏，自动保真压缩为 4K WebP 并生成缩略图永久收藏。
  - **🎨 全功能调色与主题管理**：新建 / 复制 / 删除主题，8 项核心配色实时取色 + **WCAG AA 对比度检测** + 一键配色预设 + 主页/聊天透明度调节，保存即自动热刷新。
- **主页与聊天页视觉分离**：新建对话主页呈现完整 4K/动态大片；进入对话后自动切换为低干扰星轨背景 + 角落微动效徽章，长文和代码始终清晰护眼。
- **自动联动侧边栏用量桌宠**：搭配 **[Gemini-chan & Claude-chan Antigravity 侧边栏桌宠](https://github.com/OrangeOrcaDraws/gemini-chan-antigravity-pet)** 使用时，侧边栏桌宠与用量卡片会自动跟随你的主题变色。

---

## 快速安装

### 方式一：Git 一键克隆安装（推荐）

**Windows（PowerShell）：**
```powershell
git clone https://github.com/Lee-Chujiu/antigravity-theme-studio.git "$env:USERPROFILE\.gemini\config\plugins\antigravity-theme-studio"
```

**macOS / Linux：**
```bash
git clone https://github.com/Lee-Chujiu/antigravity-theme-studio.git ~/.gemini/config/plugins/antigravity-theme-studio
```

### 方式二：克隆到任意目录后运行安装脚本
```powershell
# Windows
.\scripts\install.ps1

# macOS / Linux
bash ./scripts/install.sh
```

### 后续更新
```powershell
# Windows
git -C "$env:USERPROFILE\.gemini\config\plugins\antigravity-theme-studio" pull

# macOS / Linux
git -C ~/.gemini/config/plugins/antigravity-theme-studio pull
```

---

## 使用方法

1. 在 Antigravity 中打开 **Plugins**（或 **Settings > Appearance > Preset**），找到 **Antigravity Theme Studio · 4K 主题工坊**，在任意主题卡片上点击 **Apply**。
2. 新建对话（**New chat** / Home）预览主页 4K / 动态壁纸；进入对话体验星轨聊天背景与角落徽章。
3. 在右侧辅助栏点击 **`+`**，打开 **DIY 主题工坊**，即可随时切换 4K 壁纸库、拖入新壁纸或定制新主题。
   *（首次安装后如果插件或侧边栏未立即刷出，刷新界面或重启 Antigravity 客户端即可。）*
4. 随时可在 **Settings > Appearance > Preset** 中切回 **Default**。

---

## 如何持续扩展更多 4K 壁纸

- **侧边栏直接拖入**：打开 **DIY 主题工坊 → 🖼️ 4K 壁纸库**，把电脑里的 4K 图片拖入底部导入框即可。
- **通过 Git 仓库扩展**：将 `3840×2160` WebP（`<= 4 MiB`）放入 `assets/wallpapers/`，在 `assets/wallpapers/thumbs/` 放一张缩略图，并在 `assets/wallpapers.json` 中登记一条记录即可提交 PR 或推送更新。

---

## 开源协议与致谢

本仓库采用双协议声明（详见 [LICENSE](LICENSE) 与 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)）：

- **原创代码、DIY 主题工坊、安装脚本及原创 4K 赛博/深空主题与壁纸**：**MIT License** — Copyright (c) 2026 Lee-Chujiu。
- **收录的 Gemini-chan Elements 主题与插画（`assets/gemini-chan/`、`themes/05..07-gemini-*.json`）**：源自 [@OrangeOrcaDraws/gemini-chan-theme](https://github.com/OrangeOrcaDraws/gemini-chan-theme)。
  - 主题配置与 SVG 动画代码：**MIT License**（OrangeOrcaDraws）。
  - Gemini-chan 角色插画与壁纸美术：**CC BY-NC-SA 4.0**，由 [@OrangeOrcaDraws](https://x.com/OrangeOrcaDraws) 创作（需保留署名、非商业使用、衍生作品以相同方式共享）。LLM-chan 角色设定灵感源自 ZipZipPipe 与开源 LLM-chan 社区（CC BY-NC-SA 4.0）。
