/* ---------- Original pixel astronaut "小奇点" as an animated SVG group ---------- */
const ASTRO_SPRITE = [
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

export function buildAstroSvgGroup({ x, y, px = 3, visor = '#2FD4F0', accent = '#B48CFF', cls = 'astro' }) {
  const colors = { O: '#1B2235', W: '#EEF2FA', B: '#6B7894', V: visor, H: '#FFFFFF', A: accent };
  const body = [];
  const eyes = [];
  ASTRO_SPRITE.forEach((row, r) => {
    [...row].forEach((ch, c) => {
      if (ch === '.') return;
      if (ch === 'E') {
        eyes.push(`<rect x="${c * px}" y="${r * px}" width="${px}" height="${px}" fill="#0B1020"/>`);
        body.push(`<rect x="${c * px}" y="${r * px}" width="${px}" height="${px}" fill="${colors.V}"/>`);
        return;
      }
      body.push(`<rect x="${c * px}" y="${r * px}" width="${px}" height="${px}" fill="${colors[ch]}"/>`);
    });
  });
  const fy = ASTRO_SPRITE.length * px;
  const ex = 5 * px;
  const ey = 5 * px + px / 2;
  return `<g class="${cls}-float" transform="translate(${x} ${y})">
    <style>
      .${cls}-bob { animation: ${cls}-bob 3.2s ease-in-out infinite; }
      .${cls}-eyes { animation: ${cls}-blink 4.6s steps(1) infinite; transform-origin: ${ex}px ${ey}px; }
      .${cls}-flame { animation: ${cls}-flame 0.26s steps(2) infinite; }
      @keyframes ${cls}-bob { 0%,100% { transform: translateY(0) rotate(-3deg); } 50% { transform: translateY(-${px * 3}px) rotate(3deg); } }
      @keyframes ${cls}-blink { 0%,94%,100% { transform: scaleY(1); } 96% { transform: scaleY(0.15); } }
      @keyframes ${cls}-flame { 0% { opacity: 1; } 50% { opacity: 0.35; } }
      @media (prefers-reduced-motion: reduce) { .${cls}-bob, .${cls}-eyes, .${cls}-flame { animation: none; } }
    </style>
    <g class="${cls}-bob" style="transform-box: fill-box; transform-origin: center;">
      <ellipse cx="${6 * px}" cy="${fy + px * 4}" rx="${px * 4}" ry="${px * 0.8}" fill="${visor}" fill-opacity="0.22"/>
      ${body.join('')}
      <g class="${cls}-eyes">${eyes.join('')}</g>
      <g class="${cls}-flame">
        <rect x="${4 * px}" y="${fy}" width="${px}" height="${px}" fill="#FDE68A"/>
        <rect x="${7 * px}" y="${fy}" width="${px}" height="${px}" fill="#FDE68A"/>
        <rect x="${4 * px}" y="${fy + px}" width="${px}" height="${px}" fill="#FB923C"/>
        <rect x="${7 * px}" y="${fy + px}" width="${px}" height="${px}" fill="#FB923C"/>
      </g>
    </g>
  </g>`;
}
