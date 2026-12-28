import {
  copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync
} from 'node:fs';
import { execFile } from 'node:child_process';
import { homedir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SidecarApp, Response } from 'sidecar_sdk';
import { buildAstroSvgGroup } from './astro.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const PLUGIN_ROOT = resolve(HERE, '../..');
const THEMES_DIR = join(PLUGIN_ROOT, 'themes');
const ASSETS_DIR = join(PLUGIN_ROOT, 'assets');
const WALLPAPERS_DIR = join(ASSETS_DIR, 'wallpapers');
const THUMBS_DIR = join(WALLPAPERS_DIR, 'thumbs');
const GALLERY_MANIFEST = join(ASSETS_DIR, 'wallpapers.json');
const RUNTIME_DIR = join(PLUGIN_ROOT, '.runtime');
const PREFS_FILE = join(RUNTIME_DIR, 'prefs.json');
mkdirSync(RUNTIME_DIR, { recursive: true });

mkdirSync(THEMES_DIR, { recursive: true });
mkdirSync(WALLPAPERS_DIR, { recursive: true });
mkdirSync(THUMBS_DIR, { recursive: true });

const MAX_SVG_BYTES = 512 * 1024;
const MAX_RASTER_BYTES = 4 * 1024 * 1024;
const RESERVED_LABELS = new Set([
  'default', 'catppuccin', 'everforest', 'gruvbox material',
  'default light', 'legacy light', 'one light', 'solarized light',
  'default dark', 'legacy dark', 'dracula', 'monokai', 'nord',
  'one dark pro', 'solarized dark', 'tokyo night', 'vesper'
]);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg'
};
const NO_STORE = { 'Cache-Control': 'no-store' };

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), { status, contentType: MIME['.json'], headers: NO_STORE });
}

function staticFile(rel) {
  return () => {
    try {
      const full = join(HERE, rel);
      return new Response(readFileSync(full), { contentType: MIME[extname(full)] || 'application/octet-stream', headers: NO_STORE });
    } catch {
      return new Response('Not found', { status: 404, headers: NO_STORE });
    }
  };
}

function writeAtomic(targetPath, content) {
  const tmp = `${targetPath}.${process.pid}.${Date.now()}.tmp`;
  writeFileSync(tmp, content);
  try {
    renameSync(tmp, targetPath);
  } catch {
    writeFileSync(targetPath, content);
    try { unlinkSync(tmp); } catch {}
  }
}

function sanitizeId(raw) {
  const id = String(raw ?? '').trim().toLowerCase().replace(/[^a-z0-9-_]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
  return /^[a-z0-9][a-z0-9-_]{0,47}$/.test(id) ? id : '';
}

function isHex6(v) {
  return typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v.trim());
}

function isHex6or8(v) {
  return typeof v === 'string' && /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(v.trim());
}

function stripJsonComments(text) {
  let out = '';
  let inStr = false;
  let esc = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (inStr) {
      out += ch;
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') { inStr = true; out += ch; continue; }
    if (ch === '/' && next === '/') {
      while (i < text.length && text[i] !== '\n') i++;
      out += '\n';
      continue;
    }
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < text.length && !(text[i] === '*' && text[i + 1] === '/')) i++;
      i++;
      continue;
    }
    out += ch;
  }
  return out.replace(/,\s*([}\]])/g, '$1');
}

function readJsonFile(filePath) {
  return JSON.parse(stripJsonComments(readFileSync(filePath, 'utf8')));
}

function safeAssetPath(relSrc) {
  if (typeof relSrc !== 'string' || !relSrc || relSrc.includes('..') || relSrc.startsWith('/') || relSrc.startsWith('\\')) return null;
  const full = resolve(PLUGIN_ROOT, relSrc);
  return full.toLowerCase().startsWith(ASSETS_DIR.toLowerCase()) ? full : null;
}

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function assetToDataUrl(relSrc) {
  const full = safeAssetPath(relSrc);
  if (!full || !existsSync(full)) return '';
  try {
    const stat = statSync(full);
    if (!stat.isFile() || stat.size > MAX_RASTER_BYTES) return '';
    const mime = MIME[extname(full).toLowerCase()];
    if (!mime) return '';
    return `data:${mime};base64,${readFileSync(full).toString('base64')}`;
  } catch {
    return '';
  }
}

function findThemeFileById(targetId) {
  const files = readdirSync(THEMES_DIR).filter(f => f.endsWith('.json')).sort();
  for (const file of files) {
    try {
      const data = readJsonFile(join(THEMES_DIR, file));
      const id = data.id || file.replace(/\.json$/i, '');
      if (id === targetId || file.replace(/\.json$/i, '') === targetId) {
        return { file, fullPath: join(THEMES_DIR, file), data };
      }
    } catch {}
  }
  return null;
}

function detectHomeEffect(relSrc) {
  const full = safeAssetPath(relSrc);
  if (!full || !existsSync(full)) return 'none';
  if (extname(full).toLowerCase() !== '.svg') return 'none';
  try {
    const head = readFileSync(full, 'utf8').slice(0, 600);
    const m = head.match(/data-diy-effect="([a-z-]+)"/);
    if (m) return m[1];
    if (head.includes('ch-singularity-aura')) return 'singularity';
    if (relSrc.includes('gemini-chan/')) return 'gemini-chan';
    return 'custom-svg';
  } catch {
    return 'none';
  }
}

function detectChatMode(wallpapers) {
  if (!wallpapers?.chat?.src) return 'none';
  const src = wallpapers.chat.src;
  if (src.endsWith('.svg')) {
    if (src.includes('gemini-chan/') || src.includes('chat-cyber-') || src.includes('chat-neon-') || src.includes('chat-skyline-')) {
      return 'auto-orbital';
    }
    const full = safeAssetPath(src);
    if (full && existsSync(full)) {
      try {
        if (readFileSync(full, 'utf8').slice(0, 400).includes('data-diy-chat="auto-orbital"')) return 'auto-orbital';
      } catch {}
    }
  }
  return 'custom-image';
}

function listThemes() {
  const files = readdirSync(THEMES_DIR).filter(f => f.endsWith('.json')).sort();
  const themes = [];
  for (const file of files) {
    try {
      const data = readJsonFile(join(THEMES_DIR, file));
      const id = data.id || file.replace(/\.json$/i, '');
      const homeSrc = data.wallpapers?.home?.src || '';
      const baseWebp = `assets/home-${id}.webp`;
      themes.push({
        id,
        file,
        label: data.label || id,
        mode: String(data.mode || 'dark').toLowerCase() === 'light' ? 'light' : 'dark',
        seeds: data.seeds || {},
        syntax: data.syntax || {},
        wallpapers: data.wallpapers || {},
        meta: {
          homeEffect: detectHomeEffect(homeSrc),
          hasBaseWebp: existsSync(join(PLUGIN_ROOT, baseWebp)),
          chatMode: detectChatMode(data.wallpapers),
          isGemini: homeSrc.includes('gemini-chan/'),
          is4kRaster: Boolean(homeSrc && !homeSrc.endsWith('.svg'))
        }
      });
    } catch {}
  }
  return themes;
}

