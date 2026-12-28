/* Shared hand-drawn & custom mascot SVG renderer for Antigravity main-window wallpapers */

export const ASTRO_SPRITE = [
  '....OOOO....',
  '...OWWWWO...',
  '..OWWWWWWO..',
  '.BOWVVVVWOB.',
  '.BOVHVVVVOB.',
  '.BOVEVVEVOB.',
  '.BOWVVVVWOB.',
  '..OWWWWWWO..',
  '...OOWWOO...',
  '..OWWWWWWO..',
  '.OWOWAAWOWO.',
  '.OWOWWWWOWO.',
  '..O.OWWO.O..',
  '...OWOOWO...',
  '...OO..OO...'
];

export const DEFAULT_PIXEL_A = [
  '............',
  '....OOOO....',
  '...OAAAAO...',
  '..OAAAAAAO..',
  '..OAEAAEA0..'.replace('0', 'O'),
  '..OAAAAAAO..',
  '..OAAWWAAO..',
  '...OAAAAO...',
  '....OOOO....',
  '...O....O...',
  '............',
  '............'
];

export const DEFAULT_PIXEL_B = [
  '....OOOO....',
  '...OAAAAO...',
  '..OAAAAAAO..',
  '..OAEAAEAO..',
  '..OAAAAAAO..',
  '..OAAWWAAO..',
  '...OAAAAO...',
  '....OOOO....',
  '..O......O..',
  '............',
  '............',
  '............'
];

function animStyle(cls, mode) {
  if (mode === 'still') {
    return `.${cls}-f1 { opacity:1; } .${cls}-f2 { opacity:0; } .${cls}-bob { animation:none; }`;
  }
  const period = mode === 'boil' ? '0.65s' : '1.4s';
  return `
    .${cls}-f1 { animation: ${cls}-a ${period} steps(1, end) infinite; }
    .${cls}-f2 { animation: ${cls}-b ${period} steps(1, end) infinite; }
    .${cls}-blink { animation: ${cls}-eye 4.8s steps(1, end) infinite; }
    .${cls}-bob { animation: ${cls}-hop 2.6s steps(4, end) infinite; }
    @keyframes ${cls}-a { 0%,49% { opacity:1; } 50%,100% { opacity:0; } }
    @keyframes ${cls}-b { 0%,49% { opacity:0; } 50%,100% { opacity:1; } }
    @keyframes ${cls}-eye { 0%,92%,100% { opacity:1; } 93%,98% { opacity:0.12; } }
    @keyframes ${cls}-hop { 0%,100% { transform: translateY(0px) rotate(-1.5deg); } 50% { transform: translateY(-5px) rotate(1.5deg); } }
    @media (prefers-reduced-motion: reduce) {
      .${cls}-f1 { animation:none; opacity:1; }
      .${cls}-f2 { animation:none; opacity:0; }
      .${cls}-blink, .${cls}-bob { animation:none; }
    }`;
}

export function buildAstroSvgGroup({ x, y, px = 3, visor = '#DE7356', accent = '#E5B567', cls = 'astro', motionMode = 'action' }) {
  const colors = { O: '#1B1917', W: '#F2ECE2', B: '#7D746A', V: visor, H: '#FFFFFF', A: accent };
  const body = [];
  const eyes = [];
  ASTRO_SPRITE.forEach((row, r) => {
    [...row].forEach((ch, c) => {
      if (ch === '.') return;
      if (ch === 'E') {
        eyes.push(`<rect x="${c * px}" y="${r * px}" width="${px}" height="${px}" fill="#141210"/>`);
        body.push(`<rect x="${c * px}" y="${r * px}" width="${px}" height="${px}" fill="${colors.V}"/>`);
        return;
      }
      body.push(`<rect x="${c * px}" y="${r * px}" width="${px}" height="${px}" fill="${colors[ch]}"/>`);
    });
  });
  const fy = ASTRO_SPRITE.length * px;
  return `<g class="${cls}-wrap" transform="translate(${x} ${y})">
    <style>${animStyle(cls, motionMode)}</style>
    <g class="${cls}-bob" style="transform-box: fill-box; transform-origin: center;">
      <ellipse cx="${6 * px}" cy="${fy + px * 3.5}" rx="${px * 4}" ry="${px * 0.8}" fill="${visor}" fill-opacity="0.22"/>
      ${body.join('')}
      <g class="${cls}-blink">${eyes.join('')}</g>
      <g class="${cls}-f1">
        <rect x="${4 * px}" y="${fy}" width="${px}" height="${px}" fill="#FDE68A"/>
        <rect x="${7 * px}" y="${fy}" width="${px}" height="${px}" fill="#FDE68A"/>
      </g>
      <g class="${cls}-f2">
        <rect x="${4 * px}" y="${fy}" width="${px}" height="${px}" fill="#FDE68A"/>
        <rect x="${7 * px}" y="${fy}" width="${px}" height="${px}" fill="#FDE68A"/>
        <rect x="${4 * px}" y="${fy + px}" width="${px}" height="${px}" fill="#DE7356"/>
        <rect x="${7 * px}" y="${fy + px}" width="${px}" height="${px}" fill="#DE7356"/>
      </g>
    </g>
  </g>`;
}

