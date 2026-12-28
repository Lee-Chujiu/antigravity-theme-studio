import { buildMascotSvgGroup } from './mascot.mjs';

export const ELEMENT_SERIES = [
  {
    key: 'hydrogen',
    number: '01',
    symbol: 'H',
    cnName: '氢 · 初星观星台',
    enName: 'HYDROGEN',
    modelHint: 'Gemini 4 Hydrogen / Flash',
    motto: '宇宙一号元素 · 轻盈迅捷',
    shells: [1],
    spectrum: ['#D96B6B', '#6EC6D6', '#7F8EE8', '#E5C98B'],
    wallpaperId: 'elem-hydrogen-4k',
    wallpaperSrc: 'assets/wallpapers/elem-hydrogen-4k.webp',
    thumbSrc: 'assets/wallpapers/thumbs/elem-hydrogen-4k.webp',
    story: {
      location: '元素观星室 01 H · 氢星云观测台',
      mood: '星青靛蓝 · 轻盈灵动',
      time: '宇宙初诞 · 巴尔末谱线',
      blurb: '氢是宇宙最轻、最古老的元素。拱窗外是暗靛星云中舒展的淡青与赤红巴尔末星光，黄铜浑仪与墨线草图静静映照着最迅捷的灵感流转。',
      credit: 'Elements Atelier 4K 元素系列 · 01 H'
    },
    dark: {
      seeds: {
        background: '#12161E', foreground: '#E6EDF2', primary: '#6EC6D6', primaryForeground: '#08151A',
        codeForeground: '#9BE0EC', sidebar: '#0D1017', card: '#1A202B', homeGlow: '#6EC6D624',
        border: '#9BB6C924', cardBorder: '#6EC6D636', link: '#E5C98B',
        success: '#6BC49A', warning: '#E5C98B', error: '#E57A7A',
        sidebarStrong: '#090C12', cardStrong: '#222A38', borderStrong: '#9BB6C946', cardBorderStrong: '#6EC6D658'
      },
      syntax: {
        comment: '#7D8FA3', punctuation: '#9BB0C4', property: '#9BE0EC', deleted: '#E57A7A',
        inserted: '#6BC49A', tag: '#6EC6D6', constant: '#E5C98B', number: '#E5C98B',
        string: '#82D1AE', attrName: '#B5A8E8', builtin: '#85B8E8', operator: '#B9CBD9',
        variable: '#E6EDF2', attrValue: '#82D1AE', keyword: '#D98C7E', function: '#6EC6D6',
        className: '#E5C98B', regex: '#E5A47A'
      }
    },
    light: {
      seeds: {
        background: '#F2F4F2', foreground: '#21282C', primary: '#1F6C7A', primaryForeground: '#F7FAF9',
        codeForeground: '#1B5D69', sidebar: '#E6EAE7', card: '#FAFBF9', homeGlow: '#1F6C7A1F',
        border: '#5A6D7522', cardBorder: '#1F6C7A33', link: '#8A601E',
        success: '#256B4B', warning: '#8F6014', error: '#A83838',
        sidebarStrong: '#DCE2DE', cardStrong: '#FFFFFF', borderStrong: '#5A6D7544', cardBorderStrong: '#1F6C7A55'
      },
      syntax: {
        comment: '#5E6E75', punctuation: '#4D5C63', property: '#1B5D69', deleted: '#A83838',
        inserted: '#256B4B', tag: '#1F6C7A', constant: '#8A601E', number: '#8A601E',
        string: '#236647', attrName: '#694CA3', builtin: '#285B8A', operator: '#425259',
        variable: '#21282C', attrValue: '#236647', keyword: '#9E4234', function: '#1F6C7A',
        className: '#8A601E', regex: '#9A5428'
      }
    }
  },
  {
    key: 'helium',
    number: '02',
    symbol: 'He',
    cnName: '氦 · 日珥晨光室',
    enName: 'HELIUM',
    modelHint: 'Gemini 4 Helium / Lite',
    motto: '发现于太阳光谱 · 澄明通透',
    shells: [2],
    spectrum: ['#E6B54C', '#DE6E5B', '#5FB88A', '#6E9BE0'],
    wallpaperId: 'elem-helium-4k',
    wallpaperSrc: 'assets/wallpapers/elem-helium-4k.webp',
    thumbSrc: 'assets/wallpapers/thumbs/elem-helium-4k.webp',
    story: {
      location: '元素观星室 02 He · 太阳棱镜画室',
      mood: '琥珀晨光 · 澄明失重',
      time: '晴朗清晨 · 587nm 太阳黄谱',
      blurb: '氦最早是在日全食的太阳光谱中被发现的。清晨暖金日光穿过玻璃棱镜，在浅亚麻宣纸上洒下温和光晕，像轻盈无压的思考节奏。',
      credit: 'Elements Atelier 4K 元素系列 · 02 He'
    },
    dark: {
      seeds: {
        background: '#1A1713', foreground: '#F2ECE0', primary: '#E5B35C', primaryForeground: '#1C1306',
        codeForeground: '#F3D18C', sidebar: '#14120F', card: '#24201A', homeGlow: '#E5B35C24',
        border: '#C9B89924', cardBorder: '#E5B35C38', link: '#E89D72',
        success: '#73C294', warning: '#E5B35C', error: '#E57973',
        sidebarStrong: '#0F0D0A', cardStrong: '#2E2820', borderStrong: '#C9B89946', cardBorderStrong: '#E5B35C58'
      },
      syntax: {
        comment: '#998E7C', punctuation: '#B5A894', property: '#F3D18C', deleted: '#E57973',
        inserted: '#73C294', tag: '#E5B35C', constant: '#E89D72', number: '#E89D72',
        string: '#8AC99D', attrName: '#CFA6D9', builtin: '#8AB5DE', operator: '#D1C4B0',
        variable: '#F2ECE0', attrValue: '#8AC99D', keyword: '#E8916E', function: '#8AB5DE',
        className: '#E5B35C', regex: '#E8A56E'
      }
    },
    light: {
      seeds: {
        background: '#F6F1E6', foreground: '#2B241B', primary: '#965F12', primaryForeground: '#FCF9F2',
        codeForeground: '#7D4E0E', sidebar: '#ECE5D6', card: '#FCF9F2', homeGlow: '#C98E2E22',
        border: '#78695424', cardBorder: '#965F1236', link: '#A34D2A',
        success: '#276B48', warning: '#8F5A0E', error: '#AB3632',
        sidebarStrong: '#E2D9C6', cardStrong: '#FFFFFF', borderStrong: '#78695446', cardBorderStrong: '#965F1258'
      },
      syntax: {
        comment: '#6B6052', punctuation: '#594F42', property: '#7D4E0E', deleted: '#AB3632',
        inserted: '#276B48', tag: '#965F12', constant: '#A34D2A', number: '#A34D2A',
        string: '#266345', attrName: '#78488C', builtin: '#285685', operator: '#4F4539',
        variable: '#2B241B', attrValue: '#266345', keyword: '#A64626', function: '#285685',
        className: '#965F12', regex: '#9E5322'
      }
    }
  },
  {
    key: 'carbon',
    number: '06',
    symbol: 'C',
    cnName: '碳 · 石墨晶体室',
    enName: 'CARBON',
    modelHint: 'Gemini 4 Carbon',
    motto: '石墨与金刚石 · 沉稳精密',
    shells: [2, 4],
    spectrum: ['#DFBE7B', '#8FA4FF', '#72C2A8', '#E09675'],
    wallpaperId: 'elem-carbon-4k',
    wallpaperSrc: 'assets/wallpapers/elem-carbon-4k.webp',
    thumbSrc: 'assets/wallpapers/thumbs/elem-carbon-4k.webp',
    story: {
      location: '元素观星室 06 C · 石墨矿物制图室',
      mood: '暖炭香槟 · 笃定精密',
      time: '星夜制图 · 六方晶格',
      blurb: '碳是万物骨架，既可化作温柔的铅笔石墨，也能凝为坚硬的金刚石。黄铜银行家台灯照亮深炭桌面，窗外玄武岩峰与金色星图安静矗立。',
      credit: 'Elements Atelier 4K 元素系列 · 06 C'
    },
    dark: {
      seeds: {
        background: '#18191D', foreground: '#EAE8E1', primary: '#DFBE7B', primaryForeground: '#19150A',
        codeForeground: '#F0D69E', sidebar: '#121317', card: '#212329', homeGlow: '#DFBE7B22',
        border: '#A8B2C824', cardBorder: '#DFBE7B36', link: '#8FA4FF',
        success: '#72C2A8', warning: '#DFBE7B', error: '#E57A84',
        sidebarStrong: '#0C0D10', cardStrong: '#292C34', borderStrong: '#A8B2C846', cardBorderStrong: '#DFBE7B58'
      },
      syntax: {
        comment: '#8A8E9C', punctuation: '#A6ABB8', property: '#F0D69E', deleted: '#E57A84',
        inserted: '#72C2A8', tag: '#DFBE7B', constant: '#E09675', number: '#E09675',
        string: '#84CBAF', attrName: '#B9A6F2', builtin: '#8FA4FF', operator: '#C5C8D4',
        variable: '#EAE8E1', attrValue: '#84CBAF', keyword: '#8FA4FF', function: '#DFBE7B',
        className: '#E09675', regex: '#E8A878'
      }
    },
    light: {
      seeds: {
        background: '#F3F2EE', foreground: '#242529', primary: '#785A1D', primaryForeground: '#FAF9F5',
        codeForeground: '#634A17', sidebar: '#E8E6E0', card: '#FAF9F6', homeGlow: '#785A1D1E',
        border: '#63667022', cardBorder: '#785A1D33', link: '#3A509E',
        success: '#256B53', warning: '#8A5C12', error: '#A83842',
        sidebarStrong: '#DDDAD2', cardStrong: '#FFFFFF', borderStrong: '#63667044', cardBorderStrong: '#785A1D55'
      },
      syntax: {
        comment: '#616570', punctuation: '#50545E', property: '#634A17', deleted: '#A83842',
        inserted: '#256B53', tag: '#785A1D', constant: '#9C4D2A', number: '#9C4D2A',
        string: '#23634D', attrName: '#6648A6', builtin: '#3A509E', operator: '#474A54',
        variable: '#242529', attrValue: '#23634D', keyword: '#3A509E', function: '#785A1D',
        className: '#9C4D2A', regex: '#995226'
      }
    }
  },
  {
    key: 'neon',
    number: '10',
    symbol: 'Ne',
    cnName: '氖 · 辉光暮色馆',
    enName: 'NEON',
    modelHint: 'Gemini 4 Neon / Pro',
    motto: '满壳层稀有气体 · 暮色辉光',
    shells: [2, 8],
    spectrum: ['#F07B63', '#F2985E', '#F2C763', '#7BC48B'],
    wallpaperId: 'elem-neon-4k',
    wallpaperSrc: 'assets/wallpapers/elem-neon-4k.webp',
    thumbSrc: 'assets/wallpapers/thumbs/elem-neon-4k.webp',
    story: {
      location: '元素观星室 10 Ne · 暮色玻璃温室',
      mood: '朱砂暮紫 · 克制炙热',
      time: '蓝调黄昏 · 640nm 氖红放电谱',
      blurb: '真正的氖气通电时并非刺眼蓝紫，而是温润深邃的朱砂橙红。顶楼玻璃花房里，手吹玻璃灯管与紫暮云海映衬出旗舰推理模型的沉着锋芒。',
      credit: 'Elements Atelier 4K 元素系列 · 10 Ne'
    },
    dark: {
      seeds: {
        background: '#1A151B', foreground: '#F2EAEB', primary: '#F07B63', primaryForeground: '#1C0A08',
        codeForeground: '#F7AE99', sidebar: '#130F14', card: '#241D26', homeGlow: '#F07B6328',
        border: '#C9B3BA24', cardBorder: '#F07B633A', link: '#F5B187',
        success: '#7BC48B', warning: '#F2C763', error: '#F26B7A',
        sidebarStrong: '#0E0B0F', cardStrong: '#2D2430', borderStrong: '#C9B3BA46', cardBorderStrong: '#F07B635C'
      },
      syntax: {
        comment: '#9B8A94', punctuation: '#B5A3AE', property: '#F7AE99', deleted: '#F26B7A',
        inserted: '#7BC48B', tag: '#F07B63', constant: '#F2C763', number: '#F2C763',
        string: '#8DD19D', attrName: '#D9A3E6', builtin: '#91B8E8', operator: '#D4C2C9',
        variable: '#F2EAEB', attrValue: '#8DD19D', keyword: '#F07B63', function: '#F5B187',
        className: '#F2C763', regex: '#F2985E'
      }
    },
    light: {
      seeds: {
        background: '#F6F0EE', foreground: '#2B2123', primary: '#AB412D', primaryForeground: '#FCF8F6',
        codeForeground: '#913423', sidebar: '#ECE3E0', card: '#FCF8F6', homeGlow: '#AB412D20',
        border: '#78616624', cardBorder: '#AB412D36', link: '#914B24',
        success: '#266B47', warning: '#8F5E12', error: '#B02E3D',
        sidebarStrong: '#E2D6D2', cardStrong: '#FFFFFF', borderStrong: '#78616646', cardBorderStrong: '#AB412D58'
      },
      syntax: {
        comment: '#6E5B60', punctuation: '#5C4B50', property: '#913423', deleted: '#B02E3D',
        inserted: '#266B47', tag: '#AB412D', constant: '#8F5E12', number: '#8F5E12',
        string: '#246342', attrName: '#7E458F', builtin: '#2C5687', operator: '#524146',
        variable: '#2B2123', attrValue: '#246342', keyword: '#AB412D', function: '#914B24',
        className: '#8F5E12', regex: '#9E4B1E'
      }
    }
  },
  {
    key: 'orchestrator',
    number: '∞',
    symbol: 'Or',
    cnName: '指挥家 · 星轨合奏厅',
    enName: 'ORCHESTRATOR',
    modelHint: 'Orchestrator (Neon / Carbon)',
    motto: '规划与执行双轨合奏',
    shells: [3, 6],
    spectrum: ['#B392F0', '#E8C170', '#72C8D8', '#E88B84'],
    wallpaperId: 'elem-orchestrator-4k',
    wallpaperSrc: 'assets/wallpapers/elem-orchestrator-4k.webp',
    thumbSrc: 'assets/wallpapers/thumbs/elem-orchestrator-4k.webp',
    story: {
      location: '元素观星室 ∞ Or · 穹顶星象指挥台',
      mood: '暮紫鎏金 · 统筹从容',
      time: '子夜穹顶 · 双轨协同',
      blurb: '双环星轨交错运转，一轨规划全局，一轨疾行落地。圆形天文书房中，黄铜太阳系仪与羊皮纸星图映出多模型协同的秩序之美。',
      credit: 'Elements Atelier 4K 元素系列 · ∞ Or'
    },
    dark: {
      seeds: {
        background: '#161722', foreground: '#ECEAF4', primary: '#B392F0', primaryForeground: '#140D22',
        codeForeground: '#D1BAF7', sidebar: '#10111A', card: '#1F2130', homeGlow: '#B392F026',
        border: '#A6A4C926', cardBorder: '#B392F038', link: '#E8C170',
        success: '#74C7A3', warning: '#E8C170', error: '#EB7A8A',
        sidebarStrong: '#0B0C13', cardStrong: '#282A3D', borderStrong: '#A6A4C948', cardBorderStrong: '#B392F05A'
      },
      syntax: {
        comment: '#8A89A3', punctuation: '#A6A5BF', property: '#D1BAF7', deleted: '#EB7A8A',
        inserted: '#74C7A3', tag: '#B392F0', constant: '#E8C170', number: '#E8C170',
        string: '#88D1B2', attrName: '#D4A3E8', builtin: '#88B8E8', operator: '#C5C3DC',
        variable: '#ECEAF4', attrValue: '#88D1B2', keyword: '#B392F0', function: '#E8C170',
        className: '#72C8D8', regex: '#E89B7C'
      }
    },
    light: {
      seeds: {
        background: '#F3F1F7', foreground: '#24212E', primary: '#6340A3', primaryForeground: '#FAF9FC',
        codeForeground: '#51328A', sidebar: '#E8E4F0', card: '#FAF9FC', homeGlow: '#6340A31F',
        border: '#645E7822', cardBorder: '#6340A334', link: '#8A6016',
        success: '#256B4E', warning: '#8A5D12', error: '#AB3646',
        sidebarStrong: '#DDD7E8', cardStrong: '#FFFFFF', borderStrong: '#645E7844', cardBorderStrong: '#6340A356'
      },
      syntax: {
        comment: '#635E73', punctuation: '#524D61', property: '#51328A', deleted: '#AB3646',
        inserted: '#256B4E', tag: '#6340A3', constant: '#8A6016', number: '#8A6016',
        string: '#236348', attrName: '#7D4294', builtin: '#28568A', operator: '#484357',
        variable: '#24212E', attrValue: '#236348', keyword: '#6340A3', function: '#8A6016',
        className: '#1F6C7A', regex: '#9A4E2A'
      }
    }
  },
  {
    key: 'atelier',
    number: 'At',
    symbol: 'At',
    cnName: '画室 · 暖纸陶土',
    enName: 'ATELIER',
    modelHint: 'Claude Opus / Sonnet · 通用',
    motto: '暖纸赤陶 · 克制有人味',
    shells: [2, 5],
    spectrum: ['#DE7356', '#E5A27C', '#E5B567', '#6BBF8E'],
    wallpaperId: 'atelier-sketch-4k',
    wallpaperSrc: 'assets/wallpapers/atelier-sketch-4k.webp',
    thumbSrc: 'assets/wallpapers/thumbs/atelier-sketch-4k.webp',
    story: {
      location: '深夜画室 · 手绘编辑部',
      mood: '暖炭赤陶 · 沉静专注',
      time: '午夜台灯下 · 灵感时刻',
      blurb: '暖黄黄铜台灯在粗纹炭纸上晕开赤陶色微光，拱形窗外是静谧的弯月星夜，手帐本、热咖啡与龟背竹构成最适合深度思考的书桌角落。',
      credit: 'Elements Atelier 4K 元素系列 · At'
    },
    dark: {
      seeds: {
        background: '#1B1917', foreground: '#EFE9DF', primary: '#DE7356', primaryForeground: '#19120E',
        codeForeground: '#F0A882', sidebar: '#151311', card: '#24211E', homeGlow: '#DE735626',
        border: '#C8B9A626', cardBorder: '#DE735638', link: '#E5A27C',
        success: '#6BBF8E', warning: '#E5B567', error: '#E57373',
        sidebarStrong: '#100E0C', cardStrong: '#2C2824', borderStrong: '#C8B9A648', cardBorderStrong: '#DE735658'
      },
      syntax: {
        comment: '#9A8E80', punctuation: '#B5A99A', property: '#F0A882', deleted: '#E57373',
        inserted: '#6BBF8E', tag: '#DE7356', constant: '#E5B567', number: '#E5B567',
        string: '#8CC99E', attrName: '#D7A3D7', builtin: '#8FB4DC', operator: '#D4C5B2',
        variable: '#EFE9DF', attrValue: '#8CC99E', keyword: '#E68A6E', function: '#8FB4DC',
        className: '#E5B567', regex: '#E59A6B'
      }
    },
    light: {
      seeds: {
        background: '#F4EFE6', foreground: '#2A2520', primary: '#B24727', primaryForeground: '#FFFFFF',
        codeForeground: '#8F391F', sidebar: '#EBE4D8', card: '#FAF7F2', homeGlow: '#B247271F',
        border: '#5C534A22', cardBorder: '#B2472733', link: '#9C3E22',
        success: '#276B48', warning: '#916010', error: '#AD3232',
        sidebarStrong: '#E2D9C9', cardStrong: '#FFFFFF', borderStrong: '#5C534A42', cardBorderStrong: '#B2472755'
      },
      syntax: {
        comment: '#685F55', punctuation: '#544C44', property: '#8F391F', deleted: '#AD3232',
        inserted: '#276B48', tag: '#AD4224', constant: '#916010', number: '#916010',
        string: '#266345', attrName: '#7D4280', builtin: '#285685', operator: '#4A433B',
        variable: '#2A2520', attrValue: '#266345', keyword: '#AD4224', function: '#285685',
        className: '#916010', regex: '#9E4C20'
      }
    }
  }
];

