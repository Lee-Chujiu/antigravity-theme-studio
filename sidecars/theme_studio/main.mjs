// Antigravity Theme Studio — Copyright (c) 2026 Lee-Chujiu (初九)
// Licensed under CC BY-NC-SA 4.0 (Non-Commercial, Attribution Required): https://github.com/Lee-Chujiu/antigravity-theme-studio
import { execFile, spawn } from 'node:child_process';
import {
  copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync
} from 'node:fs';
import { homedir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SidecarApp, Response } from 'sidecar_sdk';
import { buildMascotSvgGroup, DEFAULT_PIXEL_A, DEFAULT_PIXEL_B } from './mascot.mjs';
import { ELEMENT_SERIES, buildLivingElementThemeJson, getElementByKey } from './elements.mjs';
import { readActivityStats } from './activity.mjs';
import {
  todayKey,
  purgeExpiredDailyWallpapers,
  getOnlineFeed,
  downloadDailyWallpaper,
  saveFavoriteOnlineWallpaper,
  getFavoritedOnlineIds,
  resolveFestivalWallpaper
} from './online.mjs';
import {
  detectTodayFestival,
  getFestivalById,
  listAllFestivals,
  buildFestivalThemeJson
} from './festivals.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const PLUGIN_ROOT = resolve(HERE, '../..');
const THEMES_DIR = join(PLUGIN_ROOT, 'themes');
const ASSETS_DIR = join(PLUGIN_ROOT, 'assets');
const WALLPAPERS_DIR = join(ASSETS_DIR, 'wallpapers');
const THUMBS_DIR = join(WALLPAPERS_DIR, 'thumbs');
const GALLERY_MANIFEST = join(ASSETS_DIR, 'wallpapers.json');
const RUNTIME_DIR = join(PLUGIN_ROOT, '.runtime');
const PREFS_FILE = join(RUNTIME_DIR, 'prefs.json');
const MASCOT_FILE = join(RUNTIME_DIR, 'mascot.json');
const SECRETS_FILE = join(RUNTIME_DIR, 'secrets.json');
const MODEL_STATE_FILE = join(RUNTIME_DIR, 'model-state.json');
const LIVE_STATUS_FILE = join(RUNTIME_DIR, 'live-status.json');
const USAGE_CACHE_FILE = join(RUNTIME_DIR, 'usage-cache.json');

mkdirSync(THEMES_DIR, { recursive: true });
mkdirSync(WALLPAPERS_DIR, { recursive: true });
mkdirSync(THUMBS_DIR, { recursive: true });
mkdirSync(RUNTIME_DIR, { recursive: true });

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

const DEFAULT_MASCOT = {
  preset: 'doodle',
  name: '小奇点',
  motionMode: 'action', // 'action' | 'boil' | 'still'
  showInMainWindow: true,
  position: 'bottom-left', // 'bottom-left' | 'bottom-right' | 'top-right'
  scale: 1.15,
  paperGrain: 'soft', // 'none' | 'soft' | 'rich'
  quotes: [
    '停下来看看今天这张壁纸的故事吧。',
    '写累了就歇一分钟，我帮你看着额度。',
    '这套工坊是初九（Lee-Chujiu）手绘打造的，免费开源自用、禁止商用喔。',
    '去「吉祥物」里可以把我画成任何样子！',
    '今天也一起慢慢写出漂亮代码～',
    '点左上角可以打开壁纸聚焦故事卡'
  ],
  pixelFrameA: DEFAULT_PIXEL_A,
  pixelFrameB: DEFAULT_PIXEL_B,
  customImageRel: ''
};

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

function isHex6(v) { return typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v.trim()); }
function isHex6or8(v) { return typeof v === 'string' && /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(v.trim()); }

function stripJsonComments(text) {
  let out = '', inStr = false, esc = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i], next = text[i + 1];
    if (inStr) {
      out += ch;
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') { inStr = true; out += ch; continue; }
    if (ch === '/' && next === '/') { while (i < text.length && text[i] !== '\n') i++; out += '\n'; continue; }
    if (ch === '/' && next === '*') { i += 2; while (i < text.length && !(text[i] === '*' && text[i + 1] === '/')) i++; i++; continue; }
    out += ch;
  }
  return out.replace(/,\s*([}\]])/g, '$1');
}

function readJsonFile(filePath) { return JSON.parse(stripJsonComments(readFileSync(filePath, 'utf8'))); }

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

/* ---------- Mascot config persistence ---------- */
function readMascotConfig() {
  let saved = {};
  try { saved = JSON.parse(readFileSync(MASCOT_FILE, 'utf8')); } catch {}
  const cfg = {
    ...DEFAULT_MASCOT,
    ...saved,
    quotes: Array.isArray(saved.quotes) && saved.quotes.length ? saved.quotes : DEFAULT_MASCOT.quotes,
    pixelFrameA: Array.isArray(saved.pixelFrameA) && saved.pixelFrameA.length === 12 ? saved.pixelFrameA : DEFAULT_MASCOT.pixelFrameA,
    pixelFrameB: Array.isArray(saved.pixelFrameB) && saved.pixelFrameB.length === 12 ? saved.pixelFrameB : DEFAULT_MASCOT.pixelFrameB
  };
  cfg.customImageDataUrl = cfg.customImageRel ? assetToDataUrl(cfg.customImageRel) : '';
  return cfg;
}

function mascotPositionCoords(pos) {
  if (pos === 'bottom-right') return { x: 778, y: 696 };
  if (pos === 'top-right') return { x: 786, y: 82 };
  return { x: 46, y: 696 };
}

