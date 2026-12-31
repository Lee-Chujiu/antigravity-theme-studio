// Antigravity Theme Studio — Festival Calendar, Themes & Editorial Blessings Engine
// Copyright (c) 2026 Lee-Chujiu (初九) · CC BY-NC-SA 4.0 (Non-Commercial): https://github.com/Lee-Chujiu/antigravity-theme-studio

function makePalette({ bg, card, side, fg, pri, priFg, code, link, ok, warn, err, syn, mode }) {
  return {
    mode,
    seeds: {
      background: bg,
      foreground: fg,
      primary: pri,
      primaryForeground: priFg,
      codeForeground: code,
      sidebar: side,
      card,
      homeGlow: pri + '26',
      border: link + '26',
      cardBorder: pri + '38',
      borderStrong: link + '46',
      cardBorderStrong: pri + '58',
      link,
      success: ok,
      warning: warn,
      error: err
    },
    syntax: syn
  };
}

const DARK_SYN_WARM = {
  comment: '#9B9082', punctuation: '#C7BCB0', property: '#F2BC82', keyword: '#EC8A6A',
  function: '#94B8E0', string: '#8ECA9E', number: '#EAB96B', className: '#EAB96B',
  variable: '#F2ECE2', constant: '#F2BC82', type: '#94B8E0', tag: '#EC8A6A', attribute: '#EAB96B'
};
const LIGHT_SYN_WARM = {
  comment: '#6A6157', punctuation: '#544C44', property: '#8D3D1E', keyword: '#A63A24',
  function: '#275580', string: '#256144', number: '#8B5A12', className: '#8B5A12',
  variable: '#29241F', constant: '#8D3D1E', type: '#275580', tag: '#A63A24', attribute: '#8B5A12'
};