function readGalleryManifest() {
  if (!existsSync(GALLERY_MANIFEST)) return [];
  try {
    const raw = readJsonFile(GALLERY_MANIFEST);
    return Array.isArray(raw) ? raw : Array.isArray(raw?.wallpapers) ? raw.wallpapers : [];
  } catch {
    return [];
  }
}

function writeGalleryManifest(items) {
  writeAtomic(GALLERY_MANIFEST, JSON.stringify({ wallpapers: items }, null, 2) + '\n');
}

function listGallery() {
  const manifest = readGalleryManifest();
  const result = [];
  for (const item of manifest) {
    const full = safeAssetPath(item.src);
    if (!full || !existsSync(full)) continue;
    let sizeKB = 0;
    try { sizeKB = Math.round(statSync(full).size / 1024); } catch {}
    const thumbSrc = item.thumb && safeAssetPath(item.thumb) && existsSync(safeAssetPath(item.thumb)) ? item.thumb : item.src;
    result.push({
      ...item,
      sizeKB,
      thumbDataUrl: assetToDataUrl(thumbSrc)
    });
  }
  return result;
}

function validateSvgText(text) {
  const bytes = Buffer.byteLength(text, 'utf8');
  if (bytes > MAX_SVG_BYTES) return `SVG 文件超过 512 KiB 限制（当前 ${(bytes / 1024).toFixed(1)} KiB）`;
  if (!/<svg[\s>]/i.test(text) || !/xmlns\s*=\s*["']http:\/\/www\.w3\.org\/2000\/svg["']/i.test(text)) {
    return '无效的 SVG：根节点必须包含 xmlns="http://www.w3.org/2000/svg"';
  }
  if (/<!DOCTYPE|<!ENTITY/i.test(text)) return '为了安全，SVG 不允许包含 DTD 声明';
  return null;
}

function buildAnimatedHomeSvg({ base64, mime, width, height, effect, primary, accent, bg }) {
  const w = Math.max(320, Math.min(2560, Math.round(Number(width) || 1344)));
  const h = Math.max(240, Math.min(1800, Math.round(Number(height) || 756)));
  const p = isHex6(primary) ? primary : '#2FD4F0';
  const a = isHex6(accent) ? accent : '#B48CFF';
  const b = isHex6(bg) ? bg : '#0B0F1A';
  const cx = (w * 0.5).toFixed(1);
  const cy = (h * 0.34).toFixed(1);
  const r1 = (Math.min(w, h) * 0.24).toFixed(1);
  const r2 = (Math.min(w, h) * 0.30).toFixed(1);

  let overlayDefs = '';
  let overlayStyle = '';
  let overlayBody = '';

  if (effect === 'singularity') {
    const ticks = [];
    for (let i = 0; i < 48; i++) {
      const ang = (i * 7.5) * Math.PI / 180;
      const major = i % 4 === 0;
      const rr1 = Number(r1) - (major ? 12 : 7);
      const rr2 = Number(r1);
      const x1 = (Number(cx) + Math.cos(ang) * rr1).toFixed(1);
      const y1 = (Number(cy) + Math.sin(ang) * rr1).toFixed(1);
      const x2 = (Number(cx) + Math.cos(ang) * rr2).toFixed(1);
      const y2 = (Number(cy) + Math.sin(ang) * rr2).toFixed(1);
      ticks.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${major ? p : a}" stroke-opacity="${major ? 0.52 : 0.22}" stroke-width="${major ? 1.2 : 0.75}"/>`);
    }
    overlayDefs = `<radialGradient id="diy-aura" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="${p}" stop-opacity="0.18"/><stop offset="65%" stop-color="${a}" stop-opacity="0.09"/><stop offset="100%" stop-color="${b}" stop-opacity="0"/></radialGradient>`;
    overlayStyle = `
      .spin-cw  { animation: spin 46s linear infinite; transform-origin: ${cx}px ${cy}px; }
      .spin-ccw { animation: spin-rev 60s linear infinite; transform-origin: ${cx}px ${cy}px; }
      .breathe  { animation: breathe 5.8s ease-in-out infinite; transform-origin: ${cx}px ${cy}px; }
      .blink    { animation: blink 4.8s ease-in-out infinite; }
      .rise     { animation: rise 15s linear infinite; }
      @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      @keyframes spin-rev { from { transform: rotate(360deg); } to { transform: rotate(0deg); } }
      @keyframes breathe { 0%,100% { opacity: 0.4; transform: scale(0.96); } 50% { opacity: 0.9; transform: scale(1.04); } }
      @keyframes blink { 0%,18%,82%,100% { opacity: 0.16; transform: scale(0.75); } 50% { opacity: 0.96; transform: scale(1.1); } }
      @keyframes rise { 0% { transform: translateY(35px); opacity: 0; } 14% { opacity: 0.85; } 80% { opacity: 0.45; } 100% { transform: translateY(-260px); opacity: 0; } }`;
    overlayBody = `
      <circle class="breathe" cx="${cx}" cy="${cy}" r="${r1}" fill="url(#diy-aura)"/>
      <g class="spin-cw" fill="none">
        <circle cx="${cx}" cy="${cy}" r="${r1}" stroke="${p}" stroke-opacity="0.3" stroke-width="1.1" stroke-dasharray="32 14 8 14"/>
        ${ticks.join('')}
        <circle cx="${(Number(cx) + Number(r1)).toFixed(1)}" cy="${cy}" r="3.4" fill="${p}" fill-opacity="0.9"/>
      </g>
      <g class="spin-ccw" fill="none">
        <circle cx="${cx}" cy="${cy}" r="${r2}" stroke="${a}" stroke-opacity="0.22" stroke-width="1.1" stroke-dasharray="62 20 14 20"/>
        <circle cx="${cx}" cy="${(Number(cy) - Number(r2)).toFixed(1)}" r="3.2" fill="#FDE68A" fill-opacity="0.88"/>
      </g>
      ${[
        [0.12, 0.14, 8, p, 4.7, -1.1], [0.28, 0.10, 7, '#FFFFFF', 5.4, -2.5],
        [0.72, 0.12, 8.5, a, 4.9, -0.7], [0.87, 0.18, 7.5, p, 5.8, -3.1],
        [0.19, 0.34, 6.5, '#FDE68A', 5.2, -1.9], [0.82, 0.36, 7.2, '#FFFFFF', 4.6, -2.8]
      ].map(([rx, ry, sr, col, dur, del]) => {
        const sx = (w * rx).toFixed(1), sy = (h * ry).toFixed(1), q = (sr * 0.16).toFixed(1);
        return `<g class="blink" style="transform-origin:${sx}px ${sy}px;animation-duration:${dur}s;animation-delay:${del}s"><path d="M${sx},${(Number(sy) - sr).toFixed(1)} Q${(Number(sx) + Number(q)).toFixed(1)},${(Number(sy) - Number(q)).toFixed(1)} ${(Number(sx) + sr).toFixed(1)},${sy} Q${(Number(sx) + Number(q)).toFixed(1)},${(Number(sy) + Number(q)).toFixed(1)} ${sx},${(Number(sy) + sr).toFixed(1)} Q${(Number(sx) - Number(q)).toFixed(1)},${(Number(sy) + Number(q)).toFixed(1)} ${(Number(sx) - sr).toFixed(1)},${sy} Q${(Number(sx) - Number(q)).toFixed(1)},${(Number(sy) - Number(q)).toFixed(1)} ${sx},${(Number(sy) - sr).toFixed(1)} Z" fill="${col}"/></g>`;
      }).join('')}
      ${[0.14, 0.28, 0.42, 0.58, 0.72, 0.86].map((rx, idx) => {
        const mx = (w * rx).toFixed(1), my = (h * 0.84).toFixed(1);
        const col = idx % 2 === 0 ? p : a;
        return `<g class="rise" style="animation-duration:${(11 + idx * 1.4).toFixed(1)}s;animation-delay:${(-idx * 2.1).toFixed(1)}s"><circle cx="${mx}" cy="${my}" r="2.4" fill="${col}" fill-opacity="0.78"/></g>`;
      }).join('')}`;
  } else if (effect === 'starlight') {
    overlayDefs = `<radialGradient id="diy-glow-top" cx="50%" cy="20%" r="55%"><stop offset="0%" stop-color="${p}" stop-opacity="0.18"/><stop offset="100%" stop-color="${b}" stop-opacity="0"/></radialGradient>`;
    overlayStyle = `
      .breathe { animation: breathe 6.4s ease-in-out infinite; }
      .blink   { animation: blink 5s ease-in-out infinite; }
      .rise    { animation: rise 14s linear infinite; }
      @keyframes breathe { 0%,100% { opacity: 0.45; } 50% { opacity: 0.95; } }
      @keyframes blink { 0%,16%,84%,100% { opacity: 0.14; transform: scale(0.72); } 50% { opacity: 0.98; transform: scale(1.12); } }
      @keyframes rise { 0% { transform: translateY(35px); opacity: 0; } 15% { opacity: 0.82; } 80% { opacity: 0.42; } 100% { transform: translateY(-280px); opacity: 0; } }`;
    overlayBody = `
      <rect class="breathe" width="${w}" height="${h}" fill="url(#diy-glow-top)"/>
      ${[
        [0.09, 0.14, 9, '#FFFFFF', 4.6, -0.8], [0.22, 0.24, 7.5, p, 5.5, -2.4],
        [0.36, 0.11, 8, a, 4.9, -1.2], [0.51, 0.08, 7, '#FDE68A', 6.1, -3.5],
        [0.66, 0.16, 9.5, p, 4.8, -2.0], [0.79, 0.11, 7.5, '#FFFFFF', 5.3, -0.4],
        [0.91, 0.22, 8.5, a, 5.9, -3.8], [0.15, 0.48, 7, a, 5.1, -1.6],
        [0.86, 0.45, 7.5, p, 4.7, -2.9]
      ].map(([rx, ry, sr, col, dur, del]) => {
        const sx = (w * rx).toFixed(1), sy = (h * ry).toFixed(1), q = (sr * 0.16).toFixed(1);
        return `<g class="blink" style="transform-origin:${sx}px ${sy}px;animation-duration:${dur}s;animation-delay:${del}s"><path d="M${sx},${(Number(sy) - sr).toFixed(1)} Q${(Number(sx) + Number(q)).toFixed(1)},${(Number(sy) - Number(q)).toFixed(1)} ${(Number(sx) + sr).toFixed(1)},${sy} Q${(Number(sx) + Number(q)).toFixed(1)},${(Number(sy) + Number(q)).toFixed(1)} ${sx},${(Number(sy) + sr).toFixed(1)} Q${(Number(sx) - Number(q)).toFixed(1)},${(Number(sy) + Number(q)).toFixed(1)} ${(Number(sx) - sr).toFixed(1)},${sy} Q${(Number(sx) - Number(q)).toFixed(1)},${(Number(sy) - Number(q)).toFixed(1)} ${sx},${(Number(sy) - sr).toFixed(1)} Z" fill="${col}"/></g>`;
      }).join('')}
      ${[0.12, 0.26, 0.40, 0.54, 0.68, 0.82, 0.92].map((rx, idx) => {
        const mx = (w * rx).toFixed(1), my = (h * 0.86).toFixed(1);
        const col = idx % 2 === 0 ? p : a;
        return `<g class="rise" style="animation-duration:${(10.5 + idx * 1.3).toFixed(1)}s;animation-delay:${(-idx * 1.9).toFixed(1)}s"><polygon points="${mx},${Number(my) - 4} ${Number(mx) + 3},${my} ${mx},${Number(my) + 4} ${Number(mx) - 3},${my}" fill="${col}" fill-opacity="0.72"/></g>`;
      }).join('')}`;
  } else if (effect === 'cyber-rain') {
    overlayDefs = `<linearGradient id="diy-scan" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${p}" stop-opacity="0"/><stop offset="50%" stop-color="${p}" stop-opacity="0.16"/><stop offset="100%" stop-color="${a}" stop-opacity="0"/></linearGradient>`;
    overlayStyle = `
      .scan { animation: scan 7s linear infinite; }
      .drop { animation: drop 3.8s linear infinite; }
      .pulse { animation: pulse 4.5s ease-in-out infinite; }
      @keyframes scan { 0% { transform: translateY(-60px); opacity: 0; } 12% { opacity: 0.9; } 85% { opacity: 0.7; } 100% { transform: translateY(${h}px); opacity: 0; } }
      @keyframes drop { 0% { transform: translateY(-60px); opacity: 0; } 15% { opacity: 0.72; } 85% { opacity: 0.5; } 100% { transform: translateY(${h}px); opacity: 0; } }
      @keyframes pulse { 0%,100% { opacity: 0.28; } 50% { opacity: 0.9; } }`;
    overlayBody = `
      <rect class="scan" x="0" y="0" width="${w}" height="46" fill="url(#diy-scan)"/>
      ${[0.06, 0.14, 0.23, 0.34, 0.45, 0.56, 0.67, 0.76, 0.85, 0.93].map((rx, idx) => {
        const x = (w * rx).toFixed(1);
        const len = 30 + (idx % 3) * 18;
        const col = idx % 2 === 0 ? p : a;
        return `<line class="drop" x1="${x}" y1="0" x2="${x}" y2="${len}" stroke="${col}" stroke-width="1.35" stroke-linecap="round" style="animation-duration:${(2.6 + (idx % 4) * 0.75).toFixed(2)}s;animation-delay:${(-idx * 0.65).toFixed(2)}s"/>`;
      }).join('')}
      <g class="pulse" fill="none" stroke="${p}" stroke-width="1.4">
        <path d="M28 62 V28 H64 M${w - 28} 62 V28 H${w - 64}"/>
      </g>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" data-diy-effect="${escapeXml(effect)}">
  <defs>
    ${overlayDefs}
    <linearGradient id="narrow-fade-grad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="1"/>
      <stop offset="76%" stop-color="#FFFFFF" stop-opacity="1"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>
    <mask id="narrow-fade-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}">
      <rect width="${w}" height="${h}" fill="url(#narrow-fade-grad)"/>
    </mask>
    <style>
      .vp-narrow { display: none; }
      @media (max-aspect-ratio: 4/3) {
        .vp-wide { display: none; }
        .vp-narrow { display: inline; }
      }
      ${overlayStyle}
      @media (prefers-reduced-motion: reduce) {
        * { animation: none !important; }
      }
    </style>
    <g id="home-scene">
      <image href="data:${mime};base64,${base64}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none"/>
      ${overlayBody}
    </g>
  </defs>
  <svg class="vp-wide" width="100%" height="100%" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMin slice">
    <use href="#home-scene"/>
  </svg>
  <svg class="vp-narrow" width="100%" height="100%" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMin meet">
    <use href="#home-scene" mask="url(#narrow-fade-mask)"/>
  </svg>
</svg>
`;
}

function buildAutoChatSvgs({ id, label, primary, accent, warning, bg, fg }) {
  const p = isHex6(primary) ? primary : '#2FD4F0';
  const a = isHex6(accent) ? accent : '#B48CFF';
  const w = isHex6(warning) ? warning : '#F5C26B';
  const b = isHex6(bg) ? bg : '#0B0F1A';
  const f = isHex6(fg) ? fg : '#D8E2F4';
  const badgeTop = escapeXml(String(id || 'DIY').toUpperCase().slice(0, 12));
  const badgeSub = escapeXml(String(label || 'STUDIO').slice(0, 14));

  const chatSvg = `<svg xmlns="http://www.w3.org/2000/svg" data-diy-chat="auto-orbital" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
  <defs>
    <radialGradient id="dc-n1" cx="84%" cy="18%" r="54%">
      <stop offset="0%" stop-color="${p}" stop-opacity="0.14"/>
      <stop offset="48%" stop-color="${a}" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="${b}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="dc-n2" cx="14%" cy="84%" r="50%">
      <stop offset="0%" stop-color="${a}" stop-opacity="0.11"/>
      <stop offset="52%" stop-color="${p}" stop-opacity="0.04"/>
      <stop offset="100%" stop-color="${b}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="dc-ring" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${p}" stop-opacity="0.04"/>
      <stop offset="50%" stop-color="${p}" stop-opacity="0.24"/>
      <stop offset="100%" stop-color="${a}" stop-opacity="0.05"/>
    </linearGradient>
    <style>
      .drift { animation: drift 16s ease-in-out infinite; }
      .pulse { animation: pulse 9s ease-in-out infinite; }
      @keyframes drift { 0%,100% { opacity: 0.78; } 50% { opacity: 1; } }
      @keyframes pulse { 0%,100% { opacity: 0.52; } 50% { opacity: 1; } }
      @media (prefers-reduced-motion: reduce) { .drift, .pulse { animation: none; } }
    </style>
  </defs>
  <rect width="1600" height="1000" fill="url(#dc-n1)"/>
  <rect width="1600" height="1000" fill="url(#dc-n2)"/>
  <g class="drift" fill="none" stroke-linecap="round">
    <ellipse cx="1260" cy="310" rx="710" ry="235" transform="rotate(-22 1260 310)" stroke="url(#dc-ring)" stroke-width="1.3"/>
    <ellipse cx="1260" cy="310" rx="540" ry="175" transform="rotate(-22 1260 310)" stroke="${a}" stroke-opacity="0.18" stroke-width="1" stroke-dasharray="8 12"/>
    <ellipse cx="300" cy="790" rx="540" ry="170" transform="rotate(-18 300 790)" stroke="${a}" stroke-opacity="0.1" stroke-width="1"/>
  </g>
  <g class="pulse">
    <circle cx="945" cy="196" r="3" fill="${p}" fill-opacity="0.45"/>
    <circle cx="1478" cy="382" r="2.8" fill="${a}" fill-opacity="0.42"/>
    <circle cx="122" cy="705" r="2.8" fill="${w}" fill-opacity="0.38"/>
  </g>
  <g stroke-linecap="round" stroke-opacity="0.22">
    <line x1="74" y1="96" x2="74" y2="146" stroke="${p}" stroke-width="2.2"/>
    <line x1="90" y1="108" x2="90" y2="146" stroke="${a}" stroke-width="1.8"/>
    <line x1="106" y1="88" x2="106" y2="146" stroke="${w}" stroke-width="2.2"/>
  </g>
</svg>
`;

  const chatColSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 900" preserveAspectRatio="xMidYMid meet">
  <defs>
    <radialGradient id="dcc-glow" cx="50%" cy="100%" r="56%" fx="50%" fy="98%">
      <stop offset="0%" stop-color="${p}" stop-opacity="0.15"/>
      <stop offset="48%" stop-color="${a}" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="${b}" stop-opacity="0"/>
    </radialGradient>
    <style>
      .breathe { animation: breathe 6.6s ease-in-out infinite; transform-origin: 450px 850px; }
      .orbit-cw { animation: spin 20s linear infinite; transform-origin: 716px 44px; }
      .orbit-ccw { animation: spin-rev 13s linear infinite; transform-origin: 716px 44px; }
      .star-blink { animation: blink 4.4s ease-in-out infinite; transform-origin: 848px 44px; }
      .rise { animation: rise 13s linear infinite; }
      @keyframes breathe { 0%,100% { opacity: 0.68; } 50% { opacity: 1; } }
      @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      @keyframes spin-rev { from { transform: rotate(360deg); } to { transform: rotate(0deg); } }
      @keyframes blink { 0%,15%,85%,100% { opacity: 0.16; transform: scale(0.76); } 50% { opacity: 0.96; transform: scale(1.08); } }
      @keyframes rise { 0% { transform: translateY(35px); opacity: 0; } 16% { opacity: 0.72; } 78% { opacity: 0.4; } 100% { transform: translateY(-220px); opacity: 0; } }
      @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
    </style>
  </defs>
  <g>
    <g class="orbit-cw">
      <circle cx="716" cy="44" r="20" fill="none" stroke="${p}" stroke-opacity="0.4" stroke-width="0.95" stroke-dasharray="18 8 4 8"/>
      <circle cx="736" cy="44" r="1.8" fill="${p}"/>
    </g>
    <g class="orbit-ccw">
      <circle cx="716" cy="44" r="12" fill="none" stroke="${a}" stroke-opacity="0.44" stroke-width="0.9" stroke-dasharray="10 6"/>
      <circle cx="716" cy="32" r="1.5" fill="${w}"/>
    </g>
    <circle cx="716" cy="44" r="4" fill="${p}" fill-opacity="0.88"/>
    <text x="748" y="40" fill="${p}" fill-opacity="0.72" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="9.5" letter-spacing="1.2">${badgeTop}</text>
    <text x="748" y="52" fill="${f}" fill-opacity="0.44" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="7.6" letter-spacing="0.8">${badgeSub}</text>
    <g class="star-blink">
      <path d="M848,34 Q848,44 858,44 Q848,44 848,54 Q848,44 838,44 Q848,44 848,34 Z" fill="${p}"/>
    </g>
  </g>
  <ellipse class="breathe" cx="450" cy="862" rx="435" ry="125" fill="url(#dcc-glow)"/>
  ${buildAstroSvgGroup({ x: 34, y: 770, px: 3, visor: p, accent: a, cls: 'dccastro' })}
  ${[160, 290, 420, 560, 700, 810].map((x, i) => `
    <g class="rise" style="animation-duration:${10 + i * 1.4}s;animation-delay:${-i * 2.3}s">
      <circle cx="${x}" cy="792" r="2.2" fill="${i % 2 === 0 ? p : a}" fill-opacity="0.64"/>
    </g>`).join('')}
</svg>
`;
  return { chatSvg, chatColSvg };
}

function saveUploadedAsset({ prefix, id, upload, effect, palette }) {
  const mime = String(upload.mime || '').toLowerCase();
  const base64 = String(upload.base64 || '');
  if (!base64) throw new Error('上传图片数据为空');

  if (mime === 'image/svg+xml') {
    const svgText = Buffer.from(base64, 'base64').toString('utf8');
    const err = validateSvgText(svgText);
    if (err) throw new Error(err);
    const rel = `assets/${prefix}-${id}.svg`;
    writeAtomic(join(PLUGIN_ROOT, rel), svgText);
    return rel;
  }

  const extMap = { 'image/webp': '.webp', 'image/png': '.png', 'image/jpeg': '.jpg', 'image/jpg': '.jpg' };
  const ext = extMap[mime];
  if (!ext) throw new Error('仅支持 PNG / JPG / WebP / SVG 格式');
  const rawBuf = Buffer.from(base64, 'base64');
  if (rawBuf.length > MAX_RASTER_BYTES) {
    throw new Error(`图片超过 4 MiB 限制（当前 ${(rawBuf.length / 1024 / 1024).toFixed(2)} MiB）`);
  }

  if (prefix === 'home' && effect && effect !== 'none' && effect !== 'custom-svg') {
    if (mime === 'image/webp') {
      writeAtomic(join(ASSETS_DIR, `home-${id}.webp`), rawBuf);
    }
    const svgText = buildAnimatedHomeSvg({
      base64, mime,
      width: upload.width, height: upload.height,
      effect,
      primary: palette.primary,
      accent: palette.link,
      bg: palette.background
    });
    const svgErr = validateSvgText(svgText);
    if (svgErr) throw new Error(svgErr);
    const rel = `assets/home-${id}.svg`;
    writeAtomic(join(PLUGIN_ROOT, rel), svgText);
    return rel;
  }

  const rel = `assets/${prefix}-${id}${ext}`;
  writeAtomic(join(PLUGIN_ROOT, rel), rawBuf);
  return rel;
}

/* ---------- Usage radar via the official Antigravity CLI (`agy usage --json`) ---------- */
const USAGE_TTL_MS = 3 * 60 * 1000;
let usageCache = null;
let usageInflight = null;
const BUCKET_LABELS = { 'gemini-weekly': '每周额度', 'gemini-5h': '5 小时额度', '3p-weekly': '每周额度', '3p-5h': '5 小时额度' };
const GROUP_LABELS = { 'Gemini Models': 'Gemini 系列', 'Claude and GPT models': 'Claude / GPT 系列' };

function resolveAgy() {
  const win = process.platform === 'win32';
  const name = win ? 'agy.exe' : 'agy';
  const dirs = String(process.env.PATH || process.env.Path || '').split(win ? ';' : ':').filter(Boolean);
  const extra = win
    ? [join(process.env.LOCALAPPDATA || join(homedir(), 'AppData', 'Local'), 'agy', 'bin')]
    : [join(homedir(), '.local', 'bin'), '/usr/local/bin', '/opt/homebrew/bin'];
  for (const dir of [...extra, ...dirs]) {
    const p = join(dir.replace(/^"+|"+$/g, ''), name);
    try { if (statSync(p).isFile()) return p; } catch {}
  }
  return null;
}

function runAgyUsage(exe) {
  return new Promise(res => {
    execFile(exe, ['usage', '--json'], { timeout: 25000, windowsHide: true, maxBuffer: 2 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err && !stdout) return res({ error: String(stderr || err.message || 'agy usage failed').trim().slice(0, 300) });
      try { res({ json: JSON.parse(String(stdout).trim()) }); } catch { res({ error: 'agy 输出无法解析' }); }
    });
  });
}

async function readUsage(force) {
  const now = Date.now();
  if (!force && usageCache && now - usageCache.updatedAt < USAGE_TTL_MS) return usageCache;
  if (usageInflight) return usageInflight;
  usageInflight = (async () => {
    const exe = resolveAgy();
    if (!exe) return { installed: false, available: false, updatedAt: Date.now() };
    const { json, error } = await runAgyUsage(exe);
    const groupsRaw = json?.command?.data?.groups;
    if (json?.status !== 'SUCCESS' || !Array.isArray(groupsRaw)) {
      return { installed: true, available: false, error: error || json?.error || '未登录或暂不可用', updatedAt: Date.now() };
    }
    const groups = groupsRaw.map(gr => ({
      name: GROUP_LABELS[gr?.name] || String(gr?.name || '模型'),
      buckets: (Array.isArray(gr?.buckets) ? gr.buckets : [])
        .filter(b => b && b.disabled !== true && Number.isFinite(b.remaining_fraction))
        .map(b => ({
          id: String(b.id || ''),
          label: BUCKET_LABELS[b.id] || String(b.name || b.id || '额度'),
          fraction: Math.max(0, Math.min(1, b.remaining_fraction)),
          resetTime: typeof b.reset_time === 'string' ? b.reset_time : null
        }))
    })).filter(gr => gr.buckets.length);
    usageCache = { installed: true, available: groups.length > 0, groups, updatedAt: Date.now() };
    return usageCache;
  })();
  try { return await usageInflight; } finally { usageInflight = null; }
}

/* ---------- Tiny persisted prefs (stardust counter etc.) ---------- */
function readPrefs() {
  try { return JSON.parse(readFileSync(PREFS_FILE, 'utf8')); } catch { return {}; }
}
function writePrefs(patch) {
  const next = { ...readPrefs() };
  if (Number.isFinite(Number(patch?.stardust))) next.stardust = Math.max(0, Math.min(1e7, Math.floor(Number(patch.stardust))));
  writeAtomic(PREFS_FILE, JSON.stringify(next, null, 2));
  return next;
}

function listState() {
  return {
    pluginDir: 'antigravity-theme-studio',
    themes: listThemes(),
    gallery: listGallery()
  };
}

function getThemePreview(data) {
  const id = sanitizeId(data?.id);
  if (!id) return { homeDataUrl: '', chatDataUrl: '' };
  const found = findThemeFileById(id);
  if (!found) return { homeDataUrl: '', chatDataUrl: '' };
  return {
    id,
    homeDataUrl: assetToDataUrl(found.data.wallpapers?.home?.src || ''),
    chatDataUrl: assetToDataUrl(found.data.wallpapers?.chat?.src || '')
  };
}

function applyGalleryWallpaper(data) {
  try {
    const wallpaperId = sanitizeId(data?.wallpaperId);
    const targetThemeId = sanitizeId(data?.themeId);
    const surface = String(data?.surface || 'home'); // 'home-4k' | 'home-svg' | 'chat'
    const syncPalette = Boolean(data?.syncPalette);
    const effect = String(data?.effect || 'cyber-rain');

    const gallery = readGalleryManifest();
    const wp = gallery.find(item => item.id === wallpaperId);
    if (!wp) return jsonResponse({ error: '未找到该壁纸' }, 404);

    const found = findThemeFileById(targetThemeId);
    if (!found) return jsonResponse({ error: '目标主题不存在' }, 404);

    const theme = found.data;
    theme.wallpapers = theme.wallpapers || {};

    if (syncPalette && wp.palette) {
      theme.mode = wp.palette.mode === 'light' ? 'light' : 'dark';
      theme.seeds = { ...(theme.seeds || {}), ...(wp.palette.seeds || {}) };
      if (wp.palette.syntax) theme.syntax = { ...(theme.syntax || {}), ...wp.palette.syntax };
    }

    if (surface === 'home-4k') {
      theme.wallpapers.home = {
        src: wp.src,
        rendering: 'auto',
        opacity: Number(theme.wallpapers.home?.opacity ?? 0.96)
      };
      if (syncPalette) {
        const { chatSvg, chatColSvg } = buildAutoChatSvgs({
          id: theme.id, label: theme.label,
          primary: theme.seeds?.primary, accent: theme.seeds?.link,
          warning: theme.seeds?.warning, bg: theme.seeds?.background, fg: theme.seeds?.foreground
        });
        writeAtomic(join(ASSETS_DIR, `chat-${theme.id}.svg`), chatSvg);
        writeAtomic(join(ASSETS_DIR, `chatcol-${theme.id}.svg`), chatColSvg);
        theme.wallpapers.chat = { src: `assets/chat-${theme.id}.svg`, rendering: 'auto', opacity: 0.95 };
        theme.wallpapers.chatColumn = { src: `assets/chatcol-${theme.id}.svg`, rendering: 'auto', opacity: 0.92 };
      }
    } else if (surface === 'home-svg') {
      if (wp.animatedSvg && safeAssetPath(wp.animatedSvg) && existsSync(safeAssetPath(wp.animatedSvg)) && (!data?.forceEffect || effect === wp.defaultEffect)) {
        theme.wallpapers.home = { src: wp.animatedSvg, rendering: 'auto', opacity: 0.96 };
      } else if (data?.svgUpload?.base64) {
        const src = saveUploadedAsset({
          prefix: 'home', id: theme.id, upload: data.svgUpload, effect, palette: theme.seeds || {}
        });
        theme.wallpapers.home = { src, rendering: 'auto', opacity: 0.96 };
      } else {
        // Fallback to native 4K if no compact WebP payload supplied
        theme.wallpapers.home = { src: wp.src, rendering: 'auto', opacity: 0.96 };
      }
    } else if (surface === 'chat') {
      theme.wallpapers.chat = {
        src: wp.src,
        rendering: 'auto',
        opacity: Number(data?.chatOpacity ?? 0.22)
      };
    }

    writeAtomic(found.fullPath, JSON.stringify(theme, null, 2) + '\n');
    return jsonResponse({ ok: true, id: theme.id, state: listState() });
  } catch (err) {
    return jsonResponse({ error: err?.message || '应用壁纸失败' }, 400);
  }
}

function addGalleryWallpaper(data) {
  try {
    const title = String(data?.title || '').trim().slice(0, 48);
    if (!title) return jsonResponse({ error: '请填写壁纸名称' }, 400);
    const id = sanitizeId(data?.id || `wp-${Date.now()}`);
    if (!id) return jsonResponse({ error: '无效的壁纸 ID' }, 400);
    const category = String(data?.category || '自定义').trim().slice(0, 16);
    const mime = String(data?.mime || 'image/webp').toLowerCase();
    const base64 = String(data?.base64 || '');
    if (!base64) return jsonResponse({ error: '图片内容为空' }, 400);

    const extMap = { 'image/webp': '.webp', 'image/png': '.png', 'image/jpeg': '.jpg', 'image/jpg': '.jpg' };
    const ext = extMap[mime];
    if (!ext) return jsonResponse({ error: '壁纸库仅支持 WebP / PNG / JPG' }, 400);

    const rawBuf = Buffer.from(base64, 'base64');
    if (rawBuf.length > MAX_RASTER_BYTES) {
      return jsonResponse({ error: `壁纸超过 4 MiB 上限（当前 ${(rawBuf.length / 1024 / 1024).toFixed(2)} MiB）` }, 400);
    }

    const relSrc = `assets/wallpapers/${id}${ext}`;
    writeAtomic(join(PLUGIN_ROOT, relSrc), rawBuf);

    let relThumb = relSrc;
    if (data?.thumbBase64) {
      relThumb = `assets/wallpapers/thumbs/${id}.webp`;
      writeAtomic(join(PLUGIN_ROOT, relThumb), Buffer.from(String(data.thumbBase64), 'base64'));
    }

    const gallery = readGalleryManifest().filter(item => item.id !== id);
    gallery.unshift({
      id,
      title,
      category,
      resolution: `${Number(data?.width) || 3840}×${Number(data?.height) || 2160}`,
      custom: true,
      src: relSrc,
      thumb: relThumb,
      defaultEffect: 'cyber-rain'
    });
    writeGalleryManifest(gallery);
    return jsonResponse({ ok: true, id, state: listState() });
  } catch (err) {
    return jsonResponse({ error: err?.message || '入库失败' }, 400);
  }
}

function deleteGalleryWallpaper(data) {
  try {
    const id = sanitizeId(data?.id);
    if (!id) return jsonResponse({ error: '无效的壁纸 ID' }, 400);
    const gallery = readGalleryManifest();
    const item = gallery.find(w => w.id === id);
    if (!item) return jsonResponse({ error: '未找到该壁纸' }, 404);
    if (!item.custom) return jsonResponse({ error: '内置 4K 精选壁纸不支持删除' }, 400);
    const next = gallery.filter(w => w.id !== id);
    writeGalleryManifest(next);
    const full = safeAssetPath(item.src);
    if (full && existsSync(full)) try { unlinkSync(full); } catch {}
    const thumbFull = item.thumb ? safeAssetPath(item.thumb) : null;
    if (thumbFull && thumbFull !== full && existsSync(thumbFull)) try { unlinkSync(thumbFull); } catch {}
    return jsonResponse({ ok: true, state: listState() });
  } catch (err) {
    return jsonResponse({ error: err?.message || '删除壁纸失败' }, 400);
  }
}

function createThemeFromGallery(data) {
  try {
    const wallpaperId = sanitizeId(data?.wallpaperId);
    const gallery = readGalleryManifest();
    const wp = gallery.find(w => w.id === wallpaperId);
    if (!wp) return jsonResponse({ error: '未找到该壁纸' }, 404);

    const suffix = Math.floor(10 + Math.random() * 89);
    const id = sanitizeId(`${wallpaperId}-4k-${suffix}`);
    const label = `${wp.title} · 4K`;
    const seeds = wp.palette?.seeds || {
      background: '#0B0F1A', foreground: '#D8E2F4', primary: '#2FD4F0', primaryForeground: '#05131B',
      codeForeground: '#7AE8FF', sidebar: '#070A13', card: '#121828', homeGlow: '#2FD4F026',
      border: '#8B7CF624', cardBorder: '#2FD4F033', link: '#5CC8FF', success: '#4AE3B5', warning: '#F5C26B', error: '#FF6B8B'
    };
    const { chatSvg, chatColSvg } = buildAutoChatSvgs({
      id, label, primary: seeds.primary, accent: seeds.link, warning: seeds.warning, bg: seeds.background, fg: seeds.foreground
    });
    writeAtomic(join(ASSETS_DIR, `chat-${id}.svg`), chatSvg);
    writeAtomic(join(ASSETS_DIR, `chatcol-${id}.svg`), chatColSvg);

    const themeObj = {
      id,
      label,
      mode: wp.palette?.mode === 'light' ? 'light' : 'dark',
      seeds,
      ...(wp.palette?.syntax ? { syntax: wp.palette.syntax } : {}),
      wallpapers: {
        home: { src: wp.src, rendering: 'auto', opacity: 0.96 },
        chat: { src: `assets/chat-${id}.svg`, rendering: 'auto', opacity: 0.95 },
        chatColumn: { src: `assets/chatcol-${id}.svg`, rendering: 'auto', opacity: 0.92 }
      }
    };
    writeAtomic(join(THEMES_DIR, `${id}.json`), JSON.stringify(themeObj, null, 2) + '\n');
    return jsonResponse({ ok: true, id, label, state: listState() });
  } catch (err) {
    return jsonResponse({ error: err?.message || '生成主题失败' }, 400);
  }
}

function saveTheme(data) {
  try {
    const id = sanitizeId(data?.id);
    if (!id) return jsonResponse({ error: '主题 ID 仅支持小写字母、数字、连字符和下划线' }, 400);

    const label = String(data?.label || '').trim();
    if (!label) return jsonResponse({ error: '请填写主题显示名称' }, 400);
    if (RESERVED_LABELS.has(label.toLowerCase())) {
      return jsonResponse({ error: `"${label}" 是内置保留名称，请换一个自定义名称` }, 400);
    }

    const mode = String(data?.mode || 'dark').toLowerCase() === 'light' ? 'light' : 'dark';
    const found = findThemeFileById(id);
    const targetPath = found ? found.fullPath : join(THEMES_DIR, `${id}.json`);
    const existing = found ? found.data : null;

    const rawSeeds = data?.seeds || {};
    const seeds = {};
    for (const k of ['background', 'foreground', 'primary', 'primaryForeground', 'codeForeground']) {
      if (isHex6(rawSeeds[k])) seeds[k] = rawSeeds[k].trim();
    }
    for (const k of ['sidebar', 'card', 'homeGlow', 'border', 'cardBorder', 'link', 'success', 'warning', 'error', 'sidebarStrong', 'cardStrong', 'borderStrong', 'cardBorderStrong']) {
      if (isHex6or8(rawSeeds[k])) seeds[k] = rawSeeds[k].trim();
    }
    if (!seeds.background || !seeds.foreground || !seeds.primary) {
      return jsonResponse({ error: '背景色、文字色、主色必须是有效的 #RRGGBB 色号' }, 400);
    }

    const syntax = {};
    const rawSyntax = data?.syntax || existing?.syntax || {};
    for (const [k, v] of Object.entries(rawSyntax)) {
      if (isHex6(v)) syntax[k] = v.trim();
    }

    const wallpapers = {};
    const homeOpacity = Math.max(0.05, Math.min(1, Number(data?.homeOpacity ?? existing?.wallpapers?.home?.opacity ?? 0.96) || 0.96));
    const chatOpacity = Math.max(0.05, Math.min(1, Number(data?.chatOpacity ?? existing?.wallpapers?.chat?.opacity ?? 0.95) || 0.95));
    const homeEffect = String(data?.homeEffect || 'singularity');
    const chatMode = String(data?.chatMode || 'auto-orbital');

    if (data?.clearHome) {
      // omitted
    } else if (data?.homeUpload?.base64) {
      const src = saveUploadedAsset({ prefix: 'home', id, upload: data.homeUpload, effect: homeEffect, palette: seeds });
      wallpapers.home = { src, rendering: 'auto', opacity: Number(homeOpacity.toFixed(2)) };
    } else if (data?.rewrapHomeEffect && existsSync(join(ASSETS_DIR, `home-${id}.webp`))) {
      if (homeEffect === 'none') {
        wallpapers.home = { src: `assets/home-${id}.webp`, rendering: 'auto', opacity: Number(homeOpacity.toFixed(2)) };
      } else {
        const b64 = readFileSync(join(ASSETS_DIR, `home-${id}.webp`)).toString('base64');
        const svgText = buildAnimatedHomeSvg({
          base64: b64, mime: 'image/webp', width: 1344, height: 756,
          effect: homeEffect, primary: seeds.primary, accent: seeds.link, bg: seeds.background
        });
        const svgErr = validateSvgText(svgText);
        if (svgErr) return jsonResponse({ error: svgErr }, 400);
        writeAtomic(join(ASSETS_DIR, `home-${id}.svg`), svgText);
        wallpapers.home = { src: `assets/home-${id}.svg`, rendering: 'auto', opacity: Number(homeOpacity.toFixed(2)) };
      }
    } else if (existing?.wallpapers?.home?.src && safeAssetPath(existing.wallpapers.home.src)) {
      wallpapers.home = { src: existing.wallpapers.home.src, rendering: existing.wallpapers.home.rendering || 'auto', opacity: Number(homeOpacity.toFixed(2)) };
    }

    if (chatMode === 'none') {
      // omitted
    } else if (chatMode === 'auto-orbital') {
      if (!data?.regenerateChatAuto && existing?.wallpapers?.chat?.src && safeAssetPath(existing.wallpapers.chat.src) && existing.wallpapers.chat.src.endsWith('.svg')) {
        wallpapers.chat = { src: existing.wallpapers.chat.src, rendering: 'auto', opacity: Number(chatOpacity.toFixed(2)) };
        if (existing.wallpapers.chatColumn?.src) wallpapers.chatColumn = existing.wallpapers.chatColumn;
      } else {
        const { chatSvg, chatColSvg } = buildAutoChatSvgs({
          id, label, primary: seeds.primary, accent: seeds.link || '#B48CFF',
          warning: seeds.warning || '#F5C26B', bg: seeds.background, fg: seeds.foreground
        });
        writeAtomic(join(ASSETS_DIR, `chat-${id}.svg`), chatSvg);
        writeAtomic(join(ASSETS_DIR, `chatcol-${id}.svg`), chatColSvg);
        wallpapers.chat = { src: `assets/chat-${id}.svg`, rendering: 'auto', opacity: Number(chatOpacity.toFixed(2)) };
        wallpapers.chatColumn = { src: `assets/chatcol-${id}.svg`, rendering: 'auto', opacity: 0.92 };
      }
    } else if (chatMode === 'custom-image') {
      if (data?.chatUpload?.base64) {
        const src = saveUploadedAsset({ prefix: 'chat', id, upload: data.chatUpload, effect: 'none', palette: seeds });
        wallpapers.chat = { src, rendering: 'auto', opacity: Number(chatOpacity.toFixed(2)) };
      } else if (existing?.wallpapers?.chat?.src && safeAssetPath(existing.wallpapers.chat.src)) {
        wallpapers.chat = { src: existing.wallpapers.chat.src, rendering: 'auto', opacity: Number(chatOpacity.toFixed(2)) };
      }
      if (data?.keepChatColumn !== false) {
        const { chatColSvg } = buildAutoChatSvgs({
          id, label, primary: seeds.primary, accent: seeds.link || '#B48CFF',
          warning: seeds.warning || '#F5C26B', bg: seeds.background, fg: seeds.foreground
        });
        writeAtomic(join(ASSETS_DIR, `chatcol-${id}.svg`), chatColSvg);
        wallpapers.chatColumn = { src: `assets/chatcol-${id}.svg`, rendering: 'auto', opacity: 0.9 };
      }
    }

    const themeObj = { id, label, mode, seeds };
    if (Object.keys(syntax).length > 0) themeObj.syntax = syntax;
    if (Object.keys(wallpapers).length > 0) themeObj.wallpapers = wallpapers;

    writeAtomic(targetPath, JSON.stringify(themeObj, null, 2) + '\n');
    return jsonResponse({ ok: true, id, state: listState() });
  } catch (err) {
    return jsonResponse({ error: err?.message || '保存主题失败' }, 400);
  }
}

function cloneTheme(data) {
  try {
    const sourceId = sanitizeId(data?.sourceId);
    const newId = sanitizeId(data?.newId);
    const newLabel = String(data?.newLabel || '').trim();
    if (!sourceId || !newId) return jsonResponse({ error: '无效的主题 ID' }, 400);
    if (!newLabel || RESERVED_LABELS.has(newLabel.toLowerCase())) {
      return jsonResponse({ error: '请输入合法且非保留的新主题名称' }, 400);
    }
    const found = findThemeFileById(sourceId);
    if (!found) return jsonResponse({ error: '源主题不存在' }, 404);
    const dstPath = join(THEMES_DIR, `${newId}.json`);
    if (existsSync(dstPath) || findThemeFileById(newId)) return jsonResponse({ error: `主题 ID "${newId}" 已存在` }, 409);

    const cloned = structuredClone(found.data);
    cloned.id = newId;
    cloned.label = newLabel;
    const srcWebp = join(ASSETS_DIR, `home-${sourceId}.webp`);
    const dstWebp = join(ASSETS_DIR, `home-${newId}.webp`);
    if (existsSync(srcWebp) && !existsSync(dstWebp)) {
      copyFileSync(srcWebp, dstWebp);
    }
    writeAtomic(dstPath, JSON.stringify(cloned, null, 2) + '\n');
    return jsonResponse({ ok: true, id: newId, state: listState() });
  } catch (err) {
    return jsonResponse({ error: err?.message || '复制主题失败' }, 400);
  }
}

function deleteTheme(data) {
  try {
    const id = sanitizeId(data?.id);
    if (!id) return jsonResponse({ error: '无效的主题 ID' }, 400);
    const themes = listThemes();
    if (themes.length <= 1) return jsonResponse({ error: '至少保留 1 套主题' }, 400);
    const found = findThemeFileById(id);
    if (!found) return jsonResponse({ error: '主题不存在' }, 404);
    unlinkSync(found.fullPath);
    return jsonResponse({ ok: true, state: listState() });
  } catch (err) {
    return jsonResponse({ error: err?.message || '删除主题失败' }, 400);
  }
}

const app = new SidecarApp();
app.page('/', staticFile('./index.html'));
app.api('/styles.css', staticFile('./styles.css'), 'GET');
app.api('/app.js', staticFile('./app.js'), 'GET');
app.api('/fx.js', staticFile('./fx.js'), 'GET');
app.api('/companion.js', staticFile('./companion.js'), 'GET');
app.api('/api/usage', async data => jsonResponse(await readUsage(data?.force === '1' || data?.force === true)), 'GET');
app.api('/api/prefs', () => jsonResponse(readPrefs()), 'GET');
app.api('/api/prefs', data => jsonResponse(writePrefs(data)), 'POST');
app.api('/api/state', () => jsonResponse(listState()), 'GET');
app.api('/api/theme/preview', data => jsonResponse(getThemePreview(data)), 'POST');
app.api('/api/theme/save', data => saveTheme(data), 'POST');
app.api('/api/theme/clone', data => cloneTheme(data), 'POST');
app.api('/api/theme/delete', data => deleteTheme(data), 'POST');
app.api('/api/gallery/apply', data => applyGalleryWallpaper(data), 'POST');
app.api('/api/gallery/add', data => addGalleryWallpaper(data), 'POST');
app.api('/api/gallery/delete', data => deleteGalleryWallpaper(data), 'POST');
app.api('/api/gallery/create-theme', data => createThemeFromGallery(data), 'POST');

await app.run();
