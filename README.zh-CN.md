# Antigravity Theme Studio v2.3 — 元素观星室系列 · 4K 壁纸与手绘主题工坊

[English](README.md) · **简体中文**

一款开源的 **Google Antigravity** 全能高度自定义主题插件：采用 **暖纸手绘编辑部风格 + 定格掉帧动画**，内置 **19 套 WCAG AA 护眼主题**（含同系列 **元素观星室 Elements Atelier** 与**可选的「随模型自动换装」开关**）、**13 张 4K (`3840×2160`) 精选壁纸与聚焦故事卡**、**38 帧手绘尖耳小墨狐伙伴与专注番茄钟**、**手绘模拟指针表 + 10 格木刻额度仪表台**、**开放吉祥物画板**，以及**网页版 / API 直连 / 墨迹便签三合一工作台**。

> **关于插件详情页与右侧工坊面板的区别**：当前页面是 Antigravity 内置的**插件详情与开关页**（用于查看介绍和启停插件）；右侧边栏的 **`DIY 主题工坊`**（或输入 `/theme-studio`）才是实际操作的主工作台。在 **Settings > Appearance > Preset** 中点选 **`Elements · 随模型换装`** 或任意主题即可让主窗口生效。

---

## v2.3 核心新增

- **同系列「元素观星室」4K 壁纸与聊天双层主题**：围绕 Gemini 4 与多模型命名来源原创一整套统一画风的拱窗观星室手绘水粉 4K 作品——`01 H 氢`、`02 He 氦`、`06 C 碳`、`10 Ne 氖`、`∞ Or 指挥家`、`At 陶土画室`，聊天底图融入真实电子壳层轨道印章与原子发射光谱标尺。
- **可选「随模型自动换装」开关（非强制）**：接入 Antigravity 官方 `hooks.json` 生命周期钩子，开启驾驶舱中的**随模型换装**开关并选中 Preset **`Elements · 随模型换装`**（深/浅双模成对适配）后，切换不同模型时主窗口会自动流转至对应元素壁纸与配色；也可以直接点 6 枚手绘元素周期印章手动切换。
- **紧凑一屏驾驶舱 & 创意编辑部 UI**：重做手绘半圆模拟指针表 + 10 格木刻额度尺（附日均节奏建议）、新增 `25/15/5 分钟` 专注番茄钟、本地自动保存的墨迹便签与主窗口主题实时同步状态条。

---

## 4K 壁纸与主题预览

| Atelier · 手绘炭纸（手绘插画） | Lofoten · 极光峡湾（自然风景） |
| :---: | :---: |
| ![Atelier Sketch Dark](previews/00-atelier-sketch-dark.webp) | ![Lofoten Aurora](previews/05-lofoten-aurora.webp) |

| Golden Hour · 暮光海风（电影人像） | Kyoto Rain · 祇园灯雨（人文纪实） |
| :---: | :---: |
| ![Golden Hour](previews/06-golden-hour.webp) | ![Kyoto Lanterns](previews/07-kyoto-lanterns.webp) |

| Cyber Horizon · 深空奇点（深空科幻） | Neon Rain · 赛博雨巷（赛博雨夜） |
| :---: | :---: |
| ![Cyber Horizon](previews/01-cyber-horizon.webp) | ![Neon Rain Canyon](previews/02-neon-rain-canyon.webp) |

| Skyline Overdrive · 摩天超载（赛博雨夜） | Cyber Sanctuary · 云端雨夜（赛博雨夜） |
| :---: | :---: |
| ![Skyline Overdrive](previews/03-skyline-overdrive.webp) | ![Cyber Sanctuary](previews/04-cyber-observatory.webp) |

---

## v2.0 核心升级

### 1. Claude 手绘炭纸风格 × 掉帧定格动效
- **暖炭纸深色 + 一键宣纸浅色切换**：默认采用温暖炭灰纸纹（`#1B1917` 背景 / `#24211E` 卡片 / `#EFE9DF` 宣纸白文字 / `#DE7356` 陶土赤褐强调色），顶部一键切换暖宣纸浅色模式（`#F4EFE6`），叠加细腻纸张颗粒、手绘质感边框与编辑部衬线标题。
- **该静则静、该动则动**：待机时保持克制安静；悬停、戳吉祥物、切换主题/壁纸或调用 API 时触发定格掉帧动画（`steps(2..4)`、约 7–11 FPS 炭笔颗粒特效 + 木琴/纸页沙沙声反馈），支持一键静音或关闭粒子。