export const FESTIVALS = [
  {
    id: 'new-year-eve',
    name: '跨年夜',
    shortSeal: '跨年',
    dateLabel: '12 月 31 日',
    calendar: 'solar',
    match: ({ mm, dd }) => mm === 12 && dd === 31,
    clawdCrew: 'court',
    wallpaperQuery: 'fireworks night lantern warm city',
    localWallpaperSrc: 'assets/wallpapers/fest-ny-eve-4k.webp',
    fallbackLocalSrc: 'assets/wallpapers/elem-neon-4k.webp',
    blessings: [
      '旧岁千般皆过往，今夜灯火照新程。愿你写下的每一行代码，都在新年里顺遂明亮。',
      '跨年夜好！屏幕这端是未完的灵感，窗外是倒数的新年钟声——祝你岁岁欢愉，万事胜意。',
      '致并肩敲完这一年的你：愿新的一年少点 Bug，多点热爱，平安喜乐，长夜有光。',
      '今夜不急着赶路，倒杯热茶，把这一年的疲惫留在旧历里，轻装走进新一年吧。'
    ],
    dark: makePalette({
      mode: 'dark', bg: '#161318', card: '#201C23', side: '#110F13', fg: '#F2ECE2',
      pri: '#E8B25C', priFg: '#19130B', code: '#F5CE86', link: '#E5956B',
      ok: '#78C294', warn: '#E8B25C', err: '#E87A72', syn: DARK_SYN_WARM
    }),
    light: makePalette({
      mode: 'light', bg: '#F6F0E4', card: '#FBF7EF', side: '#ECE3D3', fg: '#29241E',
      pri: '#9E4322', priFg: '#FAF6EE', code: '#85381A', link: '#8C5214',
      ok: '#286A48', warn: '#8C5A12', err: '#A8322E', syn: LIGHT_SYN_WARM
    })
  },
  {
    id: 'new-year',
    name: '元旦新年',
    shortSeal: '元旦',
    dateLabel: '1 月 1 日 - 3 日',
    calendar: 'solar',
    match: ({ mm, dd }) => mm === 1 && dd >= 1 && dd <= 3,
    clawdCrew: 'space',
    wallpaperQuery: 'sunrise mountain golden morning',
    localWallpaperSrc: 'assets/wallpapers/fest-ny-eve-4k.webp',
    fallbackLocalSrc: 'assets/wallpapers/elem-helium-4k.webp',
    blessings: [
      '初日照新纸，万象皆可期。新年快乐，愿你在新的一年里自在笃定，所愿皆成。',
      '翻开新一年的第一页，愿你眼里有光、手上有活、心里有底，每天都过得踏实痛快。',
      '新年第一天好！愿这一年代码常绿、构建秒过、灵感常在，好消息接连敲门。'
    ],
    dark: makePalette({
      mode: 'dark', bg: '#191513', card: '#231E1B', side: '#13100E', fg: '#F3ECE2',
      pri: '#E5805B', priFg: '#1A110C', code: '#F2B18C', link: '#E8BD70',
      ok: '#74C090', warn: '#E8BD70', err: '#E67373', syn: DARK_SYN_WARM
    }),
    light: makePalette({
      mode: 'light', bg: '#F7F1E7', card: '#FCF9F3', side: '#EEE6D8', fg: '#29231E',
      pri: '#A83D24', priFg: '#FAF6EE', code: '#8E331D', link: '#945B14',
      ok: '#286A48', warn: '#8E5B12', err: '#A8322E', syn: LIGHT_SYN_WARM
    })
  },
  {
    id: 'spring-eve',
    name: '除夕守岁',
    shortSeal: '除夕',
    dateLabel: '农历腊月廿九/三十',
    calendar: 'lunar',
    match: ({ isSpringEve }) => Boolean(isSpringEve),
    clawdCrew: 'court',
    wallpaperQuery: 'chinese red lantern night festival',
    localWallpaperSrc: 'assets/wallpapers/kyoto-lanterns-4k.webp',
    fallbackLocalSrc: 'assets/wallpapers/kyoto-lanterns-4k.webp',
    blessings: [
      '灯火可亲，家人闲坐。除夕快乐，愿这顿年夜饭热气腾腾，岁岁年年常相见。',
      '爆竹声中一岁除，暖纸灯前守新春。放下键盘歇一晚，祝你除夕平安顺遂！',
      '辞旧迎新之际，愿旧岁所有奔忙都化作来年的丰收与甘甜。除夕安康！'
    ],
    dark: makePalette({
      mode: 'dark', bg: '#1B1312', card: '#261B19', side: '#140E0D', fg: '#F5EDE4',
      pri: '#E86B56', priFg: '#1B0E0B', code: '#F4C178', link: '#EBB86B',
      ok: '#78C292', warn: '#EBB86B', err: '#EE7B74', syn: DARK_SYN_WARM
    }),
    light: makePalette({
      mode: 'light', bg: '#F7EFE6', card: '#FCF7F1', side: '#EFE3D6', fg: '#2B211E',
      pri: '#A62D24', priFg: '#FCF7F1', code: '#8C251D', link: '#915810',
      ok: '#276A47', warn: '#8E5A12', err: '#A62D24', syn: LIGHT_SYN_WARM
    })
  },
  {
    id: 'spring-festival',
    name: '新春佳节',
    shortSeal: '新春',
    dateLabel: '农历正月初一至初七',
    calendar: 'lunar',
    match: ({ lunarMonth, lunarDay }) => lunarMonth === 1 && lunarDay >= 1 && lunarDay <= 7,
    clawdCrew: 'court',
    wallpaperQuery: 'chinese new year red lantern blossom',
    localWallpaperSrc: 'assets/wallpapers/kyoto-lanterns-4k.webp',
    fallbackLocalSrc: 'assets/wallpapers/kyoto-lanterns-4k.webp',
    blessings: [
      '新春大吉！愿你新岁平安喜乐、阖家安康、万事胜意、步步生花。',
      '岁朝清供，暖纸迎春。祝你春节假期吃好玩好，新的一年灵感与好运都翻倍！',
      '过年好！初九与 Busy Clawd 祝你新春顺心，所有期待都如期而至。'
    ],
    dark: makePalette({
      mode: 'dark', bg: '#1C1312', card: '#271C1A', side: '#150E0D', fg: '#F6EFE6',
      pri: '#EA7058', priFg: '#1A0D0B', code: '#F5C47B', link: '#ECC074',
      ok: '#7AC294', warn: '#ECC074', err: '#EE7B74', syn: DARK_SYN_WARM
    }),
    light: makePalette({
      mode: 'light', bg: '#F8F0E6', card: '#FDF8F2', side: '#EFE4D6', fg: '#2C211D',
      pri: '#A82F24', priFg: '#FDF8F2', code: '#8E261C', link: '#945B12',
      ok: '#276A47', warn: '#8E5A12', err: '#A82F24', syn: LIGHT_SYN_WARM
    })
  },
  {
    id: 'lantern',
    name: '元宵上元',
    shortSeal: '上元',
    dateLabel: '农历正月十五',
    calendar: 'lunar',
    match: ({ lunarMonth, lunarDay }) => lunarMonth === 1 && lunarDay === 15,
    clawdCrew: 'wizards',
    wallpaperQuery: 'sky lantern night warm glow',
    localWallpaperSrc: 'assets/wallpapers/kyoto-lanterns-4k.webp',
    fallbackLocalSrc: 'assets/wallpapers/kyoto-lanterns-4k.webp',
    blessings: [
      '灯火良宵，人月两圆。愿你前路如上元长街，步步皆有暖灯相照。',
      '元宵节快乐！记得吃碗热乎汤圆，愿生活圆圆满满，日子甜甜蜜蜜。'
    ],
    dark: makePalette({
      mode: 'dark', bg: '#191512', card: '#241E1A', side: '#13100E', fg: '#F4EDE3',
      pri: '#EDA95B', priFg: '#1A1209', code: '#F5CA8C', link: '#E58A66',
      ok: '#79C194', warn: '#EDA95B', err: '#E87670', syn: DARK_SYN_WARM
    }),
    light: makePalette({
      mode: 'light', bg: '#F6F0E5', card: '#FCF8F0', side: '#EDE3D3', fg: '#2A231D',
      pri: '#9E4B1A', priFg: '#FCF8F0', code: '#853D14', link: '#9C3E24',
      ok: '#276A47', warn: '#8E5A12', err: '#A8322E', syn: LIGHT_SYN_WARM
    })
  },
  {
    id: 'valentine',
    name: '情人节',
    shortSeal: '佳期',
    dateLabel: '2 月 14 日',
    calendar: 'solar',
    match: ({ mm, dd }) => mm === 2 && dd === 14,
    clawdCrew: 'gentlemen',
    wallpaperQuery: 'romantic sunset pastel flowers aesthetic',
    localWallpaperSrc: 'assets/wallpapers/golden-hour-4k.webp',
    fallbackLocalSrc: 'assets/wallpapers/golden-hour-4k.webp',
    blessings: [
      '愿你被温柔偏爱，也永远保有对生活、对人、对热爱的赤诚。节日快乐！',
      '不管是有人相伴还是独享安静时光，今天都别忘了好好爱自己。'
    ],
    dark: makePalette({
      mode: 'dark', bg: '#1A1417', card: '#251D21', side: '#140F12', fg: '#F3EAEF',
      pri: '#E5889B', priFg: '#1B0E12', code: '#F3B4C2', link: '#E5B28C',
      ok: '#78C296', warn: '#E8BA72', err: '#EA7884', syn: DARK_SYN_WARM
    }),
    light: makePalette({
      mode: 'light', bg: '#F7EFEF', card: '#FCF7F7', side: '#EFE2E3', fg: '#2B2124',
      pri: '#A33852', priFg: '#FCF7F7', code: '#8A2D44', link: '#8C4E32',
      ok: '#276A48', warn: '#8E5A12', err: '#A33852', syn: LIGHT_SYN_WARM
    })
  },
  {
    id: 'qingming',
    name: '清明踏青',
    shortSeal: '清明',
    dateLabel: '4 月 4 日 - 5 日',
    calendar: 'solar',
    match: ({ mm, dd }) => mm === 4 && (dd === 4 || dd === 5),
    clawdCrew: 'farm',
    wallpaperQuery: 'spring green hills misty rain nature',
    localWallpaperSrc: 'assets/wallpapers/lofoten-aurora-4k.webp',
    fallbackLocalSrc: 'assets/wallpapers/lofoten-aurora-4k.webp',
    blessings: [
      '梨花风起正清明，春山如黛。愿你放下屏幕的疲惫，去春风里透一口气。',
      '清明时节，细雨润纸。愿心中念想安放妥帖，春日万物向阳而生。'
    ],
    dark: makePalette({
      mode: 'dark', bg: '#131918', card: '#1C2422', side: '#0E1312', fg: '#EAEFE9',
      pri: '#7CC29E', priFg: '#0B1812', code: '#A5DFC0', link: '#98C4D4',
      ok: '#7CC29E', warn: '#DFBA74', err: '#E37C78', syn: DARK_SYN_WARM
    }),
    light: makePalette({
      mode: 'light', bg: '#F0F4EF', card: '#F7FAF6', side: '#E3EAE2', fg: '#212A24',
      pri: '#2A6A4C', priFg: '#F7FAF6', code: '#20553C', link: '#2B5F70',
      ok: '#2A6A4C', warn: '#8A5B14', err: '#A63632', syn: LIGHT_SYN_WARM
    })
  },
  {
    id: 'labor',
    name: '五一劳动节',
    shortSeal: '劳动',
    dateLabel: '5 月 1 日 - 3 日',
    calendar: 'solar',
    match: ({ mm, dd }) => mm === 5 && dd >= 1 && dd <= 3,
    clawdCrew: 'builders',
    wallpaperQuery: 'early summer sunlit forest coast',
    localWallpaperSrc: 'assets/wallpapers/golden-hour-4k.webp',
    fallbackLocalSrc: 'assets/wallpapers/golden-hour-4k.webp',
    blessings: [
      '辛苦奔波了这么久，假期就把键盘放一放，好好晒太阳、吃顿好的吧。',
      '致敬每一个认真生活和敲代码的你，五一假期快乐，松弛一点！'
    ],
    dark: makePalette({
      mode: 'dark', bg: '#171915', card: '#21241E', side: '#111310', fg: '#EFECE3',
      pri: '#D9A85B', priFg: '#191309', code: '#ECCB8E', link: '#8EC498',
      ok: '#8EC498', warn: '#D9A85B', err: '#E37B74', syn: DARK_SYN_WARM
    }),
    light: makePalette({
      mode: 'light', bg: '#F4F2E8', card: '#FAF8F1', side: '#E9E5D7', fg: '#27261E',
      pri: '#7D5818', priFg: '#FAF8F1', code: '#664610', link: '#2B6849',
      ok: '#2B6849', warn: '#7D5818', err: '#A63632', syn: LIGHT_SYN_WARM
    })
  },
  {
    id: 'dragon-boat',
    name: '端午安康',
    shortSeal: '端午',
    dateLabel: '农历五月初五',
    calendar: 'lunar',
    match: ({ lunarMonth, lunarDay }) => lunarMonth === 5 && lunarDay === 5,
    clawdCrew: 'pirates',
    wallpaperQuery: 'emerald bamboo river misty mountains',
    localWallpaperSrc: 'assets/wallpapers/lofoten-aurora-4k.webp',
    fallbackLocalSrc: 'assets/wallpapers/lofoten-aurora-4k.webp',
    blessings: [
      '粽叶飘香，夏日安康。愿你如龙舟破浪，清爽顺遂，百事无忧。',
      '端午安康！无论甜粽咸粽，都祝你这个夏天清风常伴、自在舒心。'
    ],
    dark: makePalette({
      mode: 'dark', bg: '#121917', card: '#1B2522', side: '#0D1311', fg: '#E9F0EC',
      pri: '#6AC4A4', priFg: '#081813', code: '#9BE0C6', link: '#D9B974',
      ok: '#6AC4A4', warn: '#D9B974', err: '#E37A76', syn: DARK_SYN_WARM
    }),
    light: makePalette({
      mode: 'light', bg: '#EFF4F1', card: '#F7FAF8', side: '#E1EAE5', fg: '#1F2925',
      pri: '#206951', priFg: '#F7FAF8', code: '#185440', link: '#855A16',
      ok: '#206951', warn: '#855A16', err: '#A63632', syn: LIGHT_SYN_WARM
    })
  },
  {
    id: 'qixi',
    name: '七夕星河',
    shortSeal: '七夕',
    dateLabel: '农历七月初七',
    calendar: 'lunar',
    match: ({ lunarMonth, lunarDay }) => lunarMonth === 7 && lunarDay === 7,
    clawdCrew: 'space',
    wallpaperQuery: 'milky way starry night sky aesthetic',
    localWallpaperSrc: 'assets/wallpapers/elem-hydrogen-4k.webp',
    fallbackLocalSrc: 'assets/wallpapers/elem-hydrogen-4k.webp',
    blessings: [
      '银汉迢迢，星河长明。愿所有真诚的奔赴都有回响，今夜好梦。',
      '七夕快乐！抬头看看夏夜星空，愿爱与温柔永远落在你身旁。'
    ],
    dark: makePalette({
      mode: 'dark', bg: '#12141E', card: '#1B1E2C', side: '#0D0F17', fg: '#ECEAF4',
      pri: '#B496EC', priFg: '#130E20', code: '#D1BDF5', link: '#86C2E8',
      ok: '#78C29C', warn: '#E5BC74', err: '#E67D8C', syn: DARK_SYN_WARM
    }),
    light: makePalette({
      mode: 'light', bg: '#F2F0F7', card: '#F9F8FC', side: '#E6E2EE', fg: '#23202E',
      pri: '#5E3FA0', priFg: '#F9F8FC', code: '#4D3286', link: '#2A5C88',
      ok: '#276A4A', warn: '#8C5A14', err: '#A63648', syn: LIGHT_SYN_WARM
    })
  },
  {
    id: 'mid-autumn',
    name: '中秋月圆',
    shortSeal: '中秋',
    dateLabel: '农历八月十五',
    calendar: 'lunar',
    match: ({ lunarMonth, lunarDay }) => lunarMonth === 8 && lunarDay === 15,
    clawdCrew: 'wizards',
    wallpaperQuery: 'full moon night autumn lantern aesthetic',
    localWallpaperSrc: 'assets/wallpapers/elem-carbon-4k.webp',
    fallbackLocalSrc: 'assets/wallpapers/elem-carbon-4k.webp',
    blessings: [
      '但愿人长久，千里共婵娟。抬头看看今晚的月亮，祝你中秋团圆，事事圆满。',
      '桂子飘香，明月映纸。中秋快乐，记得吃块月饼，和想念的人问声好。'
    ],
    dark: makePalette({
      mode: 'dark', bg: '#14161D', card: '#1D202A', side: '#0F1117', fg: '#F0ECE4',
      pri: '#E8BE6E', priFg: '#1A1408', code: '#F4D496', link: '#9BB6D8',
      ok: '#7AC296', warn: '#E8BE6E', err: '#E37A76', syn: DARK_SYN_WARM
    }),
    light: makePalette({
      mode: 'light', bg: '#F5F1E8', card: '#FBF8F1', side: '#EAE3D5', fg: '#262420',
      pri: '#8C5B12', priFg: '#FBF8F1', code: '#734A0C', link: '#2F557D',
      ok: '#276A48', warn: '#8C5B12', err: '#A63632', syn: LIGHT_SYN_WARM
    })
  },
  {
    id: 'national-day',
    name: '国庆佳节',
    shortSeal: '国庆',
    dateLabel: '10 月 1 日 - 7 日',
    calendar: 'solar',
    match: ({ mm, dd }) => mm === 10 && dd >= 1 && dd <= 7,
    clawdCrew: 'court',
    wallpaperQuery: 'autumn golden maple mountain landscape',
    localWallpaperSrc: 'assets/wallpapers/elem-neon-4k.webp',
    fallbackLocalSrc: 'assets/wallpapers/elem-neon-4k.webp',
    blessings: [
      '山河锦绣，秋光正好。祝你国庆假期愉快，逛吃自在，满电归来！',
      '十月金秋，长假开启。祝祖国繁荣昌盛，也祝你旅途平安、天天开心。'
    ],
    dark: makePalette({
      mode: 'dark', bg: '#1B1413', card: '#261C1A', side: '#140F0E', fg: '#F4EDE4',
      pri: '#E67658', priFg: '#1A0E0A', code: '#F3BA7C', link: '#E8B668',
      ok: '#7AC294', warn: '#E8B668', err: '#E87670', syn: DARK_SYN_WARM
    }),
    light: makePalette({
      mode: 'light', bg: '#F7EFE6', card: '#FCF7F1', side: '#EFE4D7', fg: '#2A221E',
      pri: '#A63622', priFg: '#FCF7F1', code: '#8B2C1B', link: '#8E5812',
      ok: '#276A48', warn: '#8E5812', err: '#A63622', syn: LIGHT_SYN_WARM
    })
  },
  {
    id: 'programmer-day',
    name: '1024 程序员节',
    shortSeal: '1024',
    dateLabel: '10 月 24 日',
    calendar: 'solar',
    match: ({ mm, dd }) => mm === 10 && dd === 24,
    clawdCrew: 'space',
    wallpaperQuery: 'minimalist dark coding desk workspace aesthetic',
    localWallpaperSrc: 'assets/wallpapers/atelier-sketch-4k.webp',
    fallbackLocalSrc: 'assets/wallpapers/atelier-sketch-4k.webp',
    blessings: [
      '1024 节日快乐！愿你发版零回滚，接口全 200，需求不反复，早点下班。',
      '致敬用代码构筑世界的你：愿逻辑清晰如诗，咖啡永远温热，发量永远坚挺。'
    ],
    dark: makePalette({
      mode: 'dark', bg: '#12171B', card: '#1B2228', side: '#0D1114', fg: '#E8EEF2',
      pri: '#6AC4D8', priFg: '#08161A', code: '#9CE0EE', link: '#E0B46C',
      ok: '#6EC498', warn: '#E0B46C', err: '#E67A78', syn: DARK_SYN_WARM
    }),
    light: makePalette({
      mode: 'light', bg: '#F0F3F5', card: '#F7FAFB', side: '#E2E8EC', fg: '#1E252B',
      pri: '#1E6478', priFg: '#F7FAFB', code: '#165061', link: '#8C5A14',
      ok: '#266A4A', warn: '#8C5A14', err: '#A63632', syn: LIGHT_SYN_WARM
    })
  },
  {
    id: 'christmas',
    name: '圣诞暖冬',
    shortSeal: '圣诞',
    dateLabel: '12 月 24 日 - 25 日',
    calendar: 'solar',
    match: ({ mm, dd }) => mm === 12 && (dd === 24 || dd === 25),
    clawdCrew: 'sleepover',
    wallpaperQuery: 'cozy christmas winter snow cabin fireplace',
    localWallpaperSrc: 'assets/wallpapers/atelier-sketch-4k.webp',
    fallbackLocalSrc: 'assets/wallpapers/atelier-sketch-4k.webp',
    blessings: [
      '窗外落雪，炉火温热。祝你平安夜与圣诞节快乐，心怀暖意，好梦长留。',
      'Merry Christmas! 愿圣诞袜里装满惊喜，这一年的努力都收获温柔回馈。'
    ],
    dark: makePalette({
      mode: 'dark', bg: '#141A16', card: '#1D2520', side: '#0F1411', fg: '#F1ECE4',
      pri: '#E3725E', priFg: '#1B0E0C', code: '#E8C078', link: '#7EC298',
      ok: '#7EC298', warn: '#E8C078', err: '#E3725E', syn: DARK_SYN_WARM
    }),
    light: makePalette({
      mode: 'light', bg: '#F4F1E9', card: '#FAF8F2', side: '#E7E2D6', fg: '#232822',
      pri: '#A33428', priFg: '#FAF8F2', code: '#8A2A20', link: '#276847',
      ok: '#276847', warn: '#8C5A14', err: '#A33428', syn: LIGHT_SYN_WARM
    })
  }
];