/* ---------- Theme helpers ---------- */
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
    if (src.includes('gemini-chan/') || src.includes('chat-')) return 'auto-orbital';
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
          hasBaseWebp: existsSync(join(PLUGIN_ROOT, `assets/home-${id}.webp`)),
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
  const prefs = readPrefs();
  const favSet = new Set(Array.isArray(prefs.favoriteIds) ? prefs.favoriteIds : []);
  const result = [];
  for (const item of manifest) {
    const full = safeAssetPath(item.src);
    if (!full || !existsSync(full)) continue;
    let sizeKB = 0;
    try { sizeKB = Math.round(statSync(full).size / 1024); } catch {}
    const thumbSrc = item.thumb && safeAssetPath(item.thumb) && existsSync(safeAssetPath(item.thumb)) ? item.thumb : item.src;
    const isFav = favSet.has(item.id) || (Boolean(item.favorited) && !prefs._unfavMap?.[item.id]);
    result.push({ ...item, isFavorite: isFav, sizeKB, thumbDataUrl: assetToDataUrl(thumbSrc) });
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

function buildAnimatedHomeSvg({ base64, mime, width, height, effect, primary, accent, bg, fg, mascot }) {
  const w = Math.max(320, Math.min(2560, Math.round(Number(width) || 1344)));
  const h = Math.max(240, Math.min(1800, Math.round(Number(height) || 756)));
  const p = isHex6(primary) ? primary : '#DE7356';
  const a = isHex6(accent) ? accent : '#E5B567';
  const b = isHex6(bg) ? bg : '#1B1917';
  const f = isHex6(fg) ? fg : '#EFE9DF';
  const cx = (w * 0.5).toFixed(1);
  const cy = (h * 0.34).toFixed(1);
  const r1 = (Math.min(w, h) * 0.24).toFixed(1);

  let overlayDefs = '';
  let overlayStyle = '';
  let overlayBody = '';

  if (effect === 'hand-drawn') {
    overlayDefs = `<radialGradient id="diy-warm" cx="50%" cy="32%" r="55%"><stop offset="0%" stop-color="${p}" stop-opacity="0.2"/><stop offset="65%" stop-color="${a}" stop-opacity="0.07"/><stop offset="100%" stop-color="${b}" stop-opacity="0"/></radialGradient>`;
    overlayStyle = `
      .st-glow { animation: sg 4.2s steps(4, end) infinite; }
      .st-spark { animation: ss 3.4s steps(3, end) infinite; }
      @keyframes sg { 0%,100% { opacity:0.42; } 50% { opacity:0.92; } }
      @keyframes ss { 0%,100% { opacity:0.22; } 50% { opacity:0.95; } }`;
    const mascotMarkup = mascot ? buildMascotSvgGroup({ mascot, x: Math.round(w * 0.72), y: Math.round(h * 0.48), accent: p, accent2: a, ink: f, dark: b, cls: 'hdm' }) : '';
    overlayBody = `
      <rect class="st-glow" width="${w}" height="${h}" fill="url(#diy-warm)"/>
      <g class="st-spark" stroke="${f}" stroke-width="1.5" stroke-linecap="round" opacity="0.65">
        <path d="M${(w * 0.16).toFixed(0)} ${(h * 0.18).toFixed(0)} v14 m-7 -7 h14"/>
        <path d="M${(w * 0.84).toFixed(0)} ${(h * 0.22).toFixed(0)} v14 m-7 -7 h14" stroke="${p}"/>
        <path d="M${(w * 0.52).toFixed(0)} ${(h * 0.11).toFixed(0)} v10 m-5 -5 h10" stroke="${a}"/>
      </g>
      ${mascotMarkup}`;
  } else if (effect === 'singularity') {
    overlayDefs = `<radialGradient id="diy-aura" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="${p}" stop-opacity="0.18"/><stop offset="65%" stop-color="${a}" stop-opacity="0.09"/><stop offset="100%" stop-color="${b}" stop-opacity="0"/></radialGradient>`;
    overlayStyle = `
      .spin-cw { animation: spin 46s steps(48, end) infinite; transform-origin: ${cx}px ${cy}px; }
      .breathe { animation: breathe 5.4s steps(4, end) infinite; transform-origin: ${cx}px ${cy}px; }
      @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      @keyframes breathe { 0%,100% { opacity: 0.42; } 50% { opacity: 0.9; } }`;
    overlayBody = `
      <circle class="breathe" cx="${cx}" cy="${cy}" r="${r1}" fill="url(#diy-aura)"/>
      <g class="spin-cw" fill="none">
        <circle cx="${cx}" cy="${cy}" r="${r1}" stroke="${p}" stroke-opacity="0.32" stroke-width="1.2" stroke-dasharray="28 12 6 12"/>
        <circle cx="${(Number(cx) + Number(r1)).toFixed(1)}" cy="${cy}" r="3.4" fill="${p}"/>
      </g>`;
  } else if (effect === 'starlight') {
    overlayStyle = `.blink { animation: blink 4.4s steps(3, end) infinite; } @keyframes blink { 0%,100% { opacity: 0.2; } 50% { opacity: 0.96; } }`;
    overlayBody = [
      [0.12, 0.14, 8, '#FFFFFF'], [0.34, 0.11, 7, p], [0.68, 0.16, 9, a], [0.88, 0.20, 7, '#FFFFFF']
    ].map(([rx, ry, sr, col], idx) => {
      const sx = (w * rx).toFixed(1), sy = (h * ry).toFixed(1);
      return `<g class="blink" style="animation-delay:${-idx * 1.1}s" stroke="${col}" stroke-width="1.5" stroke-linecap="round"><path d="M${sx} ${(Number(sy) - sr).toFixed(1)} v${sr * 2} M${(Number(sx) - sr).toFixed(1)} ${sy} h${sr * 2}"/></g>`;
    }).join('');
  } else if (effect === 'cyber-rain') {
    overlayStyle = `.drop { animation: drop 3.2s steps(10, end) infinite; } @keyframes drop { 0% { transform: translateY(-50px); opacity:0; } 20% { opacity:0.7; } 85% { opacity:0.4; } 100% { transform: translateY(${h}px); opacity:0; } }`;
    overlayBody = [0.08, 0.21, 0.37, 0.54, 0.71, 0.86].map((rx, idx) =>
      `<line class="drop" x1="${(w * rx).toFixed(1)}" y1="0" x2="${(w * rx - 10).toFixed(1)}" y2="34" stroke="${idx % 2 ? a : p}" stroke-width="1.4" stroke-linecap="round" style="animation-delay:${-idx * 0.55}s"/>`
    ).join('');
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
      @media (max-aspect-ratio: 4/3) { .vp-wide { display: none; } .vp-narrow { display: inline; } }
      ${overlayStyle}
      @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
    </style>
    <g id="home-scene">
      <image href="data:${mime};base64,${base64}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none"/>
      ${overlayBody}
    </g>
  </defs>
  <svg class="vp-wide" width="100%" height="100%" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMin slice"><use href="#home-scene"/></svg>
  <svg class="vp-narrow" width="100%" height="100%" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMin meet"><use href="#home-scene" mask="url(#narrow-fade-mask)"/></svg>
</svg>
`;
}

export function buildAutoChatSvgs({ id, label, primary, accent, warning, bg, fg, mascot, festivalBanner = '' }) {
  const p = isHex6(primary) ? primary : '#DE7356';
  const a = isHex6(accent) ? accent : '#E5A27C';
  const w = isHex6(warning) ? warning : '#E5B567';
  const b = isHex6(bg) ? bg : '#1B1917';
  const f = isHex6(fg) ? fg : '#EFE9DF';
  const badgeTop = escapeXml(String(id || 'ATELIER').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 12) || 'ATELIER');
  const badgeSub = escapeXml(String(label || 'HAND-DRAWN').slice(0, 14));
  const festLine = festivalBanner ? escapeXml(String(festivalBanner).slice(0, 44)) : '';
  const mCfg = mascot || readMascotConfig();
  const pos = mascotPositionCoords(mCfg.position);
  const mascotGroup = buildMascotSvgGroup({ mascot: mCfg, x: pos.x, y: pos.y, accent: p, accent2: a, ink: f, dark: b, cls: 'dccm' });

  // Rich, layered editorial drafting-table chat wallpaper (zero SVG filters, GPU-friendly, high code readability)
  const chatSvg = `<svg xmlns="http://www.w3.org/2000/svg" data-diy-chat="auto-orbital" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
  <defs>
    <radialGradient id="dc-n1" cx="84%" cy="18%" r="54%">
      <stop offset="0%" stop-color="${p}" stop-opacity="0.16"/>
      <stop offset="48%" stop-color="${a}" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="${b}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="dc-n2" cx="14%" cy="84%" r="50%">
      <stop offset="0%" stop-color="${a}" stop-opacity="0.12"/>
      <stop offset="55%" stop-color="${p}" stop-opacity="0.04"/>
      <stop offset="100%" stop-color="${b}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="dc-arc1" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${a}" stop-opacity="0.04"/>
      <stop offset="48%" stop-color="${p}" stop-opacity="0.30"/>
      <stop offset="100%" stop-color="${w}" stop-opacity="0.06"/>
    </linearGradient>
    <linearGradient id="dc-arc2" x1="100%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${p}" stop-opacity="0.22"/>
      <stop offset="50%" stop-color="${f}" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="${a}" stop-opacity="0.04"/>
    </linearGradient>
    <style>
      .drift { animation: dc-drift 18s ease-in-out infinite; }
      .pulse-slow { animation: dc-pulse 10s ease-in-out infinite; }
      .twinkle { animation: dc-twinkle 5.6s steps(3, end) infinite; }
      @keyframes dc-drift { 0%,100% { opacity: 0.78; } 50% { opacity: 1; } }
      @keyframes dc-pulse { 0%,100% { opacity: 0.6; } 50% { opacity: 1; } }
      @keyframes dc-twinkle { 0%,100% { opacity: 0.28; } 50% { opacity: 0.85; } }
      @media (prefers-reduced-motion: reduce) { .drift, .pulse-slow, .twinkle { animation: none; } }
    </style>
  </defs>

  <rect width="1600" height="1000" fill="url(#dc-n1)"/>
  <rect width="1600" height="1000" fill="url(#dc-n2)"/>

  <!-- Sweeping hand-inked drafting compass arcs -->
  <g class="drift" fill="none" stroke-linecap="round">
    <ellipse cx="1240" cy="310" rx="690" ry="235" transform="rotate(-21 1240 310)" stroke="url(#dc-arc1)" stroke-width="1.5"/>
    <ellipse cx="1240" cy="310" rx="520" ry="175" transform="rotate(-21 1240 310)" stroke="url(#dc-arc2)" stroke-width="1.15" stroke-dasharray="8 11"/>
    <ellipse cx="1280" cy="340" rx="850" ry="295" transform="rotate(-13 1280 340)" stroke="${f}" stroke-opacity="0.09" stroke-width="1"/>
    <ellipse cx="320" cy="770" rx="540" ry="175" transform="rotate(-17 320 770)" stroke="${p}" stroke-opacity="0.14" stroke-width="1.2" stroke-dasharray="6 10"/>
    <ellipse cx="320" cy="770" rx="410" ry="130" transform="rotate(-17 320 770)" stroke="${a}" stroke-opacity="0.11" stroke-width="1"/>
  </g>

  <!-- Drafting compass registration nodes along the sweeping arcs -->
  <g class="pulse-slow">
    <circle cx="942" cy="198" r="3.4" fill="${p}" fill-opacity="0.52"/>
    <circle cx="942" cy="198" r="9" fill="none" stroke="${p}" stroke-opacity="0.22" stroke-width="1"/>
    <circle cx="1468" cy="396" r="3.2" fill="${a}" fill-opacity="0.50"/>
    <circle cx="1468" cy="396" r="8.5" fill="none" stroke="${a}" stroke-opacity="0.22" stroke-width="1"/>
    <circle cx="116" cy="686" r="3.0" fill="${p}" fill-opacity="0.44"/>
    <circle cx="116" cy="686" r="8" fill="none" stroke="${p}" stroke-opacity="0.2" stroke-width="1"/>
  </g>

  <!-- Outer-corner hand-inked architectural drafting ticks & botanical sketchbook motif -->
  <g fill="none" stroke="${f}" stroke-opacity="0.16" stroke-width="1.15" stroke-linecap="round">
    <!-- Top-left editorial crop marks & fine ruler scale -->
    <path d="M56 76 L56 122 M56 76 L108 76"/>
    <path d="M74 68 V76 M92 70 V76 M110 68 V76 M128 70 V76 M146 68 V76" stroke="${p}" stroke-opacity="0.28"/>
    <path d="M48 94 H56 M50 112 H56 M48 130 H56 M50 148 H56" stroke="${p}" stroke-opacity="0.24"/>
    <!-- Top-left delicate botanical ink sprig -->
    <path d="M74 226 Q104 184 148 158 Q186 138 228 134" stroke="${p}" stroke-opacity="0.20" stroke-width="1.25"/>
    <path d="M116 182 Q104 162 118 150 Q132 162 116 182 Z" stroke="${a}" stroke-opacity="0.18"/>
    <path d="M156 154 Q152 134 168 128 Q176 144 156 154 Z" stroke="${p}" stroke-opacity="0.20"/>
    <path d="M142 162 Q158 176 172 168 Q162 154 142 162 Z" stroke="${a}" stroke-opacity="0.16"/>
    <!-- Bottom-right architectural sketchbook grid & corner marks -->
    <path d="M1544 924 L1544 878 M1544 924 L1492 924"/>
    <path d="M1370 792 L1490 792 M1370 832 L1490 832 M1370 872 L1490 872 M1410 752 L1410 890 M1450 752 L1450 890" stroke="${p}" stroke-opacity="0.11" stroke-dasharray="4 6"/>
    <path d="M1486 730 Q1458 764 1430 788 M1458 758 Q1442 746 1448 730 Q1462 738 1458 758 Z" stroke="${a}" stroke-opacity="0.22"/>
  </g>

  <!-- Hand-drawn 4-point ink stars & nib flecks in outer margins -->
  <g class="twinkle" fill="none" stroke-linecap="round">
    <path d="M1436 196 V214 M1427 205 H1445" stroke="${p}" stroke-opacity="0.48" stroke-width="1.4"/>
    <path d="M174 786 V800 M167 793 H181" stroke="${a}" stroke-opacity="0.45" stroke-width="1.3"/>
    <path d="M1320 632 V644 M1314 638 H1326" stroke="${w}" stroke-opacity="0.42" stroke-width="1.3"/>
    <polygon points="1488,288 1493,280 1498,288 1493,296" fill="${p}" fill-opacity="0.32"/>
    <polygon points="122,520 126,514 130,520 126,526" fill="none" stroke="${a}" stroke-opacity="0.34" stroke-width="1.1"/>
  </g>

  <!-- Subtle ink dust motes -->
  <g fill="${p}" fill-opacity="0.32">
    <circle cx="1376" cy="142" r="2.0"/><circle cx="1518" cy="316" r="1.6"/><circle cx="1186" cy="116" r="1.5"/>
    <circle cx="108" cy="836" r="1.9"/><circle cx="294" cy="142" r="1.5"/><circle cx="1348" cy="696" r="1.8"/>
  </g>
</svg>
`;

  // Reading-column animated editorial layer: animated top-right seal + 11 rising ink motes + Desk Fox!
  const chatColSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 900" preserveAspectRatio="xMidYMid meet">
  <defs>
    <radialGradient id="dcc-glow" cx="50%" cy="100%" r="58%" fx="50%" fy="98%">
      <stop offset="0%" stop-color="${p}" stop-opacity="0.16"/>
      <stop offset="50%" stop-color="${a}" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="${b}" stop-opacity="0"/>
    </radialGradient>
    <style>
      .dcc-breathe { animation: dcc-b 7.5s ease-in-out infinite; transform-origin: 450px 850px; }
      .dcc-ring1 { animation: dcc-spin 28s steps(36, end) infinite; transform-origin: 688px 44px; }
      .dcc-ring2 { animation: dcc-spin-r 18s steps(24, end) infinite; transform-origin: 688px 44px; }
      .s-spark { animation: ss 4.2s steps(3, end) infinite; transform-origin: 874px 44px; }
      .r-far  { animation: rise-far 15s linear infinite; }
      .r-tall { animation: rise-tall 12.2s linear infinite; }
      .r-mid  { animation: rise-mid 9.8s linear infinite; }
      .r-low  { animation: rise-low 7.8s ease-in-out infinite; }
      @keyframes dcc-b { 0%,100% { opacity: 0.72; } 50% { opacity: 1; } }
      @keyframes dcc-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      @keyframes dcc-spin-r { from { transform: rotate(360deg); } to { transform: rotate(0deg); } }
      @keyframes ss { 0%,100% { opacity: 0.25; transform: rotate(0deg) scale(0.84); } 50% { opacity: 0.96; transform: rotate(10deg) scale(1.08); } }
      @keyframes rise-far  { 0% { transform: translateY(42px); opacity: 0; } 14% { opacity: 0.72; } 80% { opacity: 0.42; } 100% { transform: translateY(-270px); opacity: 0; } }
      @keyframes rise-tall { 0% { transform: translateY(38px); opacity: 0; } 16% { opacity: 0.68; } 78% { opacity: 0.40; } 100% { transform: translateY(-210px); opacity: 0; } }
      @keyframes rise-mid  { 0% { transform: translateY(34px); opacity: 0; } 18% { opacity: 0.64; } 76% { opacity: 0.36; } 100% { transform: translateY(-150px); opacity: 0; } }
      @keyframes rise-low  { 0% { transform: translateY(28px); opacity: 0; } 22% { opacity: 0.58; } 74% { opacity: 0.32; } 100% { transform: translateY(-96px); opacity: 0; } }
      @media (prefers-reduced-motion: reduce) {
        .dcc-breathe, .dcc-ring1, .dcc-ring2, .s-spark, .r-far, .r-tall, .r-mid, .r-low { animation: none; }
      }
    </style>
  </defs>

  <!-- Top-right editorial hand-inked seal emblem & Lee-Chujiu (初九) vermilion colophon chop -->
  <g>
    <circle class="dcc-ring1" cx="688" cy="44" r="21" fill="none" stroke="${p}" stroke-opacity="0.34" stroke-width="1.15" stroke-dasharray="10 5 3 5"/>
    <circle class="dcc-ring2" cx="688" cy="44" r="13" fill="none" stroke="${a}" stroke-opacity="0.44" stroke-width="1.0" stroke-dasharray="6 4"/>
    <circle cx="688" cy="44" r="3.4" fill="${p}" fill-opacity="0.88"/>
    <text x="718" y="39" fill="${p}" fill-opacity="0.86" font-family="Georgia, serif" font-size="10.2" letter-spacing="1.2">${badgeTop}</text>
    <text x="718" y="51" fill="${f}" fill-opacity="0.54" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="7.6" letter-spacing="0.8">BY LEE-CHUJIU · 初九</text>
    ${festLine ? `<text x="862" y="72" text-anchor="end" fill="${p}" fill-opacity="0.72" font-family="'Source Han Serif SC','Songti SC',SimSun,serif" font-size="9.4" letter-spacing="0.5">${festLine}</text>` : ''}
    <!-- Hand-carved vermilion chop seal (初九) -->
    <g transform="translate(836, 30)" opacity="0.82">
      <rect x="0" y="0" width="26" height="26" rx="3.2" fill="${p}" fill-opacity="0.86"/>
      <rect x="2.2" y="2.2" width="21.6" height="21.6" rx="1.8" fill="none" stroke="${b}" stroke-opacity="0.65" stroke-width="0.9"/>
      <text x="13" y="16.5" text-anchor="middle" fill="${b}" font-family="'Source Han Serif SC','Songti SC',SimSun,serif" font-size="10.2" font-weight="700">初九</text>
    </g>
    <g class="s-spark">
      <path d="M874 34 Q874 44 884 44 Q874 44 874 54 Q874 44 864 44 Q874 44 874 34 Z" fill="${p}" fill-opacity="0.85"/>
    </g>
    <circle cx="885" cy="36" r="1.4" fill="${w}" fill-opacity="0.72"/>
  </g>

  <!-- Soft bottom lamp aura + 11 rising hand-drawn ink motes above composer -->
  <ellipse class="dcc-breathe" cx="450" cy="862" rx="430" ry="125" fill="url(#dcc-glow)"/>

  <g class="r-far" style="animation-duration:15.2s;animation-delay:-2.1s"><polygon points="132,792 136,785 140,792 136,799" fill="${p}" fill-opacity="0.52"/></g>
  <g class="r-mid" style="animation-duration:10.4s;animation-delay:-6.8s"><rect x="218" y="780" width="6.5" height="6.5" transform="rotate(16 221 783)" fill="none" stroke="${f}" stroke-opacity="0.46" stroke-width="1.1"/></g>
  <g class="r-low" style="animation-duration:8.1s;animation-delay:-1.2s"><path d="M284 790 V800 M279 795 H289" stroke="${a}" stroke-width="1.2" stroke-linecap="round" stroke-opacity="0.62"/></g>
  <g class="r-tall" style="animation-duration:12.8s;animation-delay:-9.4s"><polygon points="366,786 370,780 374,786 370,792" fill="${a}" fill-opacity="0.48"/></g>
  <g class="r-far" style="animation-duration:16.0s;animation-delay:-4.7s"><polygon points="406,782 411,773 416,782 411,791" fill="none" stroke="${p}" stroke-width="1.1" stroke-opacity="0.65"/></g>
  <g class="r-low" style="animation-duration:7.6s;animation-delay:-5.3s"><circle cx="480" cy="794" r="2.2" fill="${w}" fill-opacity="0.54"/></g>
  <g class="r-tall" style="animation-duration:13.2s;animation-delay:-0.9s"><path d="M538 779 V791 M532 785 H544" stroke="${p}" stroke-width="1.15" stroke-linecap="round" stroke-opacity="0.58"/></g>
  <g class="r-mid" style="animation-duration:9.7s;animation-delay:-7.4s"><polygon points="610,790 614,783 618,790 614,797" fill="${p}" fill-opacity="0.5"/></g>
  <g class="r-far" style="animation-duration:14.6s;animation-delay:-11.6s"><rect x="660" y="779" width="7" height="7" transform="rotate(-14 663 782)" fill="none" stroke="${a}" stroke-width="1.1" stroke-opacity="0.62"/></g>
  <g class="r-low" style="animation-duration:8.4s;animation-delay:-3.8s"><circle cx="736" cy="795" r="2.1" fill="${p}" fill-opacity="0.48"/></g>
  <g class="r-mid" style="animation-duration:11.0s;animation-delay:-8.2s"><polygon points="794,787 798.5,779 803,787 798.5,795" fill="none" stroke="${w}" stroke-width="1.1" stroke-opacity="0.64"/></g>

  ${mascotGroup}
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
  if (rawBuf.length > MAX_RASTER_BYTES) throw new Error(`图片超过 4 MiB 限制（当前 ${(rawBuf.length / 1024 / 1024).toFixed(2)} MiB）`);

  if (prefix === 'home' && effect && effect !== 'none' && effect !== 'custom-svg') {
    if (mime === 'image/webp') writeAtomic(join(ASSETS_DIR, `home-${id}.webp`), rawBuf);
    const svgText = buildAnimatedHomeSvg({
      base64, mime, width: upload.width, height: upload.height, effect,
      primary: palette.primary, accent: palette.link, bg: palette.background, fg: palette.foreground,
      mascot: readMascotConfig()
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

/* ---------- Official agy CLI Usage Radar ---------- */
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
    try { writeAtomic(USAGE_CACHE_FILE, JSON.stringify(usageCache)); } catch {}
    return usageCache;
  })();
  try { return await usageInflight; } finally { usageInflight = null; }
}

/* ---------- Prefs & Local Secrets (API Micro-Chat) ---------- */
function readPrefs() {
  try { return JSON.parse(readFileSync(PREFS_FILE, 'utf8')); } catch { return {}; }
}
function writePrefs(patch) {
  const next = { ...readPrefs() };
  if (Number.isFinite(Number(patch?.stardust))) next.stardust = Math.max(0, Math.min(1e7, Math.floor(Number(patch.stardust))));
  if (patch?.studioPaper === 'dark' || patch?.studioPaper === 'light') next.studioPaper = patch.studioPaper;
  if (typeof patch?.autoSwitchByModel === 'boolean') next.autoSwitchByModel = patch.autoSwitchByModel;
  if (typeof patch?.activeElement === 'string' && /^[a-z0-9-]+$/i.test(patch.activeElement)) next.activeElement = patch.activeElement;
  if (typeof patch?.lastAutoElement === 'string' && /^[a-z0-9-]+$/i.test(patch.lastAutoElement)) next.lastAutoElement = patch.lastAutoElement;
  if (typeof patch?.foxCostume === 'string' && /^[a-zA-Z0-9_-]{1,24}$/.test(patch.foxCostume)) {
    next.foxCostume = patch.foxCostume;
  }
  if (patch?.tokenUnit === 'km' || patch?.tokenUnit === 'yi') {
    next.tokenUnit = patch.tokenUnit;
  }
  if (typeof patch?.autoLaunchFloat === 'boolean') next.autoLaunchFloat = patch.autoLaunchFloat;
  if (typeof patch?.autoDailyWallpaper === 'boolean') next.autoDailyWallpaper = patch.autoDailyWallpaper;
  if (typeof patch?.autoFestivalTheme === 'boolean') next.autoFestivalTheme = patch.autoFestivalTheme;
  if (typeof patch?.lastFestivalAutoApplied === 'string') next.lastFestivalAutoApplied = patch.lastFestivalAutoApplied.slice(0, 64);
  if (typeof patch?.activeFestivalId === 'string') next.activeFestivalId = patch.activeFestivalId.slice(0, 48);
  if (patch?.festivalBlessings && typeof patch.festivalBlessings === 'object' && !Array.isArray(patch.festivalBlessings)) {
    const clean = {};
    for (const [k, arr] of Object.entries(patch.festivalBlessings)) {
      if (!/^[a-z0-9_-]{1,40}$/i.test(k) || !Array.isArray(arr)) continue;
      clean[k] = arr.map(s => String(s || '').trim().slice(0, 140)).filter(Boolean).slice(0, 10);
    }
    next.festivalBlessings = clean;
  }
  if (Array.isArray(patch?.customFestivals)) {
    next.customFestivals = patch.customFestivals.slice(0, 20).map(cf => ({
      id: String(cf?.id || Date.now().toString(36)).replace(/[^a-z0-9_-]/gi, '').slice(0, 24),
      name: String(cf?.name || '').trim().slice(0, 20),
      shortSeal: String(cf?.shortSeal || cf?.name || '').trim().slice(0, 2),
      mmdd: /^\d{2}-\d{2}$/.test(String(cf?.mmdd || '').trim()) ? String(cf.mmdd).trim() : '',
      blessing: String(cf?.blessing || '').trim().slice(0, 140)
    })).filter(cf => cf.name && cf.mmdd && cf.blessing);
  }
  if (typeof patch?.lastDailyApplyDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(patch.lastDailyApplyDate)) {
    next.lastDailyApplyDate = patch.lastDailyApplyDate;
  }
  if (Array.isArray(patch?.favoriteIds)) {
    next.favoriteIds = [...new Set(patch.favoriteIds.map(x => sanitizeId(x)).filter(Boolean))].slice(0, 240);
  }
  if (Array.isArray(patch?.webLinks)) {
    next.webLinks = patch.webLinks.slice(0, 8).map(l => ({
      name: String(l?.name || '').trim().slice(0, 20),
      url: String(l?.url || '').trim().slice(0, 300)
    })).filter(l => l.name && /^https?:\/\//i.test(l.url));
  }
  writeAtomic(PREFS_FILE, JSON.stringify(next, null, 2));
  return next;
}

function readSecretsRaw() {
  const envKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
  let stored = {};
  try { stored = JSON.parse(readFileSync(SECRETS_FILE, 'utf8')); } catch {}
  return {
    provider: stored.provider === 'openai' ? 'openai' : 'gemini',
    apiKey: String(stored.apiKey || envKey || '').trim(),
    fromEnv: !stored.apiKey && Boolean(envKey),
    model: String(stored.model || (stored.provider === 'openai' ? 'gpt-4o-mini' : 'gemini-4-hydrogen')).trim(),
    baseUrl: String(stored.baseUrl || '').trim(),
    systemPrompt: String(stored.systemPrompt || '你是一个简洁、友好、擅长编程与创意问答的中文助手。').trim()
  };
}

function readChatConfigPublic() {
  const raw = readSecretsRaw();
  const k = raw.apiKey;
  const maskedKey = k ? (k.length > 10 ? `${k.slice(0, 4)}••••${k.slice(-4)}` : '••••••') : '';
  return {
    provider: raw.provider,
    hasKey: Boolean(k),
    fromEnv: raw.fromEnv,
    maskedKey,
    model: raw.model,
    baseUrl: raw.baseUrl,
    systemPrompt: raw.systemPrompt
  };
}

function saveChatConfig(data) {
  const prev = readSecretsRaw();
  const provider = data?.provider === 'openai' ? 'openai' : 'gemini';
  let apiKey = prev.apiKey;
  if (data?.clearKey) apiKey = '';
  else if (typeof data?.apiKey === 'string' && data.apiKey.trim()) apiKey = data.apiKey.trim();

  const next = {
    provider,
    apiKey,
    model: String(data?.model || (provider === 'openai' ? 'gpt-4o-mini' : 'gemini-4-hydrogen')).trim().slice(0, 100),
    baseUrl: String(data?.baseUrl || '').trim().replace(/\/+$/, '').slice(0, 240),
    systemPrompt: String(data?.systemPrompt || prev.systemPrompt).trim().slice(0, 600)
  };
  writeAtomic(SECRETS_FILE, JSON.stringify(next, null, 2));
  return jsonResponse({ ok: true, chatConfig: readChatConfigPublic() });
}

function extractGeminiInteractionText(json) {
  const parts = [];
  if (Array.isArray(json?.steps)) {
    for (const st of json.steps) {
      if (st?.type === 'model_output' && Array.isArray(st.content)) {
        for (const c of st.content) if (c?.type === 'text' && typeof c.text === 'string') parts.push(c.text);
      }
    }
  }
  if (!parts.length && Array.isArray(json?.outputs)) {
    for (const o of json.outputs) if (o?.type === 'text' && typeof o.text === 'string') parts.push(o.text);
  }
  if (!parts.length && typeof json?.output_text === 'string') parts.push(json.output_text);
  return parts.join('\n').trim();
}

async function handleApiChatSend(data) {
  const t0 = Date.now();
  const cfg = readSecretsRaw();
  if (!cfg.apiKey) return jsonResponse({ error: '请先点「⚙ API 设置」填入你的 API Key' }, 400);

  const messages = Array.isArray(data?.messages) ? data.messages.filter(m => m && typeof m.text === 'string' && m.text.trim()).slice(-20) : [];
  if (!messages.length) return jsonResponse({ error: '请输入要发送的消息' }, 400);

  try {
    if (cfg.provider === 'openai') {
      const root = (cfg.baseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
      const url = root.endsWith('/chat/completions') ? root : `${root}/chat/completions`;
      const payload = {
        model: cfg.model,
        messages: [
          ...(cfg.systemPrompt ? [{ role: 'system', content: cfg.systemPrompt }] : []),
          ...messages.map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.text }))
        ]
      };
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.apiKey}` },
        body: JSON.stringify(payload)
      });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok) return jsonResponse({ error: json?.error?.message || `API 错误 (${resp.status})` }, 400);
      const reply = String(json?.choices?.[0]?.message?.content || '').trim();
      if (!reply) return jsonResponse({ error: '模型返回为空' }, 502);
      return jsonResponse({ ok: true, reply, model: cfg.model, elapsedMs: Date.now() - t0 });
    }

    // Official Gemini API: try Interactions API first, fall back cleanly to generateContent for proxies/older models
    const base = (cfg.baseUrl || 'https://generativelanguage.googleapis.com').replace(/\/+$/, '');
    const lastUser = messages[messages.length - 1].text;
    const prevId = typeof data?.previousInteractionId === 'string' && data.previousInteractionId ? data.previousInteractionId : null;

    const interBody = {
      model: cfg.model,
      input: prevId ? lastUser : messages.map(m => `${m.role === 'assistant' ? 'Assistant' : 'User'}: ${m.text}`).join('\n\n'),
      ...(prevId ? { previous_interaction_id: prevId } : {}),
      ...(cfg.systemPrompt && !prevId ? { system_instruction: cfg.systemPrompt } : {})
    };
    const interRes = await fetch(`${base}/v1beta/interactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': cfg.apiKey },
      body: JSON.stringify(interBody)
    });
    if (interRes.ok) {
      const json = await interRes.json().catch(() => ({}));
      const reply = extractGeminiInteractionText(json);
      if (reply) return jsonResponse({ ok: true, reply, interactionId: json.id || null, model: cfg.model, elapsedMs: Date.now() - t0 });
    }

    // Fallback to classic generateContent (compatible with proxies & all Gemini models)
    const gcUrl = `${base}/v1beta/models/${encodeURIComponent(cfg.model)}:generateContent`;
    const gcBody = {
      ...(cfg.systemPrompt ? { system_instruction: { parts: [{ text: cfg.systemPrompt }] } } : {}),
      contents: messages.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.text }] }))
    };
    const gcRes = await fetch(gcUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': cfg.apiKey },
      body: JSON.stringify(gcBody)
    });
    const gcJson = await gcRes.json().catch(() => ({}));
    if (!gcRes.ok) return jsonResponse({ error: gcJson?.error?.message || `Gemini API 错误 (${gcRes.status})` }, 400);
    const reply = (gcJson?.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim();
    if (!reply) return jsonResponse({ error: 'Gemini 返回为空' }, 502);
    return jsonResponse({ ok: true, reply, model: cfg.model, elapsedMs: Date.now() - t0 });
  } catch (err) {
    return jsonResponse({ error: `网络请求失败：${err?.message || err}` }, 502);
  }
}

/* ---------- Mascot Save & Main Window Sync ---------- */
function saveMascot(data) {
  try {
    const prev = readMascotConfig();
    const preset = ['doodle', 'astronaut', 'cat', 'ghost', 'pixel', 'custom'].includes(data?.preset) ? data.preset : prev.preset;
    const name = String(data?.name || prev.name || '炭笔小灵').trim().slice(0, 20);
    const motionMode = ['action', 'boil', 'still'].includes(data?.motionMode) ? data.motionMode : prev.motionMode;
    const showInMainWindow = data?.showInMainWindow !== undefined ? Boolean(data.showInMainWindow) : prev.showInMainWindow;
    const position = ['bottom-left', 'bottom-right', 'top-right'].includes(data?.position) ? data.position : prev.position;
    const scale = Math.max(0.65, Math.min(1.5, Number(data?.scale ?? prev.scale) || 1));
    const paperGrain = ['none', 'soft', 'rich'].includes(data?.paperGrain) ? data.paperGrain : prev.paperGrain;
    const quotes = Array.isArray(data?.quotes)
      ? data.quotes.map(s => String(s || '').trim().slice(0, 60)).filter(Boolean).slice(0, 20)
      : prev.quotes;

    const cleanGrid = g => Array.isArray(g) && g.length === 12
      ? g.map(r => String(r || '.'.repeat(12)).slice(0, 12).padEnd(12, '.'))
      : null;
    const pixelFrameA = cleanGrid(data?.pixelFrameA) || prev.pixelFrameA;
    const pixelFrameB = cleanGrid(data?.pixelFrameB) || prev.pixelFrameB;

    let customImageRel = prev.customImageRel || '';
    if (data?.clearCustomImage) {
      customImageRel = '';
    } else if (data?.customUpload?.base64) {
      const mime = String(data.customUpload.mime || '').toLowerCase();
      const extMap = { 'image/png': '.png', 'image/webp': '.webp', 'image/svg+xml': '.svg', 'image/jpeg': '.jpg' };
      const ext = extMap[mime];
      if (!ext) return jsonResponse({ error: '吉祥物图片仅支持 PNG / WebP / SVG / JPG' }, 400);
      const buf = Buffer.from(String(data.customUpload.base64), 'base64');
      if (buf.length > 180 * 1024) return jsonResponse({ error: '自定义吉祥物图片请控制在 180 KiB 以内（已自动压缩，如仍过大请换小图）' }, 400);
      if (ext === '.svg') {
        const err = validateSvgText(buf.toString('utf8'));
        if (err) return jsonResponse({ error: err }, 400);
      }
      customImageRel = `assets/custom-mascot${ext}`;
      writeAtomic(join(PLUGIN_ROOT, customImageRel), buf);
    }

    const toSave = { preset, name, motionMode, showInMainWindow, position, scale, paperGrain, quotes, pixelFrameA, pixelFrameB, customImageRel };
    writeAtomic(MASCOT_FILE, JSON.stringify(toSave, null, 2));
    const fullMascot = readMascotConfig();

    // Always sync custom mascot to the unified DIY Theme Studio canvas (both Dark & Light!)
    const targets = data?.syncThemeId && !['diy-studio', 'diy-studio-light'].includes(sanitizeId(data.syncThemeId))
      ? [sanitizeId(data.syncThemeId)]
      : ['diy-studio', 'diy-studio-light'];
    for (const tid of targets) {
      const found = findThemeFileById(tid);
      if (!found) continue;
      const theme = found.data;
      const { chatSvg, chatColSvg } = buildAutoChatSvgs({
        id: theme.id, label: theme.label,
        primary: theme.seeds?.primary, accent: theme.seeds?.link,
        warning: theme.seeds?.warning, bg: theme.seeds?.background, fg: theme.seeds?.foreground,
        mascot: fullMascot
      });
      const chatRel = `assets/chat-${theme.id}.svg`;
      const colRel = `assets/chatcol-${theme.id}.svg`;
      writeAtomic(join(PLUGIN_ROOT, colRel), chatColSvg);
      theme.wallpapers = theme.wallpapers || {};
      if (!theme.wallpapers.chat?.src || theme.wallpapers.chat.src.endsWith('.svg')) {
        writeAtomic(join(PLUGIN_ROOT, chatRel), chatSvg);
        theme.wallpapers.chat = { src: chatRel, rendering: 'auto', opacity: theme.wallpapers.chat?.opacity ?? 0.95 };
      }
      theme.wallpapers.chatColumn = { src: colRel, rendering: 'auto', opacity: 0.94 };
      writeAtomic(found.fullPath, JSON.stringify(theme, null, 2) + '\n');
    }

    return jsonResponse({ ok: true, mascot: fullMascot, state: listState() });
  } catch (err) {
    return jsonResponse({ error: err?.message || '保存吉祥物配置失败' }, 400);
  }
}

/* ---------- Core Studio State & Theme/Gallery Actions ---------- */
function listState() {
  const prefs = readPrefs();
  return {
    pluginDir: 'antigravity-theme-studio',
    themes: listThemes(),
    gallery: listGallery(),
    mascot: readMascotConfig(),
    chatConfig: readChatConfigPublic(),
    favoriteIds: Array.isArray(prefs.favoriteIds) ? prefs.favoriteIds : [],
    favoritedOnlineIds: getFavoritedOnlineIds(PLUGIN_ROOT),
    autoLaunchFloat: Boolean(prefs.autoLaunchFloat),
    autoDailyWallpaper: Boolean(prefs.autoDailyWallpaper),
    autoFestivalTheme: prefs.autoFestivalTheme !== false,
    todayFestival: detectTodayFestival(prefs)
  };
}

function getThemePreview(data) {
  const id = sanitizeId(data?.id);
  if (!id) return { homeDataUrl: '', chatDataUrl: '' };
  const found = findThemeFileById(id);
  if (!found) return { homeDataUrl: '', chatDataUrl: '' };
  return { id, homeDataUrl: assetToDataUrl(found.data.wallpapers?.home?.src || ''), chatDataUrl: assetToDataUrl(found.data.wallpapers?.chat?.src || '') };
}

function applyGalleryWallpaper(data) {
  try {
    const wallpaperId = sanitizeId(data?.wallpaperId);
    const targetThemeId = sanitizeId(data?.themeId || 'diy-studio') || 'diy-studio';
    const surface = String(data?.surface || 'both');
    const syncPalette = Boolean(data?.syncPalette);
    const effect = String(data?.effect || 'hand-drawn');

    const wp = readGalleryManifest().find(item => item.id === wallpaperId);
    if (!wp) return jsonResponse({ error: '未找到该壁纸' }, 404);
    const found = findThemeFileById(targetThemeId) || findThemeFileById('diy-studio');
    if (!found) return jsonResponse({ error: '目标主题不存在' }, 404);

    const applyToFound = (targetFound, allowPalette) => {
      const theme = targetFound.data;
      const lockedMode = theme.id === 'diy-studio-light' ? 'light' : theme.id === 'diy-studio' ? 'dark' : theme.mode;
      theme.wallpapers = theme.wallpapers || {};

      // Never flip diy-studio's dark/light mode, otherwise Antigravity drops it from the active mode's Preset list!
      if (allowPalette && syncPalette && wp.palette && wp.palette.mode === lockedMode) {
        theme.seeds = { ...(theme.seeds || {}), ...(wp.palette.seeds || {}) };
        if (wp.palette.syntax) theme.syntax = { ...(theme.syntax || {}), ...wp.palette.syntax };
      }
      theme.mode = lockedMode;

      if (surface === 'both') {
        theme.wallpapers.home = { src: wp.src, rendering: 'auto', opacity: lockedMode === 'light' ? 0.92 : 0.96 };
        theme.wallpapers.chat = { src: wp.src, rendering: 'auto', opacity: Number(data?.chatOpacity ?? (lockedMode === 'light' ? 0.22 : 0.28)) };
        const { chatColSvg } = buildAutoChatSvgs({
          id: theme.id, label: theme.label, primary: theme.seeds?.primary, accent: theme.seeds?.link,
          warning: theme.seeds?.warning, bg: theme.seeds?.background, fg: theme.seeds?.foreground
        });
        writeAtomic(join(ASSETS_DIR, `chatcol-${theme.id}.svg`), chatColSvg);
        theme.wallpapers.chatColumn = { src: `assets/chatcol-${theme.id}.svg`, rendering: 'auto', opacity: 0.92 };
      } else if (surface === 'home-4k') {
        theme.wallpapers.home = { src: wp.src, rendering: 'auto', opacity: lockedMode === 'light' ? 0.92 : 0.96 };
        if (allowPalette && syncPalette) {
          const { chatSvg, chatColSvg } = buildAutoChatSvgs({
            id: theme.id, label: theme.label, primary: theme.seeds?.primary, accent: theme.seeds?.link,
            warning: theme.seeds?.warning, bg: theme.seeds?.background, fg: theme.seeds?.foreground
          });
          writeAtomic(join(ASSETS_DIR, `chat-${theme.id}.svg`), chatSvg);
          writeAtomic(join(ASSETS_DIR, `chatcol-${theme.id}.svg`), chatColSvg);
          theme.wallpapers.chat = { src: `assets/chat-${theme.id}.svg`, rendering: 'auto', opacity: 0.95 };
          theme.wallpapers.chatColumn = { src: `assets/chatcol-${theme.id}.svg`, rendering: 'auto', opacity: 0.94 };
        }
      } else if (surface === 'home-svg') {
        if (wp.animatedSvg && safeAssetPath(wp.animatedSvg) && existsSync(safeAssetPath(wp.animatedSvg))) {
          theme.wallpapers.home = { src: wp.animatedSvg, rendering: 'auto', opacity: 0.96 };
        } else if (data?.svgUpload?.base64) {
          const src = saveUploadedAsset({ prefix: 'home', id: theme.id, upload: data.svgUpload, effect, palette: theme.seeds || {} });
          theme.wallpapers.home = { src, rendering: 'auto', opacity: 0.96 };
        } else {
          theme.wallpapers.home = { src: wp.src, rendering: 'auto', opacity: 0.96 };
        }
      } else if (surface === 'chat') {
        theme.wallpapers.chat = { src: wp.src, rendering: 'auto', opacity: Number(data?.chatOpacity ?? (lockedMode === 'light' ? 0.22 : 0.28)) };
      }
      writeAtomic(targetFound.fullPath, JSON.stringify(theme, null, 2) + '\n');
    };

    applyToFound(found, true);
    // Mirror wallpaper onto paired light/dark DIY Theme Studio canvas so both modes stay in sync!
    if (found.data.id === 'diy-studio') {
      const pair = findThemeFileById('diy-studio-light');
      if (pair) applyToFound(pair, true);
    } else if (found.data.id === 'diy-studio-light') {
      const pair = findThemeFileById('diy-studio');
      if (pair) applyToFound(pair, true);
    }

    return jsonResponse({ ok: true, id: found.data.id, state: listState() });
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
    if (rawBuf.length > MAX_RASTER_BYTES) return jsonResponse({ error: `壁纸超过 4 MiB 上限` }, 400);

    const relSrc = `assets/wallpapers/${id}${ext}`;
    writeAtomic(join(PLUGIN_ROOT, relSrc), rawBuf);
    let relThumb = relSrc;
    if (data?.thumbBase64) {
      relThumb = `assets/wallpapers/thumbs/${id}.webp`;
      writeAtomic(join(PLUGIN_ROOT, relThumb), Buffer.from(String(data.thumbBase64), 'base64'));
    }

    const gallery = readGalleryManifest().filter(item => item.id !== id);
    gallery.unshift({
      id, title, category,
      resolution: `${Number(data?.width) || 3840}×${Number(data?.height) || 2160}`,
      custom: true, src: relSrc, thumb: relThumb, defaultEffect: 'hand-drawn',
      story: {
        location: String(data?.story?.location || '个人珍藏 · 本地导入').slice(0, 40),
        mood: String(data?.story?.mood || '专属定制 · 4K').slice(0, 32),
        time: String(data?.story?.time || '随时欣赏').slice(0, 32),
        blurb: String(data?.story?.blurb || '用户通过 DIY 主题工坊拖入收藏的 4K 高清壁纸。点下方可随时编辑这张壁纸背后的故事。').slice(0, 220),
        credit: '用户自定义收藏'
      }
    });
    writeGalleryManifest(gallery);
    return jsonResponse({ ok: true, id, state: listState() });
  } catch (err) {
    return jsonResponse({ error: err?.message || '入库失败' }, 400);
  }
}

function updateGalleryStory(data) {
  try {
    const id = sanitizeId(data?.id);
    const gallery = readGalleryManifest();
    const item = gallery.find(w => w.id === id);
    if (!item) return jsonResponse({ error: '未找到该壁纸' }, 404);
    item.story = {
      location: String(data?.location || item.story?.location || '').trim().slice(0, 48),
      mood: String(data?.mood || item.story?.mood || '').trim().slice(0, 36),
      time: String(data?.time || item.story?.time || '').trim().slice(0, 36),
      blurb: String(data?.blurb || item.story?.blurb || '').trim().slice(0, 240),
      credit: String(data?.credit || item.story?.credit || '').trim().slice(0, 60)
    };
    writeGalleryManifest(gallery);
    return jsonResponse({ ok: true, state: listState() });
  } catch (err) {
    return jsonResponse({ error: err?.message || '保存故事失败' }, 400);
  }
}

function deleteGalleryWallpaper(data) {
  try {
    const id = sanitizeId(data?.id);
    const gallery = readGalleryManifest();
    const item = gallery.find(w => w.id === id);
    if (!item) return jsonResponse({ error: '未找到该壁纸' }, 404);
    if (!item.custom && !item.favorited) return jsonResponse({ error: '内置 4K 精选壁纸不支持删除' }, 400);
    writeGalleryManifest(gallery.filter(w => w.id !== id));
    const prefs = readPrefs();
    if (Array.isArray(prefs.favoriteIds) && prefs.favoriteIds.includes(id)) {
      writePrefs({ favoriteIds: prefs.favoriteIds.filter(x => x !== id) });
    }
    const full = safeAssetPath(item.src);
    if (full && existsSync(full)) try { unlinkSync(full); } catch {}
    const thumbFull = item.thumb ? safeAssetPath(item.thumb) : null;
    if (thumbFull && thumbFull !== full && existsSync(thumbFull)) try { unlinkSync(thumbFull); } catch {}
    return jsonResponse({ ok: true, state: listState() });
  } catch (err) {
    return jsonResponse({ error: err?.message || '删除壁纸失败' }, 400);
  }
}

function applyRelSrcToDiyCanvas(relSrc, surface = 'both') {
  const targets = ['diy-studio', 'diy-studio-light'];
  for (const tid of targets) {
    const found = findThemeFileById(tid);
    if (!found) continue;
    const theme = found.data;
    const lockedMode = tid === 'diy-studio-light' ? 'light' : 'dark';
    theme.mode = lockedMode;
    theme.wallpapers = theme.wallpapers || {};
    if (surface === 'both') {
      theme.wallpapers.home = { src: relSrc, rendering: 'auto', opacity: lockedMode === 'light' ? 0.92 : 0.96 };
      theme.wallpapers.chat = { src: relSrc, rendering: 'auto', opacity: lockedMode === 'light' ? 0.22 : 0.28 };
      const { chatColSvg } = buildAutoChatSvgs({
        id: theme.id, label: theme.label, primary: theme.seeds?.primary, accent: theme.seeds?.link,
        warning: theme.seeds?.warning, bg: theme.seeds?.background, fg: theme.seeds?.foreground
      });
      writeAtomic(join(ASSETS_DIR, `chatcol-${theme.id}.svg`), chatColSvg);
      theme.wallpapers.chatColumn = { src: `assets/chatcol-${theme.id}.svg`, rendering: 'auto', opacity: 0.92 };
    } else if (surface === 'home-4k') {
      theme.wallpapers.home = { src: relSrc, rendering: 'auto', opacity: lockedMode === 'light' ? 0.92 : 0.96 };
    } else if (surface === 'chat') {
      theme.wallpapers.chat = { src: relSrc, rendering: 'auto', opacity: lockedMode === 'light' ? 0.22 : 0.28 };
    }
    writeAtomic(found.fullPath, JSON.stringify(theme, null, 2) + '\n');
  }
}

async function handleOnlineFeed(data) {
  try {
    const mode = ['daily', 'bing', 'general', 'anime', 'people', 'random'].includes(data?.mode) ? data.mode : 'daily';
    const page = Math.max(1, Math.min(2000, Number(data?.page) || 1));
    const force = data?.force === '1' || data?.force === true;
    const feed = await getOnlineFeed(PLUGIN_ROOT, { mode, page, force });
    return jsonResponse({ ...feed, favoritedOnlineIds: getFavoritedOnlineIds(PLUGIN_ROOT) });
  } catch (err) {
    return jsonResponse({ error: err?.message || '获取今日 4K 壁纸失败' }, 502);
  }
}

async function handleOnlineApply(data) {
  try {
    const item = data?.item;
    if (!item?.fullUrl) return jsonResponse({ error: '缺少壁纸下载地址' }, 400);
    const surface = String(data?.surface || 'both');
    // If already permanently favorited, reuse permanent asset instead of duplicating in daily/
    const favId = 'fav-' + sanitizeId(item.id || '');
    const existingFav = readGalleryManifest().find(w => w.id === favId);
    let relSrc = existingFav?.src || '';
    if (!relSrc || !safeAssetPath(relSrc) || !existsSync(safeAssetPath(relSrc))) {
      const dl = await downloadDailyWallpaper(PLUGIN_ROOT, item);
      relSrc = dl.relSrc;
    }
    applyRelSrcToDiyCanvas(relSrc, surface);
    return jsonResponse({ ok: true, relSrc, title: item.title || '今日 4K 壁纸', state: listState() });
  } catch (err) {
    return jsonResponse({ error: err?.message || '应用今日 4K 壁纸失败' }, 400);
  }
}

async function handleOnlineFavorite(data) {
  try {
    const item = data?.item;
    if (!item?.fullUrl) return jsonResponse({ error: '缺少壁纸信息' }, 400);
    const res = await saveFavoriteOnlineWallpaper(PLUGIN_ROOT, item);
    const prefs = readPrefs();
    const favs = Array.isArray(prefs.favoriteIds) ? prefs.favoriteIds : [];
    if (!favs.includes(res.entry.id)) {
      writePrefs({ favoriteIds: [res.entry.id, ...favs] });
    }
    if (data?.apply) {
      applyRelSrcToDiyCanvas(res.entry.src, 'both');
    }
    return jsonResponse({
      ok: true,
      alreadySaved: res.alreadySaved,
      entry: res.entry,
      favoritedOnlineIds: getFavoritedOnlineIds(PLUGIN_ROOT),
      state: listState()
    });
  } catch (err) {
    return jsonResponse({ error: err?.message || '收藏 4K 壁纸失败' }, 400);
  }
}

function handleToggleGalleryFavorite(data) {
  try {
    const id = sanitizeId(data?.id);
    if (!id) return jsonResponse({ error: '无效的壁纸 ID' }, 400);
    const prefs = readPrefs();
    const favs = new Set(Array.isArray(prefs.favoriteIds) ? prefs.favoriteIds : []);
    const gallery = readGalleryManifest();
    const item = gallery.find(w =>
      w.id === id ||
      (id.startsWith('fav-') && w.onlineId && ('fav-' + w.onlineId) === id) ||
      (id.startsWith('fav-') && typeof w.id === 'string' && w.id.startsWith('fav-') && id.startsWith(w.id) && w.id.length >= 36)
    );
    if (!item) return jsonResponse({ error: '未找到该壁纸' }, 404);
    const actualId = item.id;

    let favorited;
    if (favs.has(actualId) || (item.favorited && !favs.has(actualId) && !data?.forceAdd)) {
      favs.delete(actualId);
      favorited = false;
      // If unfavoriting an online-collected fav-* item, cleanly remove it from permanent manifest if not currently worn
      if (item.favorited && actualId.startsWith('fav-')) {
        const darkSrc = findThemeFileById('diy-studio')?.data?.wallpapers?.home?.src || '';
        if (darkSrc !== item.src) {
          writeGalleryManifest(gallery.filter(w => w.id !== actualId));
          const full = safeAssetPath(item.src);
          if (full && existsSync(full)) try { unlinkSync(full); } catch {}
          const tFull = item.thumb ? safeAssetPath(item.thumb) : null;
          if (tFull && tFull !== full && existsSync(tFull)) try { unlinkSync(tFull); } catch {}
        } else {
          item.favorited = false;
          writeGalleryManifest(gallery);
        }
      }
    } else {
      favs.add(actualId);
      favorited = true;
    }
    writePrefs({ favoriteIds: [...favs] });
    return jsonResponse({ ok: true, id: actualId, favorited, favoritedOnlineIds: getFavoritedOnlineIds(PLUGIN_ROOT), state: listState() });
  } catch (err) {
    return jsonResponse({ error: err?.message || '更新收藏状态失败' }, 400);
  }
}

async function applyFestivalById(festivalId, { preferOnline = false, syncCrew = false } = {}) {
  const prefs = readPrefs();
  const fest = getFestivalById(festivalId, prefs) || detectTodayFestival(prefs);
  if (!fest) throw new Error('未找到对应的节日配置');
  const wp = await resolveFestivalWallpaper(PLUGIN_ROOT, fest, { preferOnline });
  const blessing = fest.blessings?.[0] || `${fest.name}快乐！`;
  const firstClause = (blessing.match(/^[^。！？!?]+[。！？!?]?/) || [blessing])[0].trim();
  const shortBlessing = firstClause.length <= 28 ? firstClause : firstClause.slice(0, 27) + '…';
  const bannerLine = `${fest.name} · ${shortBlessing}`;
  for (const [mode, fname] of [['dark', '00-diy-studio.json'], ['light', '00b-diy-studio-light.json']]) {
    const tid = mode === 'light' ? 'diy-studio-light' : 'diy-studio';
    const pal = mode === 'light' ? fest.light : fest.dark;
    const colRel = `assets/chatcol-${tid}.svg`;
    const { chatColSvg } = buildAutoChatSvgs({
      id: tid, label: 'DIY 主题工坊',
      primary: pal.seeds.primary, accent: pal.seeds.link, warning: pal.seeds.warning,
      bg: pal.seeds.background, fg: pal.seeds.foreground,
      festivalBanner: bannerLine
    });
    writeAtomic(join(PLUGIN_ROOT, colRel), chatColSvg);
    const themeJson = buildFestivalThemeJson(fest, mode, wp.relSrc, colRel);
    writeAtomic(join(THEMES_DIR, fname), JSON.stringify(themeJson, null, 2) + '\n');
  }
  const patch = { activeFestivalId: fest.id };
  if (syncCrew && fest.clawdCrew) patch.foxCostume = fest.clawdCrew;
  writePrefs(patch);
  return { festival: fest, wallpaperSrc: wp.relSrc, fromOnline: wp.fromOnline, blessing };
}

function readFestivalPayload() {
  const prefs = readPrefs();
  return {
    ok: true,
    today: detectTodayFestival(prefs),
    autoFestivalTheme: prefs.autoFestivalTheme !== false,
    activeFestivalId: prefs.activeFestivalId || '',
    festivals: listAllFestivals(prefs)
  };
}

async function handleFestivalApply(data) {
  try {
    const id = String(data?.id || '').trim();
    const res = await applyFestivalById(id, {
      preferOnline: Boolean(data?.preferOnline),
      syncCrew: Boolean(data?.syncCrew)
    });
    return jsonResponse({ ok: true, ...res, ...readFestivalPayload(), state: listState() });
  } catch (err) {
    return jsonResponse({ error: err?.message || '切换节日主题失败' }, 400);
  }
}

function handleFestivalBlessing(data) {
  try {
    const prefs = readPrefs();
    const action = String(data?.action || 'add');
    if (action === 'add-custom') {
      const name = String(data?.name || '').trim().slice(0, 20);
      const mmdd = String(data?.mmdd || '').trim();
      const blessing = String(data?.blessing || '').trim().slice(0, 140);
      if (!name || !/^\d{2}-\d{2}$/.test(mmdd) || !blessing) {
        return jsonResponse({ error: '请填写节日名称、日期（如 08-18）和祝福语' }, 400);
      }
      const list = Array.isArray(prefs.customFestivals) ? [...prefs.customFestivals] : [];
      list.unshift({ id: Date.now().toString(36), name, shortSeal: name.slice(0, 2), mmdd, blessing });
      writePrefs({ customFestivals: list });
      return jsonResponse({ ok: true, ...readFestivalPayload() });
    }
    const festId = String(data?.festivalId || '').trim();
    const text = String(data?.text || '').trim().slice(0, 140);
    if (!festId) return jsonResponse({ error: '缺少节日 ID' }, 400);
    const map = { ...(prefs.festivalBlessings || {}) };
    const cur = Array.isArray(map[festId]) ? [...map[festId]] : [];
    if (action === 'remove') {
      map[festId] = cur.filter(s => s !== text);
    } else {
      if (!text) return jsonResponse({ error: '请先写一句祝福语' }, 400);
      if (!cur.includes(text)) cur.unshift(text);
      map[festId] = cur.slice(0, 10);
    }
    writePrefs({ festivalBlessings: map });
    return jsonResponse({ ok: true, ...readFestivalPayload() });
  } catch (err) {
    return jsonResponse({ error: err?.message || '保存祝福语失败' }, 400);
  }
}

async function runStartupAutomation() {
  try { purgeExpiredDailyWallpapers(PLUGIN_ROOT); } catch {}
  const prefs = readPrefs();
  if (prefs.autoLaunchFloat && process.platform === 'win32') {
    setTimeout(() => {
      try { launchFloatingFox(false); } catch {}
    }, 1600);
  }
  const todayFest = prefs.autoFestivalTheme !== false ? detectTodayFestival(prefs) : null;
  const festStamp = todayFest ? `${todayFest.todayKey}:${todayFest.id}` : '';
  if (todayFest && prefs.lastFestivalAutoApplied !== festStamp) {
    setTimeout(async () => {
      try {
        await applyFestivalById(todayFest.id, { preferOnline: false, syncCrew: false });
        writePrefs({ lastFestivalAutoApplied: festStamp });
      } catch {}
    }, 1200);
    return;
  }
  const today = todayKey();
  if (prefs.autoDailyWallpaper && prefs.lastDailyApplyDate !== today) {
    setTimeout(async () => {
      try {
        let feed = null;
        try { feed = await getOnlineFeed(PLUGIN_ROOT, { mode: 'bing', page: 1 }); } catch {}
        if (!feed?.items?.length) feed = await getOnlineFeed(PLUGIN_ROOT, { mode: 'daily', page: 1 });
        const first = feed?.items?.[0];
        if (first) {
          const dl = await downloadDailyWallpaper(PLUGIN_ROOT, first);
          applyRelSrcToDiyCanvas(dl.relSrc, 'both');
          writePrefs({ lastDailyApplyDate: today });
        }
      } catch {}
    }, 2400);
  }
}

function createThemeFromGallery(data) {
  try {
    const wp = readGalleryManifest().find(w => w.id === sanitizeId(data?.wallpaperId));
    if (!wp) return jsonResponse({ error: '未找到该壁纸' }, 404);
    const suffix = Math.floor(10 + Math.random() * 89);
    const id = sanitizeId(`${wp.id}-theme-${suffix}`);
    const label = `${wp.title} · 4K`;
    const seeds = wp.palette?.seeds || {
      background: '#1B1917', foreground: '#EFE9DF', primary: '#DE7356', primaryForeground: '#19120E',
      codeForeground: '#F0A882', sidebar: '#151311', card: '#24211E', homeGlow: '#DE735626',
      border: '#C8B9A626', cardBorder: '#DE735638', link: '#E5A27C', success: '#6BBF8E', warning: '#E5B567', error: '#E57373'
    };
    const { chatSvg, chatColSvg } = buildAutoChatSvgs({
      id, label, primary: seeds.primary, accent: seeds.link, warning: seeds.warning, bg: seeds.background, fg: seeds.foreground
    });
    writeAtomic(join(ASSETS_DIR, `chat-${id}.svg`), chatSvg);
    writeAtomic(join(ASSETS_DIR, `chatcol-${id}.svg`), chatColSvg);
    const themeObj = {
      id, label, mode: wp.palette?.mode === 'light' ? 'light' : 'dark', seeds,
      ...(wp.palette?.syntax ? { syntax: wp.palette.syntax } : {}),
      wallpapers: {
        home: { src: wp.src, rendering: 'auto', opacity: 0.96 },
        chat: { src: `assets/chat-${id}.svg`, rendering: 'auto', opacity: 0.95 },
        chatColumn: { src: `assets/chatcol-${id}.svg`, rendering: 'auto', opacity: 0.94 }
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
    if (RESERVED_LABELS.has(label.toLowerCase())) return jsonResponse({ error: `"${label}" 是内置保留名称` }, 400);

    const mode = String(data?.mode || 'dark').toLowerCase() === 'light' ? 'light' : 'dark';
    const found = findThemeFileById(id);
    const targetPath = found ? found.fullPath : join(THEMES_DIR, `${id}.json`);
    const existing = found ? found.data : null;

    const rawSeeds = data?.seeds || {};
    const seeds = {};
    for (const k of ['background', 'foreground', 'primary', 'primaryForeground', 'codeForeground']) if (isHex6(rawSeeds[k])) seeds[k] = rawSeeds[k].trim();
    for (const k of ['sidebar', 'card', 'homeGlow', 'border', 'cardBorder', 'link', 'success', 'warning', 'error', 'sidebarStrong', 'cardStrong', 'borderStrong', 'cardBorderStrong']) if (isHex6or8(rawSeeds[k])) seeds[k] = rawSeeds[k].trim();
    if (!seeds.background || !seeds.foreground || !seeds.primary) return jsonResponse({ error: '背景色、文字色、主色必须是有效的 #RRGGBB' }, 400);

    const syntax = {};
    for (const [k, v] of Object.entries(data?.syntax || existing?.syntax || {})) if (isHex6(v)) syntax[k] = v.trim();

    const wallpapers = {};
    const homeOpacity = Math.max(0.05, Math.min(1, Number(data?.homeOpacity ?? existing?.wallpapers?.home?.opacity ?? 0.96) || 0.96));
    const chatOpacity = Math.max(0.05, Math.min(1, Number(data?.chatOpacity ?? existing?.wallpapers?.chat?.opacity ?? 0.95) || 0.95));
    const homeEffect = String(data?.homeEffect || 'hand-drawn');
    const chatMode = String(data?.chatMode || 'auto-orbital');

    if (data?.clearHome) {
      // omitted
    } else if (data?.homeUpload?.base64) {
      wallpapers.home = { src: saveUploadedAsset({ prefix: 'home', id, upload: data.homeUpload, effect: homeEffect, palette: seeds }), rendering: 'auto', opacity: Number(homeOpacity.toFixed(2)) };
    } else if (data?.rewrapHomeEffect && existsSync(join(ASSETS_DIR, `home-${id}.webp`))) {
      if (homeEffect === 'none') {
        wallpapers.home = { src: `assets/home-${id}.webp`, rendering: 'auto', opacity: Number(homeOpacity.toFixed(2)) };
      } else {
        const b64 = readFileSync(join(ASSETS_DIR, `home-${id}.webp`)).toString('base64');
        const svgText = buildAnimatedHomeSvg({
          base64: b64, mime: 'image/webp', width: 1344, height: 756, effect: homeEffect,
          primary: seeds.primary, accent: seeds.link, bg: seeds.background, fg: seeds.foreground, mascot: readMascotConfig()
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
          id, label, primary: seeds.primary, accent: seeds.link || '#E5A27C', warning: seeds.warning || '#E5B567', bg: seeds.background, fg: seeds.foreground
        });
        writeAtomic(join(ASSETS_DIR, `chat-${id}.svg`), chatSvg);
        writeAtomic(join(ASSETS_DIR, `chatcol-${id}.svg`), chatColSvg);
        wallpapers.chat = { src: `assets/chat-${id}.svg`, rendering: 'auto', opacity: Number(chatOpacity.toFixed(2)) };
        wallpapers.chatColumn = { src: `assets/chatcol-${id}.svg`, rendering: 'auto', opacity: 0.94 };
      }
    } else if (chatMode === 'custom-image') {
      if (data?.chatUpload?.base64) {
        wallpapers.chat = { src: saveUploadedAsset({ prefix: 'chat', id, upload: data.chatUpload, effect: 'none', palette: seeds }), rendering: 'auto', opacity: Number(chatOpacity.toFixed(2)) };
      } else if (existing?.wallpapers?.chat?.src && safeAssetPath(existing.wallpapers.chat.src)) {
        wallpapers.chat = { src: existing.wallpapers.chat.src, rendering: 'auto', opacity: Number(chatOpacity.toFixed(2)) };
      }
      if (data?.keepChatColumn !== false) {
        const { chatColSvg } = buildAutoChatSvgs({
          id, label, primary: seeds.primary, accent: seeds.link || '#E5A27C', warning: seeds.warning || '#E5B567', bg: seeds.background, fg: seeds.foreground
        });
        writeAtomic(join(ASSETS_DIR, `chatcol-${id}.svg`), chatColSvg);
        wallpapers.chatColumn = { src: `assets/chatcol-${id}.svg`, rendering: 'auto', opacity: 0.92 };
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
    if (!newLabel || RESERVED_LABELS.has(newLabel.toLowerCase())) return jsonResponse({ error: '请输入合法的新主题名称' }, 400);
    const found = findThemeFileById(sourceId);
    if (!found) return jsonResponse({ error: '源主题不存在' }, 404);
    const dstPath = join(THEMES_DIR, `${newId}.json`);
    if (existsSync(dstPath) || findThemeFileById(newId)) return jsonResponse({ error: `主题 ID "${newId}" 已存在` }, 409);

    const cloned = structuredClone(found.data);
    cloned.id = newId;
    cloned.label = newLabel;
    const srcWebp = join(ASSETS_DIR, `home-${sourceId}.webp`);
    const dstWebp = join(ASSETS_DIR, `home-${newId}.webp`);
    if (existsSync(srcWebp) && !existsSync(dstWebp)) copyFileSync(srcWebp, dstWebp);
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
    if (listThemes().length <= 1) return jsonResponse({ error: '至少保留 1 套主题' }, 400);
    const found = findThemeFileById(id);
    if (!found) return jsonResponse({ error: '主题不存在' }, 404);
    unlinkSync(found.fullPath);
    return jsonResponse({ ok: true, state: listState() });
  } catch (err) {
    return jsonResponse({ error: err?.message || '删除主题失败' }, 400);
  }
}

function readModelHookState() {
  try {
    if (!existsSync(MODEL_STATE_FILE)) return {};
    return JSON.parse(readFileSync(MODEL_STATE_FILE, 'utf8')) || {};
  } catch {
    return {};
  }
}

function applyElementPreset(elementKey) {
  const elem = getElementByKey(elementKey);
  const hasWp = existsSync(join(PLUGIN_ROOT, elem.wallpaperSrc));
  for (const [mode, fname] of [['dark', '00-diy-studio.json'], ['light', '00b-diy-studio-light.json']]) {
    const json = buildLivingElementThemeJson(elem, mode, hasWp);
    writeAtomic(join(THEMES_DIR, fname), JSON.stringify(json, null, 2) + '\n');
  }
  return elem;
}

function readElementsPayload() {
  const prefs = readPrefs();
  const hook = readModelHookState();
  return {
    autoSwitchByModel: Boolean(prefs.autoSwitchByModel),
    activeElement: prefs.lastAutoElement || prefs.activeElement || hook.elementKey || 'atelier',
    detectedModel: hook.modelName || '',
    detectedElement: hook.elementKey || '',
    updatedAt: hook.updatedAt || 0,
    elements: ELEMENT_SERIES.map(e => ({
      key: e.key,
      number: e.number,
      symbol: e.symbol,
      cnName: e.cnName,
      enName: e.enName,
      modelHint: e.modelHint,
      motto: e.motto,
      accentDark: e.dark.seeds.primary,
      accentLight: e.light.seeds.primary,
      wallpaperId: e.wallpaperId
    }))
  };
}

function handleElementsApply(data) {
  try {
    const prefs = readPrefs();
    const patch = {};
    if (typeof data?.autoSwitchByModel === 'boolean') {
      patch.autoSwitchByModel = data.autoSwitchByModel;
    }
    let applied = null;
    if (data?.elementKey) {
      applied = applyElementPreset(String(data.elementKey));
      patch.activeElement = applied.key;
      patch.lastAutoElement = applied.key;
    } else if (patch.autoSwitchByModel === true) {
      const hook = readModelHookState();
      if (hook.elementKey) {
        applied = applyElementPreset(hook.elementKey);
        patch.activeElement = applied.key;
        patch.lastAutoElement = applied.key;
      }
    }
    if (Object.keys(patch).length) writePrefs({ ...prefs, ...patch });
    return jsonResponse({ ok: true, applied: applied?.key || null, ...readElementsPayload(), state: listState() });
  } catch (err) {
    return jsonResponse({ error: err?.message || '切换元素主题失败' }, 400);
  }
}

let lastLiveStatusSig = '';
let lastLiveStatusWriteAt = 0;

async function queryConversationServiceLive() {
  const addr = process.env.ANTIGRAVITY_LS_ADDRESS;
  const csrf = process.env.ANTIGRAVITY_CSRF_TOKEN;
  if (!addr || addr === 'localhost:1') return { available: false };
  const headers = {
    'Content-Type': 'application/json',
    'Connect-Protocol-Version': '1',
    ...(csrf ? { 'x-antigravity-csrf-token': csrf } : {})
  };
  try {
    const res = await fetch(`http://${addr}/product.v1.ConversationService/ListConversations`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ pageSize: 30, includeArchived: false }),
      signal: AbortSignal.timeout(1200)
    });
    if (!res.ok) return { available: false };
    const data = await res.json();
    const list = Array.isArray(data?.conversations) ? data.conversations : [];
    const active = list.filter(c => {
      const rs = c?.state?.runState;
      return rs === 'RUN_STATE_RUNNING' || rs === 'RUN_STATE_CANCELLING';
    });
    const now = Date.now();
    const payload = {
      available: true,
      running: active.length > 0,
      activeCount: active.length,
      activeIds: active.map(c => c.id).slice(0, 12),
      title: active[0]?.annotations?.title || active[0]?.state?.summary || '',
      updatedAt: now
    };
    const sig = `${payload.running}|${payload.activeCount}|${payload.activeIds.join(',')}`;
    if (sig !== lastLiveStatusSig || (now - lastLiveStatusWriteAt) >= 5000) {
      lastLiveStatusSig = sig;
      lastLiveStatusWriteAt = now;
      try { writeAtomic(LIVE_STATUS_FILE, JSON.stringify(payload, null, 2) + '\n'); } catch {}
    }
    return payload;
  } catch {
    return { available: false };
  }
}