### 2. 8 张 4K 超清精选壁纸 + Windows 聚焦风壁纸故事卡
- 涵盖 **手绘插画**、**自然风景（罗弗敦极光峡湾）**、**电影感人像（暮光海风）**、**人文纪实（京都祇园雨夜灯笼）**、**深空科幻** 与 **赛博雨夜** 六大分类。
- **壁纸聚焦故事卡**：在侧边栏吉祥物舞台左上角的 `📍 聚焦故事` 按钮上**停留悬停约 0.36 秒**或**直接点击**，即可弹出类 Windows 聚焦的故事卡片，查看当前壁纸的地点、情绪氛围、时间、摄影/创作故事与署名，并支持一键 `🎲 换一张 4K` 或 `⚡ 设为当前主页`。在 **🖼️ 4K库** 里也可以直接编辑任意壁纸（含本地导入照片）的故事卡片。

### 3. 开放吉祥物与桌面自定义权限（`🐾 吉祥物`）
- **4 套手绘/像素预设**：`炭笔小灵`（Claude 风炭笔星火）、`宇航员`、`画室黑猫`、`星尘幽灵`。
- **12×12 双帧像素/涂鸦画板**：直接在侧边栏手绘 **帧 A** 与 **帧 B**（支持互拷/互换帧），生成你专属的掉帧定格动画吉祥物！
- **上传自定义图片**：支持导入任意本地 PNG / WebP / SVG 图片作为吉祥物。
- **全面自定义桌面表现**：自由修改吉祥物名称、多行随机台词、动画节奏（`交互时动态` / `持续微手绘抖动` / `静止`），以及主窗口桌面设置（聊天栏显隐、左下/右下/右上角站位、`0.7×–1.45×` 缩放比例、纸纹质感强弱），点击保存即可同步写入反重力主窗口的主题 SVG。

### 4. 双模微聊天中枢（`🌐 账号网页版` + `🔑 API 微聊天`）
- **账号网页版模式（`🌐 账号网页版`）**：一键在 Antigravity 右侧内置浏览器标签打开 **Gemini**、**Claude** 或 **ChatGPT** 网页版（直接用你自己的账号登录，同时提供外部浏览器备用入口），配合底部「传话筒」轻松在网页版与反重力主对话间无缝传话。
- **API 直连微聊天（`🔑 API 微聊天`）**：原生支持 **Google Gemini 官方 REST API**（`v1beta/interactions`，自动兼容回退 `:generateContent`）以及任意 **OpenAI 兼容接口**（`/chat/completions`）。在侧边栏就能进行多轮轻聊，每条 AI 回复均带 `📤 转交反重力` 按钮，一键将结果交回主对话继续执行。
- **本地密钥安全隔离**：所有 API Key 仅保存在受 `.gitignore` 保护的 `.runtime/secrets.json` 中，绝不会写入主题文件或误提交到 Git 仓库。

---

## 内置 12 套精选主题（10 套深色 + 2 套浅色，全部通过 WCAG AA 校验）