function partsInZone(date, timeZone) {
  const opts = { year: 'numeric', month: '2-digit', day: '2-digit', ...(timeZone ? { timeZone } : {}) };
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', opts).formatToParts(date).map(x => [x.type, x.value]));
  const yyyy = Number(p.year), mm = Number(p.month), dd = Number(p.day);
  const ymd = `${p.year}-${p.month}-${p.day}`;
  const mmdd = `${p.month}-${p.day}`;

  let lunarMonth = 0, lunarDay = 0, isSpringEve = false;
  try {
    const lFmt = new Intl.DateTimeFormat('en-US-u-ca-chinese', { timeZone: timeZone || 'Asia/Shanghai', month: 'numeric', day: 'numeric' });
    const lp = Object.fromEntries(lFmt.formatToParts(date).map(x => [x.type, x.value]));
    lunarMonth = parseInt(lp.month, 10) || 0;
    lunarDay = parseInt(lp.day, 10) || 0;
    const tomorrow = new Date(date.getTime() + 86400000);
    const tp = Object.fromEntries(lFmt.formatToParts(tomorrow).map(x => [x.type, x.value]));
    isSpringEve = parseInt(tp.month, 10) === 1 && parseInt(tp.day, 10) === 1;
  } catch {}

  return { yyyy, mm, dd, ymd, mmdd, lunarMonth, lunarDay, isSpringEve };
}