function buildDoodleSvg({ x, y, scale = 1, accent, ink, dark, cls, motionMode }) {
  // Sharp-eared Hand-Inked Desk Fox (2-frame stepped ear twitch & tail swish + periodic blink)
  return `<g class="${cls}-wrap" transform="translate(${x} ${y}) scale(${(scale * 0.85).toFixed(2)})">
    <style>${animStyle(cls, motionMode)}</style>
    <g>
      <!-- Hand-drawn horizon perch under fox -->
      <path d="M2 74 Q36 72.6 74 74.2" fill="none" stroke="${ink}" stroke-opacity="0.32" stroke-width="1.3" stroke-linecap="round"/>
      <ellipse cx="38" cy="74.2" rx="15" ry="2.2" fill="${accent}" fill-opacity="0.22"/>
      <!-- Frame 1: Poised Desk Fox -->
      <g class="${cls}-f1" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path d="M31 63 C16 67 6 58 7 45 C8 36 15 33 20 38 C23 43 20 53 31 58 Z" fill="${dark}"/>
        <path d="M9 43 C9.5 36.5 15.8 33.6 20 38.6 Q16.5 42.8 12.4 44.8 Z" fill="${accent}" fill-opacity="0.88"/>
        <path d="M31 63 C16 67 6 58 7 45 C8 36 15 33 20 38 C23 43 20 53 31 58" stroke="${ink}" stroke-width="1.85"/>
        <path d="M34 65 Q33 70 32 73.5 L29 73.8 M44 65 Q45 70 46 73.5 L49 73.7" stroke="${ink}" stroke-width="1.85"/>
        <path d="M31 48 L28.5 64.5 Q39 67 49 64.5 L46.5 48 Z" fill="${dark}" stroke="${ink}" stroke-width="1.85"/>
        <path d="M30 52 Q24 56 22.5 61 M47 52 Q52.5 56 54 61" stroke="${ink}" stroke-width="1.75"/>
        <path d="M30 48.5 Q39 51.8 48.2 48.5 L47 53 Q39 55.6 30.8 52.8 L22.5 57.2 L25.6 51.2 Z" fill="${accent}" fill-opacity="0.88"/>
        <path d="M29.2 47.4 Q38.5 50.6 47.2 47.4 L46.2 51.8 Q38.4 54.4 30 51.6 L21.4 56 L24.8 50" stroke="${ink}" stroke-width="1.65"/>
        <path d="M27 34 L21.5 14 L35 28.5 Q39 27.6 43 28.5 L55 13.5 L51 33.8 L56.5 39.6 L52.5 42.6 L54.8 45 Q46.5 49.4 39.5 49.2 Q31 49.4 24 44.8 L26.4 42.2 L22 39.6 Z" fill="${dark}"/>
        <path d="M28.6 32 L24 19.2 L33.4 30.2 Z M44.8 30.2 L52.6 19.0 L49.8 32 Z" fill="${accent}" fill-opacity="0.68"/>
        <path d="M35.8 28.4 L21.5 14 L27 34 L22 39.6 L26.4 42.2 L24 44.8 Q31 49.4 39.5 49.2 Q46.5 49.4 54.8 45 L52.5 42.6 L56.5 39.6 L51 33.8 L55 13.5 L42.8 28.5 Q39.5 27.8 36.8 28.2" stroke="${ink}" stroke-width="1.9"/>
      </g>
      <!-- Frame 2: Ear twitch + Tail swish -->
      <g class="${cls}-f2" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path d="M31 62.6 C15.8 66 5.6 54.8 7.2 41.8 C8.4 32.8 15.6 29.8 20.6 35.2 C23.4 40.5 20.2 51.6 31.2 57.4 Z" fill="${dark}"/>
        <path d="M9.4 39.8 C10.0 33.4 16.4 30.6 20.4 35.8 Q16.8 40.0 12.8 41.8 Z" fill="${accent}" fill-opacity="0.88"/>
        <path d="M31 62.6 C15.8 66 5.6 54.8 7.2 41.8 C8.4 32.8 15.6 29.8 20.6 35.2 C23.4 40.5 20.2 51.6 31.2 57.4" stroke="${ink}" stroke-width="1.85"/>
        <path d="M34 64.5 Q33 69.8 32.2 73.5 L29.2 73.8 M44 64.5 Q45 69.8 46.2 73.5 L49.2 73.7" stroke="${ink}" stroke-width="1.85"/>
        <path d="M31.2 47.4 L28.8 64.0 Q39.2 66.6 48.8 64.0 L46.4 47.4 Z" fill="${dark}" stroke="${ink}" stroke-width="1.85"/>
        <path d="M30.2 51.4 Q24.2 55.2 22.8 60.2 M47.2 51.4 Q52.8 55.2 54.2 60.2" stroke="${ink}" stroke-width="1.75"/>
        <path d="M30.4 48.0 Q39.2 51.2 48.4 48.0 L47.2 52.4 Q39.2 55.0 31.0 52.2 L22.0 56.2 L25.6 50.6 Z" fill="${accent}" fill-opacity="0.88"/>
        <path d="M29.4 46.8 Q38.6 50.0 47.4 46.8 L46.4 51.2 Q38.6 53.8 30.2 51.0 L21.0 55.0 L24.8 49.4" stroke="${ink}" stroke-width="1.65"/>
        <path d="M27.2 33.4 L18.4 15.6 L35.2 27.8 Q39.2 27.0 43.2 27.8 L55.2 12.8 L51.2 33.2 L56.8 39.0 L52.8 42.0 L55.0 44.4 Q46.6 48.8 39.6 48.6 Q31.2 48.8 24.2 44.2 L26.6 41.6 L22.2 39.0 Z" fill="${dark}"/>
        <path d="M28.6 31.4 L21.6 20.4 L33.6 29.6 Z M45.0 29.6 L52.8 18.4 L50.0 31.4 Z" fill="${accent}" fill-opacity="0.68"/>
        <path d="M36.0 27.8 L18.4 15.6 L27.2 33.4 L22.2 39.0 L26.6 41.6 L24.2 44.2 Q31.2 48.8 39.6 48.6 Q46.6 48.8 55.0 44.4 L52.8 42.0 L56.8 39.0 L51.2 33.2 L55.2 12.8 L43.0 27.8 Q39.6 27.2 37.0 27.6" stroke="${ink}" stroke-width="1.9"/>
      </g>
      <!-- Eyes + triangular nose + smile -->
      <g class="${cls}-blink" fill="${ink}">
        <ellipse cx="33.8" cy="37.6" rx="1.65" ry="1.9"/>
        <ellipse cx="45.6" cy="37.2" rx="1.65" ry="1.9"/>
      </g>
      <path d="M38.4 41.2 L41.8 41.1 L40.1 43.2 Z" fill="${ink}"/>
      <path d="M37.4 44.6 Q40.1 46.6 42.8 44.4" fill="none" stroke="${ink}" stroke-width="1.45" stroke-linecap="round"/>
    </g>
  </g>`;
}

