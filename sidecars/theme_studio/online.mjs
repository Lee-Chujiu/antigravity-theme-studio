// Antigravity Theme Studio — Daily 4K & Favorites Engine
// Copyright (c) 2026 Lee-Chujiu (初九) · CC BY-NC-SA 4.0 (Non-Commercial): https://github.com/Lee-Chujiu/antigravity-theme-studio
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const MAX_RASTER_BYTES = 3.92 * 1024 * 1024;
const USER_AGENT = 'AntigravityThemeStudio/3.1';

export function todayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function readJson(p, fallback) {
  try { return JSON.parse(readFileSync(p, 'utf8')); } catch { return fallback; }
}

function writeAtomic(p, data) {
  mkdirSync(dirname(p), { recursive: true });
  const tmp = `${p}.${process.pid}.${Date.now()}.tmp`;
  writeFileSync(tmp, data);
  renameSync(tmp, p);
}

function sanitizeKey(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 44) || 'wp';
}

function parseBingCopyright(raw) {
  const txt = String(raw || '').trim();
  const m = txt.match(/^(.*?)\s*\((©[^)]+)\)\s*$/);
  if (m) return { location: m[1].trim(), credit: m[2].trim() };
  return { location: txt, credit: 'Bing 每日摄影' };
}

async function fetchBingUhd(count = 8, idx = 0, mkt = 'zh-CN') {
  const url = `https://www.bing.com/HPImageArchive.aspx?format=js&idx=${idx}&n=${count}&mkt=${encodeURIComponent(mkt)}&uhd=1`;
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Bing 接口暂不可用 (${res.status})`);
  const json = await res.json();
  const images = Array.isArray(json?.images) ? json.images : [];
  return images.filter(img => img?.urlbase).map(img => {
    const id = 'bing-' + sanitizeKey(img.hsh || img.startdate || img.urlbase.split('OHR.')[1]);
    const meta = parseBingCopyright(img.copyright);
    const fullUrl = `https://www.bing.com${img.urlbase}_UHD.jpg`;
    const thumbUrl = `https://www.bing.com${img.urlbase}_UHD.jpg&rf=LaDigue_UHD.jpg&pid=hp&w=480&h=270&rs=1&c=4`;
    return {
      id,
      source: 'bing',
      title: String(img.title || meta.location || 'Bing 每日 4K').slice(0, 34),
      category: 'Bing 每日 4K',
      resolution: '3840×2160',
      fullUrl,
      thumbUrl,
      ext: '.jpg',
      story: {
        location: meta.location || '全球风光',
        mood: '每日 4K 精选',
        time: img.startdate ? `${img.startdate.slice(0, 4)}-${img.startdate.slice(4, 6)}-${img.startdate.slice(6, 8)}` : todayKey(),
        blurb: `${meta.location || img.title || '微软 Bing 官方每日 4K 超清摄影'}。喜欢这张请点「收藏」永久保留，未收藏的每日鲜图会在次日自动清理。`,
        credit: meta.credit
      }
    };
  });
}

function dedupeItems(list) {
  const seen = new Set();
  const out = [];
  for (const it of list) {
    if (!it?.id || seen.has(it.id)) continue;
    seen.add(it.id);
    out.push(it);
  }
  return out;
}

async function fetchWallhavenPage({ categories = '111', sorting = 'favorites', topRange = '', page = 1, seed = '', q = '' } = {}) {
  const params = new URLSearchParams({
    atleast: '3840x2160',
    purity: '100',
    ratios: '16x9,16x10',
    categories,
    sorting,
    page: String(Math.max(1, Number(page) || 1))
  });
  if (sorting === 'toplist' && topRange) params.set('topRange', topRange);
  if (sorting === 'random' && seed) params.set('seed', seed.slice(0, 6));
  if (q) params.set('q', q);

  const url = `https://wallhaven.cc/api/v1/search?${params.toString()}`;
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(9000) });
  if (res.status === 429) throw new Error('刷得太快啦，Wallhaven 限流冷却中，等 3 秒再点「换一批」');
  if (!res.ok) throw new Error(`Wallhaven 接口暂不可用 (${res.status})`);
  const json = await res.json();
  const rows = Array.isArray(json?.data) ? json.data : [];
  const catNames = { general: '4K 写实/风景', anime: '4K 二次元', people: '4K 人像摄影' };
  return rows
    .filter(x => x?.path && x?.thumbs?.large && Number(x.file_size || 0) <= MAX_RASTER_BYTES)
    .map(x => {
      const ext = x.file_type === 'image/png' ? '.png' : '.jpg';
      const cat = catNames[x.category] || '4K 精选';
      return {
        id: 'wh-' + sanitizeKey(x.id),
        source: 'wallhaven',
        title: `${cat} · #${x.id}`,
        category: cat,
        resolution: x.resolution || '3840×2160',
        sizeKB: Math.round((Number(x.file_size) || 0) / 1024),
        fullUrl: x.path,
        thumbUrl: x.thumbs.large,
        ext,
        story: {
          location: cat,
          mood: '每日 4K 鲜图',
          time: todayKey(),
          blurb: `来自 Wallhaven 5 万+ 真 4K 精选库（${x.resolution || '3840×2160'}，${Math.round((Number(x.file_size) || 0) / 1024)} KiB）。未收藏的每日壁纸会在次日自动清理，喜欢请点星标永久收入个人壁纸库。`,
          credit: `Wallhaven #${x.id}`
        }
      };
    });
}