/**
 * Detects today's active festival (checking Asia/Shanghai first for Chinese & lunar accuracy, then local system date),
 * plus any user-defined custom anniversary in `prefs.customFestivals`.
 */
export function detectTodayFestival(prefs = {}, now = new Date()) {
  const sh = partsInZone(now, 'Asia/Shanghai');
  const loc = partsInZone(now, undefined);
  const customMap = prefs?.festivalBlessings && typeof prefs.festivalBlessings === 'object' ? prefs.festivalBlessings : {};
  const customList = Array.isArray(prefs?.customFestivals) ? prefs.customFestivals : [];

  // 1. Check user-defined custom anniversaries first
  for (const cf of customList) {
    if (!cf?.mmdd || !cf?.name) continue;
    if (cf.mmdd === sh.mmdd || cf.mmdd === loc.mmdd) {
      const base = FESTIVALS[0];
      return {
        id: 'custom-' + String(cf.id || cf.mmdd).replace(/[^a-z0-9_-]/gi, ''),
        name: String(cf.name).slice(0, 20),
        shortSeal: String(cf.shortSeal || cf.name).slice(0, 2),
        dateLabel: cf.mmdd,
        calendar: 'custom',
        isCustom: true,
        todayKey: sh.ymd,
        clawdCrew: 'court',
        wallpaperQuery: 'warm celebration lantern aesthetic',
        localWallpaperSrc: base.localWallpaperSrc,
        fallbackLocalSrc: base.fallbackLocalSrc,
        blessings: [String(cf.blessing || '愿今天格外温柔顺遂。').slice(0, 140)],
        dark: base.dark,
        light: base.light
      };
    }
  }

  // 2. Match built-in 14 festivals (Asia/Shanghai date first, fallback local date)
  for (const ctx of [sh, loc]) {
    for (const f of FESTIVALS) {
      if (f.match(ctx)) {
        const userLines = Array.isArray(customMap[f.id]) ? customMap[f.id].filter(Boolean) : [];
        return {
          ...f,
          todayKey: ctx.ymd,
          blessings: [...userLines, ...f.blessings]
        };
      }
    }
  }
  return null;
}

