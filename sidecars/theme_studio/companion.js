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
   *  AUTHENTIC BUSY CLAWD PIXEL ENGINE CONTROLLER
   *  Bundled from samyin999/busy-clawd (MIT License)
   *  Real pixel monitors (code/command/read/web/reply), Mini Clawds with
   *  laptops, flying paper airplanes, Nightcap & Cocoa, 13 Whole-Team Crews!
   * ===================================================================== */
  const BC = window.BusyClawd || null;
  const astroStage = $('astro-stage');
  const clawdCanvas = $('clawd-canvas');
  const clawdCtx = clawdCanvas ? clawdCanvas.getContext('2d') : null;
  const followerCanvas = $('clawd-follower-canvas');
  const followerCtx = followerCanvas ? followerCanvas.getContext('2d') : null;
  const mascotTrigger = $('ink-mascot-trigger');
  const follower = $('mascot-follower');
  const followerInner = $('mascot-follower-inner');
  const dropBtn = $('btn-fox-drop');
  const codeDemoBtn = $('btn-fox-code');
  const bubble = $('astro-bubble');

  const DEFAULT_QUOTES = [
    '停下来歇口气，看看今天这张壁纸的故事吧。',
    '写累了就抬头活动一下，额度我帮你看着。',
    '这套工坊是初九（Lee-Chujiu）亲手打造的，免费开源自用、禁止商用喔。',
    '点我和迷你分身都能打招呼，点「装扮」给全队换衣服！',
    '点顶部的「初九」朱砂小印，可以翻开作者藏书票和 GitHub 主页。',
    '今天也慢慢写出干净漂亮的代码。'
  ];
  const CLING_QUOTES = ['黏住你的鼠标啦！', '抓稳了，带我到处逛逛。', '慢点慢点，帽子要吹飞啦！'];
  const CODING_QUOTES = ['正在帮你敲代码…', '终端跑命令中…', '逐行核对上下文…', '屏幕代码刷起来了…'];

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

  const LEGACY_CREW_MAP = {
    wizard: 'wizards',
    pirate: 'pirates',
    detective: 'gentlemen',
    chef: 'kitchen',
    astronaut: 'space'
  };
  const CREW_OPTIONS = [
    { key: 'none', label: '原版' },
    { key: 'pirates', label: '海盗' },
    { key: 'wizards', label: '巫师' },
    { key: 'space', label: '宇航' },
    { key: 'kitchen', label: '主厨' },
    { key: 'gentlemen', label: '绅士' },
    { key: 'court', label: '皇室' },
    { key: 'builders', label: '工地' },
    { key: 'sheriff', label: '西部' },
    { key: 'hospital', label: '医生' },
    { key: 'bees', label: '蜜蜂' },
    { key: 'farm', label: '农场' },
    { key: 'sleepover', label: '睡衣' }
  ];

  const CLAWD_ROOM = 2;
  const CLAWD_SCALE = 2;
  let currentCostume = 'none';
  let animTimer = 0;
  let currentAnim = 'idle';
  let agentRunning = false;
  let agentWorkPhase = 'code';
  let focusRunning = false;
  let quotaDepleted = false;
  let manualCocoa = false;
  let demoSquadCount = 0;
  let liveSubagentCount = 0;
  let hideLiveSquad = false;
  let lastSeenPlaneAt = 0;
  let lastSeenStopAt = 0;
  let clawdMailSeq = 0;
  let clawdBorn = 0;
  let clawdHelpers = [];
  let clawdMail = [];
  let clawdComputer = 0;
  let clawdDemoActIdx = 0;
  const DEMO_ACTS = [
    { act: 'code', label: '敲代码' },
    { act: 'command', label: '跑终端命令' },
    { act: 'read', label: '翻看文件' },
    { act: 'web', label: '查网页资料' }
  ];

  function resolveClawdEveryone(key) {
    if (!BC) return null;
    const mapped = LEGACY_CREW_MAP[key] || key;
    const c = mapped && mapped !== 'none' ? BC.CREWS[mapped] : null;
    return c ? BC.everyoneFrom({ him: c.him, minis: c.minis }) : BC.everyoneFrom(undefined);
  }

  let clawdDoing = {
    act: 'idle',
    task: 'code',
    computer: 0,
    helpers: [],
    born: 0,
    mail: [],
    spent: undefined
  };
  let clawdLive = BC
    ? BC.begin({ ...clawdDoing }, resolveClawdEveryone('none'), 0, CLAWD_ROOM, {}, Date.now(), {})
    : null;
  const squadFarewell = window.SquadFarewell ? window.SquadFarewell.createSquadFarewell() : null;

  function mapStateToClawdAct(st) {
    if (st === 'coding' || st === 'code') return 'code';
    if (st === 'command') return 'command';
    if (st === 'peek' || st === 'read') return 'read';
    if (st === 'web') return 'web';
    if (st === 'reply') return 'reply';
    if (st === 'wave' || st === 'done') return 'done';
    if (st === 'cocoa' || st === 'spent') return 'spent';
    return 'idle';
  }

  function syncClawdDoing(extra = {}) {
    if (!BC || !clawdLive) return;
    const act = mapStateToClawdAct(currentAnim);
    const nextDoing = {
      ...clawdDoing,
      act,
      task: ['code', 'command', 'read', 'web', 'reply'].includes(act) ? act : clawdDoing.task,
      computer: clawdComputer,
      helpers: [...clawdHelpers],
      born: clawdBorn,
      mail: [...clawdMail],
      spent: act === 'spent'
        ? { how: 'nightcap', isAtDesk: false, from: Date.now() - 60000, until: Date.now() + 3600000 }
        : undefined,
      ...extra
    };
    clawdDoing = nextDoing;
    clawdLive.now = Date.now();
    BC.hear(clawdLive, { ...clawdDoing });
  }

  function drawEngineParts(isStill = false) {
    if (!BC || !clawdLive) return [];
    BC.paint.isCoarse = false;
    BC.paint.isCoarsest = false;
    BC.greet(clawdLive, isStill);
    const helpers = isStill
      ? clawdLive.helpers.map(h => ({ ...h, age: 60, isBlinking: false }))
      : BC.typing(clawdLive);
    const parts = BC.frame(
      clawdLive.scene,
      isStill ? BC.stillTimeOf(clawdLive) : BC.timeOf(clawdLive),
      clawdLive.computer,
      clawdLive.shown,
      { helpers, room: CLAWD_ROOM, most: clawdLive.most, swarm: clawdLive.swarm, tiny: clawdLive.tiny },
      BC.dropOf(clawdLive),
      isStill ? undefined : BC.idleOf(clawdLive),
      !isStill && clawdLive.lids.shut > 0,
      isStill ? BC.stillOf(clawdLive) : BC.betweenOf(clawdLive)
    );
    return BC.fitting(parts);
  }

  function drawClawdParts(isStill = false) {
    const base = drawEngineParts(isStill);
    if (!isStill && squadFarewell && squadFarewell.isActive(clawdLive?.now || Date.now())) {
      return squadFarewell.compose(base, clawdLive?.now || Date.now());
    }
    return base;
  }

  function renderClawdCanvas(isStill = false) {
    if (!BC || !clawdLive || !clawdCtx || !clawdCanvas) return;
    const fullW = (BC.WIDTH + CLAWD_ROOM * BC.HELPER_WIDTH) * CLAWD_SCALE;
    const fullH = BC.HEIGHT * CLAWD_SCALE;
    if (clawdCanvas.width !== fullW || clawdCanvas.height !== fullH) {
      clawdCanvas.width = fullW;
      clawdCanvas.height = fullH;
    }
    const parts = drawClawdParts(isStill);
    clawdCtx.clearRect(0, 0, fullW, fullH);
    for (let i = 0; i < parts.length; i++) {
      const [x, y, w, h, col] = parts[i];
      clawdCtx.fillStyle = col;
      clawdCtx.fillRect(
        Math.round(x * CLAWD_SCALE),
        Math.round(y * CLAWD_SCALE),
        Math.max(1, Math.round(w * CLAWD_SCALE)),
        Math.max(1, Math.round(h * CLAWD_SCALE))
      );
    }
    // Mirror main Clawd onto cursor follower when clinging!
    if (isClinging && followerCtx && followerCanvas) {
      const mainX = CLAWD_ROOM * BC.HELPER_WIDTH;
      followerCtx.clearRect(0, 0, followerCanvas.width, followerCanvas.height);
      for (let i = 0; i < parts.length; i++) {
        const [x, y, w, h, col] = parts[i];
        if (x < mainX - 6) continue;
        followerCtx.fillStyle = col;
        followerCtx.fillRect(
          Math.round((x - mainX + 4) * 1.8),
          Math.round(y * 1.8),
          Math.max(1, Math.round(w * 1.8)),
          Math.max(1, Math.round(h * 1.8))
        );
      }
    }
  }

  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  let clawdFrameTick = 0;
  let clawdLoopStarted = false;
  function startClawdLoop() {
    if (clawdLoopStarted || !BC || !clawdLive) return;
    clawdLoopStarted = true;
    renderClawdCanvas(Boolean(reducedMotion?.matches));
    setInterval(() => {
      if (document.hidden) return;
      const isStill = Boolean(reducedMotion?.matches);
      clawdLive.now = Date.now();
      clawdFrameTick = (clawdFrameTick + 1) % BC.FRAMES_PER_TICK;
      if (clawdFrameTick === 0) BC.tick(clawdLive, !isStill, CLAWD_ROOM);
      BC.deliver(clawdLive, CLAWD_ROOM, isStill);
      BC.move(clawdLive, CLAWD_ROOM, isStill);
      BC.step(clawdLive, isStill);
      renderClawdCanvas(isStill);
    }, BC.FRAME_MS);
  }

  function restingAnim() {
    if (agentRunning) return agentWorkPhase;
    if (focusRunning) return 'code';
    if (manualCocoa || quotaDepleted) return 'cocoa';
    return 'idle';
  }

  function pokeClawdPixel(px, py = 30) {
    if (!BC || !clawdLive) return;
    const tx = Number.isFinite(px) ? px : (CLAWD_ROOM * BC.HELPER_WIDTH + 28);
    const ev = {
      x: Math.floor(tx / BC.PER_COLUMN),
      y: Math.floor(py / BC.PER_ROW),
      fine: { x: tx / BC.PER_COLUMN, y: py / BC.PER_ROW }
    };
    BC.press(clawdLive, CLAWD_ROOM, ev, () => drawClawdParts(false), () => {});
  }

  function setMascotAnim(state, durationMs = 0) {
    clearTimeout(animTimer);
    currentAnim = state;
    if (astroStage) astroStage.dataset.foxState = state;
    if (state === 'pet' || state === 'tickle') {
      pokeClawdPixel();
    } else if (state === 'wave') {
      pokeClawdPixel();
      syncClawdDoing();
    } else {
      syncClawdDoing();
    }
    if (durationMs > 0) {
      animTimer = setTimeout(() => {
        if (currentAnim === state) {
          currentAnim = restingAnim();
          if (astroStage) astroStage.dataset.foxState = currentAnim;
          syncClawdDoing();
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
    say('Clawd 开心得眯起了眼。', 2200);
  }

  function triggerTickle(e, customMsg) {
    if (isClinging) releaseCling(true);
    setMascotAnim('tickle', 1500);
    FX.sound('coin');
    if (e && typeof e.clientX === 'number') {
      FX.burst(e.clientX, e.clientY, { count: 12, power: 0.8 });
    }
    addDust(1);
    say(customMsg || '哈哈哈别戳啦！', 2200);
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

    // Single click directly pokes Clawd or whichever Mini Clawd you clicked!
    mascotTrigger.addEventListener('click', e => {
      if (ignoreNextClick) { ignoreNextClick = false; return; }
      if (isClinging) {
        releaseCling(false);
        return;
      }
      if (clawdCanvas && BC) {
        const cr = clawdCanvas.getBoundingClientRect();
        const px = ((e.clientX - cr.left) / Math.max(1, cr.width)) * (BC.WIDTH + CLAWD_ROOM * BC.HELPER_WIDTH);
        const py = ((e.clientY - cr.top) / Math.max(1, cr.height)) * BC.HEIGHT;
        pokeClawdPixel(px, py);
        FX.sound('hop');
        FX.burst(e.clientX, e.clientY, { count: 8, power: 0.65 });
        FX.floatText(e.clientX, e.clientY - 12, '+1');
        addDust(1);
        const pool = (mascotCfg.quotes && mascotCfg.quotes.length) ? mascotCfg.quotes : DEFAULT_QUOTES;
        say(cleanQuote(pick(pool)), 2400);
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
      const item = DEMO_ACTS[clawdDemoActIdx % DEMO_ACTS.length];
      clawdDemoActIdx += 1;
      clawdComputer = (clawdComputer + 1) % 5;
      manualCocoa = false;
      setMascotAnim(item.act, 5600);
      FX.sound('select');
      say(`Clawd 正在演示「${item.label}」…`, 4800);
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
   *  BUSY CLAWD SQUAD, PAPER AIRPLANE & 13-CREW WARDROBE CONTROLLER
   * ===================================================================== */
  function renderWardrobeDrawer() {
    const grid = $('clawd-crew-grid');
    if (!grid) return;
    grid.innerHTML = CREW_OPTIONS.map(c =>
      `<button type="button" class="crew-chip${c.key === currentCostume ? ' active' : ''}" data-crew="${escapeHtml(c.key)}">${escapeHtml(c.label)}</button>`
    ).join('');
    grid.querySelectorAll('.crew-chip').forEach(btn => {
      btn.onclick = () => {
        const k = btn.dataset.crew;
        applyCostume(k, true);
        FX.sound('select');
        if (manualCocoa) {
          manualCocoa = false;
          setMascotAnim(restingAnim());
        } else {
          pokeClawdPixel();
        }
        const opt = CREW_OPTIONS.find(x => x.key === k);
        say(k === 'none' ? '整支小队换回经典原版 Clawd 啦。' : `整支小队换上「${opt?.label || k}」主题装扮！`, 2200);
      };
    });
  }

  function renderSquad(dismissGraceful = false) {
    const visibleLive = hideLiveSquad ? 0 : liveSubagentCount;
    const count = Math.min(CLAWD_ROOM, Math.max(visibleLive, demoSquadCount));
    if (count > 0 && squadFarewell) squadFarewell.cancel();
    if (dismissGraceful && count === 0) {
      if (squadFarewell && clawdLive && clawdLive.helpers.length > 0 && !reducedMotion?.matches) {
        clawdLive.now = Date.now();
        squadFarewell.start(drawEngineParts(false), clawdLive.now);
      }
      clawdHelpers = [];
      clawdMail = [];
      syncClawdDoing();
      if (clawdLive) { clawdLive.helpers = []; clawdLive.mail = []; }
      return;
    }
    if (count > clawdHelpers.length) {
      const next = [...clawdHelpers];
      while (next.length < count) { clawdBorn += 1; next.push(clawdBorn); }
      clawdHelpers = next;
    } else if (count < clawdHelpers.length) {
      clawdHelpers = clawdHelpers.slice(0, count);
    }
    syncClawdDoing();
  }

  function launchPaperPlane() {
    clawdMailSeq += 1;
    const target = clawdHelpers.length > 0 ? clawdHelpers[clawdMailSeq % clawdHelpers.length] : undefined;
    clawdMail = [...clawdMail.slice(-4), { id: clawdMailSeq, way: 'out', ...(target !== undefined ? { to: target } : {}) }];
    syncClawdDoing();
    FX.sound('whoosh');
  }

  function applyCostume(key, persist = false) {
    const mapped = LEGACY_CREW_MAP[key] || key;
    const found = CREW_OPTIONS.find(c => c.key === mapped) || CREW_OPTIONS[0];
    currentCostume = found.key;
    if (astroStage) astroStage.dataset.costume = currentCostume;
    if (BC && clawdLive) {
      clawdLive.wants = resolveClawdEveryone(currentCostume);
    }
    const btn = $('btn-fox-costume'), txt = $('fox-costume-text');
    if (btn) btn.classList.toggle('active', currentCostume !== 'none');
    if (txt) txt.textContent = currentCostume === 'none' ? '装扮' : found.label;
    renderWardrobeDrawer();
    if (persist) {
      api('/api/prefs', { foxCostume: currentCostume }).catch(() => {});
    }
  }

  if ($('btn-launch-float')) {
    $('btn-launch-float').onclick = async () => {
      try {
        await api('/api/float/launch', {});
        FX.sound('hop');
        pokeClawdPixel();
        say('Clawd 跳到你桌面上啦！拖动摆位置，左键点他开迷你工坊。', 3200);
        toast('已唤出桌面透明悬浮 Clawd（可拖动，左键开迷你工坊，右键可退出）');
      } catch (err) {
        toast(err.message || '启动桌面悬浮窗失败', true);
      }
    };
  }

  if ($('btn-wardrobe-close')) {
    $('btn-wardrobe-close').onclick = () => {
      if ($('clawd-wardrobe-drawer')) $('clawd-wardrobe-drawer').hidden = true;
    };
  }

  if ($('btn-fox-costume')) {
    $('btn-fox-costume').onclick = () => {
      const drawer = $('clawd-wardrobe-drawer');
      if (drawer) {
        drawer.hidden = !drawer.hidden;
        if (!drawer.hidden) renderWardrobeDrawer();
        FX.sound('select');
      } else {
        const idx = CREW_OPTIONS.findIndex(c => c.key === currentCostume);
        const next = CREW_OPTIONS[(idx + 1) % CREW_OPTIONS.length];
        applyCostume(next.key, true);
      }
    };
    $('btn-fox-costume').oncontextmenu = e => {
      e.preventDefault();
      const idx = CREW_OPTIONS.findIndex(c => c.key === currentCostume);
      const next = CREW_OPTIONS[(idx + 1) % CREW_OPTIONS.length];
      applyCostume(next.key, true);
      FX.sound('select');
      say(next.key === 'none' ? '换回原版 Clawd 啦。' : `整支小队切到「${next.label}」装扮！`, 2000);
    };
  }

  if ($('btn-fox-squad')) {
    $('btn-fox-squad').onclick = () => {
      const anyVisible = demoSquadCount > 0 || (!hideLiveSquad && liveSubagentCount > 0);
      if (anyVisible) {
        demoSquadCount = 0;
        hideLiveSquad = true;
        renderSquad(true);
        if (!agentRunning && !focusRunning && !manualCocoa) {
          setMascotAnim('wave', 1700);
        } else {
          setMascotAnim(restingAnim());
        }
        FX.sound('pop');
        $('btn-fox-squad').textContent = '小队';
        say('小分身叠罗汉跳回大 Clawd 身后收队啦！', 2200);
      } else {
        manualCocoa = false;
        hideLiveSquad = false;
        demoSquadCount = 2;
        renderSquad(false);
        setMascotAnim('code', 6800);
        setTimeout(() => launchPaperPlane(), 500);
        $('btn-fox-squad').textContent = '收队';
        say('摇来 2 只迷你 Clawd 敲代码，扔架纸飞机传个信！', 2800);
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
        say('额度歇歇脚：戴上睡帽喝杯热可可吧。', 2600);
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

      // Sync live subagent Mini Clawd squad & flying paper plane from official hook
      const nextSubs = Number(st.subagentCount) || 0;
      if (nextSubs === 0 && hideLiveSquad) hideLiveSquad = false;
      if (nextSubs !== liveSubagentCount) {
        const grew = nextSubs > liveSubagentCount;
        liveSubagentCount = nextSubs;
        renderSquad();
        if (grew && !hideLiveSquad) say(`摇来 ${nextSubs} 只迷你 Clawd 帮忙啦！`, 2400);
      }
      if ($('btn-fox-squad')) {
        const anyShown = demoSquadCount > 0 || (!hideLiveSquad && liveSubagentCount > 0);
        $('btn-fox-squad').textContent = anyShown ? '收队' : '小队';
      }
      if (st.lastPaperPlaneAt && st.lastPaperPlaneAt > lastSeenPlaneAt) {
        const isFirstBoot = lastSeenPlaneAt === 0;
        lastSeenPlaneAt = st.lastPaperPlaneAt;
        if (!isFirstBoot && (Date.now() - st.lastPaperPlaneAt) < 15000) {
          launchPaperPlane();
        }
      }
      const VALID_ACTS = new Set(['code', 'command', 'read', 'web', 'reply', 'coding', 'peek']);
      const hookPhase = VALID_ACTS.has(st.workPhase) ? st.workPhase : '';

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
        // Only celebrate real task completion (authoritative ConversationService or explicit Stop hook!)
        const isExplicitStop = Boolean(st.lastExplicitStopAt && st.lastExplicitStopAt > lastSeenStopAt);
        if (st.lastExplicitStopAt) lastSeenStopAt = st.lastExplicitStopAt;
        agentWorkPhase = 'coding';
        clearSpin();
        if (st.authoritative || isExplicitStop) {
          setMascotAnim('wave', 1375);
          FX.sound('success');
          say('这段活干完啦，来看看结果！', 2800);
        } else {
          setMascotAnim(restingAnim());
        }
        loadActivity();
      } else if (st.lastExplicitStopAt && st.lastExplicitStopAt > lastSeenStopAt) {
        lastSeenStopAt = st.lastExplicitStopAt;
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

  /* ---------- Author Vermilion Chop & Bookplate Card (Lee-Chujiu · 初九) ---------- */
  const AUTHOR_REPO_URL = 'https://github.com/Lee-Chujiu/antigravity-theme-studio';
  function toggleAuthorBookplate(force) {
    const card = $('author-bookplate');
    if (!card) return;
    const open = typeof force === 'boolean' ? force : card.hidden;
    card.hidden = !open;
    if (open) {
      FX.sound('pop');
      say('这是作者 Lee-Chujiu（初九）的藏书票，感谢喜欢这套工坊！', 2600);
    }
  }
  if ($('btn-author-seal')) $('btn-author-seal').onclick = () => toggleAuthorBookplate();
  if ($('btn-author-colophon')) $('btn-author-colophon').onclick = () => toggleAuthorBookplate(true);
  if ($('btn-author-close')) $('btn-author-close').onclick = () => toggleAuthorBookplate(false);
  if ($('btn-author-github')) $('btn-author-github').onclick = () => openExternalUrl(AUTHOR_REPO_URL);
  if ($('btn-author-copy')) {
    $('btn-author-copy').onclick = async () => {
      const ok = await copyText(AUTHOR_REPO_URL);
      toast(ok ? '已复制仓库链接：github.com/Lee-Chujiu/antigravity-theme-studio' : '复制失败', !ok);
    };
  }

  /* =====================================================================
   *  FESTIVAL GREETING NOTE, THEME SWITCHER & CUSTOM BLESSING WRITER
   * ===================================================================== */
  let festState = { today: null, festivals: [], autoFestivalTheme: true };
  let viewingFestId = '';
  let festBlessingIdx = 0;

  function activeViewingFestival() {
    if (viewingFestId) {
      const hit = (festState.festivals || []).find(f => f.id === viewingFestId);
      if (hit) return hit;
    }
    return festState.today || (festState.festivals || [])[0] || null;
  }

  function renderFestivalUI() {
    const card = $('festival-card');
    if (!card) return;
    const f = activeViewingFestival();
    if (!f) { card.hidden = true; return; }

    // Show automatically on a real festival day, or whenever user clicked 「节令笺」
    if (festState.today && !card.dataset.userClosed) card.hidden = false;
    const lines = Array.isArray(f.blessings) && f.blessings.length ? f.blessings : [`${f.name}快乐！`];
    const line = lines[festBlessingIdx % lines.length];
    if ($('fest-seal')) $('fest-seal').textContent = f.shortSeal || f.name.slice(0, 2);
    if ($('fest-name')) $('fest-name').textContent = festState.today && f.id === festState.today.id ? `${f.name} · 今日` : f.name;
    if ($('fest-date')) $('fest-date').textContent = f.dateLabel || '';
    if ($('fest-blessing')) $('fest-blessing').textContent = line;
    if ($('fest-write-label')) $('fest-write-label').textContent = `给「${f.name}」加一句专属祝福`;

    const chips = $('festival-chips');
    if (chips) {
      chips.innerHTML = (festState.festivals || []).map(item => {
        const isToday = festState.today && item.id === festState.today.id;
        return `<button type="button" class="fest-chip${item.id === f.id ? ' active' : ''}" data-fid="${escapeHtml(item.id)}">${escapeHtml(item.name)}${isToday ? '·今' : ''}</button>`;
      }).join('');
      chips.querySelectorAll('[data-fid]').forEach(btn => {
        btn.onclick = () => {
          viewingFestId = btn.dataset.fid;
          festBlessingIdx = 0;
          FX.sound('select');
          renderFestivalUI();
        };
      });
    }
  }

  async function loadFestivalState() {
    try {
      const data = await api('/api/festival');
      if (data?.ok) {
        festState = data;
        if (data.today) {
          viewingFestId = data.today.id;
          // Mix today's warm blessings into Clawd's speech quotes!
          if (Array.isArray(data.today.blessings) && data.today.blessings.length) {
            mascotCfg.quotes = [...data.today.blessings, ...(mascotCfg.quotes || DEFAULT_QUOTES)].slice(0, 14);
            setTimeout(() => say(data.today.blessings[0], 4200), 900);
          }
        }
        renderFestivalUI();
      }
    } catch {}
  }

  if ($('btn-fest-open')) {
    $('btn-fest-open').onclick = () => {
      const card = $('festival-card');
      if (!card) return;
      if (card.hidden) {
        delete card.dataset.userClosed;
        card.hidden = false;
        if ($('festival-drawer')) $('festival-drawer').hidden = false;
        renderFestivalUI();
      } else {
        card.dataset.userClosed = '1';
        card.hidden = true;
      }
      FX.sound('select');
    };
  }
  if ($('btn-fest-next')) {
    $('btn-fest-next').onclick = () => {
      festBlessingIdx += 1;
      renderFestivalUI();
      const f = activeViewingFestival();
      const lines = f?.blessings || [];
      if (lines.length) say(lines[festBlessingIdx % lines.length], 3400);
      FX.sound('pop');
    };
  }
  if ($('btn-fest-drawer')) {
    $('btn-fest-drawer').onclick = () => {
      const dr = $('festival-drawer');
      if (dr) dr.hidden = !dr.hidden;
      FX.sound('select');
    };
  }
  if ($('btn-fest-write')) {
    $('btn-fest-write').onclick = () => {
      if ($('festival-drawer')) $('festival-drawer').hidden = false;
      const wr = $('festival-writer');
      if (wr) {
        wr.hidden = !wr.hidden;
        if (!wr.hidden) $('fest-blessing-input')?.focus();
      }
    };
  }
  if ($('btn-fest-add-anniv-toggle')) {
    $('btn-fest-add-anniv-toggle').onclick = () => {
      const box = $('fest-anniv-box');
      if (box) box.hidden = !box.hidden;
    };
  }

  async function applyCurrentFestival(preferOnline = false, btn = null) {
    const f = activeViewingFestival();
    if (!f) return;
    if (btn) btn.disabled = true;
    window.StudioEmit('busy', { label: preferOnline ? `拉取${f.name} 4K 壁纸` : `换上${f.name}主题` });
    try {
      const res = await api('/api/festival/apply', { id: f.id, preferOnline });
      if (res?.state) window.StudioEmit('state-updated', res.state);
      FX.sound('level');
      setMascotAnim('wave', 1375);
      addDust(3);
      say(res.blessing || `${f.name}快乐！`, 3600);
      toast(`已换上「${f.name}」节日主题配色、4K 壁纸与主窗口祝福落款`);
    } catch (err) {
      toast(err.message || '切换节日主题失败', true);
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  if ($('btn-fest-apply')) $('btn-fest-apply').onclick = e => applyCurrentFestival(false, e.currentTarget);
  if ($('btn-fest-online')) $('btn-fest-online').onclick = e => applyCurrentFestival(true, e.currentTarget);

  if ($('btn-fest-save-blessing')) {
    $('btn-fest-save-blessing').onclick = async () => {
      const f = activeViewingFestival();
      const input = $('fest-blessing-input');
      const text = input?.value.trim();
      if (!f || !text) { FX.shake(input); return; }
      try {
        const res = await api('/api/festival/blessing', { festivalId: f.id, text, action: 'add' });
        festState = res;
        festBlessingIdx = 0;
        input.value = '';
        renderFestivalUI();
        say(text, 3400);
        toast(`已为「${f.name}」添加你的专属祝福语`);
      } catch (err) { toast(err.message, true); }
    };
  }
  if ($('btn-anniv-save')) {
    $('btn-anniv-save').onclick = async () => {
      const name = $('anniv-name')?.value.trim();
      const mmdd = $('anniv-date')?.value.trim();
      const blessing = $('anniv-blessing')?.value.trim();
      try {
        const res = await api('/api/festival/blessing', { action: 'add-custom', name, mmdd, blessing });
        festState = res;
        viewingFestId = res.festivals?.[0]?.id || viewingFestId;
        festBlessingIdx = 0;
        if ($('anniv-name')) $('anniv-name').value = '';
        if ($('anniv-date')) $('anniv-date').value = '';
        if ($('anniv-blessing')) $('anniv-blessing').value = '';
        if ($('fest-anniv-box')) $('fest-anniv-box').hidden = true;
        renderFestivalUI();
        toast(`已添加专属纪念日「${name}（${mmdd}）」`);
      } catch (err) { toast(err.message, true); }
    };
  }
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
  let tokenUnit = 'km'; // 'km' (K/M/B) | 'yi' (万/亿)

  function renderTokenUnitBtn() {
    const btn = $('btn-tok-unit');
    if (!btn) return;
    btn.textContent = tokenUnit === 'yi' ? '单位:亿' : '单位:K/M';
  }

  function fmtTok(n) {
    const v = Number(n) || 0;
    if (tokenUnit === 'yi') {
      if (v >= 1e7) return (v >= 1e9 ? (v / 1e8).toFixed(1) : (v / 1e8).toFixed(2)) + '亿';
      if (v >= 1e4) return (v >= 1e6 ? Math.round(v / 1e4) : (v / 1e4).toFixed(1)) + '万';
      return String(Math.round(v));
    }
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

  if ($('btn-tok-unit')) {
    $('btn-tok-unit').onclick = () => {
      tokenUnit = tokenUnit === 'yi' ? 'km' : 'yi';
      renderTokenUnitBtn();
      if (activityData) renderActivity(activityData);
      FX.sound('select');
      api('/api/prefs', { tokenUnit }).catch(() => {});
      say(tokenUnit === 'yi' ? '已切到中文「亿 / 万」计量单位。' : '已切回「K / M」计量单位。', 1800);
    };
  }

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
    renderWardrobeDrawer();
    startClawdLoop();
    try {
      const p = await api('/api/prefs');
      stardust = Number(p.stardust) || 0;
      if (p.foxCostume) applyCostume(p.foxCostume, false);
      if (p.tokenUnit === 'yi' || p.tokenUnit === 'km') tokenUnit = p.tokenUnit;
    } catch {}
    renderTokenUnitBtn();
    renderDust();
    renderSquad();
    loadFestivalState();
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