// Fetches 2 Wallhaven pages in parallel so every batch reliably yields 16-24 fresh true-4K (<=4 MiB) wallpapers!
async function fetchWallhavenBatch({ categories = '111', sorting = 'favorites', topRange = '', batch = 1, seed = '', q = '', target = 18 } = {}) {
  const b = Math.max(1, Number(batch) || 1);
  const p1 = sorting === 'random' ? 1 : (b - 1) * 2 + 1;
  const p2 = sorting === 'random' ? 2 : p1 + 1;
  const s1 = seed || (sorting === 'random' ? Math.random().toString(36).slice(2, 8) : '');
  const [r1, r2] = await Promise.allSettled([
    fetchWallhavenPage({ categories, sorting, topRange, page: p1, seed: s1, q }),
    fetchWallhavenPage({ categories, sorting, topRange, page: p2, seed: s1, q })
  ]);
  const err429 = [r1, r2].find(r => r.status === 'rejected' && String(r.reason?.message || '').includes('限流'));
  const combined = dedupeItems([
    ...(r1.status === 'fulfilled' ? r1.value : []),
    ...(r2.status === 'fulfilled' ? r2.value : [])
  ]);
  if (!combined.length && err429) throw err429.reason;
  return combined.slice(0, target);
}

/**
 * Purges unfavorited daily ephemeral wallpapers from previous days (or stale cache > 24h),
 * while safely preserving any single image still actively worn by themes/00-diy-studio.json.
 */
export function purgeExpiredDailyWallpapers(pluginRoot) {
  const dailyDir = join(pluginRoot, 'assets', 'wallpapers', 'daily');
  if (!existsSync(dailyDir)) return { purged: 0 };
  const today = todayKey();

  // Protect currently active home/chat image if it lives inside assets/wallpapers/daily/
  const protectedNames = new Set();
  for (const tf of ['00-diy-studio.json', '00b-diy-studio-light.json']) {
    const t = readJson(join(pluginRoot, 'themes', tf), {});
    for (const slot of ['home', 'chat']) {
      const src = String(t?.wallpapers?.[slot]?.src || '');
      if (src.startsWith('assets/wallpapers/daily/')) {
        protectedNames.add(src.split('/').pop());
      }
    }
  }

  let purged = 0;
  for (const file of readdirSync(dailyDir)) {
    if (protectedNames.has(file)) continue;
    // Keep only today's files (`daily-YYYY-MM-DD-...`)
    if (!file.startsWith(`daily-${today}-`)) {
      try {
        unlinkSync(join(dailyDir, file));
        purged += 1;
      } catch {}
    }
  }
  return { purged, today };
}

/**
 * Fetches today's daily 4K wallpaper feed (zero server, cached per day & category in .runtime/daily-feed.json).
 */