function buildCatSvg({ x, y, scale = 1, accent, ink, dark, cls, motionMode }) {
  return `<g class="${cls}-wrap" transform="translate(${x} ${y}) scale(${scale})">
    <style>${animStyle(cls, motionMode)}</style>
    <g class="${cls}-bob" style="transform-box: fill-box; transform-origin: center;">
      <ellipse cx="30" cy="54" rx="22" ry="4.5" fill="${accent}" fill-opacity="0.2"/>
      <g class="${cls}-f1" fill="none" stroke="${ink}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M13 44 C11 32 16 24 26 24 C38 24 46 31 46 43 C46 50 39 53 29 53 C19 53 14 50 13 44 Z" fill="${ink}" fill-opacity="0.92"/>
        <path d="M15 27 L12 15 L22 22 M33 22 L41 15 L40 27" fill="${accent}"/>
        <path d="M46 44 Q56 41 54 31" stroke="${accent}" stroke-width="2.4"/>
      </g>
      <g class="${cls}-f2" fill="none" stroke="${ink}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M13.5 43.5 C11.5 31.6 16.4 24.4 26.2 23.6 C38.4 23.8 45.6 31.4 45.8 43.4 C45.6 50.4 38.8 52.7 28.8 53.2 C18.8 52.8 14.3 49.6 13.5 43.5 Z" fill="${ink}" fill-opacity="0.92"/>
        <path d="M15 27 L11 14 L22 22 M33 22 L42 14 L40 27" fill="${accent}"/>
        <path d="M46 44 Q58 37 52 27" stroke="${accent}" stroke-width="2.4"/>
      </g>
      <g class="${cls}-blink" stroke="${dark}" stroke-width="2" fill="none" stroke-linecap="round">
        <path d="M20 34 Q22.5 32 25 34"/>
        <path d="M31 34 Q33.5 32 36 34"/>
      </g>
      <circle cx="28" cy="38" r="1.5" fill="${accent}"/>
    </g>
  </g>`;
}

