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
  return `<g class="${cls}-wrap" transform="translate(${x} ${y}) scale(${scale})">
    <style>${animStyle(cls, motionMode)}</style>
    <g class="${cls}-bob" style="transform-box: fill-box; transform-origin: center;">
      <ellipse cx="28" cy="57" rx="18" ry="4" fill="${accent}" fill-opacity="0.22"/>
      <g class="${cls}-f1" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path d="M13 38 C10 23 16 12 28 12 C40 12 45 22 43 37 C42 46 37 51 28 51 C19 51 14 46 13 38 Z" fill="${accent}" stroke="${ink}" stroke-width="2.2"/>
        <path d="M19 50 L18 56 M36 50 L37 56 M12 31 L5 27 M43 31 L50 28" stroke="${ink}" stroke-width="2.2"/>
        <path d="M28 4 L28 9 M40 7 L37 11 M16 8 L19 12" stroke="${ink}" stroke-width="1.6" stroke-opacity="0.82"/>
      </g>
      <g class="${cls}-f2" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path d="M13.6 37.3 C10.4 22.6 16.5 12.5 28.3 11.6 C40.4 11.8 44.6 22.5 42.5 37.6 C41.6 46.5 36.7 50.6 27.8 51.3 C18.7 50.8 14.4 45.5 13.6 37.3 Z" fill="${accent}" stroke="${ink}" stroke-width="2.2"/>
        <path d="M19 50 L17.4 55.6 M36 50 L37.8 55.6 M12 30.5 L4.5 25.4 M43 30.5 L50.5 26.2" stroke="${ink}" stroke-width="2.2"/>
        <path d="M28.4 3.4 L28 8.6 M41 6.4 L37.4 10.6 M15.4 7.4 L18.4 11.6" stroke="${ink}" stroke-width="1.6" stroke-opacity="0.86"/>
      </g>
      <g class="${cls}-blink" fill="${dark}">
        <circle cx="22.5" cy="29" r="2.4"/>
        <circle cx="33.5" cy="29" r="2.4"/>
      </g>
      <path d="M25 36 Q28 38.6 31 36" fill="none" stroke="${dark}" stroke-width="1.8" stroke-linecap="round"/>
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