export async function getOnlineFeed(pluginRoot, { mode = 'daily', page = 1, force = false } = {}) {
  const today = todayKey();
  const purgeRes = purgeExpiredDailyWallpapers(pluginRoot);
  const feedFile = join(pluginRoot, '.runtime', 'daily-feed.json');
  const cache = readJson(feedFile, {});
  const p = Math.max(1, Number(page) || 1);
  const cacheKey = `v31:${mode}:p${p}`;

  // Clear stale cached feeds from yesterday automatically!
  if (cache.date !== today) {
    for (const k of Object.keys(cache)) delete cache[k];
    cache.date = today;
  }

  if (!force && Array.isArray(cache[cacheKey]) && cache[cacheKey].length) {
    return { ok: true, date: today, mode, page, purged: purgeRes.purged, items: cache[cacheKey], fromCache: true };
  }

  let items = [];
  if (mode === 'bing') {
    if (p === 1) {
      const [b1, b2] = await Promise.allSettled([fetchBingUhd(8, 0, 'zh-CN'), fetchBingUhd(8, 7, 'zh-CN')]);
      items = dedupeItems([
        ...(b1.status === 'fulfilled' ? b1.value : []),
        ...(b2.status === 'fulfilled' ? b2.value : [])
      ]).slice(0, 16);
    } else if (p === 2) {
      const [us, jp, de] = await Promise.allSettled([
        fetchBingUhd(8, 0, 'en-US'),
        fetchBingUhd(8, 0, 'ja-JP'),
        fetchBingUhd(8, 0, 'de-DE')
      ]);
      items = dedupeItems([
        ...(us.status === 'fulfilled' ? us.value : []),
        ...(jp.status === 'fulfilled' ? jp.value : []),
        ...(de.status === 'fulfilled' ? de.value : [])
      ]).slice(0, 16);
      if (items.length < 12) {
        const extra = await fetchWallhavenBatch({ categories: '100', sorting: 'favorites', batch: 1, q: 'landscape nature', target: 16 - items.length });
        items = dedupeItems([...items, ...extra]);
      }
    } else {
      // Seamlessly continue into 4K Nature & Landscape Photography vault (thousands of pages!)
      items = await fetchWallhavenBatch({ categories: '100', sorting: 'favorites', batch: p - 2, q: 'landscape nature', target: 18 });
    }
  } else if (mode === 'daily') {
    if (p === 1) {
      // Batch 1: Today's Bing UHD + this week's top Wallhaven 4K
      const [bingRes, whRes] = await Promise.allSettled([
        fetchBingUhd(6, 0, 'zh-CN'),
        fetchWallhavenBatch({ categories: '111', sorting: 'toplist', topRange: '1w', batch: 1, target: 14 })
      ]);
      const bingItems = bingRes.status === 'fulfilled' ? bingRes.value : [];
      const whItems = whRes.status === 'fulfilled' ? whRes.value : [];
      const maxLen = Math.max(bingItems.length, whItems.length);
      for (let i = 0; i < maxLen; i++) {
        if (bingItems[i]) items.push(bingItems[i]);
        if (whItems[i]) items.push(whItems[i]);
      }
      items = dedupeItems(items).slice(0, 18);
    } else if (p === 2) {
      // Batch 2: 1-month top Wallhaven 4K (no repeated Bing pics!)
      items = await fetchWallhavenBatch({ categories: '111', sorting: 'toplist', topRange: '1M', batch: 1, target: 18 });
    } else {
      // Batch 3+: Flow infinitely through Wallhaven's 51,568+ true 4K Favorites vault (1,000+ batches!)
      items = await fetchWallhavenBatch({ categories: '111', sorting: 'favorites', batch: p - 2, target: 18 });
    }
  } else if (mode === 'general') {
    // 37,320+ true 4K landscapes, sci-fi & photography
    items = p === 1
      ? await fetchWallhavenBatch({ categories: '100', sorting: 'toplist', topRange: '1y', batch: 1, target: 18 })
      : await fetchWallhavenBatch({ categories: '100', sorting: 'favorites', batch: p - 1, target: 18 });
  } else if (mode === 'anime') {
    // 11,343+ true 4K anime masterpieces
    items = p === 1
      ? await fetchWallhavenBatch({ categories: '010', sorting: 'toplist', topRange: '1y', batch: 1, target: 18 })
      : await fetchWallhavenBatch({ categories: '010', sorting: 'favorites', batch: p - 1, target: 18 });
  } else if (mode === 'people') {
    // 2,905+ true 4K SFW portraits & cinema photography
    items = p === 1
      ? await fetchWallhavenBatch({ categories: '001', sorting: 'toplist', topRange: '1y', batch: 1, target: 18 })
      : await fetchWallhavenBatch({ categories: '001', sorting: 'favorites', batch: p - 1, target: 18 });
  } else {
    // Random blind-box across all 51,568+ 4K wallpapers with a fresh random seed every click!
    const seed = Math.random().toString(36).slice(2, 8);
    items = await fetchWallhavenBatch({ categories: '111', sorting: 'random', batch: 1, seed, target: 18 });
  }

  if (!items.length) throw new Error('暂未获取到更多在线 4K 壁纸，请稍等 2 秒再点「换一批」');

  if (mode !== 'random') {
    cache[cacheKey] = items;
    writeAtomic(feedFile, JSON.stringify(cache, null, 2));
  }
  return { ok: true, date: today, mode, page: p, purged: purgeRes.purged, items, fromCache: false };
}

