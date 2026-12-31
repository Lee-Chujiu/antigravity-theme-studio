// Antigravity Theme Studio CLI — Copyright (c) 2026 Lee-Chujiu (初九)
// Licensed under CC BY-NC-SA 4.0 (Non-Commercial, Attribution Required): https://github.com/Lee-Chujiu/antigravity-theme-studio
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ELEMENT_SERIES, buildLivingElementThemeJson, getElementByKey } from '../sidecars/theme_studio/elements.mjs';
import { buildMascotSvgGroup, DEFAULT_PIXEL_A, DEFAULT_PIXEL_B } from '../sidecars/theme_studio/mascot.mjs';
import { readActivityStats } from '../sidecars/theme_studio/activity.mjs';
import {
  todayKey,
  purgeExpiredDailyWallpapers,
  getOnlineFeed,
  downloadDailyWallpaper,
  saveFavoriteOnlineWallpaper,
  getFavoritedOnlineIds,
  prefetchFeedThumbs,
  resolveFestivalWallpaper
} from '../sidecars/theme_studio/online.mjs';
import {
  detectTodayFestival,
  getFestivalById,
  listAllFestivals,
  buildFestivalThemeJson
} from '../sidecars/theme_studio/festivals.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const PLUGIN_ROOT = resolve(HERE, '..');
const THEMES_DIR = join(PLUGIN_ROOT, 'themes');
const ASSETS_DIR = join(PLUGIN_ROOT, 'assets');
const GALLERY_MANIFEST = join(ASSETS_DIR, 'wallpapers.json');
const RUNTIME_DIR = join(PLUGIN_ROOT, '.runtime');
const PREFS_FILE = join(RUNTIME_DIR, 'prefs.json');
const MASCOT_FILE = join(RUNTIME_DIR, 'mascot.json');
const MODEL_STATE_FILE = join(RUNTIME_DIR, 'model-state.json');
const USAGE_CACHE_FILE = join(RUNTIME_DIR, 'usage-cache.json');

mkdirSync(RUNTIME_DIR, { recursive: true });

function readJson(p, fallback) {
  try { return JSON.parse(readFileSync(p, 'utf8')); } catch { return fallback; }
}

function writeAtomic(filePath, content) {
  mkdirSync(dirname(filePath), { recursive: true });
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  writeFileSync(tmp, content, 'utf8');
  renameSync(tmp, filePath);
}

function readGallery() {
  const raw = readJson(GALLERY_MANIFEST, []);
  return Array.isArray(raw) ? raw : (raw.wallpapers || raw.items || []);
}

function readMascot() {
  const saved = readJson(MASCOT_FILE, {});
  return {
    preset: saved.preset || 'doodle',
    name: saved.name || '小奇点',
    motionMode: saved.motionMode || 'action',
    showInMainWindow: saved.showInMainWindow !== false,
    position: saved.position || 'bottom-left',
    scale: Number(saved.scale) || 1,
    paperGrain: saved.paperGrain || 'soft',
    pixelFrameA: Array.isArray(saved.pixelFrameA) && saved.pixelFrameA.length === 12 ? saved.pixelFrameA : DEFAULT_PIXEL_A,
    pixelFrameB: Array.isArray(saved.pixelFrameB) && saved.pixelFrameB.length === 12 ? saved.pixelFrameB : DEFAULT_PIXEL_B,
    customImageRel: saved.customImageRel || ''
  };
}