| 编号 | 主题名称 | 模式 | 视觉风格 |
| --- | --- | --- | --- |
| 00 | **Atelier · 手绘炭纸** | 深色 | Claude 暖炭灰手绘纸本 × 陶土赤褐（`#1B1917` / `#DE7356`） |
| 00b | **Atelier · 宣纸手帐** | 浅色 | 暖米白宣纸手帐 × 朱砂手绘墨线（`#F4EFE6` / `#B24727`） |
| 01 | **Cyber Horizon · 深空奇点** | 深色 | 深空黑洞吸积盘 × 戴森星环 × 赛博都市（电光青 `#2FD4F0`） |
| 02 | **Neon Rain · 赛博雨巷** | 深色 | 赛博朋克霓虹雨夜峡谷 × 品红/青电光刃（霓虹粉 `#FF4DA6`） |
| 03 | **Skyline Overdrive · 摩天超载** | 深色 | 暴雨摩天巨塔群 × 激光天柱 × 磁悬浮流光（冰青 `#22D3EE`） |
| 04 | **Cyber Sanctuary · 云端雨夜** | 深色 | 高空雨幕全景观测台 × 暖琥珀光晕（暖金 `#F5C26B`） |
| 05 | **Lofoten · 极光峡湾** | 深色 | 挪威极光雪山峡湾 × 翡翠绿极光 × 暖灯木屋（极光青 `#5BE0B3`） |
| 06 | **Golden Hour · 暮光海风** | 深色 | 地中海日落金色逆光电影人像 × 琥珀暖风（暮光橙 `#E89B63`） |
| 07 | **Kyoto Rain · 祇园灯雨** | 深色 | 京都雨夜石板小巷 × 暖纸灯笼 × 朱漆木窗（朱红 `#E06E55`） |
| 08 | **Gemini · Carbon** | 深色 | `06 C` 深炭灰 × 暖金细线（收录自 *Gemini-chan Elements*） |
| 09 | **Gemini · Neon** | 深色 | `10 Ne` 640nm 珊瑚霓虹 × 紫罗兰（收录自 *Gemini-chan Elements*） |
| 10 | **Gemini · Helium** | 浅色 | `02 He` 清透晨雾灰 × 极光蓝（收录自 *Gemini-chan Elements*） |

- **📡 实时用量雷达**：通过官方 `agy usage --json` 展示 Gemini / Claude·GPT 周额度与 5 小时额度、重置倒计时（需安装 [Antigravity CLI](https://antigravity.google/docs/install)）。
- **🎨 全功能调色与主题管理**：新建 / 复制 / 删除主题（最多 32 套预设），8 项核心配色实时取色 + **WCAG AA 对比度检测** + 主页/聊天透明度调节。
- **拖拽导入本地 4K 壁纸**：把电脑里的任意 PNG / JPG / WebP 拖入 **🖼️ 4K库**，自动保真压缩为 4K WebP + 缩略图并可撰写专属故事卡。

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

1. 在 Antigravity 中打开 **Plugins**（或 **Settings > Appearance > Preset**），找到 **Antigravity Theme Studio · 4K 主题工坊**，在任意主题卡片上点击 **Apply**（推荐优先体验 v2.0 全新的 **Atelier · 手绘炭纸** 或 **Atelier · 宣纸手帐**！）。
2. 新建对话（**New chat** / Home）预览完整 4K 主页壁纸；进入任意对话即可看到你在 **🐾 吉祥物** 中自定义的桌面角色与低干扰阅读背景。
3. 在右侧辅助栏点击 **`+`**，打开 **DIY 主题工坊**，即可畅玩四大分页：**🚀 驾驶舱**、**🖼️ 4K库**、**🐾 吉祥物**、**🎨 主题**。
   *（小提示：由于 Antigravity 不会在后台自动切换你当前的全局主题，你在侧边栏热换壁纸或同步吉祥物后，如主窗口未立即刷新，只需在 **Settings > Appearance > Preset** 重新点一下当前主题或在插件页点一次 **Apply** 即可生效。）*
4. 随时可在 **Settings > Appearance > Preset** 中切回 **Default**。

---

## 开源协议与致谢

本仓库采用双协议声明（详见 [LICENSE](LICENSE) 与 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)）：

- **原创代码、DIY 主题工坊、开放吉祥物工坊、安装脚本及原创 4K 主题与壁纸（`themes/00-*` 至 `themes/07-*`）**：**MIT License** — Copyright (c) 2026 Lee-Chujiu。
- **收录的 Gemini-chan Elements 主题与插画（`assets/gemini-chan/`、`themes/08..10-gemini-*.json`）**：源自 [@OrangeOrcaDraws/gemini-chan-theme](https://github.com/OrangeOrcaDraws/gemini-chan-theme)。
  - 主题配置与 SVG 动画代码：**MIT License**（OrangeOrcaDraws）。
  - Gemini-chan 角色插画与壁纸美术：**CC BY-NC-SA 4.0**，由 [@OrangeOrcaDraws](https://x.com/OrangeOrcaDraws) 创作（需保留署名、非商业使用、衍生作品以相同方式共享）。LLM-chan 角色设定灵感源自 ZipZipPipe 与开源 LLM-chan 社区（CC BY-NC-SA 4.0）。