export function getElementByKey(key) {
  return ELEMENT_SERIES.find(e => e.key === key) || ELEMENT_SERIES[ELEMENT_SERIES.length - 1];
}

export function resolveElementFromModel(modelName) {
  const raw = String(modelName || '').toLowerCase();
  if (!raw || raw === 'auto') return null;
  if (/orchestrator/.test(raw)) return 'orchestrator';
  if (/neon/.test(raw)) return 'neon';
  if (/carbon/.test(raw)) return 'carbon';
  if (/helium|flash[-_ ]?lite/.test(raw)) return 'helium';
  if (/hydrogen|gemini[-_ ]?4|gemini[-_ ]?3|gemini[-_ ]?2|flash/.test(raw)) return 'hydrogen';
  if (/claude|opus|sonnet|haiku|anthropic|gpt|openai|deepseek/.test(raw)) return 'atelier';
  return 'atelier';
}

export function buildElementChatSvgs(elem, mode = 'dark', mascotCfg = null) {
  const pal = mode === 'light' ? elem.light.seeds : elem.dark.seeds;
  const p = pal.primary;
  const a = pal.link;
  const w = pal.warning;
  const b = pal.background;
  const f = pal.foreground;
  const spec = elem.spectrum || [p, a, w, pal.success];
  const isLight = mode === 'light';

  // Spectrum barcode etched into the top-left editorial ruler scale
  const specBars = spec.map((col, idx) =>
    `<rect x="${66 + idx * 14}" y="58" width="9" height="4.5" rx="1.5" fill="${col}" fill-opacity="${isLight ? 0.65 : 0.72}"/>`
  ).join('');

  // Authentic electron shell rings for the top-right animated Elemental Seal (cx=726, cy=44)
  const shells = elem.shells || [2, 4];
  const innerCount = shells[0] || 1;
  const outerCount = shells[1] || 0;
  const innerDots = Array.from({ length: innerCount }, (_, i) => {
    const ang = (Math.PI * 2 * i) / innerCount - Math.PI / 2;
    return `<circle cx="${(726 + 12 * Math.cos(ang)).toFixed(1)}" cy="${(44 + 12 * Math.sin(ang)).toFixed(1)}" r="2.0" fill="${a}" fill-opacity="0.92"/>`;
  }).join('');
  const outerDots = Array.from({ length: outerCount }, (_, i) => {
    const ang = (Math.PI * 2 * i) / outerCount - Math.PI / 2;
    return `<circle cx="${(726 + 21 * Math.cos(ang)).toFixed(1)}" cy="${(44 + 21 * Math.sin(ang)).toFixed(1)}" r="2.1" fill="${p}" fill-opacity="0.95"/>`;
  }).join('');

  const mCfg = mascotCfg || { preset: 'doodle', showInMainWindow: true, position: 'bottom-left', scale: 1.12, motionMode: 'action' };
  const mx = mCfg.position === 'bottom-right' ? 778 : mCfg.position === 'top-right' ? 786 : 48;
  const my = mCfg.position === 'top-right' ? 82 : 692;
  const mascotGroup = buildMascotSvgGroup({ mascot: mCfg, x: mx, y: my, accent: p, accent2: a, ink: f, dark: b, cls: 'elm' });

  const chatSvg = `<svg xmlns="http://www.w3.org/2000/svg" data-diy-chat="elements-series" data-element="${elem.key}" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
  <defs>
    <radialGradient id="el-n1" cx="84%" cy="18%" r="54%">
      <stop offset="0%" stop-color="${p}" stop-opacity="${isLight ? 0.14 : 0.18}"/>
      <stop offset="48%" stop-color="${a}" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="${b}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="el-n2" cx="14%" cy="84%" r="50%">
      <stop offset="0%" stop-color="${a}" stop-opacity="${isLight ? 0.11 : 0.13}"/>
      <stop offset="55%" stop-color="${p}" stop-opacity="0.04"/>
      <stop offset="100%" stop-color="${b}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="el-arc1" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${a}" stop-opacity="0.05"/>
      <stop offset="48%" stop-color="${p}" stop-opacity="${isLight ? 0.28 : 0.34}"/>
      <stop offset="100%" stop-color="${w}" stop-opacity="0.08"/>
    </linearGradient>
    <linearGradient id="el-arc2" x1="100%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${p}" stop-opacity="0.22"/>
      <stop offset="50%" stop-color="${f}" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="${a}" stop-opacity="0.05"/>
    </linearGradient>
    <style>
      .drift { animation: el-drift 18s ease-in-out infinite; }
      .pulse-slow { animation: el-pulse 10s ease-in-out infinite; }
      .twinkle { animation: el-twinkle 5.4s steps(3, end) infinite; }
      @keyframes el-drift { 0%,100% { opacity: 0.80; } 50% { opacity: 1; } }
      @keyframes el-pulse { 0%,100% { opacity: 0.62; } 50% { opacity: 1; } }
      @keyframes el-twinkle { 0%,100% { opacity: 0.30; } 50% { opacity: 0.88; } }
      @media (prefers-reduced-motion: reduce) { .drift, .pulse-slow, .twinkle { animation: none; } }
    </style>
  </defs>

  <rect width="1600" height="1000" fill="url(#el-n1)"/>
  <rect width="1600" height="1000" fill="url(#el-n2)"/>

  <!-- Sweeping hand-inked elemental orbital arcs -->
  <g class="drift" fill="none" stroke-linecap="round">
    <ellipse cx="1240" cy="310" rx="690" ry="235" transform="rotate(-21 1240 310)" stroke="url(#el-arc1)" stroke-width="1.5"/>
    <ellipse cx="1240" cy="310" rx="520" ry="175" transform="rotate(-21 1240 310)" stroke="url(#el-arc2)" stroke-width="1.15" stroke-dasharray="8 11"/>
    <ellipse cx="1280" cy="340" rx="850" ry="295" transform="rotate(-13 1280 340)" stroke="${f}" stroke-opacity="0.09" stroke-width="1"/>
    <ellipse cx="320" cy="770" rx="540" ry="175" transform="rotate(-17 320 770)" stroke="${p}" stroke-opacity="0.15" stroke-width="1.2" stroke-dasharray="6 10"/>
    <ellipse cx="320" cy="770" rx="410" ry="130" transform="rotate(-17 320 770)" stroke="${a}" stroke-opacity="0.12" stroke-width="1"/>
  </g>

  <!-- Orbital nodes -->
  <g class="pulse-slow">
    <circle cx="942" cy="198" r="3.4" fill="${p}" fill-opacity="0.54"/>
    <circle cx="942" cy="198" r="9" fill="none" stroke="${p}" stroke-opacity="0.24" stroke-width="1"/>
    <circle cx="1468" cy="396" r="3.2" fill="${a}" fill-opacity="0.52"/>
    <circle cx="1468" cy="396" r="8.5" fill="none" stroke="${a}" stroke-opacity="0.22" stroke-width="1"/>
    <circle cx="116" cy="686" r="3.0" fill="${p}" fill-opacity="0.46"/>
    <circle cx="116" cy="686" r="8" fill="none" stroke="${p}" stroke-opacity="0.20" stroke-width="1"/>
  </g>

  <!-- Top-left editorial crop marks + real element emission spectrum barcode -->
  <g fill="none" stroke="${f}" stroke-opacity="0.17" stroke-width="1.15" stroke-linecap="round">
    <path d="M56 76 L56 122 M56 76 L124 76"/>
    <path d="M48 94 H56 M50 112 H56 M48 130 H56" stroke="${p}" stroke-opacity="0.26"/>
    ${specBars}
    <!-- Botanical / observatory ink sprig -->
    <path d="M74 226 Q104 184 148 158 Q186 138 228 134" stroke="${p}" stroke-opacity="0.20" stroke-width="1.25"/>
    <path d="M116 182 Q104 162 118 150 Q132 162 116 182 Z" stroke="${a}" stroke-opacity="0.19"/>
    <path d="M156 154 Q152 134 168 128 Q176 144 156 154 Z" stroke="${p}" stroke-opacity="0.21"/>
    <!-- Bottom-right drafting grid & corner marks -->
    <path d="M1544 924 L1544 878 M1544 924 L1492 924"/>
    <path d="M1370 792 L1490 792 M1370 832 L1490 832 M1370 872 L1490 872 M1410 752 L1410 890 M1450 752 L1450 890" stroke="${p}" stroke-opacity="0.12" stroke-dasharray="4 6"/>
  </g>

  <!-- Hand-drawn 4-point ink stars -->
  <g class="twinkle" fill="none" stroke-linecap="round">
    <path d="M1436 196 V214 M1427 205 H1445" stroke="${p}" stroke-opacity="0.50" stroke-width="1.4"/>
    <path d="M174 786 V800 M167 793 H181" stroke="${a}" stroke-opacity="0.46" stroke-width="1.3"/>
    <path d="M1320 632 V644 M1314 638 H1326" stroke="${w}" stroke-opacity="0.44" stroke-width="1.3"/>
    <polygon points="1488,288 1493,280 1498,288 1493,296" fill="${p}" fill-opacity="0.34"/>
  </g>
</svg>
`;

  const chatColSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 900" preserveAspectRatio="xMidYMid meet">
  <defs>
    <radialGradient id="elc-glow" cx="50%" cy="100%" r="58%" fx="50%" fy="98%">
      <stop offset="0%" stop-color="${p}" stop-opacity="${isLight ? 0.14 : 0.17}"/>
      <stop offset="50%" stop-color="${a}" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="${b}" stop-opacity="0"/>
    </radialGradient>
    <style>
      .elc-breathe { animation: elc-b 7.5s ease-in-out infinite; transform-origin: 450px 850px; }
      .elc-ring1 { animation: elc-spin 26s steps(36, end) infinite; transform-origin: 726px 44px; }
      .elc-ring2 { animation: elc-spin-r 16s steps(24, end) infinite; transform-origin: 726px 44px; }
      .s-spark { animation: elc-ss 4.2s steps(3, end) infinite; transform-origin: 848px 44px; }
      .r-far  { animation: rise-far 15s linear infinite; }
      .r-tall { animation: rise-tall 12.2s linear infinite; }
      .r-mid  { animation: rise-mid 9.8s linear infinite; }
      .r-low  { animation: rise-low 7.8s ease-in-out infinite; }
      @keyframes elc-b { 0%,100% { opacity: 0.72; } 50% { opacity: 1; } }
      @keyframes elc-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      @keyframes elc-spin-r { from { transform: rotate(360deg); } to { transform: rotate(0deg); } }
      @keyframes elc-ss { 0%,100% { opacity: 0.25; transform: rotate(0deg) scale(0.84); } 50% { opacity: 0.96; transform: rotate(10deg) scale(1.08); } }
      @keyframes rise-far  { 0% { transform: translateY(42px); opacity: 0; } 14% { opacity: 0.72; } 80% { opacity: 0.42; } 100% { transform: translateY(-270px); opacity: 0; } }
      @keyframes rise-tall { 0% { transform: translateY(38px); opacity: 0; } 16% { opacity: 0.68; } 78% { opacity: 0.40; } 100% { transform: translateY(-210px); opacity: 0; } }
      @keyframes rise-mid  { 0% { transform: translateY(34px); opacity: 0; } 18% { opacity: 0.64; } 76% { opacity: 0.36; } 100% { transform: translateY(-150px); opacity: 0; } }
      @keyframes rise-low  { 0% { transform: translateY(28px); opacity: 0; } 22% { opacity: 0.58; } 74% { opacity: 0.32; } 100% { transform: translateY(-96px); opacity: 0; } }
      @media (prefers-reduced-motion: reduce) {
        .elc-breathe, .elc-ring1, .elc-ring2, .s-spark, .r-far, .r-tall, .r-mid, .r-low { animation: none; }
      }
    </style>
  </defs>

  <!-- Top-right authentic Atomic Shell Seal -->
  <g>
    ${outerCount > 0 ? `<circle cx="726" cy="44" r="21" fill="none" stroke="${p}" stroke-opacity="0.30" stroke-width="1.05" stroke-dasharray="6 4"/>` : ''}
    <circle cx="726" cy="44" r="12" fill="none" stroke="${a}" stroke-opacity="0.38" stroke-width="1.0"/>
    <circle cx="726" cy="44" r="3.2" fill="${p}" fill-opacity="0.90"/>
    <g class="elc-ring2">${innerDots}</g>
    ${outerCount > 0 ? `<g class="elc-ring1">${outerDots}</g>` : ''}
    <text x="756" y="40" fill="${p}" fill-opacity="0.88" font-family="Georgia, serif" font-size="10.4" letter-spacing="1.2">${elem.number} ${elem.symbol}</text>
    <text x="756" y="52" fill="${f}" fill-opacity="0.54" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="7.6" letter-spacing="0.9">${elem.enName}</text>
    <g class="s-spark">
      <path d="M848 34 Q848 44 858 44 Q848 44 848 54 Q848 44 838 44 Q848 44 848 34 Z" fill="${p}" fill-opacity="0.85"/>
    </g>
    <circle cx="859" cy="36" r="1.4" fill="${w}" fill-opacity="0.72"/>
  </g>

  <!-- Bottom warm glow + 11 rising elemental ink motes -->
  <ellipse class="elc-breathe" cx="450" cy="862" rx="430" ry="125" fill="url(#elc-glow)"/>
  <g class="r-far" style="animation-duration:15.2s;animation-delay:-2.0s"><polygon points="138,790 142,783 146,790 142,797" fill="${spec[0]}" fill-opacity="0.50"/></g>
  <g class="r-mid" style="animation-duration:10.4s;animation-delay:-6.5s"><polygon points="222,782 227,773 232,782 227,791" fill="none" stroke="${spec[1]}" stroke-width="1.1" stroke-opacity="0.62"/></g>
  <g class="r-low" style="animation-duration:8.2s;animation-delay:-1.3s"><circle cx="288" cy="794" r="2.2" fill="${spec[2]}" fill-opacity="0.52"/></g>
  <g class="r-tall" style="animation-duration:12.8s;animation-delay:-9.2s"><polygon points="370,786 374,779 378,786 374,793" fill="${spec[3]}" fill-opacity="0.46"/></g>
  <g class="r-far" style="animation-duration:16.0s;animation-delay:-4.6s"><path d="M412 776 V788 M406 782 H418" stroke="${spec[0]}" stroke-width="1.2" stroke-linecap="round" stroke-opacity="0.62"/></g>
  <g class="r-low" style="animation-duration:7.8s;animation-delay:-5.1s"><circle cx="484" cy="792" r="2.0" fill="${spec[1]}" fill-opacity="0.50"/></g>
  <g class="r-tall" style="animation-duration:13.2s;animation-delay:-0.8s"><polygon points="540,785 544.5,777 549,785 544.5,793" fill="none" stroke="${spec[2]}" stroke-width="1.05" stroke-opacity="0.58"/></g>
  <g class="r-mid" style="animation-duration:9.6s;animation-delay:-7.3s"><polygon points="614,790 618,783 622,790 618,797" fill="${spec[0]}" fill-opacity="0.48"/></g>
  <g class="r-far" style="animation-duration:14.6s;animation-delay:-11.4s"><path d="M668 778 V788 M663 783 H673" stroke="${spec[3]}" stroke-width="1.15" stroke-linecap="round" stroke-opacity="0.56"/></g>
  <g class="r-low" style="animation-duration:8.4s;animation-delay:-3.7s"><circle cx="738" cy="794" r="2.1" fill="${spec[1]}" fill-opacity="0.46"/></g>
  <g class="r-mid" style="animation-duration:11.0s;animation-delay:-8.0s"><polygon points="794,786 798.5,778 803,786 798.5,794" fill="none" stroke="${spec[0]}" stroke-width="1.05" stroke-opacity="0.58"/></g>

  ${mascotGroup}
</svg>
`;

  return { chatSvg, chatColSvg };
}

export function buildLivingElementThemeJson(elem, mode = 'dark', hasWallpaper = true) {
  const pal = mode === 'light' ? elem.light : elem.dark;
  const suffix = mode === 'light' ? 'light' : 'dark';
  return {
    id: mode === 'light' ? 'elements-sync-light' : 'elements-sync',
    label: 'Elements · 随模型换装',
    mode,
    seeds: pal.seeds,
    syntax: pal.syntax,
    wallpapers: {
      ...(hasWallpaper ? {
        home: {
          src: elem.wallpaperSrc,
          rendering: 'auto',
          opacity: mode === 'light' ? 0.90 : 0.94
        }
      } : {}),
      chat: {
        src: `assets/chat-elem-${elem.key}-${suffix}.svg`,
        rendering: 'auto',
        opacity: 0.95
      },
      chatColumn: {
        src: `assets/chatcol-elem-${elem.key}-${suffix}.svg`,
        rendering: 'auto',
        opacity: 0.94
      }
    }
  };
}