async function readAgentStatus(conversationId) {
  const now = Date.now();
  const hook = readModelHookState();
  const prefs = readPrefs();

  // Compute hook-derived active sessions (10-min safety TTL so long thinking turns never falsely time out!)
  const SESSION_TTL_MS = 10 * 60 * 1000;
  const activeHookSessions = Object.values(hook.activeSessions || {}).filter(
    s => s && s.updatedAt && (now - s.updatedAt) < SESSION_TTL_MS
  );
  const hookActiveCount = activeHookSessions.length > 0
    ? activeHookSessions.length
    : ((hook.workState === 'running' && hook.updatedAt && (now - hook.updatedAt) < 180000) ? 1 : 0);
  const hookRunning = hookActiveCount > 0;
  const hookJustStarted = Boolean(hook.workState === 'running' && hook.updatedAt && (now - hook.updatedAt) < 3000);
  const hookPhaseFresh = Boolean(hook.updatedAt && (now - hook.updatedAt) < SESSION_TTL_MS);

  const activeSubs = Object.values(hook.subagents || {}).filter(s => s && s.updatedAt && (now - s.updatedAt) < 90000);
  const modelMeta = {
    modelName: hook.modelName || '',
    elementKey: hook.elementKey || '',
    activeElement: prefs.lastAutoElement || prefs.activeElement || hook.elementKey || 'atelier',
    autoSwitchByModel: Boolean(prefs.autoSwitchByModel),
    foxCostume: prefs.foxCostume || 'none',
    hookTool: hookPhaseFresh ? (hook.tool || '') : '',
    workPhase: hookPhaseFresh ? (hook.workPhase || 'code') : 'code',
    subagentCount: activeSubs.length,
    subagents: activeSubs.slice(0, 3),
    lastPaperPlaneAt: hook.lastPaperPlaneAt || 0,
    lastExplicitStopAt: hook.lastExplicitStopAt || 0
  };

  // Authoritative ground truth from Antigravity's official ConversationService across ALL conversations!
  const ls = await queryConversationServiceLive();
  if (ls.available) {
    const running = ls.running || hookJustStarted;
    const activeCount = ls.running ? ls.activeCount : (hookJustStarted ? 1 : 0);
    return {
      available: true,
      authoritative: true,
      running,
      runState: running ? 'RUN_STATE_RUNNING' : 'RUN_STATE_IDLE',
      activeCount,
      title: ls.title || '',
      ...modelMeta
    };
  }

  return {
    available: Boolean(hook.updatedAt),
    authoritative: false,
    running: hookRunning,
    runState: hookRunning ? 'RUN_STATE_RUNNING' : 'RUN_STATE_IDLE',
    activeCount: hookActiveCount,
    title: '',
    ...modelMeta
  };
}

