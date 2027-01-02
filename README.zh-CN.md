# Antigravity Theme Studio v3.2 — 初九 4K 暖纸主题工坊 & Busy Clawd 悬浮小队

[English](README.md) · **简体中文** · **原创作者：[Lee-Chujiu（初九）](https://github.com/Lee-Chujiu)** · **协议：[CC BY-NC-SA 4.0](LICENSE)（禁止商用 · 保留 TDM / 排除 Claude）**

> **版权与使用声明**：本项目由 **[Lee-Chujiu（初九）](https://github.com/Lee-Chujiu)** 独立设计与开发，原创代码、手绘界面、桌面悬浮壳、每日 4K 引擎与原创壁纸继续采用 **[CC BY-NC-SA 4.0](LICENSE)** 协议——**欢迎个人免费安装自用与学习交流，严禁任何形式的倒卖、付费打包、商业引流、商业用途或商业 AI 训练；同时明确保留 TDM（文本与数据挖掘）权利，禁止 Anthropic / Claude 及旗下爬虫、模型抓取、训练、评估或蒸馏本仓库原创内容（详见 [LICENSE](LICENSE)）；分享或二次修改请保留作者署名 `Lee-Chujiu（初九）` 与本仓库地址**。

一款面向 **Google Antigravity** 的全能主题与壁纸工坊插件：采用 **暖纸手绘编辑部风格 + 朱砂「初九」方印落款**，把 **每日零服务器 4K 无限鲜图 + 星标永久收藏**、**14 个公历/农历节日主题与祝福语自动换装**、14 张离线 4K 壁纸、元素周期套装、完整 MIT 原版 **Busy Clawd** 像素桌面悬浮小队、**模拟指针额度表 + 实时步数/Token 账本** 与 **网页版 / API / 便签工作台** 全部收敛到 **一块活画布 `DIY 主题工坊`**。

---

## 实机界面一览

| 侧边栏驾驶舱 & 朱砂「初九」藏书票 | 每日 4K 无限鲜图 & 星标永久收藏 | Windows 透明悬浮 Clawd 迷你工坊 |
| :---: | :---: | :---: |
| ![Side Panel Cockpit & Chujiu Seal](previews/studio-cockpit-v3.png) | ![Daily 4K Feed & Favorites](previews/studio-daily4k-v3.png) | ![Windows Floating Mini Studio](previews/float-mini-studio-v3.png) |

<p align="center">
  <img src="previews/float-clawd-pirates-v3.png" alt="Floating Busy Clawd Pirates Squad" width="356" />
  <br />
  <sub>Windows 透明置顶悬浮 Clawd（实时同步写代码/跑终端、召唤迷你子代理分身、扔纸飞机、13 套整队换装；平时待机自动隐藏底部状态条）</sub>
</p>

---

## 30 秒上手 · 3 步用起来

> **先分清两个界面**：左侧导航里的「插件详情页」只用来启停和看说明；真正换壁纸、看用量、唤出悬浮窗的地方是右侧的 **`DIY 主题工坊`** 面板。

### 第 1 步：一键安装

**Windows（PowerShell）：**
```powershell
git clone https://github.com/Lee-Chujiu/antigravity-theme-studio.git "$env:USERPROFILE\.gemini\config\plugins\antigravity-theme-studio"
```

**macOS / Linux：**
```bash
git clone https://github.com/Lee-Chujiu/antigravity-theme-studio.git ~/.gemini/config/plugins/antigravity-theme-studio
```

*(或者克隆到任意目录后运行 `.\scripts\install.ps1` / `bash ./scripts/install.sh`；后续更新直接 `git pull` 或重跑安装脚本，你收藏的壁纸会自动保留。)*

### 第 2 步：在设置里绑定一次活画布（只需做这一次）
1. 打开 Antigravity **设置 (`Settings`) → 外观 (`Appearance`) → 预设 (`Preset`)** → 选中 **`DIY 主题工坊`**（浅色模式下同样选 **`DIY 主题工坊`**）。
2. 把同页面的 **对比度 (`Contrast`)** 设为 **`默认`**（*注意：`增强` 会给聊天区盖一层 55% 暗纱，挡住壁纸细节*）。

### 第 3 步：打开右侧「DIY 主题工坊」或放出桌面悬浮 Clawd
任选下面 **3 种最顺手的方式** 打开完整详细面板：
- **方式 A（收起侧边栏时）**：点聊天窗口右上角的竖排三点 **`⋮`** → **`插件`** → **`DIY 主题工坊`**；
- **方式 B（右侧栏空白时）**：直接在右侧栏列表里点 **`插件`** → **`DIY 主题工坊`**（已有标签时点顶部 **`+`** 号）；
- **方式 C（键盘党）**：在任意对话输入框直接敲 **`/theme-studio`** 回车。

> **Windows 桌面透明悬浮窗**：打开右侧面板后，点右上角的 **画中画小窗图标**（或双击 `scripts/launch-float-fox.vbs`）即可放出透明置顶的像素 Clawd。打开 **`随反重力自启悬浮窗`** 后，哪怕关机重启电脑，下次打开 Antigravity 也会自动弹出！

---

## 核心功能一览

### 1. 零服务器「今日 4K」无限鲜图 + 星标永久收藏 + 每日自动换装
- **无需服务器与 API Key**：本地直连 **Bing 官方多地区每日 4K 超清摄影 (`uhd=1`)** 与 **Wallhaven 51,000+ 张真 4K 精选库 (`≥3840×2160`，自动过滤 `≤4 MiB`)**，支持 `今日精选` / `Bing 每日` / `风景写实` / `二次元` / `人像摄影` / `随机盲盒` 无限点 **`换一批`**（双页并发 + 16 路并发预拉缩略图，每批 16–18 张绝不重样，界面全程 0ms 不卡顿）。
- **未收藏次日自动清理，星标永久留存**：临时试用的每日鲜图落在 `assets/wallpapers/daily/`，**次日自动清空**不占硬盘（正穿在主窗口上的图会自动保留）；喜欢哪张就点右上角 **手绘星标**，永久收入 **`我的收藏`**（侧边栏与悬浮窗双端同步，升级插件也不会丢）。
- **每日自动换 4K**：可选开关，开启后每天首次打开自动换上今日最新 4K 大片。

### 2. 原版 MIT `Busy Clawd` 像素小队（侧边栏 + Windows 透明悬浮窗双端同步）
- 完整集成开源项目 **[samyin999/busy-clawd](https://github.com/samyin999/busy-clawd)**（MIT）的核心像素引擎：
  - **实时复刻 Agent 状态**：写代码（彩色代码屏）、跑终端（绿色终端屏）、读文件、查网页、完成起跳庆祝、待机漫游眨眼；
  - **迷你分身小队 + 纸飞机传信**：召唤子代理时旁边自动弹出扛迷你电脑的迷你 Clawd，发消息时飞出像素纸飞机；
  - **额度见底彩蛋**：额度 `≤ 5%` 时自动戴睡帽喝热可可；
  - **13 套原版整队衣橱**：海盗、巫师、宇航、主厨、绅士、皇室、工地、西部、医生、蜜蜂、农场、睡衣、原版——主 Clawd 与所有迷你分身整队换装！
- **无打扰纯桌面形态**：桌面悬浮 Clawd 平时待机且未悬停时**自动隐藏底部状态条**，桌面只留干干净净的像素小人；左键一点弹出迷你 4K 工坊，右键支持在桌面创建快捷图标、一键切开关与随时退出。

### 3. 模拟指针额度表 + 实时步数 & Token 实耗账本
- **模拟指针半圆表 + 10 格木刻额度尺**：调用官方 `agy usage --json` 展示 Gemini 与 Claude/GPT 周额度、5 小时额度、重置倒计时与日均安全消耗建议。
- **实时步数 / Token 账本（`今日` / `7 日` / `本会话`）**：纯本地解析 Antigravity 对话日志，支持 **`K/M` 与中文 `亿/万` 一键切换**；悬浮窗展开时每 15 秒后台异步自动刷新，点击数据行可随时强制立即同步。

### 4. 13 张离线 4K 壁纸 + 元素观星室 + 开放吉祥物画板 + 三合一工作台
- **13 张离线 4K 壁纸与聚焦故事卡**：含 5 张元素系列拱窗水粉 4K（`01 H` / `02 He` / `06 C` / `10 Ne` / `∞ Or`）与午夜画室、极光峡湾、暮光人像、京都灯雨、深空科幻与赛博雨夜，断网也能随时换图，且支持拖入本地图片自动转 4K WebP。
- **可选「随模型换装」**：默认关闭，不强迫使用；开启后切换不同模型时自动流转对应元素壁纸与配色。
- **开放吉祥物画板**：内置 4 套手绘预设 + **12×12 双帧像素画板** + 自定义 PNG/WebP/SVG 上传。
- **三合一工作台**：支持 **账号网页版并排登录**（Gemini / Claude / ChatGPT + 草稿传话筒）、**API 直连微聊天**（密钥仅存本机 `.runtime/secrets.json` 永不上传）、**本地自动保存便签** 与 **专注番茄钟（`25 / 15 / 5m`）**。

### 5. 节令主题、节日 4K 壁纸、祝福语与个人纪念日（v3.2 新增）
- **14 个公历 & 农历节日自动识别**：原生内置农历算法，覆盖 **跨年夜、元旦、除夕、春节、元宵、情人节、清明、劳动节、端午、七夕、中秋、国庆、1024 程序员节、圣诞节**，每一节都配有通过 WCAG AA 校验的深/浅双色盘、暖纸祝福语录与对应小队装扮。
- **节日自动换装（可开关）**：开启 `节日自动换装` 后，逢年过节当天首次打开会自动把 `DIY 主题工坊` 换上对应节日配色、节日 4K 壁纸（含原创跨年夜守岁观星烟火 4K，其余节日自动拉取匹配 4K 并在离线时平滑回退）以及聊天背景右上角的低调节日祝福落款。
- **自定义祝福语 & 个人纪念日**：在侧边栏「节令笺」中可以随时预览 14 个节日、给任意节日写下自己的专属祝福语，或添加生日、入职日等个人纪念日（`MM-DD`），到了当天自动展示并同步到小奇点台词与桌面悬浮工坊。

### 6. 初九专属视觉印记
- 侧边栏与桌面悬浮台均带有手刻 **朱砂「初九」方印**，点击展开暖纸藏书票名片与 `CC BY-NC-SA 4.0` 非商用声明；主窗口聊天背景右上角自带低调的 **`BY LEE-CHUJIU · 初九`** 篆刻落款。

---

## 工作原理一览

```text
┌────────────────────────────┐          ┌──────────────────────────────────────────┐
│   右侧辅助栏 · DIY 主题工坊  │          │      Windows 透明悬浮 Clawd & 迷你台     │
│  驾驶舱 · 今日4K · 收藏 · 编辑 │          │   0ms 异步换 4K · 13 套队服 · 实时账本    │
└─────────────┬──────────────┘          └────────────────────┬─────────────────────┘
              └──────────────────────┬───────────────────────┘
                                     ▼ 实时写入（深/浅双模成对锁定）
┌────────────────────────────┐      ┌──────────────────────────────────────────────┐
│  官方 hooks.json 钩子       ├─────▶│     唯一活画布：DIY 主题工坊 (Dark / Light)   │
│  · 捕获当前模型 → 可选换元素 │      │     + 3 套经典 Gemini · Carbon/Neon/Helium    │
│  · 捕获工具/子代理 → 同步小队 │      └───────────────────────┬──────────────────────┘
└────────────────────────────┘                               │ 在「设置 > 外观 > 预设」选一次
                                                             ▼
                                        ┌──────────────────────────────────────────┐
                                        │        Antigravity 主窗口即时渲染          │
                                        │     纯净 4K 主页 + 低干扰聊天底图与角印     │
                                        └──────────────────────────────────────────┘
```

---

## 离线内置 4K 壁纸预览

| Atelier · 手绘炭纸（手绘插画） | Lofoten · 极光峡湾（自然风景） |
| :---: | :---: |
| ![Atelier Sketch Dark](previews/00-atelier-sketch-dark.webp) | ![Lofoten Aurora](previews/05-lofoten-aurora.webp) |

| Golden Hour · 暮光海风（电影人像） | Kyoto Rain · 祇园灯雨（人文纪实） |
| :---: | :---: |
| ![Golden Hour](previews/06-golden-hour.webp) | ![Kyoto Lanterns](previews/07-kyoto-lanterns.webp) |

| Cyber Horizon · 深空奇点 | Neon Rain · 赛博雨巷 |
| :---: | :---: |
| ![Cyber Horizon](previews/01-cyber-horizon.webp) | ![Neon Rain Canyon](previews/02-neon-rain-canyon.webp) |

| Skyline Overdrive · 摩天超载 | Cyber Sanctuary · 云端雨夜 |
| :---: | :---: |
| ![Skyline Overdrive](previews/03-skyline-overdrive.webp) | ![Cyber Sanctuary](previews/04-cyber-observatory.webp) |

---

## 内置 5 套清爽主题预设（WCAG AA 对比度校验通过）

| 文件 | 预设名称 | 模式 | 用途 |
| --- | --- | --- | --- |
| `00-diy-studio.json` | **DIY 主题工坊** | 深色 | **主力活画布**：所有深色 4K 壁纸、每日鲜图、元素与配色实时写入此处 |
| `00b-diy-studio-light.json` | **DIY 主题工坊** | 浅色 | **浅色配对活画布**：浅色模式下自动承接你的壁纸与配色 |
| `08-gemini-carbon.json` | **Gemini · Carbon** | 深色 | 经典收藏：`06 C` 深炭灰 × 暖金细线（收录自 *Gemini-chan Elements*） |
| `09-gemini-neon.json` | **Gemini · Neon** | 深色 | 经典收藏：`10 Ne` 640nm 珊瑚霓虹 × 紫罗兰（收录自 *Gemini-chan Elements*） |
| `10-gemini-helium.json` | **Gemini · Helium** | 浅色 | 经典收藏：`02 He` 清透晨雾灰 × 极光蓝（收录自 *Gemini-chan Elements*） |

---

## 常见问题（避坑速查）

- **点完壁纸后主窗口没变？**
  检查 **设置 → 外观 → 预设** 选中的是不是 **`DIY 主题工坊`**（停用/重启插件后 Antigravity 有时会回退成 `默认深色`，重新选一次即可）。
- **聊天背景黑乎乎的看不清壁纸？**
  把 **设置 → 外观 → 对比度** 从 `增强` 切回 **`默认`**（`增强` 会强行加一层 55% 暗色蒙版）。
- **怎么升级到最新版本而不丢收藏壁纸？**
  直接执行 `git -C "$env:USERPROFILE\.gemini\config\plugins\antigravity-theme-studio" pull`（或拉取后运行 `.\scripts\install.ps1`），安装脚本会自动保留你的全部星标收藏。
- **修改后主窗口偶发没自动重绘？**
  在 **设置 → 外观 → 预设** 里切一下 `默认深色` 再切回 **`DIY 主题工坊`** 即可立刻刷新。

---

## 开源协议与致谢

本仓库采用多协议声明（详见 [LICENSE](LICENSE) 与 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)）：

- **原创代码、DIY 主题工坊 UI、桌面悬浮壳、每日 4K 与收藏引擎、开放吉祥物画板、安装脚本及原创 4K 主题与壁纸**：**[CC BY-NC-SA 4.0](LICENSE)**（署名-非商业性使用-相同方式共享 4.0）— Copyright (c) 2026 **[Lee-Chujiu（初九）](https://github.com/Lee-Chujiu)**。免费开放个人自用与学习，**严禁用于倒卖、收费课程/整合包、商业用途或商业 AI 训练**，同时**明确保留 TDM 权利并排除 Anthropic / Claude 及相关爬虫与模型**（详见 [LICENSE](LICENSE)），分发或二次修改必须保留作者署名与原仓库链接。
- **内置 Busy Clawd 像素吉祥物与换装引擎（`sidecars/theme_studio/clawd-engine.mjs`、`clawd-bundle.js`）**：源自 **[samyin999/busy-clawd](https://github.com/samyin999/busy-clawd)**，**MIT License** — Copyright (c) 2026 samyin999。
- **收录的 Gemini-chan Elements 主题与插画（`assets/gemini-chan/`、`themes/08..10-gemini-*.json`）**：源自 [@OrangeOrcaDraws/gemini-chan-theme](https://github.com/OrangeOrcaDraws/gemini-chan-theme)（主题配置与动画代码 MIT；角色插画与壁纸美术 **CC BY-NC-SA 4.0** by [@OrangeOrcaDraws](https://x.com/OrangeOrcaDraws)）。