function buildGhostSvg({ x, y, scale = 1, accent, ink, dark, cls, motionMode }) {
  return `<g class="${cls}-wrap" transform="translate(${x} ${y}) scale(${scale})">
    <style>${animStyle(cls, motionMode)}</style>
    <g class="${cls}-bob" style="transform-box: fill-box; transform-origin: center;">
      <ellipse cx="26" cy="56" rx="16" ry="3.5" fill="${accent}" fill-opacity="0.22"/>
      <g class="${cls}-f1">
        <path d="M12 46 L12 24 C12 13 18 8 26 8 C34 8 40 13 40 24 L40 46 L35 42 L30 47 L26 42 L22 47 L17 42 Z" fill="${ink}" stroke="${accent}" stroke-width="2" stroke-linejoin="round"/>
      </g>
      <g class="${cls}-f2">
        <path d="M12.5 45.5 L12.2 23.5 C12.4 12.6 18.4 8.4 26.2 7.8 C34.4 8.2 39.6 13.4 39.8 24.4 L39.5 45.5 L35 43 L30 46 L26 43 L22 46 L17 43 Z" fill="${ink}" stroke="${accent}" stroke-width="2" stroke-linejoin="round"/>
      </g>
      <g class="${cls}-blink" fill="${dark}">
        <circle cx="21" cy="25" r="2.3"/>
        <circle cx="31" cy="25" r="2.3"/>
      </g>
      <circle cx="26" cy="32" r="2.2" fill="${accent}" fill-opacity="0.8"/>
    </g>
  </g>`;
}

function buildCustomPixelSvg({ x, y, scale = 1, frameA, frameB, accent, accent2, ink, dark, cls, motionMode }) {
  const px = Math.max(2, Math.round(4 * scale));
  const map = { O: dark, A: accent, B: accent2, W: ink, E: '#11100E', G: '#6BBF8E', Y: '#E5B567', R: '#E57373' };
  const renderGrid = grid => {
    const rows = Array.isArray(grid) && grid.length ? grid : DEFAULT_PIXEL_A;
    const out = [];
    rows.forEach((row, r) => {
      [...String(row || '')].forEach((ch, c) => {
        const col = map[ch];
        if (col) out.push(`<rect x="${c * px}" y="${r * px}" width="${px}" height="${px}" fill="${col}"/>`);
      });
    });
    return out.join('');
  };
  return `<g class="${cls}-wrap" transform="translate(${x} ${y})">
    <style>${animStyle(cls, motionMode)}</style>
    <g class="${cls}-bob" style="transform-box: fill-box; transform-origin: center;">
      <g class="${cls}-f1">${renderGrid(frameA)}</g>
      <g class="${cls}-f2">${renderGrid(frameB && frameB.length ? frameB : frameA)}</g>
    </g>
  </g>`;
}

function buildCustomImageSvg({ x, y, scale = 1, dataUrl, cls, motionMode }) {
  const size = Math.round(56 * scale);
  return `<g class="${cls}-wrap" transform="translate(${x} ${y})">
    <style>${animStyle(cls, motionMode)}</style>
    <g class="${cls}-bob" style="transform-box: fill-box; transform-origin: center;">
      <image href="${dataUrl}" x="0" y="0" width="${size}" height="${size}" preserveAspectRatio="xMidYMid meet"/>
    </g>
  </g>`;
}

export function buildMascotSvgGroup({ mascot = {}, x = 32, y = 785, accent = '#DE7356', accent2 = '#E5B567', ink = '#EFE9DF', dark = '#1B1917', cls = 'mascot' }) {
  if (mascot.showInMainWindow === false) return '';
  const scale = Math.max(0.65, Math.min(1.6, Number(mascot.scale) || 1));
  const motionMode = mascot.motionMode || 'action';
  const preset = mascot.preset || 'doodle';

  if (preset === 'custom' && typeof mascot.customImageDataUrl === 'string' && mascot.customImageDataUrl.startsWith('data:image/')) {
    return buildCustomImageSvg({ x, y, scale, dataUrl: mascot.customImageDataUrl, cls, motionMode });
  }
  if (preset === 'pixel') {
    return buildCustomPixelSvg({ x, y, scale, frameA: mascot.pixelFrameA, frameB: mascot.pixelFrameB, accent, accent2, ink, dark, cls, motionMode });
  }
  if (preset === 'astronaut') {
    return buildAstroSvgGroup({ x, y, px: Math.max(2, Math.round(3 * scale)), visor: accent, accent: accent2, cls, motionMode });
  }
  if (preset === 'cat') {
    return buildCatSvg({ x, y, scale, accent, ink, dark, cls, motionMode });
  }
  if (preset === 'ghost') {
    return buildGhostSvg({ x, y, scale, accent, ink, dark, cls, motionMode });
  }
  return buildDoodleSvg({ x, y, scale, accent, ink, dark, cls, motionMode });
}