export function getFestivalById(id, prefs = {}) {
  const customMap = prefs?.festivalBlessings && typeof prefs.festivalBlessings === 'object' ? prefs.festivalBlessings : {};
  const found = FESTIVALS.find(f => f.id === id);
  if (found) {
    const userLines = Array.isArray(customMap[found.id]) ? customMap[found.id].filter(Boolean) : [];
    return { ...found, blessings: [...userLines, ...found.blessings] };
  }
  const customList = Array.isArray(prefs?.customFestivals) ? prefs.customFestivals : [];
  const cf = customList.find(c => ('custom-' + String(c.id || c.mmdd).replace(/[^a-z0-9_-]/gi, '')) === id);
  if (cf) {
    const base = FESTIVALS[0];
    return {
      id,
      name: String(cf.name).slice(0, 20),
      shortSeal: String(cf.shortSeal || cf.name).slice(0, 2),
      dateLabel: cf.mmdd,
      calendar: 'custom',
      isCustom: true,
      clawdCrew: 'court',
      wallpaperQuery: 'warm celebration lantern aesthetic',
      localWallpaperSrc: base.localWallpaperSrc,
      fallbackLocalSrc: base.fallbackLocalSrc,
      blessings: [String(cf.blessing || '愿今天格外温柔顺遂。').slice(0, 140)],
      dark: base.dark,
      light: base.light
    };
  }
  return null;
}

