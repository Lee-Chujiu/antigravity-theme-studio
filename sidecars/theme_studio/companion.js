(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const bus = window.StudioBus || (window.StudioBus = new EventTarget());
  if (!window.StudioEmit) {
    window.StudioEmit = (type, detail) => bus.dispatchEvent(new CustomEvent(type, { detail }));
  }
  const FX = window.FX || {
    prefs: { sound: true, particles: true },
    sound() {}, burst() {}, burstAt() {}, floatText() {}, shake() {}, pulse() {}, setPref() {}
  };

  const toast = (msg, isErr = false) => {
    if (window.StudioToast) window.StudioToast(msg, isErr);
    else window.StudioEmit('toast', { kind: isErr ? 'error' : String(msg).startsWith('已') ? 'success' : 'info', msg });
  };

  async function api(path, body) {
    const fetcher = window.sidecar?.fetch?.bind(window.sidecar) || window.fetch.bind(window);
    const res = await fetcher(path, body === undefined ? { method: 'GET' } : {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `请求失败 (${res.status})`);
    return data;
  }

  function escapeHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  /* =====================================================================
   *  Pause all CSS multi-frame animations when panel is hidden
   * ===================================================================== */
  function syncVisibilityPause() {
    document.documentElement.classList.toggle('panel-paused', Boolean(document.hidden));
  }
  document.addEventListener('visibilitychange', syncVisibilityPause);
  syncVisibilityPause();

  /* =====================================================================
   *  「小奇点」 Hand-Inked Desk Fox SVG Controller
   *  7 States (38 redrawn frames):
   *    idle (7f ~6fps) | wave (11f 8fps) | coding (4f 8fps) | peek (4f ~6fps)
   *    pet (4f ~6fps)  | tickle (4f 8fps) | cling (4f 8fps)
   * ===================================================================== */
  const astroStage = $('astro-stage');
  const mascotSvg = $('ink-mascot');
  const mascotTrigger = $('ink-mascot-trigger');
  const follower = $('mascot-follower');
  const followerInner = $('mascot-follower-inner');
  const dropBtn = $('btn-fox-drop');
  const codeDemoBtn = $('btn-fox-code');
  const bubble = $('astro-bubble');

  const DEFAULT_QUOTES = [
    '停下来歇口气，看看今天这张壁纸的故事吧。',
    '写累了就抬头活动一下，额度我帮你看着。',
    '摸摸我的耳朵，或者把鼠标移到我身上带我逛逛。',
    '点右上角「壁纸故事」可以翻看每张 4K 壁纸的来历。',
    '今天也慢慢写出干净漂亮的代码。'
  ];
  const PET_QUOTES = ['摸摸耳朵真舒服…', '再挠两下耳后嘛。', '嗯…今天手劲刚刚好。', '耳朵折起来表示很开心。'];
  const TICKLE_QUOTES = ['尾巴可不能随便揪！', '哈哈哈别挠啦，好痒！', '啊呀，尾巴炸毛了！'];
  const CLING_QUOTES = ['黏住你的鼠标啦！', '抓稳了，带我到处逛逛。', '慢点慢点，围巾要飘起来了！'];
  const CODING_QUOTES = ['正在帮你敲代码…', '翻看文件上下文…', '逐行核对细节中…', '键盘敲得冒烟啦…'];

  let mascotCfg = {
    preset: 'doodle', name: '小奇点', motionMode: 'action',
    showInMainWindow: true, position: 'bottom-left', scale: 1, paperGrain: 'soft',
    quotes: DEFAULT_QUOTES,
    pixelFrameA: [], pixelFrameB: [], customImageDataUrl: ''
  };

  let accent = '#C4623F', accent2 = '#8E7454', ink = '#29261F', bgCol = '#F5F1E8';
  function readColors() {
    const cs = getComputedStyle(document.body);
    accent = cs.getPropertyValue('--accent').trim() || accent;
    accent2 = cs.getPropertyValue('--accent2').trim() || accent2;
    ink = cs.getPropertyValue('--ink').trim() || ink;
    bgCol = cs.getPropertyValue('--bg').trim() || bgCol;
  }

  let animTimer = 0;
  let currentAnim = 'idle';
  let agentRunning = false;
  let agentWorkPhase = 'coding';
  let focusRunning = false;
  let quotaDepleted = false;
  let manualCocoa = false;

  function restingAnim() {
    if (agentRunning) return agentWorkPhase;
    if (focusRunning) return 'coding';
    if (manualCocoa || quotaDepleted) return 'cocoa';
    return 'idle';
  }

  function setMascotAnim(state, durationMs = 0) {
    clearTimeout(animTimer);
    if (!mascotSvg) return;
    currentAnim = state;
    if (astroStage) astroStage.dataset.foxState = state;
    mascotSvg.setAttribute('data-anim', 'none');
    void mascotSvg.getBoundingClientRect();
    mascotSvg.setAttribute('data-anim', state);
    if (durationMs > 0) {
      animTimer = setTimeout(() => {
        if (currentAnim === state) {
          const next = restingAnim();
          currentAnim = next;
          if (astroStage) astroStage.dataset.foxState = next;
          mascotSvg.setAttribute('data-anim', next);
        }
      }, durationMs);
    }
  }

  /* ---------- Quiet speech note & reading status ---------- */
  let typeTimer = 0, hideTimer = 0, spinTimer = 0;

  function say(text, ms = 2800) {
    if (!bubble) return;
    clearInterval(typeTimer); clearTimeout(hideTimer); clearInterval(spinTimer);
    bubble.hidden = false;
    bubble.classList.remove('spinning');
    bubble.textContent = '';
    const chars = [...String(text || '')];
    let i = 0;
    typeTimer = setInterval(() => {
      bubble.textContent += chars[i++] || '';
      if (i >= chars.length) clearInterval(typeTimer);
    }, 28);
    if (ms > 0) hideTimer = setTimeout(() => { bubble.hidden = true; }, ms);
  }

  function spinBusy(label = '读取中') {
    if (!bubble) return;
    clearInterval(typeTimer); clearTimeout(hideTimer); clearInterval(spinTimer);
    bubble.hidden = false;
    bubble.classList.add('spinning');
    const dots = ['.', '..', '...'];
    let k = 0;
    const t0 = performance.now();
    spinTimer = setInterval(() => {
      const s = ((performance.now() - t0) / 1000).toFixed(1);
      bubble.textContent = `${label}${dots[k++ % dots.length]} ${s}s`;
    }, 220);
  }

  function clearSpin() {
    clearInterval(spinTimer);
    if (bubble) bubble.classList.remove('spinning');
  }

  /* ---------- Stardust levels (quiet small text, no badge) ---------- */
  let stardust = 0;
  const level = () => Math.floor(stardust / 30) + 1;
  function renderDust() {
    if ($('stardust-count')) $('stardust-count').textContent = stardust;
    if ($('stardust-level')) $('stardust-level').textContent = `Lv.${level()}`;
    if ($('stardust-bar')) $('stardust-bar').style.width = ((stardust % 30) / 30) * 100 + '%';
  }
  let saveDustTimer = 0;
  function addDust(n) {
    const before = level();
    stardust += n;
    renderDust();
    if (level() > before) {
      FX.sound('level');
      setMascotAnim('wave', 1375);
      say(`升到 Lv.${level()} 了。`, 2400);
    }
    clearTimeout(saveDustTimer);
    saveDustTimer = setTimeout(() => api('/api/prefs', { stardust }).catch(() => {}), 800);
  }

  function cleanQuote(raw) {
    return String(raw || '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').trim() || '你好呀。';
  }
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];

  /* =====================================================================
   *  INTENTIONAL CURSOR CLINGING + MULTI-ZONE CLICK REACTIONS
   *  Hovering NEVER grabs the cursor!
   *  - Click body / 打个招呼: 11-frame crouch-leap-wave greeting
   *  - Click ears (top 38%) or rest mouse calmly on ears 420ms: blissful pet
   *  - Click tail (left 36%) or 3x rapid tap: bristled tickle giggle
   *  - Press & drag fox (> 18px) OR double-click fox OR click 「跟我走」: clings to cursor!
   *  - While clinging: single click anywhere / Esc / 「放回原地」 hops back to horizon!
   * ===================================================================== */
  let isClinging = false;
  let dragging = false;
  let dragMoved = false;
  let downPt = { x: 0, y: 0 };
  let earHoverTimer = 0;
  let lastPetAt = 0;
  let lastFastQuoteAt = 0;
  let tapHistory = [];
  let leaveReleaseTimer = 0;
  let ignoreNextClick = false;

  const fPos = { x: 120, y: 120, tx: 120, ty: 120, vx: 0, face: 1, raf: 0 };

  function renderClingToggle() {
    const btn = $('chip-cling');
    if (!btn) return;
    btn.classList.toggle('active', isClinging);
    const t = btn.querySelector('.toggle-text');
    if (t) t.textContent = isClinging ? '放回原地' : '跟我走';
  }

  function stepFollower() {
    if (!isClinging || document.hidden || !follower) {
      fPos.raf = 0;
      return;
    }
    const dx = fPos.tx - fPos.x;
    const dy = fPos.ty - fPos.y;
    fPos.vx = dx * 0.28;
    fPos.x += dx * 0.28;
    fPos.y += dy * 0.28;
    if (Math.abs(dx) > 2.8) fPos.face = dx > 0 ? 1 : -1;
    const tilt = Math.max(-13, Math.min(13, -fPos.vx * 0.55));
    follower.style.transform = `translate3d(${(fPos.x - 44).toFixed(1)}px, ${(fPos.y - 9).toFixed(1)}px, 0)`;
    if (followerInner) {
      followerInner.style.transform = `rotate(${tilt.toFixed(1)}deg) scaleX(${fPos.face})`;
    }
    if (Math.abs(dx) > 0.35 || Math.abs(dy) > 0.35 || Math.abs(tilt) > 0.35) {
      fPos.raf = requestAnimationFrame(stepFollower);
    } else {
      fPos.raf = 0;
    }
  }

  function wakeFollower() {
    if (isClinging && !fPos.raf && !document.hidden) {
      fPos.raf = requestAnimationFrame(stepFollower);
    }
  }

  function startCling(clientX, clientY) {
    if (isClinging || !follower) return;
    if (agentRunning || currentAnim === 'coding') {
      say('正在专心敲代码呢，等这轮干完再跟你逛！', 2200);
      return;
    }
    isClinging = true;
    clearTimeout(leaveReleaseTimer);
    clearTimeout(earHoverTimer);
    fPos.x = fPos.tx = clientX;
    fPos.y = fPos.ty = clientY;
    fPos.vx = 0;
    follower.hidden = false;
    follower.style.transform = `translate3d(${(clientX - 44).toFixed(1)}px, ${(clientY - 9).toFixed(1)}px, 0)`;
    if (astroStage) astroStage.classList.add('is-clinging');
    if (dropBtn) dropBtn.hidden = false;
    renderClingToggle();
    FX.sound('hop');
    say(pick(CLING_QUOTES), 2400);
    wakeFollower();
  }

  function releaseCling(silent = false) {
    if (!isClinging) return;
    isClinging = false;
    clearTimeout(leaveReleaseTimer);
    if (fPos.raf) { cancelAnimationFrame(fPos.raf); fPos.raf = 0; }
    if (follower) follower.hidden = true;
    if (astroStage) astroStage.classList.remove('is-clinging');
    if (dropBtn) dropBtn.hidden = true;
    renderClingToggle();
    if (!silent) {
      FX.sound('pop');
      setMascotAnim('wave', 1375);
      say('跳回地平线啦。', 1800);
    }
  }

  function greet(originEvent) {
    if (isClinging) releaseCling(true);
    setMascotAnim('wave', 1375);
    FX.sound('hop');
    if (originEvent && typeof originEvent.clientX === 'number') {
      FX.burst(originEvent.clientX, originEvent.clientY, { count: 10, power: 0.7 });
      FX.floatText(originEvent.clientX, originEvent.clientY - 12, '+1');
    } else if (mascotTrigger) {
      FX.burstAt(mascotTrigger, { count: 10, power: 0.7 });
    }
    addDust(1);
    const pool = (mascotCfg.quotes && mascotCfg.quotes.length) ? mascotCfg.quotes : DEFAULT_QUOTES;
    say(cleanQuote(pick(pool)), 2600);
  }

  function triggerPet(e) {
    const now = performance.now();
    if (now - lastPetAt < 1800 || isClinging || currentAnim === 'coding') return;
    lastPetAt = now;
    setMascotAnim('pet', 1900);
    FX.sound('select');
    addDust(1);
    if (e && typeof e.clientX === 'number') FX.floatText(e.clientX, e.clientY - 10, '+1');
    say(pick(PET_QUOTES), 2200);
  }

  function triggerTickle(e, customMsg) {
    if (isClinging) releaseCling(true);
    setMascotAnim('tickle', 1500);
    FX.sound('coin');
    if (e && typeof e.clientX === 'number') {
      FX.burst(e.clientX, e.clientY, { count: 12, power: 0.8 });
    }
    addDust(1);
    say(customMsg || pick(TICKLE_QUOTES), 2200);
  }

  if (mascotTrigger) {
    // Gentle linger on ears only gives a calm pet smile — NEVER grabs the cursor!
    mascotTrigger.addEventListener('pointermove', e => {
      if (isClinging || dragging) return;
      const r = mascotTrigger.getBoundingClientRect();
      const relY = (e.clientY - r.top) / Math.max(1, r.height);
      if (relY < 0.38 && currentAnim !== 'coding') {
        if (!earHoverTimer) {
          const ev = { clientX: e.clientX, clientY: e.clientY };
          earHoverTimer = setTimeout(() => { earHoverTimer = 0; triggerPet(ev); }, 420);
        }
      } else if (earHoverTimer) {
        clearTimeout(earHoverTimer);
        earHoverTimer = 0;
      }
    });
    mascotTrigger.addEventListener('pointerleave', () => {
      clearTimeout(earHoverTimer);
      earHoverTimer = 0;
    });

    // Press & drag (> 18px) intentionally picks up the fox to follow your cursor
    mascotTrigger.addEventListener('pointerdown', e => {
      if (e.button !== 0 || isClinging) return;
      clearTimeout(earHoverTimer);
      earHoverTimer = 0;
      dragging = true;
      dragMoved = false;
      downPt = { x: e.clientX, y: e.clientY };
    });

    // Double-click also intentionally invites it to follow your cursor
    mascotTrigger.addEventListener('dblclick', e => {
      e.preventDefault();
      if (isClinging) releaseCling(false);
      else startCling(e.clientX, e.clientY);
    });

    // Single click triggers distinct zone reactions (ears=pet, tail=tickle, body=wave)
    mascotTrigger.addEventListener('click', e => {
      if (ignoreNextClick) { ignoreNextClick = false; return; }
      if (isClinging) {
        releaseCling(false);
        return;
      }
      const now = performance.now();
      tapHistory = tapHistory.filter(t => now - t < 1500);
      tapHistory.push(now);
      const r = mascotTrigger.getBoundingClientRect();
      const relX = (e.clientX - r.left) / Math.max(1, r.width);
      const relY = (e.clientY - r.top) / Math.max(1, r.height);
      if (tapHistory.length >= 3) {
        tapHistory = [];
        triggerTickle(e, '哈哈哈别挠啦，好痒！');
      } else if (relX < 0.36 && relY > 0.35) {
        triggerTickle(e, '尾巴可不能随便揪！');
      } else if (relY < 0.38) {
        lastPetAt = 0;
        triggerPet(e);
      } else {
        greet(e);
      }
    });
  }

  document.addEventListener('pointermove', e => {
    if (dragging && !isClinging) {
      if (Math.hypot(e.clientX - downPt.x, e.clientY - downPt.y) >= 18) {
        dragging = false;
        dragMoved = true;
        ignoreNextClick = true;
        startCling(e.clientX, e.clientY);
      }
      return;
    }
    if (!isClinging) return;
    clearTimeout(leaveReleaseTimer);
    const speed = Math.hypot(e.clientX - fPos.tx, e.clientY - fPos.ty);
    fPos.tx = e.clientX;
    fPos.ty = e.clientY;
    wakeFollower();
    if (speed > 42 && performance.now() - lastFastQuoteAt > 3600) {
      lastFastQuoteAt = performance.now();
      say('慢点慢点，围巾要飘起来了！', 1800);
    }
  }, { passive: true });

  document.addEventListener('pointerup', () => { dragging = false; }, { passive: true });

  document.addEventListener('pointerdown', e => {
    if (!isClinging) return;
    if (e.target.closest('#chip-cling')) return;
    // Clicking anywhere while following gently sets the fox back on the horizon (no cling annoyance!)
    if (!dragMoved) {
      releaseCling(false);
    }
    dragMoved = false;
  }, { passive: true });

  document.documentElement.addEventListener('pointerleave', () => {
    if (!isClinging) return;
    clearTimeout(leaveReleaseTimer);
    leaveReleaseTimer = setTimeout(() => releaseCling(true), 480);
  });
  window.addEventListener('blur', () => { if (isClinging) releaseCling(true); });
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && isClinging) releaseCling(false); });

  if (dropBtn) dropBtn.onclick = e => { e.stopPropagation(); releaseCling(false); };
  if ($('chip-wave')) $('chip-wave').onclick = () => greet();
  if ($('chip-cling')) {
    $('chip-cling').onclick = e => {
      e.stopPropagation();
      if (isClinging) {
        releaseCling(false);
      } else {
        const pt = FX.lastPoint || { x: e.clientX || 180, y: e.clientY || 180 };
        startCling(e.clientX || pt.x, e.clientY || pt.y);
      }
    };
  }
  if (codeDemoBtn) {
    codeDemoBtn.onclick = () => {
      if (isClinging) releaseCling(true);
      setMascotAnim('coding', 4800);
      FX.sound('select');
      say(pick(CODING_QUOTES), 4500);
    };
  }

  /* =====================================================================
   *  LIVE ANTIGRAVITY AGENT STATUS SYNC (official ConversationService)
   *  While agent is RUN_STATE_RUNNING: fox sits at laptop & codes/peeks!
   *  When finished: fox hops up and waves to celebrate!
   * ===================================================================== */
  let workStartedAt = 0;
  let lastWorkQuoteAt = 0;
  let agentPollFailCount = 0;

  /* =====================================================================
   *  ELEMENTS PERIODIC TABLE SERIES & OPTIONAL MODEL-SYNC CONTROLLER
   * ===================================================================== */
  const FALLBACK_ELEMENTS = [
    { key: 'hydrogen', number: '01', symbol: 'H', cnName: '氢 · 初星观星台', modelHint: 'Gemini 4 Hydrogen / Flash', motto: '宇宙一号元素 · 轻盈迅捷', accentDark: '#6EC6D6', accentLight: '#1F6C7A', wallpaperId: 'elem-hydrogen-4k' },
    { key: 'helium', number: '02', symbol: 'He', cnName: '氦 · 日珥晨光室', modelHint: 'Gemini 4 Helium / Lite', motto: '发现于太阳光谱 · 澄明通透', accentDark: '#E5B35C', accentLight: '#965F12', wallpaperId: 'elem-helium-4k' },
    { key: 'carbon', number: '06', symbol: 'C', cnName: '碳 · 石墨晶体室', modelHint: 'Gemini 4 Carbon', motto: '石墨与金刚石 · 沉稳精密', accentDark: '#DFBE7B', accentLight: '#785A1D', wallpaperId: 'elem-carbon-4k' },
    { key: 'neon', number: '10', symbol: 'Ne', cnName: '氖 · 辉光暮色馆', modelHint: 'Gemini 4 Neon / Pro', motto: '满壳层稀有气体 · 暮色辉光', accentDark: '#F07B63', accentLight: '#AB412D', wallpaperId: 'elem-neon-4k' },
    { key: 'orchestrator', number: '∞', symbol: 'Or', cnName: '指挥家 · 星轨合奏厅', modelHint: 'Orchestrator (双轨协同)', motto: '规划与执行双轨合奏', accentDark: '#B392F0', accentLight: '#6340A3', wallpaperId: 'elem-orchestrator-4k' },
    { key: 'atelier', number: 'At', symbol: 'At', cnName: '画室 · 暖纸陶土', modelHint: 'Claude Opus / Sonnet · 通用', motto: '暖纸赤陶 · 克制有人味', accentDark: '#DE7356', accentLight: '#B24727', wallpaperId: 'atelier-sketch-4k' }
  ];
  let elementsState = {
    autoSwitchByModel: false,
    activeElement: 'atelier',
    detectedModel: '',
    detectedElement: '',
    elements: FALLBACK_ELEMENTS
  };

  function isLightPaper() {
    return document.body.classList.contains('vscode-light') || document.documentElement.dataset.paper === 'light';
  }

  let elementsExpanded = false;
  function setElementsExpanded(open) {
    elementsExpanded = Boolean(open);
    const body = $('elements-body'), btn = $('btn-elements-fold');
    if (body) body.hidden = !elementsExpanded;
    if (btn) {
      btn.setAttribute('aria-expanded', elementsExpanded ? 'true' : 'false');
      btn.textContent = elementsExpanded ? '收起' : '展开';
    }
  }
  if ($('btn-elements-fold')) {
    $('btn-elements-fold').onclick = () => setElementsExpanded(!elementsExpanded);
  }

  function renderElementsStrip() {
    const grid = $('elements-grid'), toggle = $('btn-model-sync-toggle'), badge = $('elements-model-badge'), hint = $('elements-hint');
    if (!grid) return;
    const list = elementsState.elements?.length ? elementsState.elements : FALLBACK_ELEMENTS;
    const activeKey = elementsState.activeElement || 'atelier';
    const light = isLightPaper();

    if (toggle) toggle.setAttribute('aria-checked', elementsState.autoSwitchByModel ? 'true' : 'false');
    if (badge) {
      if (elementsState.autoSwitchByModel && elementsState.detectedModel) {
        badge.textContent = `跟随：${elementsState.detectedModel}`;
      } else if (elementsState.autoSwitchByModel) {
        badge.textContent = '已开启 · 随模型换色';
      } else {
        badge.textContent = '可选配色 · 默认关闭';
      }
    }

    grid.innerHTML = list.map(e => {
      const col = light ? (e.accentLight || '#B24727') : (e.accentDark || '#DE7356');
      const cnShort = e.key === 'orchestrator' ? '合奏' : e.key === 'atelier' ? '画室' : String(e.cnName || '').slice(0, 1);
      const isAct = e.key === activeKey;
      return `<button type="button" class="elem-tile${isAct ? ' active' : ''}" data-elem="${escapeHtml(e.key)}" title="${escapeHtml(e.number + ' ' + e.symbol + ' ' + e.cnName + ' — 对应 ' + e.modelHint)}">
        <span class="elem-num">${escapeHtml(e.number)}</span>
        <span class="elem-sym">${escapeHtml(e.symbol)}</span>
        <span class="elem-cn">${escapeHtml(cnShort)}</span>
        <span class="elem-bar" style="background:${col}"></span>
      </button>`;
    }).join('');

    grid.querySelectorAll('.elem-tile').forEach(btn => {
      btn.onclick = () => selectElement(btn.dataset.elem);
    });

    const cur = list.find(e => e.key === activeKey) || list[list.length - 1];
    if (hint && cur) {
      hint.innerHTML = `可选快速套装：当前 <strong>${escapeHtml(cur.number)} ${escapeHtml(cur.symbol)} · ${escapeHtml(cur.cnName)}</strong>；不想用就保持关闭，去「壁纸库」或「编辑」自由搭配。`;
    }
  }

  async function loadElements() {
    try {
      const data = await api('/api/elements');
      if (data?.elements) elementsState = data;
    } catch {}
    if (elementsState.autoSwitchByModel) setElementsExpanded(true);
    renderElementsStrip();
  }

  async function selectElement(elementKey) {
    try {
      const res = await api('/api/elements/apply', { elementKey });
      if (res?.elements) elementsState = res;
      else elementsState.activeElement = elementKey;
      renderElementsStrip();
      const cur = (elementsState.elements || FALLBACK_ELEMENTS).find(e => e.key === elementKey);
      if (res?.state) window.StudioEmit('state-updated', res.state);
      if (cur) {
        const wpIdx = galleryList.findIndex(w => w.id === cur.wallpaperId);
        if (wpIdx >= 0) renderStoryCard(wpIdx);
        FX.sound('whoosh');
        setMascotAnim('wave', 1375);
        addDust(1);
        say(`${cur.number} ${cur.symbol} · ${cur.motto}`, 2600);
        toast(`已切到「${cur.number} ${cur.symbol} · ${cur.cnName}」元素主题`);
      }
    } catch (err) {
      toast(err.message || '切换元素失败', true);
    }
  }

  if ($('btn-model-sync-toggle')) {
    $('btn-model-sync-toggle').onclick = async () => {
      const next = !elementsState.autoSwitchByModel;
      try {
        const res = await api('/api/elements/apply', { autoSwitchByModel: next });
        if (res?.elements) elementsState = res;
        else elementsState.autoSwitchByModel = next;
        if (next) setElementsExpanded(true);
        renderElementsStrip();
        FX.sound('select');
        say(next ? '已开启随模型自动换装，换模型时主窗口会跟着变景。' : '已关闭随模型换装，现在保持固定主题。', 2600);
        toast(next ? '已开启随模型自动换装（预设选「DIY 主题工坊」即自动同步）' : '已关闭随模型自动换装');
      } catch (err) {
        toast(err.message || '切换开关失败', true);
      }
    };
  }

  /* =====================================================================
   *  BUSY DESK FOX SQUAD: MINI SUBAGENT FOXES + FLYING PAPER PLANE + COSTUMES + COCOA
   * ===================================================================== */
  const COSTUMES = [
    { key: 'none', label: '原版' },
    { key: 'wizard', label: '巫师' },
    { key: 'pirate', label: '海盗' },
    { key: 'detective', label: '侦探' },
    { key: 'chef', label: '主厨' },
    { key: 'astronaut', label: '宇航' }
  ];
  let currentCostume = 'none';
  let demoSquadCount = 0;
  let liveSubagentCount = 0;
  let lastSeenPlaneAt = 0;
  let planeTimer = 0;

  function buildMiniFoxSvg(idx) {
    const delay = (idx * -0.11).toFixed(2);
    return `<div class="mini-fox-wrap">
      <svg class="mini-fox-svg anim-frames" viewBox="0 0 76 66" aria-hidden="true">
        <g class="f f0" style="animation-delay:${delay}s">
          <path class="fox-paper" d="M 26 49 C 16 52 10 46 11 38 C 11 32 16 30 20 33 C 22 37 20 43 27 46 Z" />
          <path class="spot" d="M 12 37 C 12 33 17 31 20 34 Q 17 37 14 38 Z" />
          <path class="ink" stroke-width="1.6" d="M 26 49 C 16 52 10 46 11 38 C 11 32 16 30 20 33 C 22 37 20 43 27 46" />
          <path class="fox-paper" d="M 27 38 L 25 53 Q 34 56 42 53 L 40 38 Z" />
          <path class="ink" stroke-width="1.65" d="M 27 38 L 25 53 Q 34 56 42 53 L 40 38" />
          <path class="spot" d="M 27 39 Q 34 42 41 39 L 40 43 Q 34 45 28 42 Z" />
          <path class="fox-paper" d="M 24 28 L 20 14 L 30 24 Q 34 23 38 24 L 47 14 L 44 28 L 48 33 L 45 36 Q 34 41 23 36 L 20 33 Z" />
          <path class="ink" stroke-width="1.65" d="M 31 24 L 20 14 L 24 28 L 20 33 L 23 36 Q 34 41 45 36 L 48 33 L 44 28 L 47 14 L 37 24 Q 34 23 31 24" />
          <circle class="ink-dot" cx="30" cy="31" r="1.4" /><circle class="ink-dot" cx="39" cy="31" r="1.4" />
          <path class="ink" stroke-width="1.5" d="M 40 43 L 49 48 M 36 45 L 46 50" />
          <!-- Mini laptop -->
          <path class="fox-paper" d="M 45 53 L 64 53 L 60 49 L 47 49 Z M 58 49 L 64 36 L 68 37 L 62 53" />
          <path class="spot" d="M 59 48 L 63 39 L 65 40 L 61 49 Z" opacity="0.7" />
          <path class="ink" stroke-width="1.55" d="M 45 53 L 63 53 L 60 49 L 47 49 Z M 59 49 L 64 36 L 67 37 L 62 53" />
          <path class="spark-accent" d="M 54 39 L 57 37" />
        </g>
        <g class="f f1" style="animation-delay:${delay}s">
          <path class="fox-paper" d="M 26 48 C 16 51 10 44 11 36 C 12 30 17 28 20 32 C 22 36 20 42 27 45 Z" />
          <path class="spot" d="M 12 36 C 13 31 17 29 20 33 Q 17 36 14 37 Z" />
          <path class="ink" stroke-width="1.65" d="M 26 48 C 16 51 10 44 11 36 C 12 30 17 28 20 32 C 22 36 20 42 27 45" />
          <path class="fox-paper" d="M 27 37 L 25 53 Q 34 55 42 53 L 40 37 Z" />
          <path class="ink" stroke-width="1.6" d="M 27 37 L 25 53 Q 34 55 42 53 L 40 37" />
          <path class="spot" d="M 27 38 Q 34 41 41 38 L 40 42 Q 34 44 28 41 Z" />
          <path class="fox-paper" d="M 24 27 L 20 13 L 30 23 Q 34 22 38 23 L 47 13 L 44 27 L 48 32 L 45 35 Q 34 40 23 35 L 20 32 Z" />
          <path class="ink" stroke-width="1.6" d="M 31 23 L 20 13 L 24 27 L 20 32 L 23 35 Q 34 40 45 35 L 48 32 L 44 27 L 47 13 L 37 23 Q 34 22 31 23" />
          <circle class="ink-dot" cx="30" cy="30" r="1.4" /><circle class="ink-dot" cx="39" cy="30" r="1.4" />
          <path class="ink" stroke-width="1.5" d="M 40 42 L 50 45 M 36 44 L 47 48" />
          <path class="fox-paper" d="M 45 53 L 64 53 L 60 49 L 47 49 Z M 58 49 L 64 36 L 68 37 L 62 53" />
          <path class="spot" d="M 59 48 L 63 39 L 65 40 L 61 49 Z" opacity="0.7" />
          <path class="ink" stroke-width="1.6" d="M 45 53 L 63 53 L 60 49 L 47 49 Z M 59 49 L 64 36 L 67 37 L 62 53" />
          <path class="spark-accent" d="M 53 36 L 56 33 M 56 41 L 58 40" />
        </g>
        <!-- Matching mini squad costumes -->
        <g class="costume-layer">
          <g class="costume-item costume-wizard">
            <path class="fox-paper" d="M 19 22 Q 34 19 49 22 Q 42 25 34 24.5 Q 26 25 19 22 Z" />
            <path class="fox-paper" d="M 26 21 Q 30 9 36 3 Q 39 9 42 21 Z" />
            <path class="spot" d="M 27 21 Q 34 19 41 21 L 40 18 Q 34 16 28 18 Z" />
            <path class="ink" stroke-width="1.5" d="M 19 22 Q 34 19 49 22 Q 42 25 34 24.5 Q 26 25 19 22 M 26 21 Q 30 9 36 3 Q 39 9 42 21" />
          </g>
          <g class="costume-item costume-pirate">
            <path class="fox-paper" d="M 20 21 Q 27 10 34 11 Q 41 10 48 21 Q 34 25 20 21 Z" />
            <path class="spot" d="M 22 21 Q 34 23 46 21 L 45 18 Q 34 20 23 18 Z" />
            <path class="ink" stroke-width="1.5" d="M 20 21 Q 27 10 34 11 Q 41 10 48 21 Q 34 25 20 21" />
            <path class="ink" stroke-width="1.1" d="M 26 27 L 43 32" opacity="0.8" />
            <circle class="ink-dot" cx="39" cy="30.5" r="2.7" />
          </g>
          <g class="costume-item costume-detective">
            <path class="fox-paper" d="M 21 22 Q 34 19 47 22 M 25 21 Q 27 12 34 12 Q 41 12 43 21 Z" />
            <path class="spot" d="M 26 21 Q 34 19 42 21 L 41 18 Q 34 17 27 18 Z" />
            <path class="ink" stroke-width="1.5" d="M 21 22 Q 34 19 47 22 M 25 21 Q 27 12 34 12 Q 41 12 43 21" />
          </g>
          <g class="costume-item costume-chef">
            <path class="fox-paper" d="M 26 21 C 22 18 23 11 28 11 C 30 7 38 7 40 11 C 45 11 46 18 42 21 Q 34 23 26 21 Z" />
            <path class="spot" d="M 26 21 Q 34 23 42 21 L 42 18 Q 34 20 26 18 Z" />
            <path class="ink" stroke-width="1.5" d="M 26 21 C 22 18 23 11 28 11 C 30 7 38 7 40 11 C 45 11 46 18 42 21 Q 34 23 26 21" />
          </g>
          <g class="costume-item costume-astronaut">
            <circle class="ink" cx="34" cy="28" r="16" stroke-width="1.45" stroke-dasharray="24 3 8 3" />
            <path class="ink" stroke-width="1.35" d="M 34 12 L 37 6" />
            <circle class="spot" cx="37.5" cy="5.5" r="2.1" />
          </g>
        </g>
      </svg>
    </div>`;
  }

  function renderSquad() {
    const box = $('fox-squad');
    if (!box) return;
    const count = Math.min(3, Math.max(liveSubagentCount, demoSquadCount));
    if (count <= 0) {
      box.innerHTML = '';
      return;
    }
    const label = liveSubagentCount > 0 ? `${liveSubagentCount} 个分身干活中` : `${count} 只迷你分身演练中`;
    box.innerHTML = `<span class="squad-caption">${escapeHtml(label)}</span>` +
      Array.from({ length: count }, (_, i) => buildMiniFoxSvg(i)).join('');
  }

  function launchPaperPlane() {
    const plane = $('fox-paperplane');
    if (!plane) return;
    clearTimeout(planeTimer);
    plane.removeAttribute('hidden');
    plane.classList.remove('is-flying');
    void plane.getBoundingClientRect();
    plane.classList.add('is-flying');
    FX.sound('whoosh');
    planeTimer = setTimeout(() => {
      plane.classList.remove('is-flying');
      plane.setAttribute('hidden', '');
    }, 1220);
  }

  function applyCostume(key, persist = false) {
    const found = COSTUMES.find(c => c.key === key) || COSTUMES[0];
    currentCostume = found.key;
    if (astroStage) astroStage.dataset.costume = currentCostume;
    const btn = $('btn-fox-costume'), txt = $('fox-costume-text');
    if (btn) btn.classList.toggle('active', currentCostume !== 'none');
    if (txt) txt.textContent = currentCostume === 'none' ? '装扮' : found.label;
    if (persist) {
      api('/api/prefs', { foxCostume: currentCostume }).catch(() => {});
    }
  }

  if ($('btn-launch-float')) {
    $('btn-launch-float').onclick = async () => {
      try {
        await api('/api/float/launch', {});
        FX.sound('hop');
        setMascotAnim('wave', 1375);
        say('我跳到你桌面上啦！拖动我摆位置，点我开迷你工坊。', 3200);
        toast('已唤出桌面透明悬浮小墨狐（可拖动，左键开迷你工坊，右键可退出）');
      } catch (err) {
        toast(err.message || '启动桌面悬浮窗失败', true);
      }
    };
  }

  if ($('btn-fox-costume')) {
    $('btn-fox-costume').onclick = () => {
      const idx = COSTUMES.findIndex(c => c.key === currentCostume);
      const next = COSTUMES[(idx + 1) % COSTUMES.length];
      applyCostume(next.key, true);
      FX.sound('select');
      if (manualCocoa) {
        manualCocoa = false;
        setMascotAnim(restingAnim());
      } else if (currentAnim === 'idle') {
        setMascotAnim('wave', 1375);
      }
      say(next.key === 'none' ? '换回经典红围巾啦。' : `整支小队换上「${next.label}」装扮！`, 2200);
    };
  }

  if ($('btn-fox-squad')) {
    $('btn-fox-squad').onclick = () => {
      if (demoSquadCount > 0) {
        demoSquadCount = 0;
        renderSquad();
        $('btn-fox-squad').textContent = '小队';
        say('迷你分身们先收工啦。', 1800);
      } else {
        manualCocoa = false;
        demoSquadCount = 2;
        renderSquad();
        setMascotAnim('coding', 5200);
        launchPaperPlane();
        $('btn-fox-squad').textContent = '收队';
        say('摇来 2 只迷你分身，纸飞机出发！', 2800);
      }
    };
    $('btn-fox-squad').oncontextmenu = e => {
      e.preventDefault();
      manualCocoa = !manualCocoa;
      if (manualCocoa) {
        demoSquadCount = 0;
        renderSquad();
        $('btn-fox-squad').textContent = '小队';
        setMascotAnim('cocoa');
        FX.sound('select');
        say('戴上睡帽喝杯热可可，歇一会儿吧。', 2600);
      } else {
        setMascotAnim(restingAnim());
        say('喝完可可，精神满满！', 1800);
      }
    };
  }

  async function pollAgentStatus() {
    if (document.hidden || agentPollFailCount >= 4) return;
    try {
      const convId = window.sidecar?.conversationId || '';
      const q = convId ? `?conversationId=${encodeURIComponent(convId)}` : '';
      const st = await api('/api/agent-status' + q);
      agentPollFailCount = 0;
      if (!st?.available) return;

      // Sync live subagent mini-fox squad & flying paper plane from official hook
      const nextSubs = Number(st.subagentCount) || 0;
      if (nextSubs !== liveSubagentCount) {
        const grew = nextSubs > liveSubagentCount;
        liveSubagentCount = nextSubs;
        renderSquad();
        if (grew) say(`摇来 ${nextSubs} 只迷你分身帮忙啦！`, 2400);
      }
      if (st.lastPaperPlaneAt && st.lastPaperPlaneAt > lastSeenPlaneAt) {
        const isFirstBoot = lastSeenPlaneAt === 0;
        lastSeenPlaneAt = st.lastPaperPlaneAt;
        if (!isFirstBoot && (Date.now() - st.lastPaperPlaneAt) < 15000) {
          launchPaperPlane();
        }
      }
      const hookPhase = (st.workPhase === 'peek' || st.workPhase === 'coding') ? st.workPhase : '';

      // Sync live detected model & active element from official hook state
      if (st.modelName || st.activeElement) {
        const changed = st.modelName !== elementsState.detectedModel || st.activeElement !== elementsState.activeElement || Boolean(st.autoSwitchByModel) !== elementsState.autoSwitchByModel;
        if (changed) {
          elementsState.detectedModel = st.modelName || elementsState.detectedModel;
          elementsState.detectedElement = st.elementKey || elementsState.detectedElement;
          elementsState.activeElement = st.activeElement || elementsState.activeElement;
          elementsState.autoSwitchByModel = Boolean(st.autoSwitchByModel);
          renderElementsStrip();
        }
      }

      const wasRunning = agentRunning;
      agentRunning = Boolean(st.running);

      if (agentRunning) {
        if (!wasRunning) {
          workStartedAt = performance.now();
          lastWorkQuoteAt = workStartedAt;
          agentWorkPhase = hookPhase || 'coding';
          if (isClinging) releaseCling(true);
          setMascotAnim(agentWorkPhase);
          say(agentWorkPhase === 'peek' ? '戴上眼镜查一下资料…' : pick(CODING_QUOTES), 3400);
        } else {
          // Prefer real hook tool phase (read/search -> peek, edit/run -> coding); fallback to gentle cycle
          const elapsed = (performance.now() - workStartedAt) / 1000;
          const nextPhase = hookPhase || ((Math.floor(elapsed) % 16) >= 12 ? 'peek' : 'coding');
          if (nextPhase !== agentWorkPhase) {
            agentWorkPhase = nextPhase;
            setMascotAnim(nextPhase);
            if (performance.now() - lastWorkQuoteAt > 6000) {
              lastWorkQuoteAt = performance.now();
              say(nextPhase === 'peek' ? '戴上眼镜查一下资料…' : pick(CODING_QUOTES), 3000);
            }
          } else if (currentAnim !== agentWorkPhase && currentAnim !== 'pet' && currentAnim !== 'tickle') {
            setMascotAnim(agentWorkPhase);
          }
        }
      } else if (wasRunning) {
        // Agent just finished a turn -> jump up & celebrate + refresh step/token ledger!
        agentWorkPhase = 'coding';
        clearSpin();
        setMascotAnim('wave', 1375);
        FX.sound('success');
        say('这段活干完啦，来看看结果！', 2800);
        loadActivity();
      }
    } catch {
      agentPollFailCount++;
    }
  }

  /* =====================================================================
   *  WINDOWS SPOTLIGHT WALLPAPER STORY CARD
   * ===================================================================== */
  let galleryList = [];
  let currentStoryIndex = 0;
  let dwellTimer = 0;

  function findActiveWallpaperIndex(state) {
    const themes = state?.themes || [];
    const gal = state?.gallery || [];
    const selId = $('gallery-target-theme')?.value || themes[0]?.id;
    const theme = themes.find(t => t.id === selId) || themes[0];
    const hSrc = theme?.wallpapers?.home?.src || '';
    const idx = gal.findIndex(w => w.src === hSrc || w.animatedSvg === hSrc);
    return idx >= 0 ? idx : 0;
  }

  function renderStoryCard(idx) {
    if (!galleryList.length) return;
    currentStoryIndex = ((idx % galleryList.length) + galleryList.length) % galleryList.length;
    const wp = galleryList[currentStoryIndex];
    const st = wp.story || {};
    if ($('spotlight-pin-text')) $('spotlight-pin-text').textContent = `壁纸故事 · ${wp.title.split('·')[0].trim()}`;
    if ($('story-thumb')) $('story-thumb').src = wp.thumbDataUrl || '';
    if ($('story-title')) $('story-title').textContent = wp.title;
    if ($('story-loc')) $('story-loc').textContent = st.location || wp.category || '4K 精选';
    const tags = [wp.category, st.mood, st.time].filter(Boolean);
    if ($('story-tags')) $('story-tags').innerHTML = tags.map(t => `<span class="story-tag">${escapeHtml(t)}</span>`).join('');
    if ($('story-blurb')) $('story-blurb').textContent = st.blurb || '点击下方按钮可将这张 4K 壁纸设为当前主题主页。';
    if ($('story-credit')) $('story-credit').textContent = st.credit || `${wp.resolution || '3840×2160'} · ${wp.sizeKB} KiB`;
  }

  function openStoryCard(idx) {
    renderStoryCard(idx ?? currentStoryIndex);
    if ($('story-popover')) $('story-popover').hidden = false;
    FX.sound('pop');
  }
  function toggleStoryCard() {
    const box = $('story-popover');
    if (!box) return;
    if (box.hidden) openStoryCard(currentStoryIndex);
    else box.hidden = true;
  }

  const pinBtn = $('spotlight-pin');
  if (pinBtn) {
    pinBtn.addEventListener('pointerenter', () => {
      clearTimeout(dwellTimer);
      dwellTimer = setTimeout(() => openStoryCard(currentStoryIndex), 360);
    });
    pinBtn.addEventListener('pointerleave', () => clearTimeout(dwellTimer));
    pinBtn.addEventListener('click', e => {
      e.stopPropagation();
      clearTimeout(dwellTimer);
      toggleStoryCard();
    });
  }

  if ($('chip-story')) $('chip-story').onclick = toggleStoryCard;
  if ($('btn-story-close')) $('btn-story-close').onclick = () => { $('story-popover').hidden = true; };
  if ($('btn-story-next')) {
    $('btn-story-next').onclick = () => {
      renderStoryCard(currentStoryIndex + 1);
      const wp = galleryList[currentStoryIndex];
      if (wp?.palette?.seeds) window.StudioEmit('preview-colors', wp.palette.seeds);
      FX.sound('select');
      say(`看看「${wp.title}」。`, 2000);
    };
  }
  if ($('btn-story-apply')) {
    $('btn-story-apply').onclick = () => {
      const wp = galleryList[currentStoryIndex];
      if (wp) window.StudioEmit('spotlight-apply', wp.id);
    };
  }

  /* =====================================================================
   *  QUIET FOCUS POMODORO TIMER (25m / 15m / 5m)
   *  Wall-clock accurate, Desk Fox studies beside you & celebrates on finish
   * ===================================================================== */
  const FOCUS_PRESETS = [25, 15, 5];
  let focusPresetIdx = 0;
  let focusEndAt = 0;
  let focusTickTimer = 0;

  function renderFocusButton() {
    const btn = $('btn-focus-timer'), txt = $('focus-timer-text');
    if (!btn || !txt) return;
    btn.classList.toggle('is-focus-running', focusRunning);
    btn.classList.toggle('active', focusRunning);
    if (!focusRunning) {
      txt.textContent = `专注 ${FOCUS_PRESETS[focusPresetIdx]}m`;
      return;
    }
    const remSec = Math.max(0, Math.ceil((focusEndAt - Date.now()) / 1000));
    const mm = String(Math.floor(remSec / 60)).padStart(2, '0');
    const ss = String(remSec % 60).padStart(2, '0');
    txt.textContent = `${mm}:${ss}`;
  }

  function stopFocus(completed = false) {
    focusRunning = false;
    clearInterval(focusTickTimer);
    focusTickTimer = 0;
    renderFocusButton();
    if (completed) {
      FX.sound('level');
      addDust(5);
      setMascotAnim('wave', 1375);
      say('专注时间到，起身喝口水歇两分钟吧。', 3600);
      toast('已完成一轮专注，获得 +5 星尘');
    } else {
      setMascotAnim(restingAnim());
      say('暂停专注，随时再开始。', 1800);
    }
  }

  function startFocus() {
    const mins = FOCUS_PRESETS[focusPresetIdx];
    focusRunning = true;
    focusEndAt = Date.now() + mins * 60 * 1000;
    if (isClinging) releaseCling(true);
    setMascotAnim('coding');
    FX.sound('select');
    say(`开始 ${mins} 分钟专注，我陪你敲代码。`, 2400);
    renderFocusButton();
    clearInterval(focusTickTimer);
    focusTickTimer = setInterval(() => {
      if (!focusRunning) return;
      if (Date.now() >= focusEndAt) stopFocus(true);
      else renderFocusButton();
    }, 1000);
  }

  if ($('btn-focus-timer')) {
    $('btn-focus-timer').onclick = () => {
      if (focusRunning) stopFocus(false);
      else startFocus();
    };
    $('btn-focus-timer').oncontextmenu = e => {
      e.preventDefault();
      if (focusRunning) return;
      focusPresetIdx = (focusPresetIdx + 1) % FOCUS_PRESETS.length;
      renderFocusButton();
      FX.sound('select');
      say(`已切换专注时长：${FOCUS_PRESETS[focusPresetIdx]} 分钟。`, 1600);
    };
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && focusRunning) {
      if (Date.now() >= focusEndAt) stopFocus(true);
      else renderFocusButton();
    }
  });

  /* =====================================================================
   *  1-CLICK SHUFFLE 4K WALLPAPER FROM COCKPIT
   * ===================================================================== */
  if ($('btn-shuffle-4k')) {
    $('btn-shuffle-4k').onclick = () => {
      if (!galleryList.length) return;
      let nextIdx = (currentStoryIndex + 1) % galleryList.length;
      if (galleryList.length > 1) {
        const choices = galleryList.map((_, i) => i).filter(i => i !== currentStoryIndex);
        nextIdx = choices[Math.floor(Math.random() * choices.length)];
      }
      renderStoryCard(nextIdx);
      const wp = galleryList[nextIdx];
      if (wp) {
        FX.sound('whoosh');
        window.StudioEmit('spotlight-apply', wp.id);
      }
    };
  }

  /* =====================================================================
   *  DUAL-MODE CHAT HUB + POCKET INK SCRATCHPAD (WEB / API / NOTES)
   *  All button IDs, event bindings, and postMessage calls preserved
   * ===================================================================== */
  function switchWorkspaceTab(mode) {
    const map = { web: ['chat-tab-web', 'chat-panel-web'], api: ['chat-tab-api', 'chat-panel-api'], notes: ['chat-tab-notes', 'chat-panel-notes'] };
    for (const [k, [tabId, panelId]] of Object.entries(map)) {
      $(tabId)?.classList.toggle('active', k === mode);
      if ($(panelId)) $(panelId).hidden = k !== mode;
    }
  }
  if ($('chat-tab-web')) $('chat-tab-web').onclick = () => switchWorkspaceTab('web');
  if ($('chat-tab-api')) $('chat-tab-api').onclick = () => switchWorkspaceTab('api');
  if ($('chat-tab-notes')) $('chat-tab-notes').onclick = () => switchWorkspaceTab('notes');

  // Pocket Ink Scratchpad persistence (localStorage)
  const NOTES_KEY = 'agy_studio_scratchpad_v1';
  function syncNotesCount() {
    const val = $('notes-input')?.value || '';
    if ($('notes-count')) $('notes-count').textContent = `${val.length} 字 · 自动存于本机`;
  }
  if ($('notes-input')) {
    try { $('notes-input').value = localStorage.getItem(NOTES_KEY) || ''; } catch {}
    syncNotesCount();
    $('notes-input').addEventListener('input', () => {
      try { localStorage.setItem(NOTES_KEY, $('notes-input').value); } catch {}
      syncNotesCount();
    });
  }
  if ($('btn-notes-todo')) {
    $('btn-notes-todo').onclick = () => {
      const el = $('notes-input');
      if (!el) return;
      const prefix = el.value && !el.value.endsWith('\n') ? '\n' : '';
      el.value += `${prefix}[ ] `;
      try { localStorage.setItem(NOTES_KEY, el.value); } catch {}
      syncNotesCount();
      el.focus();
    };
  }
  if ($('btn-notes-clear')) {
    $('btn-notes-clear').onclick = () => {
      if (!$('notes-input')) return;
      $('notes-input').value = '';
      try { localStorage.removeItem(NOTES_KEY); } catch {}
      syncNotesCount();
      toast('已清空便签');
    };
  }
  if ($('btn-notes-copy')) {
    $('btn-notes-copy').onclick = async () => {
      const text = $('notes-input')?.value.trim();
      if (!text) { FX.shake($('notes-input')); FX.sound('error'); return; }
      const ok = await copyText(text);
      toast(ok ? '已复制便签内容' : '复制失败', !ok);
    };
  }
  if ($('btn-notes-agy')) {
    $('btn-notes-agy').onclick = async e => {
      const text = $('notes-input')?.value.trim();
      if (!text) { FX.shake($('notes-input')); FX.sound('error'); return; }
      await forwardToAntigravity(text, e.currentTarget);
    };
  }

  function openWebSidePane(url, label = '网页版') {
    try {
      window.sidecar?.ui?.toggleAuxPane?.({ tabType: 'browserView', uri: url });
      FX.sound('whoosh');
      say(`已在右侧打开 ${label}。`, 2200);
    } catch {
      openExternalUrl(url);
    }
  }
  function openExternalUrl(url) {
    if (window.sidecar?.ui?.openExternal) window.sidecar.ui.openExternal(url);
    else window.open(url, '_blank', 'noopener');
    FX.sound('whoosh');
  }

  if ($('btn-gemini-pane')) $('btn-gemini-pane').onclick = () => openWebSidePane('https://gemini.google.com/app', 'Gemini');
  if ($('btn-gemini-ext')) $('btn-gemini-ext').onclick = () => openExternalUrl('https://gemini.google.com/app');
  $('web-shortcuts')?.querySelectorAll('[data-url]').forEach(btn => {
    btn.onclick = () => openWebSidePane(btn.dataset.url, btn.textContent.trim());
  });

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch {}
      ta.remove(); return ok;
    }
  }

  async function forwardToAntigravity(text, btn) {
    if (!text) return;
    if (btn) btn.disabled = true;
    if (isClinging) releaseCling(true);
    launchPaperPlane();
    setMascotAnim('coding'); spinBusy('发送中');
    try {
      const convId = window.sidecar?.conversationId;
      if (convId) {
        await window.sidecar.agent.sendMessage(text, convId);
        toast('已发送到当前反重力对话');
      } else {
        const res = await window.sidecar.agent.startConversation(text);
        const id = res?.conversationId || res?.conversation_id || res?.id;
        if (id) window.sidecar.ui.toggleConversation(id);
        toast('已新开反重力对话');
      }
    } catch (err) {
      toast(err.message || '发送失败', true);
    } finally {
      clearSpin();
      setMascotAnim('idle');
      if (btn) btn.disabled = false;
    }
  }

  if ($('btn-bridge-gemini')) {
    $('btn-bridge-gemini').onclick = async () => {
      const text = $('bridge-input').value.trim();
      if (!text) { FX.shake($('bridge-input')); FX.sound('error'); return; }
      const ok = await copyText(text);
      openWebSidePane('https://gemini.google.com/app', 'Gemini');
      toast(ok ? '已复制内容，切到右侧 Gemini 粘贴发送即可' : '请手动复制', !ok);
    };
  }
  if ($('btn-bridge-agy')) {
    $('btn-bridge-agy').onclick = async e => {
      const text = $('bridge-input').value.trim();
      if (!text) { FX.shake($('bridge-input')); FX.sound('error'); return; }
      await forwardToAntigravity(text, e.currentTarget);
      $('bridge-input').value = '';
    };
  }

  /* ---------- API Micro-Chat ---------- */
  let chatMessages = [];
  let prevInteractionId = null;

  function renderApiConfig(cfg) {
    if (!cfg) return;
    if ($('api-provider')) $('api-provider').value = cfg.provider || 'gemini';
    if ($('api-model')) $('api-model').value = cfg.model || 'gemini-4-hydrogen';
    if ($('api-base-url')) $('api-base-url').value = cfg.baseUrl || '';
    if ($('api-status-text')) {
      $('api-status-text').textContent = cfg.hasKey
        ? `${cfg.provider === 'openai' ? 'OpenAI 兼容' : 'Gemini'} · ${cfg.model} (${cfg.maskedKey}${cfg.fromEnv ? ' 环境变量' : ''})`
        : '未配置 API Key（点右侧「API 设置」填入）';
    }
  }

  function renderChatLog() {
    const box = $('api-chat-log');
    if (!box) return;
    if (!chatMessages.length) {
      box.innerHTML = '<div class="chat-empty">配置 API Key 后可直接在此多轮对话，回复支持一键转给反重力执行。</div>';
      return;
    }
    box.innerHTML = chatMessages.map((m, i) => `
      <div class="msg-bubble ${m.role}">
        <div>${escapeHtml(m.text)}</div>
        ${m.role === 'assistant' ? `<div class="msg-actions">
          <button class="link-btn" type="button" data-copy="${i}">复制</button>
          <button class="link-btn" type="button" data-fwd="${i}">转给反重力</button>
          ${m.meta ? `<span class="muted-mini">${escapeHtml(m.meta)}</span>` : ''}
        </div>` : ''}
      </div>`).join('');
    box.querySelectorAll('[data-copy]').forEach(b => {
      b.onclick = async () => { await copyText(chatMessages[Number(b.dataset.copy)].text); toast('已复制回复'); };
    });
    box.querySelectorAll('[data-fwd]').forEach(b => {
      b.onclick = () => forwardToAntigravity(chatMessages[Number(b.dataset.fwd)].text, b);
    });
    box.scrollTop = box.scrollHeight;
  }

  if ($('btn-api-settings')) $('btn-api-settings').onclick = () => { $('api-drawer').hidden = !$('api-drawer').hidden; };
  if ($('btn-api-clear')) $('btn-api-clear').onclick = () => { chatMessages = []; prevInteractionId = null; renderChatLog(); };
  if ($('btn-api-save')) {
    $('btn-api-save').onclick = async () => {
      try {
        const res = await api('/api/chat/config', {
          provider: $('api-provider').value,
          model: $('api-model').value.trim(),
          apiKey: $('api-key-input').value.trim(),
          baseUrl: $('api-base-url').value.trim()
        });
        $('api-key-input').value = '';
        renderApiConfig(res.chatConfig);
        $('api-drawer').hidden = true;
        toast('已保存 API 配置到本机 .runtime/');
      } catch (err) { toast(err.message, true); }
    };
  }
  if ($('btn-api-wipe')) {
    $('btn-api-wipe').onclick = async () => {
      try {
        const res = await api('/api/chat/config', { clearKey: true, provider: $('api-provider').value, model: $('api-model').value });
        renderApiConfig(res.chatConfig);
        toast('已清除本机保存的 API Key');
      } catch (err) { toast(err.message, true); }
    };
  }

  async function sendApiChat() {
    const text = $('api-chat-input').value.trim();
    if (!text) { FX.shake($('api-chat-input')); FX.sound('error'); return; }
    const btn = $('btn-api-send');
    btn.disabled = true;
    chatMessages.push({ role: 'user', text });
    $('api-chat-input').value = '';
    renderChatLog();
    if (isClinging) releaseCling(true);
    setMascotAnim('coding'); spinBusy('等待回复');
    try {
      const res = await api('/api/chat/send', { messages: chatMessages, previousInteractionId: prevInteractionId });
      prevInteractionId = res.interactionId || prevInteractionId;
      chatMessages.push({ role: 'assistant', text: res.reply, meta: `${res.model} · ${(res.elapsedMs / 1000).toFixed(1)}s` });
      renderChatLog();
      clearSpin();
      setMascotAnim('wave', 1375); addDust(2);
      say('收到回复了。', 1800);
      FX.sound('success');
    } catch (err) {
      chatMessages.pop();
      $('api-chat-input').value = text;
      renderChatLog();
      clearSpin();
      setMascotAnim('idle');
      toast(err.message, true);
    } finally {
      btn.disabled = false;
    }
  }
  if ($('btn-api-send')) $('btn-api-send').onclick = sendApiChat;
  if ($('api-chat-input')) {
    $('api-chat-input').addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); sendApiChat(); }
    });
  }
  if ($('btn-api-to-agy')) {
    $('btn-api-to-agy').onclick = e => {
      const last = [...chatMessages].reverse().find(m => m.role === 'assistant');
      if (!last) { toast('还没有模型回复可转交', true); return; }
      forwardToAntigravity(last.text, e.currentTarget);
    };
  }

  /* =====================================================================
   *  OPEN MASCOT STUDIO + 12x12 2-FRAME PAINTER (Tab 2 — preserved intact)
   * ===================================================================== */
  const PAINT_SWATCHES = [
    { code: 'A', label: '主强调色', getCol: () => accent },
    { code: 'B', label: '辅色', getCol: () => accent2 },
    { code: 'W', label: '墨色', getCol: () => ink },
    { code: 'O', label: '底色', getCol: () => bgCol },
    { code: 'G', label: '鼠尾草绿', getCol: () => '#5B9A74' },
    { code: 'Y', label: '暖赭黄', getCol: () => '#C89B54' },
    { code: '.', label: '橡皮擦', getCol: () => 'transparent' }
  ];
  let paintCode = 'A';
  let paintFrame = 'A';
  let frameA = [];
  let frameB = [];
  let paintingDown = false;
  let pendingCustomMascotUpload = null;

  function renderPaintPalette() {
    if (!$('paint-palette')) return;
    $('paint-palette').innerHTML = PAINT_SWATCHES.map(s => `
      <button type="button" class="paint-swatch${s.code === paintCode ? ' active' : ''}" data-code="${s.code}" title="${s.label}"
        style="background:${s.code === '.' ? 'transparent' : s.getCol()}">
        ${s.code === '.' ? '擦' : ''}
      </button>`).join('');
    $('paint-palette').querySelectorAll('button').forEach(b => {
      b.onclick = () => { paintCode = b.dataset.code; renderPaintPalette(); };
    });
  }

  function renderPixelBoard() {
    const board = $('pixel-board');
    if (!board) return;
    const grid = paintFrame === 'A' ? frameA : frameB;
    const cmap = { O: bgCol, A: accent, B: accent2, W: ink, E: '#262521', G: '#5B9A74', Y: '#C89B54', R: '#C4623F' };
    board.innerHTML = '';
    for (let r = 0; r < 12; r++) {
      const row = String(grid[r] || '.'.repeat(12)).padEnd(12, '.');
      for (let c = 0; c < 12; c++) {
        const ch = row[c];
        const cell = document.createElement('div');
        cell.className = 'px-cell';
        cell.dataset.r = r; cell.dataset.c = c;
        if (cmap[ch]) cell.style.background = cmap[ch];
        board.appendChild(cell);
      }
    }
  }

  function paintCell(r, c) {
    const grid = paintFrame === 'A' ? frameA : frameB;
    const row = [...String(grid[r] || '.'.repeat(12)).padEnd(12, '.')];
    if (row[c] === paintCode) return;
    row[c] = paintCode;
    grid[r] = row.join('');
    mascotCfg.pixelFrameA = frameA;
    mascotCfg.pixelFrameB = frameB;
    const cell = $('pixel-board')?.querySelector(`[data-r="${r}"][data-c="${c}"]`);
    const sw = PAINT_SWATCHES.find(s => s.code === paintCode);
    if (cell) cell.style.background = paintCode === '.' ? '' : sw.getCol();
  }

  if ($('pixel-board')) {
    $('pixel-board').addEventListener('pointerdown', e => {
      const cell = e.target.closest('.px-cell');
      if (!cell) return;
      paintingDown = true;
      paintCell(Number(cell.dataset.r), Number(cell.dataset.c));
    });
    $('pixel-board').addEventListener('pointermove', e => {
      if (!paintingDown) return;
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.px-cell');
      if (el) paintCell(Number(el.dataset.r), Number(el.dataset.c));
    });
    addEventListener('pointerup', () => { paintingDown = false; });
  }

  if ($('paint-frame-a')) {
    $('paint-frame-a').onclick = () => {
      paintFrame = 'A';
      $('paint-frame-a').classList.add('active');
      $('paint-frame-b').classList.remove('active');
      renderPixelBoard();
    };
  }
  if ($('paint-frame-b')) {
    $('paint-frame-b').onclick = () => {
      paintFrame = 'B';
      $('paint-frame-b').classList.add('active');
      $('paint-frame-a').classList.remove('active');
      renderPixelBoard();
    };
  }
  if ($('paint-copy-ab')) {
    $('paint-copy-ab').onclick = () => {
      frameB = [...frameA];
      mascotCfg.pixelFrameB = frameB;
      if (paintFrame === 'B') renderPixelBoard();
      toast('已把帧 A 复制到帧 B');
    };
  }
  if ($('paint-clear')) {
    $('paint-clear').onclick = () => {
      const empty = Array.from({ length: 12 }, () => '.'.repeat(12));
      if (paintFrame === 'A') frameA = empty; else frameB = empty;
      renderPixelBoard();
    };
  }

  function syncMascotUI(cfg, themes) {
    mascotCfg = { ...mascotCfg, ...cfg };
    frameA = [...(mascotCfg.pixelFrameA || Array.from({ length: 12 }, () => '.'.repeat(12)))];
    frameB = [...(mascotCfg.pixelFrameB || frameA)];

    const displayName = (!mascotCfg.name || mascotCfg.name === '炭笔小灵') ? '小奇点' : mascotCfg.name;
    if ($('mascot-heading')) $('mascot-heading').textContent = displayName;
    if ($('mascot-name')) $('mascot-name').value = displayName;
    if ($('mascot-motion')) $('mascot-motion').value = mascotCfg.motionMode || 'action';
    if ($('mascot-quotes')) $('mascot-quotes').value = (mascotCfg.quotes || DEFAULT_QUOTES).join('\n');
    if ($('mascot-show-main')) $('mascot-show-main').checked = mascotCfg.showInMainWindow !== false;
    if ($('mascot-position')) $('mascot-position').value = mascotCfg.position || 'bottom-left';
    if ($('mascot-grain')) $('mascot-grain').value = mascotCfg.paperGrain || 'soft';
    if ($('range-mascot-scale')) $('range-mascot-scale').value = mascotCfg.scale || 1;
    if ($('val-mascot-scale')) $('val-mascot-scale').textContent = `${Number(mascotCfg.scale || 1).toFixed(2)}×`;

    $('mascot-presets')?.querySelectorAll('.mascot-opt').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.preset === mascotCfg.preset);
    });
    if ($('painter-panel')) $('painter-panel').hidden = mascotCfg.preset !== 'pixel';
    if ($('custom-mascot-panel')) $('custom-mascot-panel').hidden = mascotCfg.preset !== 'custom';
    if (mascotCfg.customImageDataUrl && $('mascot-custom-preview')) {
      $('mascot-custom-preview').src = mascotCfg.customImageDataUrl;
      $('mascot-custom-preview').hidden = false;
      $('mascot-custom-empty').hidden = true;
    }

    if (themes?.length && $('mascot-sync-theme')) {
      const sel = $('mascot-sync-theme');
      const prev = sel.value;
      sel.innerHTML = themes.map(t => `<option value="${t.id}">${t.label}</option>`).join('');
      if (prev && themes.some(t => t.id === prev)) sel.value = prev;
    }
    renderPaintPalette();
    renderPixelBoard();
  }

  $('mascot-presets')?.querySelectorAll('.mascot-opt').forEach(btn => {
    btn.onclick = () => {
      mascotCfg.preset = btn.dataset.preset;
      $('mascot-presets').querySelectorAll('.mascot-opt').forEach(b => b.classList.toggle('active', b === btn));
      $('painter-panel').hidden = mascotCfg.preset !== 'pixel';
      $('custom-mascot-panel').hidden = mascotCfg.preset !== 'custom';
      setMascotAnim('wave', 1375);
    };
  });
  if ($('range-mascot-scale')) {
    $('range-mascot-scale').oninput = e => { $('val-mascot-scale').textContent = `${Number(e.target.value).toFixed(2)}×`; };
  }

  const mZone = $('mascot-drop'), mFile = $('mascot-file');
  if (mZone && mFile) {
    mZone.onclick = () => mFile.click();
    mZone.ondragover = e => { e.preventDefault(); mZone.classList.add('dragover'); };
    mZone.ondragleave = () => mZone.classList.remove('dragover');
    mZone.ondrop = e => { e.preventDefault(); mZone.classList.remove('dragover'); if (e.dataTransfer?.files?.[0]) handleMascotFile(e.dataTransfer.files[0]); };
    mFile.onchange = () => { if (mFile.files?.[0]) handleMascotFile(mFile.files[0]); mFile.value = ''; };
  }

  async function handleMascotFile(file) {
    try {
      const dataUrl = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsDataURL(file); });
      if (file.name.toLowerCase().endsWith('.svg')) {
        pendingCustomMascotUpload = { mime: 'image/svg+xml', base64: dataUrl.slice(dataUrl.indexOf(',') + 1) };
      } else {
        const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = dataUrl; });
        const c = document.createElement('canvas');
        const s = Math.min(1, 220 / Math.max(img.naturalWidth, img.naturalHeight));
        c.width = Math.max(48, Math.round(img.naturalWidth * s));
        c.height = Math.max(48, Math.round(img.naturalHeight * s));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        const out = c.toDataURL('image/webp', 0.88);
        pendingCustomMascotUpload = { mime: 'image/webp', base64: out.slice(out.indexOf(',') + 1) };
      }
      $('mascot-custom-preview').src = dataUrl;
      $('mascot-custom-preview').hidden = false;
      $('mascot-custom-empty').hidden = true;
      mascotCfg.preset = 'custom';
      toast('已载入自定义图片，点下方按钮保存并同步');
    } catch { toast('载入图片失败', true); }
  }

  if ($('btn-mascot-save')) {
    $('btn-mascot-save').onclick = async e => {
      const btn = e.currentTarget;
      btn.disabled = true;
      try {
        const quotes = $('mascot-quotes').value.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
        const res = await api('/api/mascot/save', {
          preset: mascotCfg.preset,
          name: $('mascot-name').value.trim() || '小奇点',
          motionMode: $('mascot-motion').value,
          quotes,
          showInMainWindow: $('mascot-show-main').checked,
          position: $('mascot-position').value,
          scale: Number($('range-mascot-scale').value),
          paperGrain: $('mascot-grain').value,
          pixelFrameA: frameA,
          pixelFrameB: frameB,
          customUpload: pendingCustomMascotUpload,
          syncThemeId: $('mascot-sync-theme').value
        });
        pendingCustomMascotUpload = null;
        syncMascotUI(res.mascot, res.state?.themes);
        window.StudioEmit('state-updated', res.state);
        toast('已保存并同步到目标主题，重选 Preset 即可在主窗口看到变化');
      } catch (err) { toast(err.message, true); }
      finally { btn.disabled = false; }
    };
  }

  /* =====================================================================
   *  USAGE DRAFTING INSTRUMENT (agy usage --json)
   *  Bespoke hand-drawn semi-circular analog dial + 10-block woodblock meter
   *  Zero vertical bloat (~110px tall), pace insights & 1-click group toggle
   * ===================================================================== */
  let lastUsageData = null;
  let activeUsageGroupIdx = 0;

  function fmtResetShort(iso) {
    if (!iso) return '—';
    const ms = Date.parse(iso) - Date.now();
    if (!Number.isFinite(ms)) return '—';
    if (ms <= 0) return '即将重置';
    const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000);
    if (h >= 24) return `${Math.floor(h / 24)}天${h % 24}时后重置`;
    return h >= 1 ? `${h}时${m}分后重置` : `${m}分钟后重置`;
  }

  function tierOf(pct) {
    return pct === 0 ? 'empty' : pct < 20 ? 'low' : pct <= 50 ? 'half' : 'ok';
  }

  function tierWord(pct) {
    return pct === 0 ? '已耗尽' : pct < 20 ? '偏紧' : pct <= 50 ? '适中' : '充裕';
  }

  function buildAnalogDialSvg(pct) {
    const p = Math.max(0, Math.min(100, pct));
    // Semi-circle center (66, 62), radius 48, angle 180deg (left, 0%) -> 0deg (right, 100%)
    const cx = 66, cy = 62, r = 48;
    const rad = Math.PI * (1 - p / 100);
    const cos = Math.cos(rad), sin = Math.sin(rad);
    const ex = cx + r * cos;
    const ey = cy - r * sin;
    // Hand-inked rim indicator wedge pointing inward at exact arc tip (never collides with center numeral!)
    const tipX = cx + 38.5 * cos, tipY = cy - 38.5 * sin;
    const baseR = 51.5, perpX = -sin, perpY = -cos;
    const b1x = cx + baseR * cos + perpX * 3.8, b1y = cy - baseR * sin + perpY * 3.8;
    const b2x = cx + baseR * cos - perpX * 3.8, b2y = cy - baseR * sin - perpY * 3.8;
    const fillArc = p <= 0 ? '' : `<path class="dial-fill" d="M ${(cx - r).toFixed(1)} ${cy} A ${r} ${r} 0 0 1 ${ex.toFixed(1)} ${ey.toFixed(1)}" />`;
    const ticks = [0, 25, 50, 75, 100].map(v => {
      const a = Math.PI * (1 - v / 100);
      const x1 = cx + 54.5 * Math.cos(a), y1 = cy - 54.5 * Math.sin(a);
      const x2 = cx + 59.0 * Math.cos(a), y2 = cy - 59.0 * Math.sin(a);
      return `<line class="dial-tick" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" />`;
    }).join('');
    return `<svg class="dial-svg" viewBox="0 0 132 70" aria-label="剩余 ${p}%">
      <path class="dial-rim" d="M 11.5 62 A 54.5 54.5 0 0 1 120.5 62" />
      ${ticks}
      <path class="dial-track" d="M 18 62 A 48 48 0 0 1 114 62" />
      ${fillArc}
      <polygon class="dial-pointer" points="${tipX.toFixed(1)},${tipY.toFixed(1)} ${b1x.toFixed(1)},${b1y.toFixed(1)} ${b2x.toFixed(1)},${b2y.toFixed(1)}" />
      <path class="dial-base" d="M 28 64 Q 66 62.6 104 64" />
      <text class="dial-num" x="${cx}" y="53" text-anchor="middle">${p}%</text>
    </svg>`;
  }

  function buildWoodblockSvg(pct) {
    const p = Math.max(0, Math.min(100, pct));
    // 10 slightly hand-cut irregular blocks (offset print registration style)
    const jitters = [0.3, -0.4, 0.2, -0.2, 0.4, -0.3, 0.2, -0.4, 0.3, -0.2];
    const blocks = [];
    for (let i = 0; i < 10; i++) {
      const x = 2 + i * 16.4;
      const y = 3.5 + jitters[i];
      const w = 13.2, h = 15.0;
      const blockFill = Math.max(0, Math.min(1, (p - i * 10) / 10));
      if (blockFill > 0.04) {
        const fw = (w * blockFill).toFixed(1);
        const isTip = blockFill < 1 || (i === Math.floor((p - 1) / 10));
        blocks.push(`<rect class="wb-fill${isTip ? ' is-accent' : ''}" x="${(x + 0.9).toFixed(1)}" y="${(y + 0.9).toFixed(1)}" width="${fw}" height="${h.toFixed(1)}" rx="1.8" />`);
      }
      blocks.push(`<rect class="wb-outline" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="2.1" />`);
    }
    return `<svg class="woodblock-svg" viewBox="0 0 168 23" aria-label="10 格剩余 ${p}%">${blocks.join('')}</svg>`;
  }

  function computePaceHint(bucket, pct) {
    if (!bucket?.resetTime) return '';
    const ms = Date.parse(bucket.resetTime) - Date.now();
    if (!Number.isFinite(ms) || ms <= 0) return '即将刷新新一轮额度';
    const days = ms / 86400000;
    if (days >= 0.85) {
      const perDay = Math.max(1, Math.round(pct / days));
      return `日均可用约 ${perDay}% · ${pct >= 50 ? '节奏从容' : pct >= 20 ? '保持匀速' : '注意节省'}`;
    }
    const hrs = Math.max(1, Math.round(ms / 3600000));
    return `距刷新约 ${hrs} 小时 · 放心使用`;
  }

  function shortGroupName(name) {
    const s = String(name || '');
    if (/gemini/i.test(s)) return 'Gemini';
    if (/claude|gpt/i.test(s)) return 'Claude · GPT';
    return s.slice(0, 12);
  }

  function renderUsage(data) {
    lastUsageData = data;
    const box = $('usage-body'), status = $('usage-status'), tabsEl = $('usage-group-tabs');
    if (!box || !status) return;
    if (!data?.installed) {
      if (tabsEl) tabsEl.innerHTML = '';
      status.textContent = '未安装 agy';
      box.innerHTML = `<div class="usage-empty">安装官方 <code>agy</code> CLI 后即可显示额度：<code>irm https://antigravity.google/cli/install.ps1 | iex</code></div>`;
      return;
    }
    if (!data.available || !data.groups?.length) {
      if (tabsEl) tabsEl.innerHTML = '';
      status.textContent = '待登录';
      box.innerHTML = `<div class="usage-empty">在终端运行一次 <code>agy</code> 登录后点「刷新」即可。</div>`;
      return;
    }

    const groups = data.groups;
    if (activeUsageGroupIdx >= groups.length) activeUsageGroupIdx = 0;

    const ago = Math.max(0, Math.round((Date.now() - data.updatedAt) / 60000));
    status.textContent = ago ? `${ago} 分钟前` : '刚刚更新';

    if (tabsEl) {
      tabsEl.innerHTML = groups.map((gr, idx) =>
        `<button class="sub-tab${idx === activeUsageGroupIdx ? ' active' : ''}" type="button" data-ug="${idx}">${escapeHtml(shortGroupName(gr.name))}</button>`
      ).join('');
      tabsEl.querySelectorAll('[data-ug]').forEach(btn => {
        btn.onclick = () => {
          activeUsageGroupIdx = Number(btn.dataset.ug);
          FX.sound('select');
          renderUsage(lastUsageData);
        };
      });
    }

    const active = groups[activeUsageGroupIdx];
    const buckets = active.buckets || [];
    const primary = buckets.find(b => /week|周/i.test(b.label)) || buckets[0];
    const secondary = buckets.find(b => b !== primary) || null;

    const pPct = primary ? Math.round(primary.fraction * 100) : 0;
    const pTier = tierOf(pPct);
    const sPct = secondary ? Math.round(secondary.fraction * 100) : pPct;
    const sTier = tierOf(sPct);

    // Busy-Fox easter egg: when quota hits <= 5%, put on nightcap & sip warm cocoa!
    const wasDepleted = quotaDepleted;
    quotaDepleted = (pPct <= 5 || sPct <= 5);
    if (quotaDepleted && !wasDepleted && !agentRunning && !focusRunning) {
      setMascotAnim('cocoa');
      say('额度快见底啦，先戴上睡帽喝杯热可可等重置吧。', 3200);
    } else if (!quotaDepleted && wasDepleted && !manualCocoa && currentAnim === 'cocoa') {
      setMascotAnim(restingAnim());
    }

    const othersHtml = groups.length > 1
      ? `<div class="usage-whisper">${groups.map((gr, idx) => {
          if (idx === activeUsageGroupIdx) return '';
          const summary = (gr.buckets || []).map(b => {
            const k = /week|周/i.test(b.label) ? '周' : /5/i.test(b.label) ? '5h' : b.label.slice(0, 4);
            return `${k} <strong>${Math.round(b.fraction * 100)}%</strong>`;
          }).join(' · ');
          return `<button class="usage-whisper-btn" type="button" data-ug-jump="${idx}"><span>${escapeHtml(shortGroupName(gr.name))}：</span>${summary}</button>`;
        }).join('')}</div>`
      : '';

    box.innerHTML = `
      <div class="usage-instrument">
        <div class="instrument-dial-col tier-${pTier}">
          ${buildAnalogDialSvg(pPct)}
          <div class="dial-caption">${escapeHtml(primary?.label || '周期额度')}</div>
          <div class="dial-meta">${fmtResetShort(primary?.resetTime)}</div>
        </div>
        <div class="instrument-blocks-col tier-${sTier}">
          <div class="blocks-head">
            <span class="blocks-label">${escapeHtml(secondary ? secondary.label : '当前窗口')}</span>
            <span class="blocks-pct">${sPct}%</span>
          </div>
          ${buildWoodblockSvg(sPct)}
          <div class="blocks-foot">
            <span>${fmtResetShort(secondary ? secondary.resetTime : primary?.resetTime)}</span>
            <span class="blocks-state">${tierWord(sPct)}</span>
          </div>
          <div class="usage-pace-note">${escapeHtml(computePaceHint(primary, pPct))}</div>
        </div>
      </div>
      ${othersHtml}`;

    box.querySelectorAll('[data-ug-jump]').forEach(btn => {
      btn.onclick = () => {
        activeUsageGroupIdx = Number(btn.dataset.ugJump);
        FX.sound('select');
        renderUsage(lastUsageData);
      };
    });
  }

  async function loadUsage(force) {
    const btn = $('btn-usage-refresh');
    if (btn) btn.disabled = true;
    // Reading quota: 「小奇点」 tilts head peering at the gauge
    setMascotAnim('peek');
    if (force) spinBusy('读取额度');
    try {
      const data = await api(force ? '/api/usage?force=1' : '/api/usage');
      renderUsage(data);
      if (force) {
        clearSpin();
        say(data.available ? '额度刷新好了。' : '暂时还没读到额度。', 2000);
      }
    } catch {
      renderUsage({ installed: true, available: false });
    } finally {
      if (force) clearSpin();
      setMascotAnim(restingAnim());
      if (btn) btn.disabled = false;
    }
  }
  if ($('btn-usage-refresh')) $('btn-usage-refresh').onclick = () => { loadUsage(true); loadActivity(); };

  /* =====================================================================
   *  LIVE STEPS & TOKEN LEDGER (/api/activity — local transcripts)
   * ===================================================================== */
  let activityRange = 'today';
  let activityData = null;

  function fmtTok(n) {
    const v = Number(n) || 0;
    if (v >= 1e9) return (v / 1e9).toFixed(2) + 'B';
    if (v >= 1e6) return (v >= 1e7 ? (v / 1e6).toFixed(1) : (v / 1e6).toFixed(2)) + 'M';
    if (v >= 1e3) return (v >= 1e5 ? Math.round(v / 1e3) : (v / 1e3).toFixed(1)) + 'K';
    return String(Math.round(v));
  }

  function buildSparklineSvg(data) {
    const buckets = data?.buckets || [];
    const n = buckets.length || 24;
    const maxSteps = Math.max(1, ...buckets.map(b => b.steps || 0));
    const W = 360, H = 26, gap = n > 14 ? 3 : 7;
    const bw = (W - gap * (n - 1)) / n;
    const bars = buckets.map((b, i) => {
      const s = b.steps || 0;
      const bh = s > 0 ? Math.max(3, Math.round((s / maxSteps) * (H - 3))) : 2;
      const x = (i * (bw + gap)).toFixed(1);
      const y = (H - bh).toFixed(1);
      const isPeak = s > 0 && (s === maxSteps || (data.range === 'today' && i === data.currentHour) || (data.range === '7d' && i === n - 1));
      const cls = s === 0 ? 'sp-bar is-empty' : isPeak ? 'sp-bar is-peak' : 'sp-bar';
      return `<rect class="${cls}" x="${x}" y="${y}" width="${bw.toFixed(1)}" height="${bh}" rx="1.2" />`;
    }).join('');

    let labels = '';
    if (data.range === '7d' && data.dayLabels?.length === n) {
      labels = data.dayLabels.map((lbl, i) => {
        const cx = (i * (bw + gap) + bw / 2).toFixed(1);
        return `<text class="sp-lbl" x="${cx}" y="35" text-anchor="middle">${escapeHtml(lbl)}</text>`;
      }).join('');
    } else if (data.range === 'session') {
      labels = `<text class="sp-lbl" x="0" y="35">开始</text><text class="sp-lbl" x="${W / 2}" y="35" text-anchor="middle">对话进程</text><text class="sp-lbl" x="${W}" y="35" text-anchor="end">最新</text>`;
    } else {
      labels = [0, 6, 12, 18, 23].map(h => {
        const cx = (h * (bw + gap) + bw / 2).toFixed(1);
        const anchor = h === 0 ? 'start' : h === 23 ? 'end' : 'middle';
        return `<text class="sp-lbl" x="${cx}" y="35" text-anchor="${anchor}">${h === 23 ? '23时' : h + '时'}</text>`;
      }).join('');
    }
    return `<svg class="spark-svg" viewBox="0 0 ${W} 37" aria-hidden="true">
      <line class="sp-axis" x1="0" y1="${H + 0.5}" x2="${W}" y2="${H + 0.5}" />
      ${bars}
      ${labels}
    </svg>`;
  }

  function renderActivity(data) {
    activityData = data;
    const metricsEl = $('ledger-metrics'), detailEl = $('ledger-detail');
    if (!metricsEl) return;
    if (!data) {
      metricsEl.innerHTML = `<div class="ledger-cell"><div class="ledger-val">0<span class="ledger-unit">步</span></div><div class="ledger-sub">暂未读取到记录</div></div>`;
      return;
    }
    const tok = data.tokens || { total: 0, input: 0, cacheRead: 0, output: 0, cacheHitRate: 0 };
    const scopeLabel = data.range === '7d' ? '近 7 日节奏' : data.range === 'session' ? '本会话进程' : '今日 24 小时节奏';
    const subCol1 = data.range === 'session'
      ? `${data.toolCalls} 工具 · ${data.userTurns} 轮`
      : `${data.toolCalls} 工具 · ${data.conversations} 会话`;
    const subCol2 = `新入 ${fmtTok(tok.input)} · 出 ${fmtTok(tok.output)}`;
    const subCol3 = tok.cacheRead > 0 ? `省读 ${fmtTok(tok.cacheRead)}` : (data.models?.[0]?.name || '无缓存记录');

    metricsEl.innerHTML = `
      <div class="ledger-cell" title="模型推理步数与工具调用次数">
        <div class="ledger-val">${data.steps.toLocaleString()}<span class="ledger-unit">步</span></div>
        <div class="ledger-sub">${escapeHtml(subCol1)}</div>
      </div>
      <div class="ledger-cell" title="总 Token = 新输入 + 缓存读取 + 生成输出">
        <div class="ledger-val">${fmtTok(tok.total)}<span class="ledger-unit">tok</span></div>
        <div class="ledger-sub">${escapeHtml(subCol2)}</div>
      </div>
      <div class="ledger-cell" title="上下文缓存命中率，命中越高越省额度">
        <div class="ledger-val${tok.cacheHitRate >= 80 ? ' is-accent' : ''}">${tok.cacheHitRate}%<span class="ledger-unit">缓存</span></div>
        <div class="ledger-sub">${escapeHtml(subCol3)}</div>
      </div>`;

    if (detailEl) {
      const denom = Math.max(1, tok.total);
      const pIn = Math.max(tok.input > 0 ? 2 : 0, (tok.input / denom) * 100);
      const pOut = Math.max(tok.output > 0 ? 2 : 0, (tok.output / denom) * 100);
      const pCache = Math.max(0, 100 - pIn - pOut);
      const modelsHtml = (data.models || []).length
        ? `<div class="ledger-models">${data.models.slice(0, 3).map(m =>
            `<div class="ledger-model-row"><strong>${escapeHtml(m.name)}</strong><span>${m.steps} 步 · ${m.tools} 工具 · ${fmtTok(m.tokens)} tok</span></div>`
          ).join('')}</div>`
        : `<div class="muted-mini">当前时段暂无模型调用记录</div>`;

      detailEl.innerHTML = `
        <div class="spark-wrap">
          <div class="spark-head"><span>${scopeLabel}</span><span>峰值 ${Math.max(0, ...(data.buckets || []).map(b => b.steps || 0))} 步</span></div>
          ${buildSparklineSvg(data)}
        </div>
        <div class="token-split-bar" aria-hidden="true">
          <div class="ts-in" style="width:${pIn.toFixed(1)}%"></div>
          <div class="ts-cache" style="width:${pCache.toFixed(1)}%"></div>
          <div class="ts-out" style="width:${pOut.toFixed(1)}%"></div>
        </div>
        <div class="token-split-legend">
          <span><i class="ts-dot ts-in"></i>新输入 ${fmtTok(tok.input)}</span>
          <span><i class="ts-dot ts-cache"></i>缓存 ${fmtTok(tok.cacheRead)}</span>
          <span><i class="ts-dot ts-out"></i>输出 ${fmtTok(tok.output)}</span>
        </div>
        ${modelsHtml}`;
    }
  }

  async function loadActivity() {
    try {
      const convId = window.sidecar?.conversationId || '';
      const qs = `?range=${encodeURIComponent(activityRange)}${convId ? '&conversationId=' + encodeURIComponent(convId) : ''}`;
      const data = await api('/api/activity' + qs);
      renderActivity(data);
    } catch {}
  }

  $('ledger-range-tabs')?.querySelectorAll('[data-act-range]').forEach(btn => {
    btn.onclick = () => {
      activityRange = btn.dataset.actRange;
      $('ledger-range-tabs').querySelectorAll('[data-act-range]').forEach(b => b.classList.toggle('active', b === btn));
      FX.sound('select');
      loadActivity();
    };
  });

  if ($('btn-ledger-detail')) {
    $('btn-ledger-detail').onclick = () => {
      const box = $('ledger-detail');
      if (!box) return;
      box.hidden = !box.hidden;
      $('btn-ledger-detail').setAttribute('aria-expanded', String(!box.hidden));
      $('btn-ledger-detail').textContent = box.hidden ? '展开明细' : '收起明细';
      FX.sound('select');
    };
  }

  /* ---------- Event Bus Sync ---------- */
  bus.addEventListener('state-ready', e => {
    const st = e.detail || {};
    galleryList = st.gallery || [];
    if (st.mascot) syncMascotUI(st.mascot, st.themes);
    if (st.chatConfig) renderApiConfig(st.chatConfig);
    renderStoryCard(findActiveWallpaperIndex(st));
  });
  bus.addEventListener('busy', e => { if (isClinging) releaseCling(true); setMascotAnim('coding'); spinBusy(e.detail?.label || '处理中'); });
  bus.addEventListener('toast', e => {
    const { kind, msg } = e.detail || {};
    if (kind === 'success') {
      clearSpin();
      setMascotAnim('wave', 1375);
      addDust(3);
      say('完成了。', 2000);
    } else if (kind === 'error') {
      clearSpin();
      setMascotAnim(restingAnim());
      say(cleanQuote(msg).slice(0, 26), 2600);
    } else if (currentAnim === 'peek' || currentAnim === 'coding') {
      clearSpin();
      setMascotAnim(restingAnim());
    }
  });
  bus.addEventListener('wallpaper-select', e => {
    const wp = e.detail;
    if (!wp) return;
    const idx = galleryList.findIndex(x => x.id === wp.id);
    if (idx >= 0) renderStoryCard(idx);
    setMascotAnim('wave', 1375);
    say(`「${wp.title}」`, 1800);
  });
  bus.addEventListener('theme-colors', () => requestAnimationFrame(() => { readColors(); renderPaintPalette(); renderPixelBoard(); renderElementsStrip(); }));

  /* ---------- Sound & Confetti Toggles (preserve inline SVG icons!) ---------- */
  function renderFxChips() {
    const p = FX.prefs;
    const soundBtn = $('chip-sound');
    if (soundBtn) {
      soundBtn.classList.toggle('active', p.sound);
      const t = soundBtn.querySelector('.toggle-text');
      if (t) t.textContent = p.sound ? '音效开' : '静音';
    }
    const partBtn = $('chip-particles');
    if (partBtn) {
      partBtn.classList.toggle('active', p.particles);
      const t = partBtn.querySelector('.toggle-text');
      if (t) t.textContent = p.particles ? '纸屑开' : '纸屑关';
    }
  }
  if ($('chip-sound')) {
    $('chip-sound').onclick = () => { FX.setPref('sound', !FX.prefs.sound); renderFxChips(); FX.sound('select'); };
  }
  if ($('chip-particles')) {
    $('chip-particles').onclick = () => { FX.setPref('particles', !FX.prefs.particles); renderFxChips(); FX.burstAt($('chip-particles'), { count: 10 }); };
  }

  async function boot() {
    readColors();
    renderFxChips();
    renderClingToggle();
    renderFocusButton();
    renderElementsStrip();
    try {
      const p = await api('/api/prefs');
      stardust = Number(p.stardust) || 0;
      if (p.foxCostume) applyCostume(p.foxCostume, false);
    } catch {}
    renderDust();
    renderSquad();
    loadElements();
    loadUsage(false);
    loadActivity();
    setInterval(() => loadUsage(false), 5 * 60 * 1000);
    setInterval(() => { if (!document.hidden) loadActivity(); }, 30 * 1000);
    pollAgentStatus();
    setInterval(pollAgentStatus, 2600);
  }
  boot();
})();