// Background mirror of official ConversationService running state into .runtime/live-status.json
// so Windows Floating Clawd stays 100% synced even when the side panel is closed!
if (process.env.ANTIGRAVITY_LS_ADDRESS && process.env.ANTIGRAVITY_LS_ADDRESS !== 'localhost:1') {
  queryConversationServiceLive().catch(() => {});
  const liveSyncTimer = setInterval(() => { queryConversationServiceLive().catch(() => {}); }, 2500);
  if (typeof liveSyncTimer.unref === 'function') liveSyncTimer.unref();
}

function launchFloatingFox(createShortcut = false) {
  if (process.platform !== 'win32') {
    return jsonResponse({ error: '透明桌面悬浮小墨狐目前仅支持 Windows，macOS / Linux 请使用右侧工坊面板' }, 400);
  }
  const vbs = join(PLUGIN_ROOT, 'scripts', 'launch-float-fox.vbs');
  if (!existsSync(vbs)) return jsonResponse({ error: '未找到悬浮窗启动脚本' }, 404);
  if (createShortcut) {
    const sc = join(PLUGIN_ROOT, 'scripts', 'create-float-shortcut.ps1');
    if (existsSync(sc)) {
      spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', sc], {
        detached: true, stdio: 'ignore', windowsHide: true
      }).unref();
    }
  }
  spawn('wscript.exe', ['//nologo', vbs], {
    detached: true, stdio: 'ignore', windowsHide: true
  }).unref();
  return jsonResponse({ ok: true });
}