async function downloadBuffer(url, maxBytes = MAX_RASTER_BYTES) {
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`下载壁纸失败 (${res.status})`);
  const arr = await res.arrayBuffer();
  const buf = Buffer.from(arr);
  if (buf.length < 2048) throw new Error('下载的图片文件无效');
  if (buf.length > maxBytes) {
    throw new Error(`该原图超过 4 MiB 限制 (${(buf.length / 1024 / 1024).toFixed(1)} MiB)，请换一张`);
  }
  const ct = String(res.headers.get('content-type') || '').toLowerCase();
  const ext = ct.includes('png') ? '.png' : ct.includes('webp') ? '.webp' : '.jpg';
  return { buf, ext, sizeKB: Math.round(buf.length / 1024) };
}

/**
 * Downloads an online 4K item into today's ephemeral daily folder (`assets/wallpapers/daily/daily-YYYY-MM-DD-<id>.jpg`).
 * Unfavorited files in this folder automatically expire & get deleted the next day!
 */
export async function downloadDailyWallpaper(pluginRoot, item) {
  const today = todayKey();
  const safeId = sanitizeKey(item?.id || Date.now().toString(36));
  const dailyDir = join(pluginRoot, 'assets', 'wallpapers', 'daily');
  mkdirSync(dailyDir, { recursive: true });

  // Reuse if already downloaded today
  for (const ext of ['.jpg', '.png', '.webp']) {
    const fname = `daily-${today}-${safeId}${ext}`;
    const full = join(dailyDir, fname);
    if (existsSync(full)) {
      return { relSrc: `assets/wallpapers/daily/${fname}`, sizeKB: Math.round(statSync(full).size / 1024) };
    }
  }

  const dl = await downloadBuffer(item.fullUrl);
  const fname = `daily-${today}-${safeId}${dl.ext}`;
  writeAtomic(join(dailyDir, fname), dl.buf);
  return { relSrc: `assets/wallpapers/daily/${fname}`, sizeKB: dl.sizeKB };
}

/**
 * Permanently saves ("收藏") an online 4K wallpaper + thumbnail into `assets/wallpapers/` & `assets/wallpapers.json`,
 * so it NEVER expires when daily wallpapers rotate!
 */
export async function saveFavoriteOnlineWallpaper(pluginRoot, item) {
  const safeId = 'fav-' + sanitizeKey(item?.id || Date.now().toString(36));
  const manifestPath = join(pluginRoot, 'assets', 'wallpapers.json');
  const raw = readJson(manifestPath, { wallpapers: [] });
  const rawList = Array.isArray(raw) ? raw : (Array.isArray(raw.wallpapers) ? raw.wallpapers : []);
  const existing = rawList.find(w =>
    w.id === safeId ||
    (w.onlineId && w.onlineId === item?.id) ||
    (typeof w.id === 'string' && w.id.startsWith('fav-') && safeId.startsWith(w.id) && w.id.length >= 36)
  );
  if (existing) {
    return { alreadySaved: true, entry: existing };
  }

  const wpDir = join(pluginRoot, 'assets', 'wallpapers');
  const thumbDir = join(wpDir, 'thumbs');
  mkdirSync(thumbDir, { recursive: true });

  // Copy from today's daily cache if already downloaded, else fetch fresh
  const today = todayKey();
  const rawKey = sanitizeKey(item?.id || '');
  let mainBuf = null;
  let mainExt = item?.ext || '.jpg';
  for (const ext of ['.jpg', '.png', '.webp']) {
    const cached = join(wpDir, 'daily', `daily-${today}-${rawKey}${ext}`);
    if (existsSync(cached)) {
      mainBuf = readFileSync(cached);
      mainExt = ext;
      break;
    }
  }
  if (!mainBuf) {
    const dl = await downloadBuffer(item.fullUrl);
    mainBuf = dl.buf;
    mainExt = dl.ext;
  }

  const mainRel = `assets/wallpapers/${safeId}${mainExt}`;
  writeAtomic(join(pluginRoot, mainRel), mainBuf);

  let thumbRel = mainRel;
  if (item.thumbUrl) {
    try {
      const td = await downloadBuffer(item.thumbUrl, 600 * 1024);
      thumbRel = `assets/wallpapers/thumbs/${safeId}${td.ext}`;
      writeAtomic(join(pluginRoot, thumbRel), td.buf);
    } catch {}
  }

  const entry = {
    id: safeId,
    onlineId: String(item?.id || ''),
    title: String(item.title || '收藏 4K 壁纸').slice(0, 38),
    category: '我的收藏',
    src: mainRel,
    thumb: thumbRel,
    resolution: item.resolution || '3840×2160',
    sizeKB: Math.round(mainBuf.length / 1024),
    favorited: true,
    savedDate: today,
    story: item.story || {
      location: item.category || '我的收藏',
      mood: '永久收藏',
      time: today,
      blurb: '已永久收藏到你的个人 4K 壁纸库，不会随每日更新被清理。',
      credit: item.source === 'bing' ? 'Bing 每日摄影' : 'Wallhaven 4K'
    }
  };

  const nextList = [entry, ...rawList];
  const nextRaw = Array.isArray(raw) ? nextList : { ...raw, wallpapers: nextList };
  writeAtomic(manifestPath, JSON.stringify(nextRaw, null, 2) + '\n');
  return { alreadySaved: false, entry };
}

