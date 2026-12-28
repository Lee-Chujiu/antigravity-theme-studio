# Antigravity Theme Studio v3.0 — 初九 4K 暖纸主题工坊 & Busy Clawd 悬浮小队

[English](README.md) · **简体中文** · **作者：Lee-Chujiu（初九）** · **协议：CC BY-NC-SA 4.0（署名 · 禁止商用 · 相同方式共享）**

> **原创作者**：**[Lee-Chujiu（初九）](https://github.com/Lee-Chujiu)**  
> **开源协议**：本项目原创代码、手绘界面、桌面悬浮壳、每日 4K 引擎与原创壁纸采用 **[CC BY-NC-SA 4.0](LICENSE)** 协议发布——**免费供个人使用与学习交流，严禁任何形式的倒卖、付费打包、商业引流或商业用途；二次分发须保留原作者署名 `Lee-Chujiu（初九）` 与本仓库地址**。

一款由 **Lee-Chujiu（初九）** 独立设计与开发的 **Google Antigravity** 全能高度自定义主题与壁纸工坊插件：采用 **暖纸手绘编辑部风格 + 朱砂「初九」方印落款 + 定格掉帧动画**，把 **每日零服务器 4K 无限鲜图 + 星标永久收藏**、13 张内置 4K 精选壁纸、元素周期主题、模型自动换装、自定义吉祥物与配色统一收敛到 **一块活画布 `DIY 主题工坊`**（另保留 3 套经典 `Gemini · Carbon / Neon / Helium` 预设，共 5 套清爽主题），完整内置 MIT 开源 **Busy Clawd** 像素小队（侧边栏 + Windows 透明悬浮窗双端同步）、**模拟指针额度表 + 本地步数/Token 实耗账本（支持 `K/M` 与 `亿/万` 切换）**、**专注番茄钟**，以及 **网页版 / API 直连 / 墨迹便签工作台**。

---

## v2.9 核心升级：每日 4K 鲜图（次日自动过期）+ 永久星标收藏 + 悬浮窗开机自启

- **零服务器「今日 4K」无限更新图库**：无需任何后端服务器或 API Key，本地直连 **Bing 官方每日 4K 超清摄影 (`uhd=1`)** 与 **Wallhaven 4K 精选 (`≥3840×2160`, 自动过滤 `≤4 MiB`)**，支持 `今日精选` / `Bing 每日` / `风景写实` / `二次元` / `随机盲盒` 无限点 **`换一批`**，点任意缩略图即刻写入 **`DIY 主题工坊`**（主页+聊天同换）。
- **「没收藏的次日自动清空」+ 星标永久收藏**：
  - 每天临时试用的在线 4K 壁纸落在 `assets/wallpapers/daily/`，**次日自动清理**，绝不堆积硬盘垃圾（若某张图正穿在主窗口上则自动保留，防止黑屏）；
  - 遇到心头好，点卡片右上角 **手绘星标** 即可永久收入 **`我的收藏`**（侧边栏壁纸库与桌面悬浮窗迷你台双端同步），且升级插件时自动保留你的全部收藏。
- **可选「每日自动换 4K」开关**：开启后每天首次打开 Antigravity 自动换上今日最新 4K 大片。
- **可选「随反重力自启悬浮窗」+ 无打扰纯桌面形态**：开启后重启电脑重开 Antigravity 自动唤出透明置顶的像素 **Busy Clawd**；平时待机且未悬停时自动隐藏底部状态条，桌面只留干干净净的像素小人，悬停或干活时才轻柔浮现状态。

---

## 30 秒上手 · 3 步用起来

> **先认清两个地方**：Antigravity 里的 **插件详情页** 只是用来“安装 / 开关 / 看说明”的；真正用来换壁纸、撸狐狸、看用量的是右侧辅助栏的 **`DIY 主题工坊`** 面板。

1. **安装并启用插件**：按下方「快速安装」克隆到插件目录，在 Antigravity 插件列表确认已开启。
2. **在设置里绑定一次活画布（只需做这一次）**：
   - 打开 **设置 (`Settings`) > 外观 (`Appearance`) > 预设 (`Preset`)** → 选中 **`DIY 主题工坊`**（浅色模式下同样选 **`DIY 主题工坊`**）。
   - 将同页面的 **对比度 (`Contrast`)** 设为 **`默认`**（*注意：`增强` 会给聊天背景盖一层 55% 暗纱，挡住壁纸细节*）。
3. **打开右侧工坊面板自由 DIY**：
   - 点击 Antigravity 右侧辅助栏的 **`+`** 打开 **`DIY 主题工坊`**（或在对话里直接输入 `/theme-studio`）。
   - 之后你在面板里点 **任意 4K 壁纸**、**6 枚元素印章**、**随模型自动换装**、**自定义吉祥物** 或 **微调配色**，都会直接画在 **`DIY 主题工坊`** 这块活画布上，无需反复切换主题名。

---

## 插件运行逻辑一览

```text
┌────────────────────────────┐          ┌──────────────────────────────────────────┐
│  Antigravity 插件详情页     │          │        右侧辅助栏 · DIY 主题工坊面板        │
│  (开关启停 / 介绍 / 卸载)    │          │  驾驶舱 · 4K壁纸库 · 吉祥物画板 · 配色微调  │
└────────────────────────────┘          └────────────────────┬─────────────────────┘
                                                             │ 实时写入（深/浅双模成对锁定）
                                                             ▼
┌────────────────────────────┐          ┌──────────────────────────────────────────┐
│  官方 hooks.json 钩子       ├─────────▶│   唯一活画布：DIY 主题工坊 (Dark / Light)  │
│  · 捕获当前模型 → 自动换元素 │          │   + 3 套经典 Gemini · Carbon/Neon/Helium   │
│  · 捕获工具/子代理 → 同步狐狸 │          └────────────────────┬─────────────────────┘
└────────────────────────────┘                               │ 你在「设置 > 外观 > 预设」选中一次
                                                             ▼
                                        ┌──────────────────────────────────────────┐
                                        │        Antigravity 主窗口生效渲染          │
                                        │     新对话 4K 主页 + 对话列低干扰底图       │
                                        └──────────────────────────────────────────┘
```

---

## v2.8 核心升级：完整引入 MIT 开源原版 `samyin999/busy-clawd` 像素引擎

- **侧边栏 + 桌面透明置顶悬浮窗双端同步渲染原版 Busy Clawd**：完整移植并打包开源项目 **[samyin999/busy-clawd](https://github.com/samyin999/busy-clawd)**（MIT License）的核心像素渲染与动画引擎，告别粗糙线稿，享受原汁原味的像素桌面伙伴：
  - **真·像素桌面工作站**：根据 Antigravity 实际工具调用实时切换场景——写代码（彩色语法代码屏）、跑命令（绿色终端屏）、读文件、查网页、待机漫游/眨眼、任务完成起跳庆祝；
  - **迷你子代理 Clawd + 纸飞机传信**：召唤子代理时旁边自动冒出扛着迷你笔记本电脑的迷你 Clawd，发消息时沿弧线扔出像素纸飞机；
  - **额度耗尽 → 戴睡帽喝热可可 + 重置小闹钟**；
  - **13 套原版整支小队衣橱**：海盗、巫师学院、太空任务、主厨厨房、绅士、皇家宫廷、建筑工地、西部牛仔、医生、蜜蜂、农场、睡衣派对与经典原版——主 Clawd 与每只迷你分身各穿专属队服！
- **Windows 桌面透明置顶悬浮窗 + 左键秒开迷你工坊**：点右侧面板右上角 **`悬浮窗`**（或运行 `scripts/launch-float-fox.vbs`），像素 Clawd 直接跳到你桌面上，可任意拖动、始终置顶；左键单击秒开暖纸风迷你 4K 工坊（13 张壁纸缩略图一点即换、13 套整队服装、实时步数/Token/额度）。

---

## v2.7 新增：Windows 桌面透明置顶悬浮窗

- **零依赖原生透明悬浮窗**：无需安装任何额外软件，在右侧工坊面板顶部点 **`悬浮窗`**（或运行 `scripts/launch-float-fox.vbs` / 桌面快捷方式 **`小墨狐悬浮窗`**），小墨狐直接跳到你 Windows 桌面上，透明无边框、始终置顶、可任意拖动并记住屏幕位置。
- **实时同步干活 / 分身 / 纸飞机 / 睡帽热可可**：即使不打开右侧边栏，桌面上的小墨狐也能实时同步 Antigravity 干活状态——敲代码抱笔记本、查资料戴眼镜、派发子代理自动弹出迷你分身小队、发消息扔定格纸飞机、额度 `≤ 5%` 戴睡帽喝热可可、6 套服装整队同步。
- **左键一点秒开迷你主题工坊**：左键单击桌面小墨狐，紧贴身旁瞬间弹出暖纸风迷你悬浮工坊——13 张 4K 壁纸缩略图一点即换、随缘 4K、一键整队换装、今日步数/Token/额度实时显示、系统托盘常驻、右键可随时退出。

---

## v2.6 核心亮点：打工人小墨狐小队（Inspired by busy-clawd）

- **实时复刻 Agent 干活状态**：接入 Antigravity 官方 `hooks.json` 钩子与本地会话状态——Agent 写代码/跑命令时小墨狐抱起笔记本敲键盘，读文件/搜资料时戴上圆框墨水眼镜探头查看，一轮任务完成立刻起跳挥手庆祝。
- **召唤子代理 → 弹出迷你分身小队**：当主对话调用子代理（`invoke_subagent` / `swarm`）并行干活时，地平线上会自动弹出最多 3 只扛着迷你笔记本电脑的**迷你小墨狐**一起敲代码，子代理结束自动收工。
- **发送消息 → 扔出定格纸飞机**：触发 `send_message` / 子代理派发 / 传话筒转交反重力时，小墨狐会沿弧线扔出一架 8 帧定格动画手绘纸飞机飞跃地平线。
- **额度耗尽 → 戴睡帽喝热可可**：当周额度或 5 小时额度跌至 `≤ 5%` 时，小墨狐自动戴上条纹尖顶睡帽，端起冒热气的可可杯休息（右键点面板里的 **`小队`** 按钮也可随时预览）。
- **整支小队一键换装**：点击 **`装扮`** 在 6 套手绘主题服装间循环切换——**原版红围巾 / 巫师 / 海盗 / 侦探 / 主厨 / 宇航员**，主狐狸和所有迷你子代理分身同步整队换装！
- **贴心交互不粘人**：悬停绝不强粘鼠标；点耳朵舒服眯眼、戳尾巴炸毛偷笑、点身体打招呼；只有拖动、双击或点 **`跟我走`** 时才会跟鼠标逛街，任意点击或按 `Esc` 即可放回地平线。

---

## 更多内置能力

### 1. 13 张 4K 超清壁纸 + Windows 聚焦风故事卡
- 包含 **元素观星室 5 张拱窗水粉 4K**（`01 H 氢` / `02 He 氦` / `06 C 碳` / `10 Ne 氖` / `∞ Or 指挥家`）以及 **午夜画室**、**罗弗敦极光峡湾**、**暮光海风人像**、**京都祇园灯雨**、**深空奇点**、**赛博雨巷**、**摩天超载**、**云端雨夜**。
- 支持一键 **`主页 + 聊天同换`**、单独设主页/聊天底图、恢复手绘简洁聊天底图，以及拖拽导入任意本地 PNG/JPG/WebP（自动压为 4K WebP 并支持编写专属故事卡）。
- 悬停或点击顶部 **`壁纸故事`** 即可弹出类 Windows 聚焦的故事卡，查看当前壁纸的地点、情绪氛围与创作故事。

### 2. 同系列「元素观星室」与可选「随模型换装」
- 围绕 Gemini 4 命名来源打造 6 枚手绘元素周期印章，聊天层融入真实电子壳层轨道印章（`1` / `2` / `2,4` / `2,8` / `3,6`）与原子发射光谱标尺。
- 驾驶舱提供**非强制**的 **`随模型换装`** 开关：开启后，切换不同模型时 `DIY 主题工坊` 会自动流转对应元素壁纸与配色；关闭则保持你手动挑好的壁纸。

### 3. 额度指针仪表台 + 实耗账本（步数 & Token）
- **模拟指针表 + 10 格木刻额度尺**：调用官方 `agy usage --json` 展示 Gemini 与 Claude/GPT 周额度、5 小时额度、重置倒计时与日均安全消耗建议。
- **本地实耗账本（`今日` / `7 日` / `本会话`）**：纯本地扫描 Antigravity 对话日志，零外传展示今日跑了多少 **步（工具调用与回复）**、**实际新耗 Token**、**缓存命中率**、手绘活跃柱状图与 Top 3 模型占比。

### 4. 开放吉祥物画板 + 三合一工作台
- **吉祥物工坊**：内置 4 套预设 + **12×12 双帧像素/涂鸦画板** + 本地 PNG/WebP/SVG 上传，自定义名称、随机台词、主窗口聊天栏站位/缩放与纸纹质感。
- **三合一工作台**：支持 **账号网页版**（右侧直接登录 Gemini / Claude / ChatGPT 网页版并用传话筒互联）、**API 直连微聊天**（支持 Gemini 官方 `v1beta/interactions` 与 OpenAI 兼容接口，密钥仅存 `.runtime/secrets.json` 永不入库），以及本地自动保存的 **墨迹便签** 与 **专注番茄钟（`25 / 15 / 5 分钟`）**。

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

## 内置 5 套清爽主题预设（全部通过 WCAG AA 对比度校验）

| 文件 | 预设名称 | 模式 | 用途 |
| --- | --- | --- | --- |
| `00-diy-studio.json` | **DIY 主题工坊** | 深色 | **主力活画布**：所有深色 4K 壁纸、元素切换、吉祥物与配色实时写入此处 |
| `00b-diy-studio-light.json` | **DIY 主题工坊** | 浅色 | **浅色配对活画布**：浅色模式下自动承接你的壁纸、元素与配色 |
| `08-gemini-carbon.json` | **Gemini · Carbon** | 深色 | 经典收藏：`06 C` 深炭灰 × 暖金细线（收录自 *Gemini-chan Elements*） |
| `09-gemini-neon.json` | **Gemini · Neon** | 深色 | 经典收藏：`10 Ne` 640nm 珊瑚霓虹 × 紫罗兰（收录自 *Gemini-chan Elements*） |
| `10-gemini-helium.json` | **Gemini · Helium** | 浅色 | 经典收藏：`02 He` 清透晨雾灰 × 极光蓝（收录自 *Gemini-chan Elements*） |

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

## 常见问题（避坑速查）

- **在右侧面板点了壁纸，为什么主窗口没变？**
  请检查 **设置 > 外观 > 预设** 当前选中的是不是 **`DIY 主题工坊`**（如果停用再启用过插件，Antigravity 会自动把预设回退成 `默认深色`，重新选一次 `DIY 主题工坊` 即可）。
- **主页壁纸有了，为什么聊天窗口背景还是黑乎乎看不清？**
  检查 **设置 > 外观 > 对比度**，把它从 `增强` 切回 **`默认`**（`增强` 对比度会强制叠加一层 55% 暗色蒙版）；另外可直接在壁纸库点击 **`主页 + 聊天同换`**。
- **修改壁纸或配色后主窗口没有立刻重绘？**
  Antigravity 桌面端不响应 `Ctrl + R`；若主窗口缓存未自动刷新，在 **设置 > 外观 > 预设** 里切一下 `默认深色` 再切回 **`DIY 主题工坊`** 即可立刻重绘。

---

## 开源协议与作者声明

本仓库采用多协议声明（详见 [LICENSE](LICENSE) 与 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)）：

- **原创代码、DIY 主题工坊 UI、桌面悬浮壳、每日 4K 引擎、开放吉祥物画板、安装脚本及原创 4K 主题与壁纸**：**[CC BY-NC-SA 4.0](LICENSE)**（署名-非商业性使用-相同方式共享 4.0）— Copyright (c) 2026 **[Lee-Chujiu（初九）](https://github.com/Lee-Chujiu)**。免费开放个人自用与学习，**严禁用于倒卖、收费课程/整合包或任何商业用途**，分发或二次修改必须保留作者署名与原仓库链接。
- **内置 Busy Clawd 像素吉祥物与换装引擎（`sidecars/theme_studio/clawd-engine.mjs`、`clawd-bundle.js`）**：源自 **[samyin999/busy-clawd](https://github.com/samyin999/busy-clawd)**，**MIT License** — Copyright (c) 2026 samyin999。
- **收录的 Gemini-chan Elements 主题与插画（`assets/gemini-chan/`、`themes/08..10-gemini-*.json`）**：源自 [@OrangeOrcaDraws/gemini-chan-theme](https://github.com/OrangeOrcaDraws/gemini-chan-theme)。
  - 主题配置与 SVG 动画代码：**MIT License**（OrangeOrcaDraws）。
  - Gemini-chan 角色插画与壁纸美术：**CC BY-NC-SA 4.0**，由 [@OrangeOrcaDraws](https://x.com/OrangeOrcaDraws) 创作（需保留署名、非商业使用、衍生作品以相同方式共享）。LLM-chan 角色设定灵感源自 ZipZipPipe 与开源 LLM-chan 社区（CC BY-NC-SA 4.0）。