function escapeXml(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function buildChatColSvg(theme, festivalBanner = '') {
  const s = theme.seeds || {};
  const primary = s.primary || '#DE7356';
  const accent = s.link || '#E5A27C';
  const bg = s.background || '#262521';
  const fg = s.foreground || '#EEE9DD';
  const mascot = readMascot();
  const group = mascot.showInMainWindow
    ? buildMascotSvgGroup({ mascot, primary, accent, bg, fg, canvasWidth: 960, canvasHeight: 900, customImageDataUrl: '' })
    : '';
  const festText = festivalBanner
    ? `<text x="934" y="68" text-anchor="end" fill="${primary}" fill-opacity="0.76" font-family="'Source Han Serif SC','Songti SC',SimSun,serif" font-size="10.2" letter-spacing="0.5">${escapeXml(String(festivalBanner).slice(0, 42))}</text>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 900" width="960" height="900" preserveAspectRatio="xMidYMax slice">
  <g transform="translate(792, 26)" opacity="0.76">
    <text x="108" y="13" text-anchor="end" fill="${fg}" fill-opacity="0.52" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="8.2" letter-spacing="0.8">BY LEE-CHUJIU · 初九</text>
    <text x="108" y="24" text-anchor="end" fill="${primary}" fill-opacity="0.62" font-family="Georgia, serif" font-size="7.4" letter-spacing="0.6">CC BY-NC-SA 4.0</text>
    <rect x="116" y="0" width="26" height="26" rx="3.2" fill="${primary}" fill-opacity="0.86"/>
    <rect x="118.2" y="2.2" width="21.6" height="21.6" rx="1.8" fill="none" stroke="${bg}" stroke-opacity="0.65" stroke-width="0.9"/>
    <text x="129" y="16.5" text-anchor="middle" fill="${bg}" font-family="'Source Han Serif SC','Songti SC',SimSun,serif" font-size="10.2" font-weight="700">初九</text>
  </g>
  ${festText}
  <g opacity="0.22">
    <path d="M24 868 Q 220 864 460 868 T 936 865" fill="none" stroke="${primary}" stroke-width="1.2" stroke-linecap="round"/>
  </g>
  ${group}
</svg>\n`;
}

function applyWallpaper(wallpaperId, surface = 'both', syncPalette = true) {
  const gallery = readGallery();
  const wp = gallery.find(w => w.id === wallpaperId);
  if (!wp) throw new Error(`未找到壁纸: ${wallpaperId}`);

  const targets = [
    ['dark', join(THEMES_DIR, '00-diy-studio.json')],
    ['light', join(THEMES_DIR, '00b-diy-studio-light.json')]
  ];
  for (const [lockedMode, filePath] of targets) {
    if (!existsSync(filePath)) continue;
    const theme = readJson(filePath, {});
    theme.mode = lockedMode;
    theme.wallpapers = theme.wallpapers || {};
    if (syncPalette && wp.palette && wp.palette.mode === lockedMode) {
      theme.seeds = { ...(theme.seeds || {}), ...(wp.palette.seeds || {}) };
      if (wp.palette.syntax) theme.syntax = { ...(theme.syntax || {}), ...wp.palette.syntax };
    }
    if (surface === 'both') {
      theme.wallpapers.home = { src: wp.src, rendering: 'auto', opacity: lockedMode === 'light' ? 0.92 : 0.96 };
      theme.wallpapers.chat = { src: wp.src, rendering: 'auto', opacity: lockedMode === 'light' ? 0.22 : 0.28 };
      const colRel = `assets/chatcol-${theme.id || 'diy-studio'}.svg`;
      writeAtomic(join(PLUGIN_ROOT, colRel), buildChatColSvg(theme));
      theme.wallpapers.chatColumn = { src: colRel, rendering: 'auto', opacity: 0.92 };
    } else if (surface === 'home-4k') {
      theme.wallpapers.home = { src: wp.src, rendering: 'auto', opacity: lockedMode === 'light' ? 0.92 : 0.96 };
    } else if (surface === 'chat') {
      theme.wallpapers.chat = { src: wp.src, rendering: 'auto', opacity: lockedMode === 'light' ? 0.22 : 0.28 };
    }
    writeAtomic(filePath, JSON.stringify(theme, null, 2) + '\n');
  }
  return { ok: true, id: wp.id, title: wp.title, category: wp.category || '' };
}

function applyElement(elementKey) {
  const elem = getElementByKey(elementKey);
  const hasWp = existsSync(join(PLUGIN_ROOT, elem.wallpaperSrc));
  for (const [mode, fileName] of [['dark', '00-diy-studio.json'], ['light', '00b-diy-studio-light.json']]) {
    const json = buildLivingElementThemeJson(elem, mode, hasWp);
    writeAtomic(join(THEMES_DIR, fileName), JSON.stringify(json, null, 2) + '\n');
  }
  const prefs = readJson(PREFS_FILE, {});
  writeAtomic(PREFS_FILE, JSON.stringify({ ...prefs, activeElement: elem.key, lastAutoElement: elem.key }, null, 2) + '\n');
  return { ok: true, key: elem.key, number: elem.number, symbol: elem.symbol, cnName: elem.cnName };
}

function applyRelSrc(relSrc, surface = 'both') {
  const targets = [
    ['dark', join(THEMES_DIR, '00-diy-studio.json')],
    ['light', join(THEMES_DIR, '00b-diy-studio-light.json')]
  ];
  for (const [lockedMode, filePath] of targets) {
    if (!existsSync(filePath)) continue;
    const theme = readJson(filePath, {});
    theme.mode = lockedMode;
    theme.wallpapers = theme.wallpapers || {};
    if (surface === 'both') {
      theme.wallpapers.home = { src: relSrc, rendering: 'auto', opacity: lockedMode === 'light' ? 0.92 : 0.96 };
      theme.wallpapers.chat = { src: relSrc, rendering: 'auto', opacity: lockedMode === 'light' ? 0.22 : 0.28 };
      const colRel = `assets/chatcol-${theme.id || 'diy-studio'}.svg`;
      writeAtomic(join(PLUGIN_ROOT, colRel), buildChatColSvg(theme));
      theme.wallpapers.chatColumn = { src: colRel, rendering: 'auto', opacity: 0.92 };
    } else if (surface === 'home-4k') {
      theme.wallpapers.home = { src: relSrc, rendering: 'auto', opacity: lockedMode === 'light' ? 0.92 : 0.96 };
    } else if (surface === 'chat') {
      theme.wallpapers.chat = { src: relSrc, rendering: 'auto', opacity: lockedMode === 'light' ? 0.22 : 0.28 };
    }
    writeAtomic(filePath, JSON.stringify(theme, null, 2) + '\n');
  }
}

function decodeB64Json(b64) {
  return JSON.parse(Buffer.from(String(b64 || ''), 'base64').toString('utf8'));
}

function setPref(key, rawVal) {
  const allowed = new Set(['foxCostume', 'studioPaper', 'autoSwitchByModel', 'activeElement', 'tokenUnit', 'autoLaunchFloat', 'autoDailyWallpaper', 'autoFestivalTheme']);
  if (!allowed.has(key)) throw new Error(`不支持的偏好项: ${key}`);
  const prefs = readJson(PREFS_FILE, {});
  let val = rawVal;
  if (rawVal === 'true') val = true;
  else if (rawVal === 'false') val = false;
  writeAtomic(PREFS_FILE, JSON.stringify({ ...prefs, [key]: val }, null, 2) + '\n');
  return { ok: true, key, value: val };
}

function toggleFav(id) {
  const prefs = readJson(PREFS_FILE, {});
  const favs = new Set(Array.isArray(prefs.favoriteIds) ? prefs.favoriteIds : []);
  const raw = readJson(GALLERY_MANIFEST, { wallpapers: [] });
  const list = Array.isArray(raw) ? raw : (Array.isArray(raw.wallpapers) ? raw.wallpapers : []);
  const item = list.find(w =>
    w.id === id ||
    (id.startsWith('fav-') && w.onlineId && ('fav-' + w.onlineId) === id) ||
    (id.startsWith('fav-') && typeof w.id === 'string' && w.id.startsWith('fav-') && id.startsWith(w.id) && w.id.length >= 36)
  );
  if (!item) throw new Error(`未找到壁纸: ${id}`);
  const actualId = item.id;
  let favorited;
  if (favs.has(actualId) || (item.favorited && !favs.has(actualId))) {
    favs.delete(actualId);
    favorited = false;
    if (item.favorited && actualId.startsWith('fav-')) {
      const darkSrc = readJson(join(THEMES_DIR, '00-diy-studio.json'), {})?.wallpapers?.home?.src || '';
      if (darkSrc !== item.src) {
        const nextList = list.filter(w => w.id !== actualId);
        writeAtomic(GALLERY_MANIFEST, JSON.stringify(Array.isArray(raw) ? nextList : { ...raw, wallpapers: nextList }, null, 2) + '\n');
        try { unlinkSync(join(PLUGIN_ROOT, item.src)); } catch {}
        if (item.thumb && item.thumb !== item.src) try { unlinkSync(join(PLUGIN_ROOT, item.thumb)); } catch {}
      } else {
        item.favorited = false;
        writeAtomic(GALLERY_MANIFEST, JSON.stringify(Array.isArray(raw) ? list : { ...raw, wallpapers: list }, null, 2) + '\n');
      }
    }
  } else {
    favs.add(actualId);
    favorited = true;
  }
  const favoriteIds = [...favs];
  writeAtomic(PREFS_FILE, JSON.stringify({ ...prefs, favoriteIds }, null, 2) + '\n');
  return { ok: true, id: actualId, favorited, favoriteIds, favoritedOnlineIds: getFavoritedOnlineIds(PLUGIN_ROOT) };
}

async function runOnlineFeed(mode = 'daily', page = 1, force = false) {
  const feed = await getOnlineFeed(PLUGIN_ROOT, { mode, page: Number(page) || 1, force: force === 'true' || force === '1' });
  await prefetchFeedThumbs(PLUGIN_ROOT, feed.items, 16);
  return { ...feed, favoritedOnlineIds: getFavoritedOnlineIds(PLUGIN_ROOT) };
}

async function runOnlineApply(b64Item, surface = 'both') {
  const item = decodeB64Json(b64Item);
  const favId = 'fav-' + String(item.id || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 44);
  const existingFav = readGallery().find(w => w.id === favId || (w.onlineId && w.onlineId === item.id));
  let relSrc = existingFav?.src || '';
  if (!relSrc || !existsSync(join(PLUGIN_ROOT, relSrc))) {
    const dl = await downloadDailyWallpaper(PLUGIN_ROOT, item);
    relSrc = dl.relSrc;
  }
  applyRelSrc(relSrc, surface);
  return { ok: true, id: item.id, title: item.title || '今日 4K', relSrc };
}

async function runOnlineFav(b64Item) {
  const item = decodeB64Json(b64Item);
  const res = await saveFavoriteOnlineWallpaper(PLUGIN_ROOT, item);
  const prefs = readJson(PREFS_FILE, {});
  const favs = Array.isArray(prefs.favoriteIds) ? prefs.favoriteIds : [];
  if (!favs.includes(res.entry.id)) {
    writeAtomic(PREFS_FILE, JSON.stringify({ ...prefs, favoriteIds: [res.entry.id, ...favs] }, null, 2) + '\n');
  }
  return {
    ok: true,
    alreadySaved: res.alreadySaved,
    entry: {
      ...res.entry,
      isFavorite: true,
      thumbPath: join(PLUGIN_ROOT, res.entry.thumb || res.entry.src)
    },
    favoritedOnlineIds: getFavoritedOnlineIds(PLUGIN_ROOT)
  };
}

async function applyFestivalCli(festId, preferOnline = false) {
  const prefs = readJson(PREFS_FILE, {});
  const fest = (festId ? getFestivalById(festId, prefs) : null) || detectTodayFestival(prefs);
  if (!fest) throw new Error('今日无内置节日或节日 ID 无效');
  const wp = await resolveFestivalWallpaper(PLUGIN_ROOT, fest, { preferOnline });
  const blessing = fest.blessings?.[0] || `${fest.name}快乐！`;
  const firstClause = (blessing.match(/^[^。！？!?]+[。！？!?]?/) || [blessing])[0].trim();
  const shortBlessing = firstClause.length <= 28 ? firstClause : firstClause.slice(0, 27) + '…';
  const bannerLine = `${fest.name} · ${shortBlessing}`;
  for (const [mode, fname] of [['dark', '00-diy-studio.json'], ['light', '00b-diy-studio-light.json']]) {
    const tid = mode === 'light' ? 'diy-studio-light' : 'diy-studio';
    const colRel = `assets/chatcol-${tid}.svg`;
    const themeJson = buildFestivalThemeJson(fest, mode, wp.relSrc, colRel);
    writeAtomic(join(PLUGIN_ROOT, colRel), buildChatColSvg(themeJson, bannerLine));
    writeAtomic(join(THEMES_DIR, fname), JSON.stringify(themeJson, null, 2) + '\n');
  }
  writeAtomic(PREFS_FILE, JSON.stringify({ ...prefs, activeFestivalId: fest.id }, null, 2) + '\n');
  return { ok: true, id: fest.id, name: fest.name, blessing, wallpaperSrc: wp.relSrc, fromOnline: wp.fromOnline };
}

async function runDailyAutoCheck() {
  const purgeRes = purgeExpiredDailyWallpapers(PLUGIN_ROOT);
  const prefs = readJson(PREFS_FILE, {});
  const todayFest = prefs.autoFestivalTheme !== false ? detectTodayFestival(prefs) : null;
  const festStamp = todayFest ? `${todayFest.todayKey}:${todayFest.id}` : '';
  if (todayFest && prefs.lastFestivalAutoApplied !== festStamp) {
    try {
      const applied = await applyFestivalCli(todayFest.id, false);
      const nextPrefs = readJson(PREFS_FILE, {});
      writeAtomic(PREFS_FILE, JSON.stringify({ ...nextPrefs, lastFestivalAutoApplied: festStamp }, null, 2) + '\n');
      return { ok: true, purged: purgeRes.purged, festivalApplied: applied.name, blessing: applied.blessing };
    } catch {}
  }
  const today = todayKey();
  if (prefs.autoDailyWallpaper && prefs.lastDailyApplyDate !== today) {
    let feed = null;
    try { feed = await getOnlineFeed(PLUGIN_ROOT, { mode: 'bing', page: 1 }); } catch {}
    if (!feed?.items?.length) {
      try { feed = await getOnlineFeed(PLUGIN_ROOT, { mode: 'daily', page: 1 }); } catch {}
    }
    const first = feed?.items?.[0];
    if (first) {
      const dl = await downloadDailyWallpaper(PLUGIN_ROOT, first);
      applyRelSrc(dl.relSrc, 'both');
      writeAtomic(PREFS_FILE, JSON.stringify({ ...prefs, lastDailyApplyDate: today }, null, 2) + '\n');
      return { ok: true, purged: purgeRes.purged, autoApplied: first.title };
    }
  }
  return { ok: true, purged: purgeRes.purged, autoApplied: null };
}

function shuffleWallpaper() {
  const gallery = readGallery();
  if (!gallery.length) throw new Error('壁纸库为空');
  const darkTheme = readJson(join(THEMES_DIR, '00-diy-studio.json'), {});
  const curSrc = darkTheme.wallpapers?.home?.src || '';
  const pool = gallery.filter(w => w.src !== curSrc);
  const pick = (pool.length ? pool : gallery)[Math.floor(Math.random() * (pool.length ? pool.length : gallery.length))];
  return applyWallpaper(pick.id, 'both', true);
}

function getState() {
  const prefs = readJson(PREFS_FILE, {});
  const modelState = readJson(MODEL_STATE_FILE, {});
  const usage = readJson(USAGE_CACHE_FILE, null);
  const darkTheme = readJson(join(THEMES_DIR, '00-diy-studio.json'), {});
  const curHomeSrc = darkTheme.wallpapers?.home?.src || '';
  const favSet = new Set(Array.isArray(prefs.favoriteIds) ? prefs.favoriteIds : []);
  const gallery = readGallery().map(w => ({
    id: w.id,
    title: w.title,
    category: w.category || '',
    src: w.src,
    active: w.src === curHomeSrc,
    isFavorite: favSet.has(w.id) || Boolean(w.favorited),
    thumbPath: w.thumb ? join(PLUGIN_ROOT, w.thumb) : join(PLUGIN_ROOT, w.src)
  }));
  let activity = null;
  try {
    const act = readActivityStats({ range: 'today' });
    activity = act ? {
      steps: Number(act.steps) || 0,
      totalTokens: Number(act.tokens?.total) || 0,
      freshTokens: (Number(act.tokens?.input) || 0) + (Number(act.tokens?.output) || 0),
      cacheHitPct: Number(act.tokens?.cacheHitRate) || 0
    } : null;
  } catch {}
  return {
    ok: true,
    pluginRoot: PLUGIN_ROOT,
    prefs: {
      studioPaper: prefs.studioPaper === 'light' ? 'light' : 'dark',
      foxCostume: prefs.foxCostume || 'none',
      tokenUnit: prefs.tokenUnit === 'yi' ? 'yi' : 'km',
      autoSwitchByModel: Boolean(prefs.autoSwitchByModel),
      autoLaunchFloat: Boolean(prefs.autoLaunchFloat),
      autoDailyWallpaper: Boolean(prefs.autoDailyWallpaper),
      autoFestivalTheme: prefs.autoFestivalTheme !== false,
      favoriteIds: Array.isArray(prefs.favoriteIds) ? prefs.favoriteIds : [],
      activeElement: prefs.lastAutoElement || prefs.activeElement || 'atelier',
      stardust: Number(prefs.stardust) || 0
    },
    todayFestival: detectTodayFestival(prefs),
    festivals: listAllFestivals(prefs),
    favoritedOnlineIds: getFavoritedOnlineIds(PLUGIN_ROOT),
    modelState,
    usage,
    activity,
    gallery,
    elements: ELEMENT_SERIES.map(e => ({ key: e.key, number: e.number, symbol: e.symbol, cnName: e.cnName }))
  };
}

function resolveAgyExe() {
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

function refreshAgyUsageCache() {
  return new Promise(res => {
    const exe = resolveAgyExe();
    if (!exe) return res(null);
    execFile(exe, ['usage', '--json'], { timeout: 15000, windowsHide: true, maxBuffer: 2 * 1024 * 1024 }, (err, stdout) => {
      if (err && !stdout) return res(null);
      try {
        const json = JSON.parse(String(stdout).trim());
        const groupsRaw = json?.command?.data?.groups;
        if (json?.status !== 'SUCCESS' || !Array.isArray(groupsRaw)) return res(null);
        const groups = groupsRaw.map(gr => ({
          name: String(gr?.name || '模型'),
          buckets: (Array.isArray(gr?.buckets) ? gr.buckets : [])
            .filter(b => b && b.disabled !== true && Number.isFinite(b.remaining_fraction))
            .map(b => ({
              id: String(b.id || ''),
              label: String(b.name || b.id || '额度'),
              fraction: Math.max(0, Math.min(1, b.remaining_fraction)),
              resetTime: typeof b.reset_time === 'string' ? b.reset_time : null
            }))
        })).filter(gr => gr.buckets.length);
        const payload = { installed: true, available: groups.length > 0, groups, updatedAt: Date.now() };
        writeAtomic(USAGE_CACHE_FILE, JSON.stringify(payload));
        res(payload);
      } catch { res(null); }
    });
  });
}

async function runTelemetry(forceUsage = false) {
  let activity = { steps: 0, totalTokens: 0, freshTokens: 0, cacheHitPct: 0 };
  try {
    const act = readActivityStats({ range: 'today' });
    if (act) {
      activity = {
        steps: Number(act.steps) || 0,
        totalTokens: Number(act.tokens?.total) || 0,
        freshTokens: (Number(act.tokens?.input) || 0) + (Number(act.tokens?.output) || 0),
        cacheHitPct: Number(act.tokens?.cacheHitRate) || 0
      };
    }
  } catch {}
  let usage = readJson(USAGE_CACHE_FILE, null);
  const stale = !usage?.updatedAt || (Date.now() - Number(usage.updatedAt)) > 3 * 60 * 1000;
  if (forceUsage || stale) {
    const fresh = await refreshAgyUsageCache();
    if (fresh) usage = fresh;
  }
  return { ok: true, activity, usage };
}

(async () => {
  try {
    const [, , cmd, ...args] = process.argv;
    let out;
    if (cmd === 'state') out = getState();
    else if (cmd === 'telemetry') out = await runTelemetry(args[0] === 'true' || args[0] === '1');
    else if (cmd === 'apply-wp') out = applyWallpaper(args[0], args[1] || 'both', args[2] !== 'false');
    else if (cmd === 'shuffle') out = shuffleWallpaper();
    else if (cmd === 'apply-element') out = applyElement(args[0]);
    else if (cmd === 'set-pref') out = setPref(args[0], args[1]);
    else if (cmd === 'toggle-fav') out = toggleFav(args[0]);
    else if (cmd === 'online-feed') out = await runOnlineFeed(args[0] || 'daily', args[1] || 1, args[2] || 'false');
    else if (cmd === 'online-apply') out = await runOnlineApply(args[0], args[1] || 'both');
    else if (cmd === 'online-fav') out = await runOnlineFav(args[0]);
    else if (cmd === 'festival-status') {
      const prefs = readJson(PREFS_FILE, {});
      out = { ok: true, today: detectTodayFestival(prefs), autoFestivalTheme: prefs.autoFestivalTheme !== false, festivals: listAllFestivals(prefs) };
    }
    else if (cmd === 'festival-apply') out = await applyFestivalCli(args[0] || '', args[1] === 'true' || args[1] === '1');
    else if (cmd === 'daily-auto-check') out = await runDailyAutoCheck();
    else throw new Error(`未知命令: ${cmd || '(empty)'}`);
    process.stdout.write(JSON.stringify(out));
  } catch (err) {
    process.stderr.write(String(err?.message || err) + '\n');
    process.exit(1);
  }
})();
