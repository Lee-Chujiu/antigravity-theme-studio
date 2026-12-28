(() => {
  'use strict';

  const $ = id => document.getElementById(id);

  const PALETTE_PRESETS = [
    {
      name: '深空奇点青', mode: 'dark',
      seeds: { background: '#0B0F1A', card: '#121828', sidebar: '#070A13', foreground: '#D8E2F4', primary: '#2FD4F0', primaryForeground: '#05131B', codeForeground: '#7AE8FF', link: '#5CC8FF', success: '#4AE3B5', warning: '#F5C26B', error: '#FF6B8B' },
      syntax: { comment: '#7385A8', keyword: '#B48CFF', function: '#38BDF8', string: '#5EEAD4', number: '#F5C26B', className: '#F5C26B', property: '#7AE8FF', tag: '#F472B6' }
    },
    {
      name: '赛博雨夜粉', mode: 'dark',
      seeds: { background: '#090614', card: '#140D26', sidebar: '#06040D', foreground: '#F0E9FF', primary: '#FF4DA6', primaryForeground: '#0A0312', codeForeground: '#5EEAD4', link: '#38BDF8', success: '#4ADE80', warning: '#FBBF24', error: '#FB7185' },
      syntax: { comment: '#8572A6', keyword: '#FF6EC7', function: '#38BDF8', string: '#5EEAD4', number: '#FBBF24', className: '#C084FC', property: '#7DD3FC', tag: '#FF4DA6' }
    },
    {
      name: '量子翡翠绿', mode: 'dark',
      seeds: { background: '#050C0B', card: '#0B1816', sidebar: '#030807', foreground: '#DDF7F0', primary: '#10F5A0', primaryForeground: '#031710', codeForeground: '#5EFCE8', link: '#38E8FF', success: '#34D399', warning: '#FBBF24', error: '#FB7185' },
      syntax: { comment: '#618F82', keyword: '#38E8FF', function: '#10F5A0', string: '#A3E635', number: '#FBBF24', className: '#5EFCE8', property: '#67E8F9', tag: '#34D399' }
    },
    {
      name: '暗金观测台', mode: 'dark',
      seeds: { background: '#0B0E17', card: '#141928', sidebar: '#080A12', foreground: '#E5E8F2', primary: '#F5C26B', primaryForeground: '#140E04', codeForeground: '#7AE8FF', link: '#5CC8FF', success: '#56BD8E', warning: '#F5C26B', error: '#FF6B8B' },
      syntax: { comment: '#7A859E', keyword: '#F5C26B', function: '#5CC8FF', string: '#6EE7B7', number: '#FBBF24', className: '#B48CFF', property: '#7AE8FF', tag: '#F472B6' }
    },
    {
      name: '极光晨雾浅', mode: 'light',
      seeds: { background: '#EBF0F7', card: '#F7F9FD', sidebar: '#E2E8F2', foreground: '#1B2434', primary: '#2563EB', primaryForeground: '#FFFFFF', codeForeground: '#0E7490', link: '#1D4ED8', success: '#15803D', warning: '#B45309', error: '#BE123C' },
      syntax: { comment: '#5B6B82', keyword: '#7C3AED', function: '#1D4ED8', string: '#0F766E', number: '#B45309', className: '#0369A1', property: '#0E7490', tag: '#BE185D' }
    }
  ];

  const COLOR_KEYS = ['background', 'card', 'sidebar', 'foreground', 'primary', 'primaryForeground', 'codeForeground', 'link'];

  let state = { themes: [], gallery: [] };
  let activeCategory = '全部';
  let selectedWpId = null;
  let activeThemeId = null;
  let isNew = false;
  let currentMode = 'dark';
  let currentSyntax = {};
  let pendingHomeUpload = null;
  let pendingChatUpload = null;
  let clearHomeFlag = false;
  let initialHomeEffect = 'none';
  let hasBaseWebp = false;

  async function api(path, body) {
    const fetcher = window.sidecar?.fetch?.bind(window.sidecar) || window.fetch.bind(window);
    const res = await fetcher(path, body === undefined ? { method: 'GET' } : {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `请求失败 (${res.status})`);
    return data;
  }

  /* Dynamically tint the entire Studio UI to the currently previewed/applied theme seeds! */
  function applyStudioLiveColors(seeds) {
    if (!seeds) return;
    const root = document.documentElement.style;
    if (seeds.background) root.setProperty('--studio-bg', seeds.background);
    if (seeds.card) root.setProperty('--studio-surface', seeds.card);
    if (seeds.foreground) root.setProperty('--studio-fg', seeds.foreground);
    if (seeds.primary) root.setProperty('--studio-accent', seeds.primary);
    if (seeds.primaryForeground) root.setProperty('--studio-accent-fg', seeds.primaryForeground);
    if (seeds.link) root.setProperty('--studio-accent2', seeds.link);
    window.StudioEmit?.('theme-colors', seeds);
  }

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
    const kind = isErr ? 'error' : String(msg).startsWith('✓') ? 'success' : 'info';
    window.StudioEmit?.('toast', { kind, msg });
  }
  window.StudioToast = showToast;

  const TABS = ['cockpit', 'gallery', 'editor'];
  function switchTab(tab) {
    for (const t of TABS) {
      $('tab-' + t).classList.toggle('active', t === tab);
      $('panel-' + t).hidden = t !== tab;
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
    const bg = $('c-card').value || $('c-background').value;
    const fg = $('c-foreground').value;
    const pri = $('c-primary').value;
    const priFg = $('c-primaryForeground').value;
    const rText = contrastRatio(fg, bg);
    const rBtn = contrastRatio(priFg, pri);
    $('contrast-text').textContent = `正文：${rText.toFixed(1)}:1`;
    $('contrast-btn').textContent = `按钮：${rBtn.toFixed(1)}:1`;
    const badge = $('wcag-badge');
    if (rText >= 4.5 && rBtn >= 4.5) {
      badge.textContent = 'WCAG AA ✓';
      badge.className = 'badge';
    } else {
      badge.textContent = '对比度偏低';
      badge.className = 'badge warn';
    }
  }

  function setColor(key, val) {
    const clean = /^#[0-9a-fA-F]{6}$/.test(String(val || '').trim()) ? val.trim().toUpperCase() : '#0B0F1A';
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
    out.success = currentMode === 'light' ? '#15803D' : '#4AE3B5';
    out.warning = currentMode === 'light' ? '#B45309' : '#F5C26B';
    out.error = currentMode === 'light' ? '#BE123C' : '#FF6B8B';
    return out;
  }

  function setMode(mode) {
    currentMode = mode === 'light' ? 'light' : 'dark';
    $('mode-dark').classList.toggle('active', currentMode === 'dark');
    $('mode-light').classList.toggle('active', currentMode === 'light');
  }

  function setPreview(kind, dataUrl) {
    const img = $(kind + '-preview');
    const empty = $(kind + '-empty');
    if (dataUrl) { img.src = dataUrl; img.hidden = false; empty.hidden = true; }
    else { img.removeAttribute('src'); img.hidden = true; empty.hidden = false; }
  }

  function getTargetTheme() {
    const tid = $('gallery-target-theme').value;
    return state.themes.find(t => t.id === tid) || state.themes[0];
  }

  function renderTargetStatus(theme) {
    if (!theme) return;
    applyStudioLiveColors(theme.seeds);

    const homeSrc = theme.wallpapers?.home?.src || '';
    const chatSrc = theme.wallpapers?.chat?.src || '';
    const matchedHomeWp = state.gallery.find(w => w.src === homeSrc || w.animatedSvg === homeSrc);
    const matchedChatWp = state.gallery.find(w => w.src === chatSrc);

    const img = $('status-home-img');
    const empty = $('status-home-empty');
    if (matchedHomeWp?.thumbDataUrl) {
      img.src = matchedHomeWp.thumbDataUrl;
      img.hidden = false;
      empty.hidden = true;
    } else {
      img.hidden = true;
      empty.hidden = false;
      empty.textContent = homeSrc ? 'SVG' : '无图';
    }

    if (!homeSrc) {
      $('status-home-label').textContent = '纯色无壁纸';
    } else if (matchedHomeWp) {
      const modeTag = homeSrc === matchedHomeWp.src ? '4K 超清' : '动态 SVG';
      $('status-home-label').textContent = `${matchedHomeWp.title} (${modeTag})`;
    } else {
      $('status-home-label').textContent = homeSrc.replace(/^assets\//, '');
    }

    if (!chatSrc) {
      $('status-chat-label').textContent = '纯色无背景';
    } else if (matchedChatWp) {
      $('status-chat-label').textContent = `${matchedChatWp.title} (${Math.round((theme.wallpapers.chat.opacity ?? 0.22) * 100)}%)`;
    } else {
      $('status-chat-label').textContent = '清爽星轨 + 角落徽章';
    }

    const s = theme.seeds || {};
    const swatchPairs = [
      ['底', s.background || '#0B0F1A'],
      ['主', s.primary || '#2FD4F0'],
      ['辅', s.link || '#B48CFF']
    ];
    $('status-swatches').innerHTML = swatchPairs.map(([k, hex]) =>
      `<span class="swatch-chip"><span class="pill-dot" style="background:${hex};width:8px;height:8px"></span>${k} ${hex}</span>`
    ).join('');
  }

  /* ==================== GALLERY RENDERING ==================== */
  function renderGallery() {
    const targetSel = $('gallery-target-theme');
    const prevTarget = targetSel.value;
    targetSel.innerHTML = state.themes.map(t => `<option value="${t.id}">${t.label} (${t.mode})</option>`).join('');
    if (prevTarget && state.themes.some(t => t.id === prevTarget)) targetSel.value = prevTarget;
    else if (activeThemeId && state.themes.some(t => t.id === activeThemeId)) targetSel.value = activeThemeId;

    const targetTheme = getTargetTheme();
    renderTargetStatus(targetTheme);

    const homeSrc = targetTheme?.wallpapers?.home?.src || '';
    const chatSrc = targetTheme?.wallpapers?.chat?.src || '';

    const cats = ['全部', ...new Set(state.gallery.map(w => w.category || '其他'))];
    if (!cats.includes(activeCategory)) activeCategory = '全部';
    $('gallery-filters').innerHTML = cats.map(c =>
      `<button type="button" class="preset-chip${c === activeCategory ? ' active' : ''}" data-cat="${c}">${c}</button>`
    ).join('');
    $('gallery-filters').querySelectorAll('button').forEach(btn => {
      btn.onclick = () => { activeCategory = btn.dataset.cat; renderGallery(); };
    });

    const filtered = activeCategory === '全部' ? state.gallery : state.gallery.filter(w => (w.category || '其他') === activeCategory);
    $('gallery-count').textContent = `${filtered.length} 张 4K 壁纸`;

    $('gallery-grid').innerHTML = filtered.map(w => {
      const sel = w.id === selectedWpId;
      const is4kHome = homeSrc === w.src;
      const isSvgHome = Boolean(w.animatedSvg && homeSrc === w.animatedSvg);
      const isChat = chatSrc === w.src;
      const hasActive = is4kHome || isSvgHome || isChat;
      const is4k = String(w.resolution || '').startsWith('3840') || String(w.resolution || '').includes('4K');

      const badges = [];
      if (is4kHome) badges.push('<span class="wp-active-badge">✓ 4K 主页</span>');
      if (isSvgHome) badges.push('<span class="wp-active-badge svg-badge">✓ 动态主页</span>');
      if (isChat) badges.push('<span class="wp-active-badge chat-badge">✓ 聊天底图</span>');

      return `<button type="button" class="wp-card${sel ? ' selected' : ''}${hasActive ? ' has-active' : ''}" data-wp="${w.id}">
        <div class="wp-thumb-wrap">
          <img src="${w.thumbDataUrl}" alt="${w.title}" loading="lazy" />
          ${badges.length ? `<div class="wp-status-badges">${badges.join('')}</div>` : ''}
          <span class="wp-res-badge">${is4k ? '4K' : 'HD'}</span>
        </div>
        <div class="wp-info">
          <span class="wp-title">${w.title}</span>
          <span class="wp-sub"><span>${w.category || '精选'}</span><span>${w.sizeKB} KB</span></span>
        </div>
      </button>`;
    }).join('');

    $('gallery-grid').querySelectorAll('.wp-card').forEach(card => {
      card.onclick = () => {
        selectedWpId = card.dataset.wp;
        const wp = state.gallery.find(w => w.id === selectedWpId);
        // Live instant color preview of the clicked wallpaper's palette!
        if (wp?.palette?.seeds && $('gallery-sync-palette').checked) {
          applyStudioLiveColors(wp.palette.seeds);
        }
        renderGallery();
        // Keep preview tint if user clicked a wallpaper with its own palette
        if (wp?.palette?.seeds && $('gallery-sync-palette').checked) {
          applyStudioLiveColors(wp.palette.seeds);
        }
        window.StudioEmit?.('wallpaper-select', wp);
        window.FX?.burst(window.FX.lastPoint.x, window.FX.lastPoint.y, { count: 12, power: 0.6 });
      };
    });

    const selected = state.gallery.find(w => w.id === selectedWpId);
    const dock = $('gallery-actions');
    if (selected) {
      dock.hidden = false;
      $('dock-title').textContent = selected.title;
      $('dock-meta').textContent = `${selected.resolution || '3840×2160'} · ${selected.sizeKB} KiB`;
      $('dock-color-dot').style.background = selected.palette?.seeds?.primary || 'var(--accent)';
      $('btn-delete-wp').hidden = !selected.custom;

      const is4kHome = homeSrc === selected.src;
      const isSvgHome = Boolean(selected.animatedSvg && homeSrc === selected.animatedSvg);
      const isChat = chatSrc === selected.src;

      const b4k = $('btn-apply-4k');
      b4k.classList.toggle('is-applied', is4kHome);
      b4k.textContent = is4kHome ? '✓ 当前 4K 超清主页' : '⚡ 设为 4K 超清主页';

      const bSvg = $('btn-apply-svg');
      bSvg.classList.toggle('is-applied', isSvgHome);
      bSvg.textContent = isSvgHome ? '✓ 当前动态特效主页' : '✨ 设为动态特效主页';

      const bChat = $('btn-apply-chat');
      bChat.classList.toggle('is-applied', isChat);
      bChat.textContent = isChat ? '✓ 当前聊天底图' : '💬 设为聊天底图';
    } else {
      dock.hidden = true;
    }
  }

  $('gallery-target-theme').onchange = () => {
    renderGallery();
    flashEl($('target-status'));
  };

  async function applySelectedWallpaper(surface, clickedBtn) {
    const wp = state.gallery.find(w => w.id === selectedWpId);
    const themeId = $('gallery-target-theme').value;
    if (!wp || !themeId) return;
    if (clickedBtn) clickedBtn.disabled = true;
    window.StudioEmit?.('busy', { label: surface === 'chat' ? '铺设聊天底图' : '曲率跃迁壁纸' });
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
        wallpaperId: wp.id,
        themeId,
        surface,
        syncPalette: $('gallery-sync-palette').checked,
        effect: wp.defaultEffect || 'cyber-rain',
        svgUpload
      });
      state = res.state;
      renderGallery();
      renderThemeList();
      if (activeThemeId === themeId) await selectTheme(themeId);

      // Strong visual feedback!
      const pill = $('live-sync-pill');
      pill.textContent = '✓ 已写入生效';
      pill.classList.add('applied');
      setTimeout(() => { pill.textContent = '已同步预览'; pill.classList.remove('applied'); }, 3200);
      flashEl(clickedBtn);
      flashEl($('target-status'));

      const label = state.themes.find(t => t.id === themeId)?.label || themeId;
      const modeName = surface === 'home-4k' ? '4K 超清主页' : surface === 'home-svg' ? '动态特效主页' : '聊天底图';
      showToast(`✓ 已把「${wp.title}」设为「${label}」的${modeName}！去 Settings > Appearance > Preset 点一下该主题即可刷新主界面。`);
    } catch (err) {
      showToast(err.message, true);
    } finally {
      if (clickedBtn) clickedBtn.disabled = false;
    }
  }

  $('btn-apply-4k').onclick = e => applySelectedWallpaper('home-4k', e.currentTarget);
  $('btn-apply-svg').onclick = e => applySelectedWallpaper('home-svg', e.currentTarget);
  $('btn-apply-chat').onclick = e => applySelectedWallpaper('chat', e.currentTarget);

  $('btn-reset-chat').onclick = async e => {
    const btn = e.currentTarget;
    const t = getTargetTheme();
    if (!t) return;
    btn.disabled = true;
    try {
      const res = await api('/api/theme/save', {
        id: t.id,
        label: t.label,
        mode: t.mode,
        seeds: t.seeds,
        syntax: t.syntax,
        homeOpacity: t.wallpapers?.home?.opacity ?? 0.96,
        chatMode: 'auto-orbital',
        chatOpacity: 0.95,
        regenerateChatAuto: true
      });
      state = res.state;
      renderGallery();
      renderThemeList();
      flashEl($('target-status'));
      showToast(`✓ 已将「${t.label}」的聊天背景恢复为清爽星轨 + 角落动效徽章！`);
    } catch (err) {
      showToast(err.message, true);
    } finally {
      btn.disabled = false;
    }
  };

  $('btn-create-from-wp').onclick = async e => {
    if (!selectedWpId) return;
    const btn = e.currentTarget;
    btn.disabled = true;
    try {
      const res = await api('/api/gallery/create-theme', { wallpaperId: selectedWpId });
      state = res.state;
      $('gallery-target-theme').value = res.id;
      renderGallery();
      renderThemeList();
      flashEl($('target-status'));
      showToast(`✓ 已新建独立 4K 主题「${res.label}」，现在可直接去 Settings > Appearance > Preset 切换！`);
    } catch (err) {
      showToast(err.message, true);
    } finally {
      btn.disabled = false;
    }
  };

  $('btn-delete-wp').onclick = async () => {
    if (!selectedWpId) return;
    try {
      const res = await api('/api/gallery/delete', { id: selectedWpId });
      selectedWpId = null;
      state = res.state;
      renderGallery();
      showToast('已从壁纸库移除');
    } catch (err) {
      showToast(err.message, true);
    }
  };

  /* ==================== THEME EDITOR ==================== */
  function renderPresetChips() {
    $('preset-palettes').innerHTML = PALETTE_PRESETS.map((p, idx) => `
      <button type="button" class="preset-chip" data-idx="${idx}">
        <span class="pill-dot" style="background:${p.seeds.background}"></span>
        <span class="pill-dot" style="background:${p.seeds.primary}"></span>
        <span>${p.name}</span>
      </button>
    `).join('');
    $('preset-palettes').querySelectorAll('button').forEach(btn => {
      btn.onclick = () => {
        const p = PALETTE_PRESETS[Number(btn.dataset.idx)];
        setMode(p.mode);
        for (const k of COLOR_KEYS) setColor(k, p.seeds[k]);
        currentSyntax = { ...p.syntax };
        applyStudioLiveColors(p.seeds);
        updateContrastUI();
        showToast(`已预览「${p.name}」配色，点底部保存写入`);
      };
    });
  }

  function renderThemeList() {
    const list = $('theme-list');
    list.innerHTML = state.themes.map(t => {
      const active = !isNew && t.id === activeThemeId;
      const bg = t.seeds?.background || '#0B0F1A';
      const pri = t.seeds?.primary || '#2FD4F0';
      return `<button type="button" class="theme-pill${active ? ' active' : ''}" data-id="${t.id}">
        <span class="pill-dots">
          <span class="pill-dot" style="background:${bg}"></span>
          <span class="pill-dot" style="background:${pri}"></span>
        </span>
        <span>${t.label}</span>
        <span class="pill-mode">${t.meta?.is4kRaster ? '4K' : t.mode}</span>
      </button>`;
    }).join('');
    list.querySelectorAll('button').forEach(btn => {
      btn.onclick = () => selectTheme(btn.dataset.id);
    });
    $('btn-delete').disabled = isNew || state.themes.length <= 1;
    $('btn-clone').disabled = isNew;
  }

  async function selectTheme(id) {
    const theme = state.themes.find(t => t.id === id) || state.themes[0];
    if (!theme) return;
    isNew = false;
    activeThemeId = theme.id;
    pendingHomeUpload = null;
    pendingChatUpload = null;
    clearHomeFlag = false;
    hasBaseWebp = Boolean(theme.meta?.hasBaseWebp);
    initialHomeEffect = theme.meta?.homeEffect || 'none';

    $('input-id').value = theme.id;
    $('input-id').disabled = true;
    $('input-label').value = theme.label;
    setMode(theme.mode);

    const defaults = theme.mode === 'light' ? PALETTE_PRESETS[4].seeds : PALETTE_PRESETS[0].seeds;
    for (const k of COLOR_KEYS) setColor(k, theme.seeds?.[k] || defaults[k]);
    currentSyntax = { ...(theme.syntax || {}) };
    applyStudioLiveColors(theme.seeds || defaults);
    updateContrastUI();

    $('select-home-effect').value = ['singularity', 'starlight', 'cyber-rain', 'none'].includes(initialHomeEffect) ? initialHomeEffect : 'none';
    const homeOp = Number(theme.wallpapers?.home?.opacity ?? 0.96);
    $('range-home-opacity').value = homeOp;
    $('val-home-opacity').textContent = homeOp.toFixed(2);

    const chatMode = theme.meta?.chatMode || 'auto-orbital';
    $('select-chat-mode').value = chatMode;
    $('chat-custom-wrap').hidden = chatMode !== 'custom-image';
    const chatOp = Number(theme.wallpapers?.chat?.opacity ?? 0.95);
    $('range-chat-opacity').value = chatOp;
    $('val-chat-opacity').textContent = chatOp.toFixed(2);
    $('check-chatcol').checked = Boolean(theme.wallpapers?.chatColumn?.src);

    $('home-upload-info').textContent = theme.wallpapers?.home?.src ? `当前文件：${theme.wallpapers.home.src}` : '未设置主页壁纸';
    $('chat-upload-info').textContent = theme.wallpapers?.chat?.src ? `当前文件：${theme.wallpapers.chat.src}` : '';

    renderThemeList();
    try {
      const prev = await api('/api/theme/preview', { id: theme.id });
      setPreview('home', prev.homeDataUrl);
      setPreview('chat', chatMode === 'custom-image' ? prev.chatDataUrl : '');
    } catch {
      setPreview('home', '');
      setPreview('chat', '');
    }
  }

  function startNewTheme() {
    isNew = true;
    activeThemeId = null;
    pendingHomeUpload = null;
    pendingChatUpload = null;
    clearHomeFlag = false;
    hasBaseWebp = false;
    initialHomeEffect = 'none';

    const suffix = Math.floor(100 + Math.random() * 900);
    $('input-id').disabled = false;
    $('input-id').value = `diy-4k-${suffix}`;
    $('input-label').value = `My Cyber ${suffix}`;
    setMode('dark');
    for (const k of COLOR_KEYS) setColor(k, PALETTE_PRESETS[1].seeds[k]);
    currentSyntax = { ...PALETTE_PRESETS[1].syntax };
    applyStudioLiveColors(PALETTE_PRESETS[1].seeds);
    updateContrastUI();
    $('select-home-effect').value = 'none';
    $('select-chat-mode').value = 'auto-orbital';
    $('chat-custom-wrap').hidden = true;
    setPreview('home', '');
    setPreview('chat', '');
    $('home-upload-info').textContent = '拖入 4K 图片，或保存后去「4K 壁纸库」挑选';
    renderThemeList();
    $('input-label').focus();
  }

  function loadFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result || ''));
      r.onerror = () => reject(new Error('读取文件失败'));
      r.readAsDataURL(file);
    });
  }

  function loadImage(dataUrl) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('图片解码失败'));
      img.src = dataUrl;
    });
  }

  async function encodeCanvasWebp(img, maxDim, maxBytes) {
    let dim = maxDim;
    let bestOut = '';
    let bestW = img.naturalWidth, bestH = img.naturalHeight;
    for (let attempt = 0; attempt < 6; attempt++) {
      const scale = Math.min(1, dim / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(320, Math.round(img.naturalWidth * scale));
      const h = Math.max(240, Math.round(img.naturalHeight * scale));
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      for (const q of [0.92, 0.88, 0.82, 0.75, 0.68]) {
        const out = c.toDataURL('image/webp', q);
        const b64 = out.slice(out.indexOf(',') + 1);
        const approx = Math.ceil(b64.length * 0.75);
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
    const dataUrl = await loadFileAsDataUrl(file);
    const rawBase64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
    if (name.endsWith('.svg') || file.type === 'image/svg+xml') {
      if (file.size > 512 * 1024) throw new Error('SVG 不能超过 512 KiB');
      return { mime: 'image/svg+xml', base64: rawBase64, dataUrl, width: 1600, height: 1000, sizeKB: Math.round(file.size / 1024) };
    }
    const img = await loadImage(dataUrl);
    if (!forAnimatedSvg && file.size <= 3.7 * 1024 * 1024) {
      const mime = file.type || (name.endsWith('.webp') ? 'image/webp' : name.endsWith('.png') ? 'image/png' : 'image/jpeg');
      return { mime, base64: rawBase64, dataUrl, width: img.naturalWidth, height: img.naturalHeight, sizeKB: Math.round(file.size / 1024) };
    }
    return encodeCanvasWebp(img, forAnimatedSvg ? 1600 : 3840, forAnimatedSvg ? 340 * 1024 : 3.4 * 1024 * 1024);
  }

  function bindDropZone(prefix, onFile) {
    const zone = $(prefix + '-drop');
    const input = $(prefix + '-file');
    zone.onclick = () => input.click();
    zone.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } };
    input.onchange = () => { if (input.files?.[0]) onFile(input.files[0]); input.value = ''; };
    zone.ondragover = e => { e.preventDefault(); zone.classList.add('dragover'); };
    zone.ondragleave = () => zone.classList.remove('dragover');
    zone.ondrop = e => {
      e.preventDefault();
      zone.classList.remove('dragover');
      const f = e.dataTransfer?.files?.[0];
      if (f) onFile(f);
    };
  }

  bindDropZone('gallery', async file => {
    try {
      showToast('正在保真编码 4K 壁纸并生成缩略图...');
      const dataUrl = await loadFileAsDataUrl(file);
      const img = await loadImage(dataUrl);
      const mainWp = await encodeCanvasWebp(img, 3840, 3.5 * 1024 * 1024);
      const thumb = await encodeCanvasWebp(img, 480, 45 * 1024);
      const baseTitle = file.name.replace(/\.[^.]+$/, '').slice(0, 36) || '自定义 4K 壁纸';
      const id = `custom-${Date.now().toString(36)}`;
      const res = await api('/api/gallery/add', {
        id, title: baseTitle, category: '自定义',
        mime: mainWp.mime, base64: mainWp.base64,
        thumbBase64: thumb.base64,
        width: mainWp.width, height: mainWp.height
      });
      state = res.state;
      selectedWpId = res.id;
      activeCategory = '全部';
      renderGallery();
      showToast(`✓ 已将「${baseTitle}」(${mainWp.width}×${mainWp.height}, ${mainWp.sizeKB} KiB) 收入 4K 壁纸库！`);
    } catch (err) {
      showToast(err.message, true);
    }
  });

  bindDropZone('home', async file => {
    try {
      const wantSvg = $('select-home-effect').value !== 'none';
      const processed = await processUploadedFile(file, wantSvg);
      pendingHomeUpload = processed;
      clearHomeFlag = false;
      setPreview('home', processed.dataUrl);
      $('home-upload-info').textContent = `已载入：${file.name}（${processed.width}×${processed.height}，约 ${processed.sizeKB} KiB）`;
      showToast('主页壁纸已就绪，点底部保存写入');
    } catch (err) { showToast(err.message, true); }
  });

  bindDropZone('chat', async file => {
    try {
      const processed = await processUploadedFile(file, false);
      pendingChatUpload = processed;
      setPreview('chat', processed.dataUrl);
      $('chat-upload-info').textContent = `已载入聊天底图：${file.name}（约 ${processed.sizeKB} KiB）`;
    } catch (err) { showToast(err.message, true); }
  });

  for (const k of COLOR_KEYS) {
    const picker = $('c-' + k), text = $('t-' + k);
    const onLiveColor = () => {
      updateContrastUI();
      applyStudioLiveColors(getColors());
    };
    picker.oninput = () => { text.value = picker.value.toUpperCase(); onLiveColor(); };
    text.oninput = () => { if (/^#[0-9a-fA-F]{6}$/.test(text.value.trim())) { picker.value = text.value.trim().toUpperCase(); onLiveColor(); } };
  }
  $('mode-dark').onclick = () => setMode('dark');
  $('mode-light').onclick = () => setMode('light');
  $('btn-fix-contrast').onclick = () => {
    const pri = $('c-primary').value;
    setColor('primaryForeground', contrastRatio('#05131B', pri) >= contrastRatio('#FFFFFF', pri) ? '#05131B' : '#FFFFFF');
    updateContrastUI();
    applyStudioLiveColors(getColors());
  };
  $('range-home-opacity').oninput = e => { $('val-home-opacity').textContent = Number(e.target.value).toFixed(2); };
  $('range-chat-opacity').oninput = e => { $('val-chat-opacity').textContent = Number(e.target.value).toFixed(2); };
  $('select-chat-mode').onchange = e => {
    $('chat-custom-wrap').hidden = e.target.value !== 'custom-image';
    if (e.target.value === 'custom-image' && Number($('range-chat-opacity').value) > 0.5) {
      $('range-chat-opacity').value = 0.22;
      $('val-chat-opacity').textContent = '0.22';
    }
  };
  $('btn-clear-home').onclick = () => {
    pendingHomeUpload = null; clearHomeFlag = true; setPreview('home', '');
    $('home-upload-info').textContent = '已标记清除主页壁纸（点底部保存生效）';
  };
  $('btn-new').onclick = startNewTheme;
  $('btn-clone').onclick = async () => {
    if (!activeThemeId) return;
    const suffix = Math.floor(10 + Math.random() * 89);
    const newId = `${activeThemeId}-v${suffix}`;
    const newLabel = `${$('input-label').value.trim()} DIY ${suffix}`;
    try {
      const res = await api('/api/theme/clone', { sourceId: activeThemeId, newId, newLabel });
      state = res.state;
      renderGallery();
      await selectTheme(res.id);
      showToast(`✓ 已复制出「${newLabel}」`);
    } catch (err) { showToast(err.message, true); }
  };
  $('btn-delete').onclick = async () => {
    if (!activeThemeId || state.themes.length <= 1) return;
    try {
      const res = await api('/api/theme/delete', { id: activeThemeId });
      state = res.state;
      renderGallery();
      await selectTheme(state.themes[0]?.id);
      showToast('已删除该主题');
    } catch (err) { showToast(err.message, true); }
  };
  $('btn-save').onclick = async () => {
    const btn = $('btn-save'); btn.disabled = true;
    try {
      const id = $('input-id').value.trim();
      const label = $('input-label').value.trim();
      const homeEffect = $('select-home-effect').value;
      const chatMode = $('select-chat-mode').value;
      let homeUploadPayload = pendingHomeUpload ? { mime: pendingHomeUpload.mime, base64: pendingHomeUpload.base64, width: pendingHomeUpload.width, height: pendingHomeUpload.height } : null;
      if (homeUploadPayload && homeEffect !== 'none' && homeUploadPayload.mime !== 'image/svg+xml' && Math.ceil(homeUploadPayload.base64.length * 0.75) > 345 * 1024) {
        const img = await loadImage(pendingHomeUpload.dataUrl);
        const shrunk = await encodeCanvasWebp(img, 1440, 335 * 1024);
        homeUploadPayload = { mime: shrunk.mime, base64: shrunk.base64, width: shrunk.width, height: shrunk.height };
      }
      const res = await api('/api/theme/save', {
        id, label, mode: currentMode, seeds: getColors(), syntax: currentSyntax,
        homeEffect, homeOpacity: Number($('range-home-opacity').value), clearHome: clearHomeFlag,
        homeUpload: homeUploadPayload,
        rewrapHomeEffect: !homeUploadPayload && !clearHomeFlag && hasBaseWebp && homeEffect !== initialHomeEffect,
        chatMode, chatOpacity: Number($('range-chat-opacity').value),
        chatUpload: pendingChatUpload ? { mime: pendingChatUpload.mime, base64: pendingChatUpload.base64, width: pendingChatUpload.width, height: pendingChatUpload.height } : null,
        keepChatColumn: $('check-chatcol').checked,
        regenerateChatAuto: chatMode === 'auto-orbital' && isNew
      });
      state = res.state;
      renderGallery();
      await selectTheme(res.id);
      flashEl(btn);
      showToast(`✓ 已保存「${label}」！去 Settings > Appearance > Preset 点选即可应用到主界面。`);
    } catch (err) { showToast(err.message, true); }
    finally { btn.disabled = false; }
  };

  async function init() {
    renderPresetChips();
    try {
      state = await api('/api/state');
      if (state.gallery.length) selectedWpId = state.gallery[0].id;
      renderGallery();
      if (state.themes.length) await selectTheme(state.themes[0].id);
      else startNewTheme();
    } catch (err) { showToast('加载工坊失败：' + err.message, true); }
  }
  init();
})();