export function listAllFestivals(prefs = {}) {
  const customMap = prefs?.festivalBlessings && typeof prefs.festivalBlessings === 'object' ? prefs.festivalBlessings : {};
  const customList = Array.isArray(prefs?.customFestivals) ? prefs.customFestivals : [];
  const builtIn = FESTIVALS.map(f => {
    const userLines = Array.isArray(customMap[f.id]) ? customMap[f.id].filter(Boolean) : [];
    return {
      id: f.id,
      name: f.name,
      shortSeal: f.shortSeal,
      dateLabel: f.dateLabel,
      clawdCrew: f.clawdCrew,
      accentDark: f.dark.seeds.primary,
      accentLight: f.light.seeds.primary,
      blessings: [...userLines, ...f.blessings],
      customCount: userLines.length
    };
  });
  const extras = customList.filter(c => c?.name && c?.mmdd).map(c => ({
    id: 'custom-' + String(c.id || c.mmdd).replace(/[^a-z0-9_-]/gi, ''),
    name: String(c.name).slice(0, 20),
    shortSeal: String(c.shortSeal || c.name).slice(0, 2),
    dateLabel: c.mmdd,
    clawdCrew: 'court',
    accentDark: FESTIVALS[0].dark.seeds.primary,
    accentLight: FESTIVALS[0].light.seeds.primary,
    blessings: [String(c.blessing || '愿今天格外温柔顺遂。').slice(0, 140)],
    customCount: 1,
    isCustom: true
  }));
  return [...extras, ...builtIn];
}

export function buildFestivalThemeJson(festival, mode, wallpaperSrc, chatColRel) {
  const isLight = mode === 'light';
  const pal = isLight ? festival.light : festival.dark;
  const id = isLight ? 'diy-studio-light' : 'diy-studio';
  return {
    id,
    label: 'DIY 主题工坊',
    mode: isLight ? 'light' : 'dark',
    seeds: { ...pal.seeds },
    syntax: { ...pal.syntax },
    wallpapers: {
      home: { src: wallpaperSrc, rendering: 'auto', opacity: isLight ? 0.92 : 0.96 },
      chat: { src: wallpaperSrc, rendering: 'auto', opacity: isLight ? 0.22 : 0.28 },
      chatColumn: { src: chatColRel, rendering: 'auto', opacity: 0.92 }
    }
  };
}