/**
 * Prefetches thumbnails in parallel into `.runtime/thumbs-cache/<id>.img` (for instant zero-lag WPF rendering).
 */
export async function prefetchFeedThumbs(pluginRoot, items, limit = 16) {
  const cacheDir = join(pluginRoot, '.runtime', 'thumbs-cache');
  mkdirSync(cacheDir, { recursive: true });
  const slice = (Array.isArray(items) ? items : []).slice(0, limit);
  await Promise.allSettled(slice.map(async item => {
    const key = sanitizeKey(item?.id || '');
    if (!key || !item?.thumbUrl) return;
    const outPath = join(cacheDir, `${key}.img`);
    if (existsSync(outPath)) {
      item.thumbLocalPath = outPath;
      return;
    }
    try {
      const res = await fetch(item.thumbUrl, {
        headers: { 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(4500)
      });
      if (!res.ok) return;
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length > 512 && buf.length <= 600 * 1024) {
        writeAtomic(outPath, buf);
        item.thumbLocalPath = outPath;
      }
    } catch {}
  }));
  return items;
}

/**
 * Fetches a matching 4K festive wallpaper for a festival:
 * - Prefers dedicated bundled offline 4K art if available and `!preferOnline`
 * - Otherwise fetches a true-4K (<= 3.92 MiB) festive wallpaper from Wallhaven using `festival.wallpaperQuery`
 *   and saves it into today's `assets/wallpapers/daily/` folder, falling back cleanly offline if network fails.
 */
export async function resolveFestivalWallpaper(pluginRoot, festival, { preferOnline = false } = {}) {
  const localSrc = festival?.localWallpaperSrc || '';
  const fallbackSrc = festival?.fallbackLocalSrc || 'assets/wallpapers/atelier-sketch-4k.webp';
  const hasDedicatedLocal = localSrc && existsSync(join(pluginRoot, localSrc));

  if (!preferOnline && hasDedicatedLocal && localSrc.includes('fest-')) {
    return { relSrc: localSrc, fromOnline: false };
  }

  if (festival?.wallpaperQuery) {
    try {
      const seed = Math.random().toString(36).slice(2, 8);
      const rows = await fetchWallhavenPage({
        categories: '111',
        sorting: preferOnline ? 'random' : 'favorites',
        page: 1,
        seed,
        q: festival.wallpaperQuery
      });
      if (rows.length) {
        const pick = rows[Math.floor(Math.random() * Math.min(rows.length, preferOnline ? 10 : 4))];
        const dl = await downloadDailyWallpaper(pluginRoot, { ...pick, id: `fest-${festival.id}-${pick.id}` });
        return { relSrc: dl.relSrc, fromOnline: true, credit: pick.story?.credit || 'Wallhaven 4K' };
      }
    } catch {}
  }

  if (hasDedicatedLocal) return { relSrc: localSrc, fromOnline: false };
  return { relSrc: fallbackSrc, fromOnline: false };
}

/**
 * Returns the list of online item IDs (without the `fav-` prefix) currently saved permanently in wallpapers.json.
 */
export function getFavoritedOnlineIds(pluginRoot) {
  const manifestPath = join(pluginRoot, 'assets', 'wallpapers.json');
  const raw = readJson(manifestPath, { wallpapers: [] });
  const list = Array.isArray(raw) ? raw : (Array.isArray(raw.wallpapers) ? raw.wallpapers : []);
  const out = new Set();
  for (const w of list) {
    if (typeof w?.onlineId === 'string' && w.onlineId) out.add(w.onlineId);
    if (typeof w?.id === 'string' && w.id.startsWith('fav-')) out.add(w.id.slice(4));
  }
  return [...out];
}
