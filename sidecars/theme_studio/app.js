(() => {
  'use strict';

  const $ = id => document.getElementById(id);

  const PALETTE_PRESETS = [
    {
      name: '手绘暖炭', mode: 'dark',
      seeds: { background: '#1B1917', card: '#24211E', sidebar: '#151311', foreground: '#EFE9DF', primary: '#DE7356', primaryForeground: '#19120E', codeForeground: '#F0A882', link: '#E5A27C', success: '#6BBF8E', warning: '#E5B567', error: '#E57373' },
      syntax: { comment: '#9A8E80', keyword: '#E68A6E', function: '#8FB4DC', string: '#8CC99E', number: '#E5B567', className: '#E5B567', property: '#F0A882', tag: '#DE7356' }
    },
    {
      name: '宣纸手帐浅', mode: 'light',
      seeds: { background: '#F4EFE6', card: '#FAF7F2', sidebar: '#EBE4D8', foreground: '#2A2520', primary: '#B24727', primaryForeground: '#FFFFFF', codeForeground: '#8F391F', link: '#9C3E22', success: '#276B48', warning: '#916010', error: '#AD3232' },
      syntax: { comment: '#685F55', keyword: '#AD4224', function: '#285685', string: '#266345', number: '#916010', className: '#916010', property: '#8F391F', tag: '#AD4224' }
    },
    {
      name: '罗弗敦极光', mode: 'dark',
      seeds: { background: '#0B1016', card: '#121A24', sidebar: '#080C11', foreground: '#E2EDF2', primary: '#5CE1B8', primaryForeground: '#061914', codeForeground: '#8EF0D2', link: '#8FB4FF', success: '#5CE1B8', warning: '#F0C475', error: '#F2798F' },
      syntax: { comment: '#7D92A6', keyword: '#B4A2F6', function: '#7EC8F8', string: '#7FE3B5', number: '#F0C475', className: '#F0C475', property: '#8EF0D2', tag: '#B4A2F6' }
    },
    {
      name: '深空奇点青', mode: 'dark',
      seeds: { background: '#0B0F1A', card: '#121828', sidebar: '#070A13', foreground: '#D8E2F4', primary: '#2FD4F0', primaryForeground: '#05131B', codeForeground: '#7AE8FF', link: '#5CC8FF', success: '#4AE3B5', warning: '#F5C26B', error: '#FF6B8B' },
      syntax: { comment: '#7385A8', keyword: '#B48CFF', function: '#38BDF8', string: '#5EEAD4', number: '#F5C26B', className: '#F5C26B', property: '#7AE8FF', tag: '#F472B6' }
    },
    {
      name: '赛博雨夜粉', mode: 'dark',
      seeds: { background: '#090713', card: '#130E23', sidebar: '#06050E', foreground: '#ECE6FA', primary: '#FF4DA6', primaryForeground: '#0B0414', codeForeground: '#5EEAD4', link: '#38BDF8', success: '#4ADE80', warning: '#FBBF24', error: '#FB7185' },
      syntax: { comment: '#8474A8', keyword: '#FF6EC7', function: '#38BDF8', string: '#5EEAD4', number: '#FBBF24', className: '#C084FC', property: '#7DD3FC', tag: '#FF4DA6' }
    }
  ];

  const COLOR_KEYS = ['background', 'card', 'sidebar', 'foreground', 'primary', 'primaryForeground', 'codeForeground', 'link'];
  const TABS = ['cockpit', 'gallery', 'mascot', 'editor'];

  let state = { themes: [], gallery: [], favoritedOnlineIds: [], autoLaunchFloat: false, autoDailyWallpaper: false };
  let activeGalleryTab = 'daily'; // 'daily' | 'favs' | 'local'
  let onlineMode = 'daily';
  let onlinePage = 1;
  let onlineItems = [];
  let onlineDate = '';
  let onlineLoading = false;
  let onlineLoadedOnce = false;
  let onlineReqSeq = 0;
  let activeCategory = '全部';
  let selectedWpId = null;

  function starIconSvg() {
    return `<svg viewBox="0 0 24 24" aria-hidden="true">
      <path class="star-fill" d="M 12.6 4.2 L 15.1 9.5 L 20.8 10.2 L 16.5 14.2 L 17.6 19.9 L 12.5 17.1 L 7.4 19.9 L 8.5 14.2 L 4.3 10.2 L 10.0 9.5 Z" />
      <path class="star-ink" d="M 11.9 3.6 Q 13.3 6.5 14.6 9.0 L 20.2 9.6 Q 18.0 11.8 16.0 13.8 L 17.1 19.4 Q 14.5 17.9 12.0 16.6 Q 9.4 18.0 6.8 19.4 L 7.9 13.8 Q 5.8 11.8 3.7 9.7 L 9.4 9.0 Q 10.6 6.4 11.9 3.6" />
    </svg>`;
  }

  function escHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  let activeThemeId = null;
  let isNew = false;
  let currentMode = 'dark';
  let currentSyntax = {};
  let pendingHomeUpload = null;
  let pendingChatUpload = null;
  let clearHomeFlag = false;
  let initialHomeEffect = 'hand-drawn';
  let hasBaseWebp = false;

  async function api(path, body) {
    const fetcher = window.sidecar?.fetch?.bind(window.sidecar) || window.fetch.bind(window);
    const res = await fetcher(path, body === undefined ? { method: 'GET' } : {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `请求失败 (${res.status})`);
    return data;
  }

  function applyStudioLiveColors(seeds) {
    if (!seeds) return;
    // Keep emitting color events for Mascot painter preview without overriding the warm paper editorial palette
    window.StudioEmit?.('theme-colors', seeds);
  }

  function isLightModeActive() {
    if (document.body.classList.contains('vscode-light')) return true;
    if (document.body.classList.contains('vscode-dark')) return false;
    if (document.documentElement.dataset.paper === 'light') return true;
    if (document.documentElement.dataset.paper === 'dark') return false;
    return Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches);
  }

  function syncPaperToggleLabel() {
    const btn = $('btn-paper-mode');
    if (!btn) return;
    const light = isLightModeActive();
    btn.classList.toggle('is-light', light);
    btn.title = light ? '切回深色炭纸' : '切换浅色宣纸';
    btn.setAttribute('aria-label', btn.title);
  }

  let userToggledPaper = false;
  function setPaperMode(paper) {
    const isLight = paper === 'light';
    document.documentElement.dataset.paper = isLight ? 'light' : 'dark';
    document.body.classList.toggle('vscode-light', isLight);
    document.body.classList.toggle('vscode-dark', !isLight);
    syncPaperToggleLabel();
    updateEditorModeGuard();
    window.StudioEmit?.('theme-colors', {});
  }

  $('btn-paper-mode').onclick = () => {
    userToggledPaper = true;
    const next = isLightModeActive() ? 'dark' : 'light';
    setPaperMode(next);
    api('/api/prefs', { studioPaper: next }).catch(() => {});
  };

  let lastHostVars = null;
  let detectedHostThemeId = null;
  let userPickedTargetTheme = false;

  const _colorCanvas = document.createElement('canvas');
  _colorCanvas.width = 1;
  _colorCanvas.height = 1;
  const _colorCtx = _colorCanvas.getContext('2d', { willReadFrequently: true });

  function parseColorRgb(val) {
    let s = String(val || '').trim();
    if (!s) return null;
    // Support bare Tailwind HSL triplets like "224 41% 7%"
    if (/^\d+(?:\.\d+)?\s+\d+(?:\.\d+)?%\s+\d+(?:\.\d+)?%/.test(s)) {
      s = `hsl(${s})`;
    }
    const hex = s.replace('#', '');
    if (/^[0-9a-fA-F]{6}$/.test(hex)) {
      return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
    }
    const m = s.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
    // Universal fallback: resolve oklch(), hsl(), lab(), color(), etc. via 1x1 canvas
    if (_colorCtx) {
      try {
        _colorCtx.clearRect(0, 0, 1, 1);
        _colorCtx.fillStyle = '#010203';
        _colorCtx.fillStyle = s;
        if (_colorCtx.fillStyle === '#010203' && s.toLowerCase() !== '#010203') return null;
        _colorCtx.fillRect(0, 0, 1, 1);
        const d = _colorCtx.getImageData(0, 0, 1, 1).data;
        if (d[3] > 0) return [d[0], d[1], d[2]];
      } catch {}
    }
    return null;
  }
  function rgbDist(a, b) {
    if (!a || !b) return 999;
    return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  }
  function readHostVar(name) {
    const fromMsg = lastHostVars?.[name];
    if (fromMsg) return fromMsg;
    const inline = document.documentElement.style.getPropertyValue(name).trim();
    if (inline) return inline;
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }
  function detectHostTheme(vars) {
    if (vars) lastHostVars = { ...(lastHostVars || {}), ...vars };
    const strip = $('host-theme-strip'), txt = $('host-theme-text'), goBtn = $('btn-host-theme-go');
    if (!strip || !txt || !state.themes?.length) return;
    const bgRaw = readHostVar('--background') || readHostVar('--vscode-editor-background');
    const priRaw = readHostVar('--primary') || readHostVar('--vscode-button-background');
    const cardRaw = readHostVar('--card') || readHostVar('--vscode-sideBar-background');
    const bgRgb = parseColorRgb(bgRaw);
    const priRgb = parseColorRgb(priRaw);
    const cardRgb = parseColorRgb(cardRaw);
    if (!bgRgb && !priRgb) {
      strip.hidden = true;
      return;
    }
    let best = null, bestScore = 999;
    for (const t of state.themes) {
      const dBg = bgRgb ? rgbDist(bgRgb, parseColorRgb(t.seeds?.background)) : 0;
      const dPri = priRgb ? rgbDist(priRgb, parseColorRgb(t.seeds?.primary)) : 0;
      const dCard = (cardRgb && t.seeds?.card) ? rgbDist(cardRgb, parseColorRgb(t.seeds.card)) * 0.4 : 0;
      const score = dBg + dPri + dCard;
      if (score < bestScore) { bestScore = score; best = t; }
    }
    strip.hidden = false;
    if (best && bestScore <= 42) {
      detectedHostThemeId = best.id;
      const isUnified = best.id === 'diy-studio' || best.id === 'diy-studio-light';
      strip.classList.toggle('is-matched', isUnified);
      if (isUnified) {
        txt.innerHTML = '已连接主画布：<strong>DIY 主题工坊</strong> · 点壁纸或元素直接生效';
      } else {
        txt.innerHTML = `主窗口当前是「${best.label.replace(/</g, '&lt;')}」· 去设置→外观→预设选 <strong>DIY 主题工坊</strong> 即可一键换装`;
      }
      if ($('live-sync-pill')) {
        $('live-sync-pill').textContent = isUnified ? '已连接主窗口' : '请先在预设选 DIY 主题工坊';
      }
      if (goBtn) {
        goBtn.textContent = '去壁纸库';
        goBtn.onclick = () => switchTab('gallery');
      }
    } else {
      detectedHostThemeId = null;
      strip.classList.remove('is-matched');
      txt.innerHTML = '首次使用：去设置 → 外观 → 预设选 <strong>DIY 主题工坊</strong>（对比度选默认）';
      if ($('live-sync-pill')) $('live-sync-pill').textContent = '请先在预设选 DIY 主题工坊';
      if (goBtn) {
        goBtn.textContent = '去壁纸库';
        goBtn.onclick = () => switchTab('gallery');
      }
    }
  }

  // Auto-follow host theme-change luminance & detect which theme is live in main window
  window.addEventListener('message', event => {
    if (event.data?.type !== 'theme-change') return;
    const vars = event.data?.payload?.cssVariables || {};
    detectHostTheme(vars);
    if (userToggledPaper) return;
    const rgb = parseColorRgb(vars['--background']);
    if (rgb) {
      const l = (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255;
      setPaperMode(l > 0.55 ? 'light' : 'dark');
    }
  });
  // Also observe <html> style/class changes injected asynchronously by Antigravity preload
  new MutationObserver(() => detectHostTheme()).observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'class'] });
  syncPaperToggleLabel();

  function flashEl(el) {
    if (!el) return;
    el.classList.remove('flash-ok');
    void el.offsetWidth;
    el.classList.add('flash-ok');
  }

  let toastTimer;
  function showToast(msg, isErr = false) {
    const el = $('toast');
    el.textContent = msg;
    el.className = `toast${isErr ? ' error' : ''}`;
    el.hidden = false;
    flashEl(el);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 5200);
    const kind = isErr ? 'error' : String(msg).startsWith('已') ? 'success' : 'info';
    window.StudioEmit?.('toast', { kind, msg });
  }
  window.StudioToast = showToast;

  function switchTab(tab) {
    for (const t of TABS) {
      $('tab-' + t).classList.toggle('active', t === tab);
      $('panel-' + t).hidden = t !== tab;
    }
    if (tab === 'editor') updateEditorModeGuard();
    if (tab === 'gallery' && activeGalleryTab === 'daily' && !onlineLoadedOnce) {
      loadOnlineFeed(false);
    }
  }
  for (const t of TABS) $('tab-' + t).onclick = () => switchTab(t);

  function hexLum(hex) {
    const clean = String(hex || '').replace('#', '');
    if (clean.length !== 6) return 0;
    const rgb = [0, 2, 4].map(i => parseInt(clean.slice(i, i + 2), 16) / 255);
    const lin = rgb.map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  }
  function contrastRatio(a, b) {
    const l1 = hexLum(a), l2 = hexLum(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }
  function updateContrastUI() {
    const rText = contrastRatio($('c-foreground').value, $('c-card').value || $('c-background').value);
    const rBtn = contrastRatio($('c-primaryForeground').value, $('c-primary').value);
    $('contrast-text').textContent = `正文：${rText.toFixed(1)}:1`;
    $('contrast-btn').textContent = `按钮：${rBtn.toFixed(1)}:1`;
    const badge = $('wcag-badge');
    badge.textContent = (rText >= 4.5 && rBtn >= 4.5) ? 'WCAG AA 通过' : '对比度偏低';
    badge.className = (rText >= 4.5 && rBtn >= 4.5) ? 'badge' : 'badge warn';
  }

  function setColor(key, val) {
    const clean = /^#[0-9a-fA-F]{6}$/.test(String(val || '').trim()) ? val.trim().toUpperCase() : '#1B1917';
    $('c-' + key).value = clean;
    $('t-' + key).value = clean;
  }
  function getColors() {
    const out = {};
    for (const k of COLOR_KEYS) out[k] = $('c-' + k).value.toUpperCase();
    out.homeGlow = out.primary + '26';
    out.border = out.link + '26';
    out.cardBorder = out.primary + '36';
    out.borderStrong = out.link + '46';
    out.cardBorderStrong = out.primary + '5A';
    out.success = currentMode === 'light' ? '#276B48' : '#6BBF8E';
    out.warning = currentMode === 'light' ? '#916010' : '#E5B567';
    out.error = currentMode === 'light' ? '#AD3232' : '#E57373';
    return out;
  }
  function setMode(mode) {
    currentMode = mode === 'light' ? 'light' : 'dark';
    $('mode-dark').classList.toggle('active', currentMode === 'dark');
    $('mode-light').classList.toggle('active', currentMode === 'light');
    updateEditorModeGuard();
  }
  function setPreview(kind, dataUrl) {
    const img = $(kind + '-preview'), empty = $(kind + '-empty');
    if (dataUrl) { img.src = dataUrl; img.hidden = false; empty.hidden = true; }
    else { img.removeAttribute('src'); img.hidden = true; empty.hidden = false; }
  }
  function getTargetTheme() {
    return state.themes.find(t => t.id === 'diy-studio') || state.themes[0];
  }

  function renderTargetStatus(theme) {
    if (!theme) return;
    const homeSrc = theme.wallpapers?.home?.src || '';
    const chatSrc = theme.wallpapers?.chat?.src || '';
    const matchedHomeWp = state.gallery.find(w => w.src === homeSrc || w.animatedSvg === homeSrc);
    const matchedChatWp = state.gallery.find(w => w.src === chatSrc);
    const img = $('status-home-img'), empty = $('status-home-empty');
    if (matchedHomeWp?.thumbDataUrl) { img.src = matchedHomeWp.thumbDataUrl; img.hidden = false; empty.hidden = true; }
    else { img.hidden = true; empty.hidden = false; empty.textContent = homeSrc ? 'SVG' : '无图'; }

    $('status-home-label').textContent = !homeSrc ? '纯色无壁纸'
      : matchedHomeWp ? `${matchedHomeWp.title} (${homeSrc === matchedHomeWp.src ? '4K 超清' : '手绘动态'})`
      : homeSrc.replace(/^assets\//, '');
    $('status-chat-label').textContent = !chatSrc ? '纯色无背景'
      : matchedChatWp ? `${matchedChatWp.title} (${Math.round((theme.wallpapers.chat.opacity ?? 0.22) * 100)}%)`
      : '手绘简底 + 吉祥物';

    const s = theme.seeds || {};
    $('status-swatches').innerHTML = [['底', s.background || '#1B1917'], ['主', s.primary || '#DE7356'], ['辅', s.link || '#E5A27C']]
      .map(([k, hex]) => `<span class="swatch-chip"><span class="pill-dot" style="background:${hex};width:8px;height:8px"></span>${k} ${hex}</span>`).join('');
  }

  /* ==================== 4K GALLERY (DAILY 4K + FAVORITES + BUILT-IN) ==================== */
  function syncAutoSwitches() {
    const autoDaily = Boolean(state.autoDailyWallpaper);
    const autoFloat = Boolean(state.autoLaunchFloat);
    const autoFest = state.autoFestivalTheme !== false;
    for (const id of ['btn-auto-daily-toggle', 'btn-daily-auto-switch']) {
      const el = $(id);
      if (el) el.setAttribute('aria-checked', autoDaily ? 'true' : 'false');
    }
    const fl = $('btn-auto-float-toggle');
    if (fl) fl.setAttribute('aria-checked', autoFloat ? 'true' : 'false');
    const fe = $('btn-auto-fest-toggle');
    if (fe) fe.setAttribute('aria-checked', autoFest ? 'true' : 'false');
  }

  async function toggleAutoFestival() {
    const next = !(state.autoFestivalTheme !== false);
    try {
      await api('/api/prefs', { autoFestivalTheme: next });
      state.autoFestivalTheme = next;
      syncAutoSwitches();
      showToast(next ? '已开启「节日自动换装」：跨年、春节、中秋等节日自动换主题与祝福' : '已关闭节日自动换装');
    } catch (err) { showToast(err.message, true); }
  }

  async function toggleAutoDaily() {
    const next = !Boolean(state.autoDailyWallpaper);
    try {
      await api('/api/prefs', { autoDailyWallpaper: next });
      state.autoDailyWallpaper = next;
      syncAutoSwitches();
      showToast(next ? '已开启「每日自动换 4K」：每天首次打开自动换今日新大片' : '已关闭每日自动换 4K');
    } catch (err) { showToast(err.message, true); }
  }

  async function toggleAutoFloat() {
    const next = !Boolean(state.autoLaunchFloat);
    try {
      await api('/api/prefs', { autoLaunchFloat: next });
      state.autoLaunchFloat = next;
      syncAutoSwitches();
      showToast(next ? '已开启「随反重力自启悬浮窗」：下次重启电脑开反重力会自动弹出 Clawd' : '已关闭随反重力自启悬浮窗');
    } catch (err) { showToast(err.message, true); }
  }

  if ($('btn-auto-daily-toggle')) $('btn-auto-daily-toggle').onclick = toggleAutoDaily;
  if ($('btn-daily-auto-switch')) $('btn-daily-auto-switch').onclick = toggleAutoDaily;
  if ($('btn-auto-float-toggle')) $('btn-auto-float-toggle').onclick = toggleAutoFloat;
  if ($('btn-auto-fest-toggle')) $('btn-auto-fest-toggle').onclick = toggleAutoFestival;

  function setGalleryTab(tab) {
    activeGalleryTab = tab;
    $('gal-tab-daily')?.classList.toggle('active', tab === 'daily');
    $('gal-tab-favs')?.classList.toggle('active', tab === 'favs');
    $('gal-tab-local')?.classList.toggle('active', tab === 'local');
    if ($('online-gallery-pane')) $('online-gallery-pane').hidden = tab !== 'daily';
    if ($('local-gallery-pane')) $('local-gallery-pane').hidden = tab === 'daily';
    if (tab === 'daily') {
      if ($('gallery-actions')) $('gallery-actions').hidden = true;
      if (!onlineLoadedOnce) loadOnlineFeed(false);
      else renderOnlineFeed();
    } else {
      renderGallery();
    }
  }

  if ($('gal-tab-daily')) $('gal-tab-daily').onclick = () => setGalleryTab('daily');
  if ($('gal-tab-favs')) $('gal-tab-favs').onclick = () => setGalleryTab('favs');
  if ($('gal-tab-local')) $('gal-tab-local').onclick = () => setGalleryTab('local');

  $('online-mode-filters')?.querySelectorAll('[data-omode]').forEach(btn => {
    btn.onclick = () => {
      onlineMode = btn.dataset.omode;
      onlinePage = 1;
      $('online-mode-filters').querySelectorAll('[data-omode]').forEach(b => b.classList.toggle('active', b === btn));
      loadOnlineFeed(onlineMode === 'random');
    };
  });

  if ($('btn-online-more')) {
    $('btn-online-more').onclick = () => {
      if (onlineLoading) return;
      onlinePage += 1;
      loadOnlineFeed(onlineMode === 'random');
    };
  }

  async function loadOnlineFeed(force = false) {
    const grid = $('online-grid');
    if (!grid) return;
    const mySeq = ++onlineReqSeq;
    onlineLoading = true;
    onlineLoadedOnce = true;
    const moreBtn = $('btn-online-more');
    if (moreBtn) { moreBtn.disabled = true; moreBtn.textContent = '加载中…'; }
    grid.innerHTML = '<div class="gallery-empty-note">正在直连拉取今日 4K 超清鲜图…</div>';
    try {
      const qs = `?mode=${encodeURIComponent(onlineMode)}&page=${onlinePage}${force ? '&force=1' : ''}`;
      const res = await api('/api/online/feed' + qs);
      if (mySeq !== onlineReqSeq) return;
      onlineItems = Array.isArray(res.items) ? res.items : [];
      onlineDate = res.date || '';
      if (Array.isArray(res.favoritedOnlineIds)) state.favoritedOnlineIds = res.favoritedOnlineIds;
      const purgedHint = res.purged > 0 ? ` · 已自动清理 ${res.purged} 张昨日未收藏缓存` : '';
      if ($('online-daily-note')) {
        $('online-daily-note').textContent = `${onlineDate || '今日'}鲜图 · 未收藏的壁纸次日自动清空${purgedHint}`;
      }
      renderOnlineFeed();
    } catch (err) {
      if (mySeq !== onlineReqSeq) return;
      grid.innerHTML = `<div class="gallery-empty-note"><span>${escHtml(err.message || '暂时拉取失败')}</span><button type="button" class="btn-tertiary" id="btn-online-retry">点此重试</button></div>`;
      const retry = $('btn-online-retry');
      if (retry) retry.onclick = () => loadOnlineFeed(true);
    } finally {
      if (mySeq === onlineReqSeq) {
        onlineLoading = false;
        if (moreBtn) { moreBtn.disabled = false; moreBtn.textContent = '换一批'; }
      }
    }
  }

  function isOnlineItemFav(onlineId) {
    const list = state.favoritedOnlineIds || [];
    return list.some(fid => fid === onlineId || (fid.length >= 36 && onlineId.startsWith(fid)));
  }

  function renderOnlineFeed() {
    const grid = $('online-grid');
    if (!grid) return;
    if (activeGalleryTab === 'daily') {
      $('gallery-count').textContent = `${onlineItems.length} 张今日 4K`;
    }
    if (!onlineItems.length) {
      grid.innerHTML = '<div class="gallery-empty-note">今日暂无更多鲜图，点「换一批」刷新。</div>';
      return;
    }
    const targetTheme = getTargetTheme();
    const homeSrc = targetTheme?.wallpapers?.home?.src || '';

    grid.innerHTML = onlineItems.map((item, idx) => {
      const isFav = isOnlineItemFav(item.id);
      const isWearing = homeSrc.includes(item.id);
      return `<div class="wp-card-box">
        <button type="button" class="wp-card${isWearing ? ' has-active selected' : ''}" data-oidx="${idx}">
          <div class="wp-thumb-wrap">
            <img src="${escHtml(item.thumbUrl)}" alt="${escHtml(item.title)}" loading="lazy" />
            ${isWearing ? '<div class="wp-status-badges"><span class="wp-active-badge">当前壁纸</span></div>' : ''}
            <span class="wp-res-badge">4K</span>
          </div>
          <div class="wp-info">
            <span class="wp-title">${escHtml(item.title)}</span>
            <span class="wp-sub"><span>${escHtml(item.category || '今日 4K')}</span><span>${isFav ? '已永久收藏' : '点图即换'}</span></span>
          </div>
        </button>
        <button type="button" class="wp-star-btn${isFav ? ' is-fav' : ''}" data-ostar="${idx}" title="${isFav ? '已永久收藏（点击取消收藏）' : '收藏到我的 4K 壁纸库（永久保留不清空）'}" aria-label="收藏壁纸">${starIconSvg()}</button>
      </div>`;
    }).join('');

    grid.querySelectorAll('[data-oidx]').forEach(btn => {
      btn.onclick = async () => {
        const item = onlineItems[Number(btn.dataset.oidx)];
        if (!item) return;
        btn.classList.add('is-loading');
        window.StudioEmit?.('busy', { label: '下载今日 4K 原图' });
        try {
          const res = await api('/api/online/apply', { item, surface: 'both' });
          state = res.state;
          renderGallery();
          renderOnlineFeed();
          window.StudioEmit?.('state-ready', state);
          window.FX?.burst(window.FX.lastPoint.x, window.FX.lastPoint.y, { count: 12, power: 0.7 });
          showToast(`已换上今日 4K「${item.title}」· 喜欢请点右上角星标永久收藏`);
        } catch (err) {
          showToast(err.message, true);
        } finally {
          btn.classList.remove('is-loading');
        }
      };
    });

    grid.querySelectorAll('[data-ostar]').forEach(starBtn => {
      starBtn.onclick = async e => {
        e.stopPropagation();
        const item = onlineItems[Number(starBtn.dataset.ostar)];
        if (!item) return;
        const wasFav = isOnlineItemFav(item.id);
        // Optimistic instant visual flip (0ms lag!)
        starBtn.classList.toggle('is-fav', !wasFav);
        starBtn.disabled = true;
        try {
          if (wasFav) {
            const res = await api('/api/gallery/favorite', { id: 'fav-' + item.id });
            state = res.state;
            if (Array.isArray(res.favoritedOnlineIds)) state.favoritedOnlineIds = res.favoritedOnlineIds;
            showToast(`已取消收藏「${item.title}」`);
          } else {
            window.StudioEmit?.('busy', { label: '永久收藏 4K 壁纸' });
            const res = await api('/api/online/favorite', { item, apply: false });
            state = res.state;
            if (Array.isArray(res.favoritedOnlineIds)) state.favoritedOnlineIds = res.favoritedOnlineIds;
            window.FX?.burst(e.clientX || 180, e.clientY || 180, { count: 14, power: 0.8 });
            showToast(`已永久收藏「${item.title}」到「我的收藏」，不会随每日更新清空`);
          }
          renderGallery();
          renderOnlineFeed();
          window.StudioEmit?.('state-ready', state);
        } catch (err) {
          starBtn.classList.toggle('is-fav', wasFav);
          showToast(err.message, true);
        } finally {
          starBtn.disabled = false;
        }
      };
    });
  }

  function renderGallery() {
    syncAutoSwitches();
    const targetSel = $('gallery-target-theme');
    targetSel.innerHTML = state.themes.map(t => `<option value="${t.id}">${t.label} (${t.mode})</option>`).join('');
    if (state.themes.some(t => t.id === 'diy-studio')) targetSel.value = 'diy-studio';

    const targetTheme = getTargetTheme();
    renderTargetStatus(targetTheme);

    const favCount = state.gallery.filter(w => w.isFavorite).length;
    if ($('gal-tab-favs')) $('gal-tab-favs').textContent = favCount > 0 ? `我的收藏 (${favCount})` : '我的收藏';

    if (activeGalleryTab === 'daily') {
      if ($('gallery-actions')) $('gallery-actions').hidden = true;
      $('gallery-count').textContent = `${onlineItems.length} 张今日 4K`;
      return;
    }

    const homeSrc = targetTheme?.wallpapers?.home?.src || '';
    const chatSrc = targetTheme?.wallpapers?.chat?.src || '';

    let pool = activeGalleryTab === 'favs'
      ? state.gallery.filter(w => w.isFavorite)
      : state.gallery;

    if (activeGalleryTab === 'local') {
      const cats = ['全部', ...new Set(state.gallery.map(w => w.category || '其他'))];
      if (!cats.includes(activeCategory)) activeCategory = '全部';
      $('gallery-filters').hidden = false;
      $('gallery-filters').innerHTML = cats.map(c => `<button type="button" class="preset-chip${c === activeCategory ? ' active' : ''}" data-cat="${escHtml(c)}">${escHtml(c)}</button>`).join('');
      $('gallery-filters').querySelectorAll('button').forEach(btn => {
        btn.onclick = () => { activeCategory = btn.dataset.cat; renderGallery(); };
      });
      if (activeCategory !== '全部') pool = pool.filter(w => (w.category || '其他') === activeCategory);
    } else {
      $('gallery-filters').hidden = true;
    }

    $('gallery-count').textContent = activeGalleryTab === 'favs'
      ? `${pool.length} 张永久收藏`
      : `${pool.length} 张 4K 壁纸`;

    if (!pool.length) {
      $('gallery-grid').innerHTML = `<div class="gallery-empty-note">
        <span>还没有收藏壁纸。在「今日 4K」或「内置图库」点卡片右上角星标即可永久留存。</span>
        <button type="button" class="btn-tertiary" id="btn-go-daily-4k">去逛今日 4K 鲜图</button>
      </div>`;
      const goBtn = $('btn-go-daily-4k');
      if (goBtn) goBtn.onclick = () => setGalleryTab('daily');
      if ($('gallery-actions')) $('gallery-actions').hidden = true;
      return;
    }

    $('gallery-grid').innerHTML = pool.map(w => {
      const sel = w.id === selectedWpId;
      const is4kHome = homeSrc === w.src;
      const isSvgHome = Boolean(w.animatedSvg && homeSrc === w.animatedSvg);
      const isChat = chatSrc === w.src;
      const hasActive = is4kHome || isSvgHome || isChat;
      const badges = [];
      if (is4kHome) badges.push('<span class="wp-active-badge">4K 主页</span>');
      if (isSvgHome) badges.push('<span class="wp-active-badge svg-badge">动态主页</span>');
      if (isChat) badges.push('<span class="wp-active-badge chat-badge">聊天底图</span>');
      return `<div class="wp-card-box">
        <button type="button" class="wp-card${sel ? ' selected' : ''}${hasActive ? ' has-active' : ''}" data-wp="${escHtml(w.id)}">
          <div class="wp-thumb-wrap">
            <img src="${w.thumbDataUrl}" alt="${escHtml(w.title)}" loading="lazy" />
            ${badges.length ? `<div class="wp-status-badges">${badges.join('')}</div>` : ''}
            <span class="wp-res-badge">4K</span>
          </div>
          <div class="wp-info">
            <span class="wp-title">${escHtml(w.title)}</span>
            <span class="wp-sub"><span>${escHtml(w.category || '精选')}</span><span>${w.sizeKB} KB</span></span>
          </div>
        </button>
        <button type="button" class="wp-star-btn${w.isFavorite ? ' is-fav' : ''}" data-lstar="${escHtml(w.id)}" title="${w.isFavorite ? '取消收藏' : '加入我的收藏'}" aria-label="收藏壁纸">${starIconSvg()}</button>
      </div>`;
    }).join('');

    $('gallery-grid').querySelectorAll('.wp-card').forEach(card => {
      card.onclick = () => {
        selectedWpId = card.dataset.wp;
        const wp = state.gallery.find(w => w.id === selectedWpId);
        renderGallery();
        if (wp?.palette?.seeds && $('gallery-sync-palette').checked) applyStudioLiveColors(wp.palette.seeds);
        window.StudioEmit?.('wallpaper-select', wp);
        window.FX?.burst(window.FX.lastPoint.x, window.FX.lastPoint.y, { count: 10, power: 0.65 });
      };
    });

    $('gallery-grid').querySelectorAll('[data-lstar]').forEach(starBtn => {
      starBtn.onclick = async e => {
        e.stopPropagation();
        const id = starBtn.dataset.lstar;
        starBtn.disabled = true;
        try {
          const res = await api('/api/gallery/favorite', { id });
          state = res.state;
          renderGallery();
          renderOnlineFeed();
          window.StudioEmit?.('state-ready', state);
          showToast(res.favorited ? '已加入「我的收藏」' : '已移出「我的收藏」');
        } catch (err) {
          showToast(err.message, true);
        } finally {
          starBtn.disabled = false;
        }
      };
    });

    const selected = pool.find(w => w.id === selectedWpId);
    const dock = $('gallery-actions');
    if (selected) {
      dock.hidden = false;
      $('dock-title').textContent = selected.title;
      $('dock-meta').textContent = `${selected.resolution || '3840×2160'} · ${selected.sizeKB} KiB`;
      $('dock-color-dot').style.background = selected.palette?.seeds?.primary || 'var(--accent)';
      $('dock-story-preview').textContent = selected.story?.location ? `${selected.story.location} — ${selected.story.blurb || ''}` : '';
      $('btn-delete-wp').hidden = !(selected.custom || selected.favorited);

      const is4kHome = homeSrc === selected.src;
      const isSvgHome = Boolean(selected.animatedSvg && homeSrc === selected.animatedSvg);
      const isChat = chatSrc === selected.src;

      const setBtnLabel = (btn, text) => {
        const sp = btn.querySelector('.btn-label');
        if (sp) sp.textContent = text;
        else btn.textContent = text;
      };

      const bBoth = $('btn-apply-both');
      if (bBoth) {
        bBoth.classList.toggle('is-applied', is4kHome && isChat);
        setBtnLabel(bBoth, (is4kHome && isChat) ? '主页+聊天已应用' : '主页+聊天同换');
      }

      const b4k = $('btn-apply-4k');
      b4k.classList.toggle('is-applied', is4kHome);
      setBtnLabel(b4k, is4kHome ? '当前主页' : '仅设主页');

      const bSvg = $('btn-apply-svg');
      bSvg.classList.toggle('is-applied', isSvgHome);
      setBtnLabel(bSvg, isSvgHome ? '当前动态主页' : '动态主页');

      const bChat = $('btn-apply-chat');
      bChat.classList.toggle('is-applied', isChat);
      setBtnLabel(bChat, isChat ? '当前聊天底图' : '仅设聊天');
    } else {
      dock.hidden = true;
    }
  }

  $('gallery-target-theme').onchange = () => {
    userPickedTargetTheme = true;
    const t = getTargetTheme();
    if (t?.seeds) applyStudioLiveColors(t.seeds);
    if ($('live-sync-pill')) {
      $('live-sync-pill').textContent = (detectedHostThemeId && t?.id === detectedHostThemeId) ? '已锁定当前主窗口主题' : '正在编辑其他预设';
    }
    renderGallery();
    flashEl($('target-status'));
  };

  $('btn-edit-story').onclick = () => {
    const wp = state.gallery.find(w => w.id === selectedWpId);
    if (!wp) return;
    $('se-loc').value = wp.story?.location || '';
    $('se-mood').value = wp.story?.mood || '';
    $('se-blurb').value = wp.story?.blurb || '';
    $('story-editor').hidden = !$('story-editor').hidden;
  };
  $('btn-cancel-story').onclick = () => { $('story-editor').hidden = true; };
  $('btn-save-story').onclick = async () => {
    if (!selectedWpId) return;
    try {
      const res = await api('/api/gallery/story', {
        id: selectedWpId,
        location: $('se-loc').value.trim(),
        mood: $('se-mood').value.trim(),
        blurb: $('se-blurb').value.trim()
      });
      state = res.state;
      $('story-editor').hidden = true;
      renderGallery();
      window.StudioEmit?.('state-ready', state);
      showToast('已更新壁纸故事，回驾驶舱点右上角即可查看');
    } catch (err) { showToast(err.message, true); }
  };

  async function applySelectedWallpaper(surface, clickedBtn, explicitWpId) {
    const wp = state.gallery.find(w => w.id === (explicitWpId || selectedWpId));
    const themeId = 'diy-studio';
    if (!wp || !themeId) return;
    if (clickedBtn) clickedBtn.disabled = true;
    window.StudioEmit?.('busy', { label: surface === 'chat' ? '铺设聊天底图' : '换上 4K 新壁纸' });
    try {
      let svgUpload = null;
      if (surface === 'home-svg' && !wp.animatedSvg && wp.thumbDataUrl) {
        const img = await loadImage(wp.thumbDataUrl);
        const canvas = document.createElement('canvas');
        canvas.width = Math.min(1344, img.naturalWidth || 1280);
        canvas.height = Math.round(canvas.width * (img.naturalHeight / Math.max(1, img.naturalWidth)));
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        const out = canvas.toDataURL('image/webp', 0.85);
        svgUpload = { mime: 'image/webp', base64: out.slice(out.indexOf(',') + 1), width: canvas.width, height: canvas.height };
      }
      const res = await api('/api/gallery/apply', {
        wallpaperId: wp.id, themeId, surface,
        syncPalette: $('gallery-sync-palette').checked,
        effect: wp.defaultEffect || 'hand-drawn',
        svgUpload
      });
      state = res.state;
      renderGallery();
      renderThemeList();
      window.StudioEmit?.('state-ready', state);
      if (activeThemeId === themeId) await selectTheme(themeId);

      const pill = $('live-sync-pill');
      pill.textContent = '已写入生效';
      pill.classList.add('applied');
      setTimeout(() => { pill.textContent = '已同步预览'; pill.classList.remove('applied'); }, 3200);
      flashEl(clickedBtn);
      flashEl($('target-status'));

      const isUnifiedLive = detectedHostThemeId === 'diy-studio' || detectedHostThemeId === 'diy-studio-light';
      if (isUnifiedLive) {
        showToast(`已切换为「${wp.title}」（主页 + 聊天同步更新）`);
      } else {
        showToast(`已写入「DIY 主题工坊」· 去 设置→外观→预设 选「DIY 主题工坊」即可看到`);
      }
    } catch (err) {
      showToast(err.message, true);
    } finally {
      if (clickedBtn) clickedBtn.disabled = false;
    }
  }

  if ($('btn-apply-both')) $('btn-apply-both').onclick = e => applySelectedWallpaper('both', e.currentTarget);
  $('btn-apply-4k').onclick = e => applySelectedWallpaper('home-4k', e.currentTarget);
  $('btn-apply-svg').onclick = e => applySelectedWallpaper('home-svg', e.currentTarget);
  $('btn-apply-chat').onclick = e => applySelectedWallpaper('chat', e.currentTarget);

  window.StudioBus?.addEventListener('spotlight-apply', e => applySelectedWallpaper('both', $('btn-story-apply'), e.detail));
  window.StudioBus?.addEventListener('preview-colors', e => applyStudioLiveColors(e.detail));
  window.StudioBus?.addEventListener('state-updated', e => {
    if (e.detail) { state = e.detail; renderGallery(); renderThemeList(); }
  });

  $('btn-reset-chat').onclick = async e => {
    const btn = e.currentTarget, t = getTargetTheme();
    if (!t) return;
    btn.disabled = true;
    try {
      const res = await api('/api/theme/save', {
        id: t.id, label: t.label, mode: t.mode, seeds: t.seeds, syntax: t.syntax,
        homeOpacity: t.wallpapers?.home?.opacity ?? 0.96, chatMode: 'auto-orbital', chatOpacity: 0.95, regenerateChatAuto: true
      });
      state = res.state;
      renderGallery();
      renderThemeList();
      showToast(`已将「${t.label}」聊天背景改回手绘简底`);
    } catch (err) { showToast(err.message, true); }
    finally { btn.disabled = false; }
  };

  $('btn-create-from-wp').onclick = async e => {
    if (!selectedWpId) return;
    const btn = e.currentTarget; btn.disabled = true;
    try {
      const res = await api('/api/gallery/create-theme', { wallpaperId: selectedWpId });
      state = res.state;
      $('gallery-target-theme').value = res.id;
      renderGallery();
      renderThemeList();
      window.StudioEmit?.('state-ready', state);
      showToast(`已创建独立主题「${res.label}」`);
    } catch (err) { showToast(err.message, true); }
    finally { btn.disabled = false; }
  };

  $('btn-delete-wp').onclick = async () => {
    if (!selectedWpId) return;
    try {
      const res = await api('/api/gallery/delete', { id: selectedWpId });
      selectedWpId = null;
      state = res.state;
      renderGallery();
      window.StudioEmit?.('state-ready', state);
      showToast('已从壁纸库移除');
    } catch (err) { showToast(err.message, true); }
  };

  /* ==================== THEME EDITOR ==================== */
  function renderPresetChips() {
    $('preset-palettes').innerHTML = PALETTE_PRESETS.map((p, idx) => `
      <button type="button" class="preset-chip" data-idx="${idx}">
        <span class="pill-dot" style="background:${p.seeds.background}"></span>
        <span class="pill-dot" style="background:${p.seeds.primary}"></span>
        <span>${p.name}</span>
      </button>`).join('');
    $('preset-palettes').querySelectorAll('button').forEach(btn => {
      btn.onclick = () => {
        const p = PALETTE_PRESETS[Number(btn.dataset.idx)];
        setMode(p.mode);
        for (const k of COLOR_KEYS) setColor(k, p.seeds[k]);
        currentSyntax = { ...p.syntax };
        applyStudioLiveColors(p.seeds);
        updateContrastUI();
        showToast(`已预览「${p.name}」配色`);
      };
    });
  }

  function updateEditorModeGuard() {
    const guard = $('editor-mode-guard'), tip = $('editor-apply-tip');
    if (!guard) return;
    const hostMode = isLightModeActive() ? 'light' : 'dark';
    const hostLabel = hostMode === 'light' ? '浅色' : '深色';
    const editLabel = currentMode === 'light' ? '浅色' : '深色';
    const recommendedId = hostMode === 'light' ? 'diy-studio-light' : 'diy-studio';
    const curTheme = state.themes?.find(t => t.id === activeThemeId);
    const curName = ($('input-label')?.value || curTheme?.label || '该主题').trim();

    if (!isNew && currentMode !== hostMode) {
      guard.hidden = false;
      guard.innerHTML = `<span>注意：你正在改<strong>${editLabel}</strong>主题「${curName.replace(/</g, '&lt;')}」，但当前窗口是<strong>${hostLabel}</strong>模式，保存不会立刻变色。</span> <button type="button" class="btn-tertiary" id="btn-jump-active-canvas">切去改当前${hostLabel}主画布</button>`;
      const jump = $('btn-jump-active-canvas');
      if (jump) jump.onclick = () => selectTheme(recommendedId);
    } else if (!isNew && activeThemeId && activeThemeId !== 'diy-studio' && activeThemeId !== 'diy-studio-light') {
      guard.hidden = false;
      guard.innerHTML = `<span>提示：你正在改独立预设「${curName.replace(/</g, '&lt;')}」，保存后需在设置 → 外观 → 预设里选中它才看得到。</span> <button type="button" class="btn-tertiary" id="btn-jump-active-canvas">改 DIY 主画布</button>`;
      const jump = $('btn-jump-active-canvas');
      if (jump) jump.onclick = () => selectTheme(recommendedId);
    } else {
      guard.hidden = true;
      guard.innerHTML = '';
    }
    if (tip) {
      tip.innerHTML = isNew
        ? '新建保存后，在 <strong>设置 &gt; 外观 &gt; 预设</strong> 列表中选中新主题即可使用。'
        : '保存后若主窗口未自动刷新，在 <strong>设置 &gt; 外观 &gt; 预设</strong> 切一下别项再切回即可。';
    }
  }

  function renderThemeList() {
    const list = $('theme-list');
    list.innerHTML = state.themes.map(t => {
      const active = !isNew && t.id === activeThemeId;
      const modeTag = t.id === 'diy-studio'
        ? '深色·主画布'
        : t.id === 'diy-studio-light'
          ? '浅色·主画布'
          : (t.mode === 'light' ? '浅色' : '深色');
      return `<button type="button" class="theme-pill${active ? ' active' : ''}" data-id="${t.id}">
        <span class="pill-left">
          <span class="pill-dots">
            <span class="pill-dot" style="background:${t.seeds?.background || '#1B1917'}"></span>
            <span class="pill-dot" style="background:${t.seeds?.primary || '#DE7356'}"></span>
          </span>
          <span class="pill-name">${t.label}</span>
        </span>
        <span class="pill-mode">${modeTag}</span>
      </button>`;
    }).join('');
    list.querySelectorAll('button').forEach(btn => { btn.onclick = () => selectTheme(btn.dataset.id); });
    $('btn-delete').disabled = isNew || state.themes.length <= 1;
    $('btn-clone').disabled = isNew;
    updateEditorModeGuard();
  }

  async function selectTheme(id) {
    const theme = state.themes.find(t => t.id === id) || state.themes[0];
    if (!theme) return;
    isNew = false; activeThemeId = theme.id;
    pendingHomeUpload = null; pendingChatUpload = null; clearHomeFlag = false;
    hasBaseWebp = Boolean(theme.meta?.hasBaseWebp);
    initialHomeEffect = theme.meta?.homeEffect || 'none';

    $('input-id').value = theme.id; $('input-id').disabled = true;
    $('input-label').value = theme.label;
    setMode(theme.mode);

    const defaults = theme.mode === 'light' ? PALETTE_PRESETS[1].seeds : PALETTE_PRESETS[0].seeds;
    for (const k of COLOR_KEYS) setColor(k, theme.seeds?.[k] || defaults[k]);
    currentSyntax = { ...(theme.syntax || {}) };
    updateContrastUI();

    $('select-home-effect').value = ['hand-drawn', 'singularity', 'starlight', 'cyber-rain', 'none'].includes(initialHomeEffect) ? initialHomeEffect : 'none';
    const homeOp = Number(theme.wallpapers?.home?.opacity ?? 0.96);
    $('range-home-opacity').value = homeOp; $('val-home-opacity').textContent = homeOp.toFixed(2);

    const chatMode = theme.meta?.chatMode || 'auto-orbital';
    $('select-chat-mode').value = chatMode;
    $('chat-custom-wrap').hidden = chatMode !== 'custom-image';
    const chatOp = Number(theme.wallpapers?.chat?.opacity ?? 0.95);
    $('range-chat-opacity').value = chatOp; $('val-chat-opacity').textContent = chatOp.toFixed(2);
    $('check-chatcol').checked = Boolean(theme.wallpapers?.chatColumn?.src);

    $('home-upload-info').textContent = theme.wallpapers?.home?.src ? `当前文件：${theme.wallpapers.home.src}` : '未设置主页壁纸';
    $('chat-upload-info').textContent = theme.wallpapers?.chat?.src ? `当前文件：${theme.wallpapers.chat.src}` : '';
    renderThemeList();
    try {
      const prev = await api('/api/theme/preview', { id: theme.id });
      setPreview('home', prev.homeDataUrl);
      setPreview('chat', chatMode === 'custom-image' ? prev.chatDataUrl : '');
    } catch { setPreview('home', ''); setPreview('chat', ''); }
  }

  function startNewTheme() {
    isNew = true; activeThemeId = null; pendingHomeUpload = null; pendingChatUpload = null; clearHomeFlag = false; hasBaseWebp = false;
    const suffix = Math.floor(100 + Math.random() * 900);
    $('input-id').disabled = false; $('input-id').value = `diy-sketch-${suffix}`; $('input-label').value = `My Atelier ${suffix}`;
    setMode('dark');
    for (const k of COLOR_KEYS) setColor(k, PALETTE_PRESETS[0].seeds[k]);
    currentSyntax = { ...PALETTE_PRESETS[0].syntax };
    updateContrastUI();
    $('select-home-effect').value = 'hand-drawn';
    $('select-chat-mode').value = 'auto-orbital';
    $('chat-custom-wrap').hidden = true;
    setPreview('home', ''); setPreview('chat', '');
    renderThemeList(); $('input-label').focus();
  }

  function loadFileAsDataUrl(file) {
    return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result || '')); r.onerror = () => rej(new Error('读取失败')); r.readAsDataURL(file); });
  }
  function loadImage(dataUrl) {
    return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('图片解码失败')); i.src = dataUrl; });
  }
  async function encodeCanvasWebp(img, maxDim, maxBytes) {
    let dim = maxDim, bestOut = '', bestW = img.naturalWidth, bestH = img.naturalHeight;
    for (let attempt = 0; attempt < 6; attempt++) {
      const scale = Math.min(1, dim / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(320, Math.round(img.naturalWidth * scale)), h = Math.max(240, Math.round(img.naturalHeight * scale));
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      for (const q of [0.92, 0.88, 0.82, 0.75, 0.68]) {
        const out = c.toDataURL('image/webp', q), b64 = out.slice(out.indexOf(',') + 1), approx = Math.ceil(b64.length * 0.75);
        bestOut = out; bestW = w; bestH = h;
        if (approx <= maxBytes) return { mime: 'image/webp', base64: b64, dataUrl: out, width: w, height: h, sizeKB: Math.round(approx / 1024) };
      }
      dim = Math.round(dim * 0.82);
    }
    const b64 = bestOut.slice(bestOut.indexOf(',') + 1);
    return { mime: 'image/webp', base64: b64, dataUrl: bestOut, width: bestW, height: bestH, sizeKB: Math.round(b64.length * 0.75 / 1024) };
  }
  async function processUploadedFile(file, forAnimatedSvg) {
    const name = file.name.toLowerCase();
    if (name.endsWith('.gif') || file.type === 'image/gif') throw new Error('不支持 GIF，请使用 WebP / PNG / JPG / SVG');
    const dataUrl = await loadFileAsDataUrl(file), rawBase64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
    if (name.endsWith('.svg') || file.type === 'image/svg+xml') {
      if (file.size > 512 * 1024) throw new Error('SVG 不能超过 512 KiB');
      return { mime: 'image/svg+xml', base64: rawBase64, dataUrl, width: 1600, height: 1000, sizeKB: Math.round(file.size / 1024) };
    }
    const img = await loadImage(dataUrl);
    if (!forAnimatedSvg && file.size <= 3.7 * 1024 * 1024) {
      return { mime: file.type || (name.endsWith('.webp') ? 'image/webp' : name.endsWith('.png') ? 'image/png' : 'image/jpeg'), base64: rawBase64, dataUrl, width: img.naturalWidth, height: img.naturalHeight, sizeKB: Math.round(file.size / 1024) };
    }
    return encodeCanvasWebp(img, forAnimatedSvg ? 1600 : 3840, forAnimatedSvg ? 340 * 1024 : 3.4 * 1024 * 1024);
  }

  function bindDropZone(prefix, onFile) {
    const zone = $(prefix + '-drop'), input = $(prefix + '-file');
    zone.onclick = () => input.click();
    zone.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } };
    input.onchange = () => { if (input.files?.[0]) onFile(input.files[0]); input.value = ''; };
    zone.ondragover = e => { e.preventDefault(); zone.classList.add('dragover'); };
    zone.ondragleave = () => zone.classList.remove('dragover');
    zone.ondrop = e => { e.preventDefault(); zone.classList.remove('dragover'); if (e.dataTransfer?.files?.[0]) onFile(e.dataTransfer.files[0]); };
  }

  bindDropZone('gallery', async file => {
    try {
      showToast('正在保真编码 4K 壁纸并生成缩略图...');
      const img = await loadImage(await loadFileAsDataUrl(file));
      const mainWp = await encodeCanvasWebp(img, 3840, 3.5 * 1024 * 1024);
      const thumb = await encodeCanvasWebp(img, 480, 45 * 1024);
      const baseTitle = file.name.replace(/\.[^.]+$/, '').slice(0, 36) || '自定义 4K 壁纸';
      const res = await api('/api/gallery/add', {
        id: `custom-${Date.now().toString(36)}`, title: baseTitle, category: '自定义',
        mime: mainWp.mime, base64: mainWp.base64, thumbBase64: thumb.base64, width: mainWp.width, height: mainWp.height
      });
      state = res.state; selectedWpId = res.id; activeCategory = '全部';
      setGalleryTab('local'); window.StudioEmit?.('state-ready', state);
      showToast(`已将「${baseTitle}」收入 4K 壁纸库`);
    } catch (err) { showToast(err.message, true); }
  });

  bindDropZone('home', async file => {
    try {
      const processed = await processUploadedFile(file, $('select-home-effect').value !== 'none');
      pendingHomeUpload = processed; clearHomeFlag = false; setPreview('home', processed.dataUrl);
      $('home-upload-info').textContent = `已载入：${file.name}（${processed.width}×${processed.height}，${processed.sizeKB} KiB）`;
    } catch (err) { showToast(err.message, true); }
  });
  bindDropZone('chat', async file => {
    try {
      const processed = await processUploadedFile(file, false);
      pendingChatUpload = processed; setPreview('chat', processed.dataUrl);
      $('chat-upload-info').textContent = `已载入聊天底图：${file.name}`;
    } catch (err) { showToast(err.message, true); }
  });

  for (const k of COLOR_KEYS) {
    const picker = $('c-' + k), text = $('t-' + k);
    const onLive = () => { updateContrastUI(); applyStudioLiveColors(getColors()); };
    picker.oninput = () => { text.value = picker.value.toUpperCase(); onLive(); };
    text.oninput = () => { if (/^#[0-9a-fA-F]{6}$/.test(text.value.trim())) { picker.value = text.value.trim().toUpperCase(); onLive(); } };
  }
  $('mode-dark').onclick = () => setMode('dark');
  $('mode-light').onclick = () => setMode('light');
  $('btn-fix-contrast').onclick = () => {
    const pri = $('c-primary').value;
    setColor('primaryForeground', contrastRatio('#19120E', pri) >= contrastRatio('#FFFFFF', pri) ? '#19120E' : '#FFFFFF');
    updateContrastUI(); applyStudioLiveColors(getColors());
  };
  $('range-home-opacity').oninput = e => { $('val-home-opacity').textContent = Number(e.target.value).toFixed(2); };
  $('range-chat-opacity').oninput = e => { $('val-chat-opacity').textContent = Number(e.target.value).toFixed(2); };
  $('select-chat-mode').onchange = e => {
    $('chat-custom-wrap').hidden = e.target.value !== 'custom-image';
    if (e.target.value === 'custom-image' && Number($('range-chat-opacity').value) > 0.5) { $('range-chat-opacity').value = 0.22; $('val-chat-opacity').textContent = '0.22'; }
  };
  $('btn-clear-home').onclick = () => { pendingHomeUpload = null; clearHomeFlag = true; setPreview('home', ''); $('home-upload-info').textContent = '已标记清除主页壁纸'; };
  $('btn-new').onclick = startNewTheme;
  $('btn-clone').onclick = async () => {
    if (!activeThemeId) return;
    const suffix = Math.floor(10 + Math.random() * 89);
    try {
      const res = await api('/api/theme/clone', { sourceId: activeThemeId, newId: `${activeThemeId}-v${suffix}`, newLabel: `${$('input-label').value.trim()} DIY ${suffix}` });
      state = res.state; renderGallery(); await selectTheme(res.id); window.StudioEmit?.('state-ready', state);
      showToast('已复制出新主题');
    } catch (err) { showToast(err.message, true); }
  };
  $('btn-delete').onclick = async () => {
    if (!activeThemeId || state.themes.length <= 1) return;
    try {
      const res = await api('/api/theme/delete', { id: activeThemeId });
      state = res.state; renderGallery(); await selectTheme(state.themes[0]?.id); window.StudioEmit?.('state-ready', state);
      showToast('已删除该主题');
    } catch (err) { showToast(err.message, true); }
  };
  $('btn-save').onclick = async () => {
    const btn = $('btn-save'); btn.disabled = true;
    try {
      const id = $('input-id').value.trim(), label = $('input-label').value.trim(), homeEffect = $('select-home-effect').value, chatMode = $('select-chat-mode').value;
      let homeUploadPayload = pendingHomeUpload ? { mime: pendingHomeUpload.mime, base64: pendingHomeUpload.base64, width: pendingHomeUpload.width, height: pendingHomeUpload.height } : null;
      if (homeUploadPayload && homeEffect !== 'none' && homeUploadPayload.mime !== 'image/svg+xml' && Math.ceil(homeUploadPayload.base64.length * 0.75) > 345 * 1024) {
        const shrunk = await encodeCanvasWebp(await loadImage(pendingHomeUpload.dataUrl), 1440, 335 * 1024);
        homeUploadPayload = { mime: shrunk.mime, base64: shrunk.base64, width: shrunk.width, height: shrunk.height };
      }
      const res = await api('/api/theme/save', {
        id, label, mode: currentMode, seeds: getColors(), syntax: currentSyntax,
        homeEffect, homeOpacity: Number($('range-home-opacity').value), clearHome: clearHomeFlag, homeUpload: homeUploadPayload,
        rewrapHomeEffect: !homeUploadPayload && !clearHomeFlag && hasBaseWebp && homeEffect !== initialHomeEffect,
        chatMode, chatOpacity: Number($('range-chat-opacity').value),
        chatUpload: pendingChatUpload ? { mime: pendingChatUpload.mime, base64: pendingChatUpload.base64, width: pendingChatUpload.width, height: pendingChatUpload.height } : null,
        keepChatColumn: $('check-chatcol').checked, regenerateChatAuto: chatMode === 'auto-orbital' && isNew
      });
      state = res.state; renderGallery(); await selectTheme(res.id); window.StudioEmit?.('state-ready', state);
      const mLabel = currentMode === 'light' ? '浅色' : '深色';
      showToast(`已保存「${label}（${mLabel}）」——如主窗口未刷新，在设置→预设切一下别项再切回即可`);
    } catch (err) { showToast(err.message, true); }
    finally { btn.disabled = false; }
  };

  async function init() {
    renderPresetChips();
    try {
      const [st, prefs] = await Promise.all([api('/api/state'), api('/api/prefs').catch(() => ({}))]);
      state = st;
      // Respect host vscode-light / vscode-dark first; fall back to saved preference only if neither class is set
      if (!document.body.classList.contains('vscode-light') && !document.body.classList.contains('vscode-dark')) {
        if (prefs.studioPaper === 'light' || prefs.studioPaper === 'dark') setPaperMode(prefs.studioPaper);
      } else {
        syncPaperToggleLabel();
      }
      if (state.gallery.length) selectedWpId = state.gallery[0].id;
      renderGallery();
      if (state.themes.length) await selectTheme(state.themes[0].id);
      else startNewTheme();
      detectHostTheme();
      setTimeout(() => detectHostTheme(), 500);
      setTimeout(() => detectHostTheme(), 1500);
      window.StudioEmit?.('state-ready', state);
    } catch (err) { showToast('加载工坊失败：' + err.message, true); }
  }
  init();
})();