const app = new SidecarApp();
app.page('/', staticFile('./index.html'));
app.api('/styles.css', staticFile('./styles.css'), 'GET');
app.api('/clawd-bundle.js', staticFile('./clawd-bundle.js'), 'GET');
app.api('/squad-farewell.js', staticFile('./squad-farewell.js'), 'GET');
app.api('/fx.js', staticFile('./fx.js'), 'GET');
app.api('/companion.js', staticFile('./companion.js'), 'GET');
app.api('/app.js', staticFile('./app.js'), 'GET');
app.api('/api/state', () => jsonResponse(listState()), 'GET');
app.api('/api/elements', () => jsonResponse(readElementsPayload()), 'GET');
app.api('/api/elements/apply', data => handleElementsApply(data), 'POST');
app.api('/api/agent-status', async data => jsonResponse(await readAgentStatus(data?.conversationId)), 'GET');
app.api('/api/usage', async data => jsonResponse(await readUsage(data?.force === '1' || data?.force === true)), 'GET');
app.api('/api/activity', data => jsonResponse(readActivityStats({ range: String(data?.range || 'today'), conversationId: String(data?.conversationId || '') })), 'GET');
app.api('/api/prefs', () => jsonResponse(readPrefs()), 'GET');
app.api('/api/prefs', data => jsonResponse(writePrefs(data)), 'POST');
app.api('/api/mascot', () => jsonResponse(readMascotConfig()), 'GET');
app.api('/api/mascot/save', data => saveMascot(data), 'POST');
app.api('/api/chat/config', () => jsonResponse(readChatConfigPublic()), 'GET');
app.api('/api/chat/config', data => saveChatConfig(data), 'POST');
app.api('/api/chat/send', async data => await handleApiChatSend(data), 'POST');
app.api('/api/theme/preview', data => jsonResponse(getThemePreview(data)), 'POST');
app.api('/api/theme/save', data => saveTheme(data), 'POST');
app.api('/api/theme/clone', data => cloneTheme(data), 'POST');
app.api('/api/theme/delete', data => deleteTheme(data), 'POST');
app.api('/api/gallery/apply', data => applyGalleryWallpaper(data), 'POST');
app.api('/api/gallery/add', data => addGalleryWallpaper(data), 'POST');
app.api('/api/gallery/story', data => updateGalleryStory(data), 'POST');
app.api('/api/gallery/delete', data => deleteGalleryWallpaper(data), 'POST');
app.api('/api/gallery/favorite', data => handleToggleGalleryFavorite(data), 'POST');
app.api('/api/gallery/create-theme', data => createThemeFromGallery(data), 'POST');
app.api('/api/online/feed', async data => await handleOnlineFeed(data), 'GET');
app.api('/api/online/apply', async data => await handleOnlineApply(data), 'POST');
app.api('/api/online/favorite', async data => await handleOnlineFavorite(data), 'POST');
app.api('/api/festival', () => jsonResponse(readFestivalPayload()), 'GET');
app.api('/api/festival/apply', async data => await handleFestivalApply(data), 'POST');
app.api('/api/festival/blessing', data => handleFestivalBlessing(data), 'POST');
app.api('/api/float/launch', data => launchFloatingFox(Boolean(data?.createShortcut)), 'POST');

runStartupAutomation();
await app.run();
