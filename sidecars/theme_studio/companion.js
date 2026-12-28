(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const bus = window.StudioBus;
  const FX = window.FX;

  const toast = (msg, isErr = false) => {
    if (window.StudioToast) window.StudioToast(msg, isErr);
    else window.StudioEmit('toast', { kind: isErr ? 'error' : String(msg).startsWith('✓') ? 'success' : 'info', msg });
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
   *  OPEN MASCOT STAGE — Stepped Stop-Motion Hand-Drawn Renderer (~7 FPS)
   *  Calm when idle ("该动态的时候就动态"), wakes up on hover / poke / work!
   * ===================================================================== */
  const ASTRO_SPRITE = [
    '....OOOO....', '...OWWWWO...', '..OWWWWWWO..', '.BOWVVVVWOB.',
    '.BOVHVVVVOB.', '.BOVEVVEVOB.', '.BOWVVVVWOB.', '..OWWWWWWO..',
    '...OOWWOO...', '..OWWWWWWO..', '.OWOWAAWOWO.', '.OWOWWWWOWO.',
    '..O.OWWO.O..', '...OWOOWO...', '...OO..OO...'
  ];

  const stage = $('astro-stage');
  const cvs = $('astro-canvas');
  const bubble = $('astro-bubble');
  const g = cvs.getContext('2d');
  let dpr = 1, W = 320, H = 152;

  let mascotCfg = {
    preset: 'doodle', name: '炭笔小灵', motionMode: 'action',
    showInMainWindow: true, position: 'bottom-left', scale: 1, paperGrain: 'soft',
    quotes: ['停下来看看今天这张壁纸的故事吧 ✦', '手绘掉帧的感觉是不是很温柔？'],
    pixelFrameA: [], pixelFrameB: [], customImageDataUrl: ''
  };
  let customImgObj = null;

  let accent = '#de7356', accent2 = '#e5b567', ink = '#efe9df', bgCol = '#1b1917';
  function readColors() {
    const cs = getComputedStyle(document.documentElement);
    accent = cs.getPropertyValue('--accent').trim() || accent;
    accent2 = cs.getPropertyValue('--accent2').trim() || accent2;
    ink = cs.getPropertyValue('--fg').trim() || ink;
    bgCol = cs.getPropertyValue('--bg').trim() || bgCol;
  }

  const actor = {
    x: 130, y: 0, vy: 0, targetX: 130, face: 1,
    mode: 'idle', modeUntil: 0, hovered: false,
    boilFrame: 0, blinking: false, blinkAt: performance.now() + 3400,
    sleeping: false, lastInteract: performance.now(), spin: 0
  };
  const specks = Array.from({ length: 18 }, () => ({ x: Math.random(), y: 0.14 + Math.random() * 0.7, r: Math.random() < 0.35 ? 2 : 1.2, cross: Math.random() < 0.35 }));
  const doodles = [];
  let stardust = 0;

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(220, stage.clientWidth);
    H = 152;
    cvs.width = Math.round(W * dpr);
    cvs.height = Math.round(H * dpr);
    cvs.style.width = W + 'px';
    cvs.style.height = H + 'px';
    actor.x = Math.min(Math.max(24, actor.x), W - 84);
    actor.targetX = Math.min(Math.max(24, actor.targetX), W - 84);
  }

  function loadCustomImg(dataUrl) {
    if (!dataUrl) { customImgObj = null; return; }
    const im = new Image();
    im.onload = () => { customImgObj = im; };
    im.src = dataUrl;
  }

  function drawDoodleSpirit(f, blinking) {
    // 2-frame hand-drawn warm charcoal spark spirit (Claude-editorial feel!)
    const jx = f ? 0.9 : 0, jy = f ? -0.8 : 0;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    // Body
    g.fillStyle = accent;
    g.strokeStyle = ink;
    g.lineWidth = 2.2;
    g.beginPath();
    g.moveTo(14 + jx, 42 + jy);
    g.bezierCurveTo(10, 24, 17, 12 + jy, 30, 12 - jy);
    g.bezierCurveTo(43, 12, 49 - jx, 24, 46, 41 + jy);
    g.bezierCurveTo(45, 51, 39, 55, 30, 55);
    g.bezierCurveTo(20, 55, 15, 50, 14 + jx, 42 + jy);
    g.closePath();
    g.fill();
    g.stroke();

    // Little sketch arms & legs (stepped wave when active!)
    const wave = actor.mode === 'happy' || actor.mode === 'wave' || actor.mode === 'busy';
    g.beginPath();
    g.moveTo(21, 54); g.lineTo(19 + (f && wave ? -2 : 0), 61);
    g.moveTo(38, 54); g.lineTo(40 + (f && wave ? 2 : 0), 61);
    g.moveTo(13, 35); g.lineTo(5, wave && f ? 24 : 30);
    g.moveTo(46, 35); g.lineTo(55, wave && !f ? 24 : 31);
    g.stroke();

    // Crown sketch sparks
    g.strokeStyle = accent2;
    g.lineWidth = 1.7;
    g.beginPath();
    g.moveTo(30, 3 + jy); g.lineTo(30, 8 + jy);
    g.moveTo(43 + jx, 7); g.lineTo(39, 11);
    g.moveTo(17 - jx, 7); g.lineTo(21, 11);
    g.stroke();

    // Eyes & smile
    g.fillStyle = bgCol;
    g.strokeStyle = bgCol;
    g.lineWidth = 2;
    if (blinking || actor.sleeping) {
      g.beginPath();
      g.moveTo(21, 31); g.lineTo(26, 31);
      g.moveTo(34, 31); g.lineTo(39, 31);
      g.stroke();
    } else if (actor.mode === 'sad') {
      g.beginPath();
      g.moveTo(21, 29); g.lineTo(26, 32);
      g.moveTo(39, 29); g.lineTo(34, 32);
      g.stroke();
    } else {
      g.beginPath();
      g.arc(24, 30, 2.5, 0, Math.PI * 2);
      g.arc(36, 30, 2.5, 0, Math.PI * 2);
      g.fill();
    }
    g.beginPath();
    if (actor.mode === 'sad') {
      g.moveTo(26, 40); g.quadraticCurveTo(30, 37, 34, 40);
    } else {
      g.moveTo(26, 37); g.quadraticCurveTo(30, 41, 34, 37);
    }
    g.stroke();
  }

  function drawHandCat(f, blinking) {
    const j = f ? 1 : 0;
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.fillStyle = ink; g.strokeStyle = accent; g.lineWidth = 2.1;
    // Ears
    g.beginPath();
    g.moveTo(15, 29); g.lineTo(12 - j, 15); g.lineTo(23, 23);
    g.moveTo(35, 23); g.lineTo(44 + j, 15); g.lineTo(43, 29);
    g.fillStyle = accent; g.fill(); g.stroke();
    // Body
    g.fillStyle = ink; g.strokeStyle = bgCol;
    g.beginPath();
    g.moveTo(13, 47);
    g.bezierCurveTo(11, 32, 16, 24, 29, 24);
    g.bezierCurveTo(42, 24, 48, 32, 48, 46);
    g.bezierCurveTo(48, 54, 40, 57, 30, 57);
    g.bezierCurveTo(19, 57, 13, 53, 13, 47);
    g.fill(); g.strokeStyle = accent; g.stroke();
    // Tail flick
    g.strokeStyle = accent; g.lineWidth = 2.6;
    g.beginPath();
    g.moveTo(47, 48);
    g.quadraticCurveTo(58, f ? 36 : 43, 54, f ? 26 : 33);
    g.stroke();
    // Eyes & nose
    g.strokeStyle = bgCol; g.fillStyle = bgCol; g.lineWidth = 2;
    if (blinking || actor.sleeping) {
      g.beginPath();
      g.moveTo(20, 37); g.quadraticCurveTo(23, 35, 26, 37);
      g.moveTo(33, 37); g.quadraticCurveTo(36, 35, 39, 37);
      g.stroke();
    } else {
      g.beginPath();
      g.arc(23, 36, 2.3, 0, Math.PI * 2);
      g.arc(36, 36, 2.3, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = accent;
    g.beginPath(); g.arc(29.5, 41, 1.8, 0, Math.PI * 2); g.fill();
  }

  function drawHandGhost(f, blinking) {
    const dy = f ? -1.5 : 0;
    g.fillStyle = ink; g.strokeStyle = accent; g.lineWidth = 2.1; g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(14, 52 + dy);
    g.lineTo(14, 26 + dy);
    g.bezierCurveTo(14, 13 + dy, 21, 9 + dy, 30, 9 + dy);
    g.bezierCurveTo(39, 9 + dy, 46, 13 + dy, 46, 26 + dy);
    g.lineTo(46, 52 + dy);
    g.lineTo(40, 47 + dy); g.lineTo(35, 53 + dy); g.lineTo(30, 48 + dy); g.lineTo(25, 53 + dy); g.lineTo(20, 47 + dy);
    g.closePath();
    g.fill(); g.stroke();
    g.fillStyle = bgCol;
    if (blinking || actor.sleeping) {
      g.fillRect(21, 28 + dy, 5, 2);
      g.fillRect(34, 28 + dy, 5, 2);
    } else {
      g.beginPath();
      g.arc(24, 28 + dy, 2.5, 0, Math.PI * 2);
      g.arc(36, 28 + dy, 2.5, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = accent;
    g.beginPath(); g.arc(30, 35 + dy, 2.2, 0, Math.PI * 2); g.fill();
  }

  function drawPixelAstro(f, blinking) {
    const px = 4;
    const cmap = { O: '#1b1917', W: '#f2ece2', B: '#7d746a', V: accent, H: '#ffffff', A: accent2, E: '#141210' };
    ASTRO_SPRITE.forEach((row, r) => {
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        if (ch === '.') continue;
        if (ch === 'E' && (blinking || actor.sleeping)) {
          g.fillStyle = '#141210';
          g.fillRect(6 + c * px, 2 + r * px + 2, px, 2);
          continue;
        }
        g.fillStyle = cmap[ch] || ink;
        g.fillRect(6 + c * px, 2 + r * px, px, px);
      }
    });
    if (!actor.sleeping && (actor.mode !== 'idle' || f)) {
      g.fillStyle = '#fde68a';
      g.fillRect(6 + 4 * px, 2 + 15 * px, px, px);
      g.fillRect(6 + 7 * px, 2 + 15 * px, px, px);
    }
  }

  function drawCustomPixels(f) {
    const grid = (f && mascotCfg.pixelFrameB?.length === 12) ? mascotCfg.pixelFrameB : mascotCfg.pixelFrameA;
    const px = 4.5;
    const cmap = { O: bgCol, A: accent, B: accent2, W: ink, E: '#11100e', G: '#5bbd86', Y: '#e5b567', R: '#e57373' };
    (grid || []).forEach((row, r) => {
      [...String(row || '')].forEach((ch, c) => {
        if (cmap[ch]) {
          g.fillStyle = cmap[ch];
          g.fillRect(3 + c * px, 5 + r * px, px, px);
        }
      });
    });
  }

  function drawActor(now) {
    const baseY = H - 76;
    const drawX = Math.round(actor.x);
    const drawY = Math.round(baseY + actor.y);

    // Sketchy paper ground shadow
    g.save();
    g.globalAlpha = 0.25;
    g.fillStyle = accent;
    g.beginPath();
    g.ellipse(drawX + 30, H - 14, 20 * (1 - Math.min(0.45, -actor.y / 100)), 4, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();

    g.save();
    g.translate(drawX + 30, drawY + 32);
    if (actor.spin) g.rotate(actor.spin);
    g.scale(actor.face, 1);
    g.translate(-30, -32);

    const f = actor.boilFrame;
    const preset = mascotCfg.preset || 'doodle';
    if (preset === 'custom' && customImgObj) {
      g.rotate(f && actor.mode !== 'idle' ? 0.06 : 0);
      g.drawImage(customImgObj, 2, 4, 56, 56);
    } else if (preset === 'pixel') {
      drawCustomPixels(f);
    } else if (preset === 'astronaut') {
      drawPixelAstro(f, actor.blinking);
    } else if (preset === 'cat') {
      drawHandCat(f, actor.blinking);
    } else if (preset === 'ghost') {
      drawHandGhost(f, actor.blinking);
    } else {
      drawDoodleSpirit(f, actor.blinking);
    }
    g.restore();

    if (actor.sleeping) {
      g.fillStyle = accent;
      g.font = '700 12px Georgia, serif';
      const step = Math.floor(now / 650) % 3;
      g.fillText(step === 0 ? 'z' : step === 1 ? 'z z' : 'z z Z', drawX + 52, drawY + 14);
    }

    return { cx: drawX + 30, top: drawY };
  }

  function drawStageDecor() {
    // Calm hand-drawn paper stars & horizon line (doesn't constantly spin/drift!)
    g.strokeStyle = ink;
    g.globalAlpha = 0.14;
    g.lineWidth = 1.2;
    g.setLineDash([6, 6]);
    g.beginPath();
    g.moveTo(14, H - 15);
    g.lineTo(W - 14, H - 15);
    g.stroke();
    g.setLineDash([]);

    for (const s of specks) {
      g.globalAlpha = 0.28;
      g.fillStyle = s.cross ? accent : ink;
      g.strokeStyle = s.cross ? accent : ink;
      const sx = Math.round(s.x * W), sy = Math.round(s.y * (H - 28));
      if (s.cross) {
        g.beginPath();
        g.moveTo(sx, sy - 3); g.lineTo(sx, sy + 3);
        g.moveTo(sx - 3, sy); g.lineTo(sx + 3, sy);
        g.stroke();
      } else {
        g.fillRect(sx, sy, s.r, s.r);
      }
    }
    g.globalAlpha = 1;
  }

  function drawDoodles() {
    for (let i = doodles.length - 1; i >= 0; i--) {
      const d = doodles[i];
      d.y -= 5.5;
      d.life -= 0.14;
      if (d.life <= 0) { doodles.splice(i, 1); continue; }
      g.save();
      g.globalAlpha = d.life;
      g.fillStyle = d.color;
      g.font = '700 13px Georgia, serif';
      g.fillText(d.ch, d.x, d.y);
      g.restore();
    }
  }

  let bubbleAnchor = { cx: 160, top: 60 };
  let lastStepAt = 0;

  function tick(now) {
    if (document.hidden) { requestAnimationFrame(tick); return; }

    // Stepped stop-motion cadence! (~7.5 FPS when active, calm ~2.5 FPS when idle!)
    const isActive = actor.mode !== 'idle' || actor.y < -0.5 || Math.abs(actor.targetX - actor.x) > 2 || actor.hovered || doodles.length > 0 || actor.spin > 0;
    const interval = isActive ? 128 : (mascotCfg.motionMode === 'boil' ? 240 : 420);

    if (now - lastStepAt < interval) {
      requestAnimationFrame(tick);
      return;
    }
    lastStepAt = now;

    // Only toggle boil frame when active OR continuous boil mode!
    if (mascotCfg.motionMode !== 'still' && (isActive || mascotCfg.motionMode === 'boil')) {
      actor.boilFrame = actor.boilFrame ? 0 : 1;
    } else {
      actor.boilFrame = 0;
    }

    // Walk toward clicked point (only when directed — calm by default!)
    const dx = actor.targetX - actor.x;
    if (!actor.sleeping && Math.abs(dx) > 2) {
      actor.x += Math.sign(dx) * Math.min(Math.abs(dx), 14);
      actor.face = dx > 0 ? 1 : -1;
    }

    // Stepped hop physics
    if (actor.y < 0 || actor.vy < 0) {
      actor.vy += 4.2;
      actor.y += actor.vy;
      if (actor.y > 0) { actor.y = 0; actor.vy = 0; }
    }
    if (actor.spin) {
      actor.spin += Math.PI / 3;
      if (actor.spin >= Math.PI * 2) actor.spin = 0;
    }

    // Natural occasional blink
    if (now > actor.blinkAt) {
      actor.blinking = true;
      if (now > actor.blinkAt + 220) {
        actor.blinking = false;
        actor.blinkAt = now + 2800 + Math.random() * 3400;
      }
    }

    if (actor.modeUntil && now > actor.modeUntil) {
      actor.mode = 'idle';
      actor.modeUntil = 0;
    }

    if (!actor.sleeping && now - actor.lastInteract > 65000 && actor.mode === 'idle') {
      actor.sleeping = true;
      say('先打个盹，有事喊我 💤', 2400);
      FX.sound('sleep');
    }

    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    drawStageDecor();
    bubbleAnchor = drawActor(now);
    drawDoodles();
    positionBubble();
    requestAnimationFrame(tick);
  }

  /* ---------- Speech bubble + Claude-style stepped spinner ---------- */
  const SPIN = ['·', '✢', '✳', '✶', '✻', '✽'];
  let typeTimer = 0, hideTimer = 0, spinTimer = 0;

  function positionBubble() {
    if (bubble.hidden) return;
    const bw = bubble.offsetWidth;
    const left = Math.max(8, Math.min(W - bw - 8, bubbleAnchor.cx - bw / 2));
    bubble.style.left = left + 'px';
    bubble.style.top = Math.max(30, bubbleAnchor.top - bubble.offsetHeight - 4) + 'px';
  }

  function say(text, ms = 2800) {
    clearInterval(typeTimer); clearTimeout(hideTimer); clearInterval(spinTimer);
    bubble.hidden = false;
    bubble.classList.remove('spinning');
    bubble.textContent = '';
    const chars = [...String(text || '')];
    let i = 0;
    typeTimer = setInterval(() => {
      bubble.textContent += chars[i++] || '';
      if (i >= chars.length) clearInterval(typeTimer);
    }, 32);
    if (ms > 0) hideTimer = setTimeout(() => { bubble.hidden = true; }, ms);
  }

  function spinBusy(label = '翻页思考中') {
    clearInterval(typeTimer); clearTimeout(hideTimer); clearInterval(spinTimer);
    bubble.hidden = false;
    bubble.classList.add('spinning');
    let k = 0;
    const t0 = performance.now();
    spinTimer = setInterval(() => {
      const s = ((performance.now() - t0) / 1000).toFixed(1);
      bubble.textContent = `${SPIN[k++ % SPIN.length]} ${label}… ${s}s`;
    }, 150);
  }

  function setMode(mode, ms = 0) {
    actor.mode = mode;
    actor.modeUntil = ms ? performance.now() + ms : 0;
  }
  function wake() {
    actor.lastInteract = performance.now();
    if (actor.sleeping) { actor.sleeping = false; say('醒啦，我在！', 1600); }
  }
  function hop(power = 1) {
    actor.vy = -14 * power;
    FX.sound('hop');
  }
  function addDoodle(ch = '♥', color = accent) {
    doodles.push({ x: bubbleAnchor.cx + (Math.random() * 20 - 10), y: bubbleAnchor.top + 6, life: 1, ch, color });
  }

  /* ---------- Stardust levels ---------- */
  const level = () => Math.floor(stardust / 30) + 1;
  function renderDust() {
    $('stardust-count').textContent = stardust;
    $('stardust-level').textContent = `Lv.${level()}`;
    $('stardust-bar').style.width = ((stardust % 30) / 30) * 100 + '%';
  }
  let saveDustTimer = 0;
  function addDust(n) {
    const before = level();
    stardust += n;
    renderDust();
    FX.pulse($('stardust-chip'));
    if (level() > before) {
      FX.sound('level');
      actor.spin = 0.01;
      say(`升级到 Lv.${level()} 啦 ✦`, 2600);
    }
    clearTimeout(saveDustTimer);
    saveDustTimer = setTimeout(() => api('/api/prefs', { stardust }).catch(() => {}), 800);
  }

  /* ---------- Mascot stage hover & poke + Spotlight dwell trigger ---------- */
  let dwellTimer = 0;
  stage.addEventListener('pointerenter', () => { actor.hovered = true; });
  stage.addEventListener('pointerleave', () => { actor.hovered = false; clearTimeout(dwellTimer); });

  const pinBtn = $('spotlight-pin');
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

  let pokes = [];
  cvs.addEventListener('pointerdown', e => {
    const r = cvs.getBoundingClientRect();
    const px = e.clientX - r.left;
    const hit = Math.abs(px - bubbleAnchor.cx) < 42;
    wake();
    if (!hit) {
      actor.targetX = Math.max(16, Math.min(W - 76, px - 30));
      FX.sound('tick');
      return;
    }
    const now = performance.now();
    pokes = pokes.filter(t => now - t < 1500);
    pokes.push(now);
    hop(pokes.length >= 3 ? 1.25 : 1);
    addDoodle(pokes.length % 2 ? '♥' : '✦', accent);
    FX.burst(e.clientX, e.clientY, { count: 12, power: 0.75 });
    FX.floatText(e.clientX, e.clientY - 10, '+1 ✦');
    FX.sound('coin');
    addDust(1);
    const pool = mascotCfg.quotes?.length ? mascotCfg.quotes : ['嗨～ ✦'];
    if (pokes.length >= 5) {
      actor.spin = 0.01;
      setMode('sad', 1800);
      say('转晕啦～缓一缓 😵', 2000);
      pokes = [];
    } else {
      setMode('wave', 1300);
      say(pool[Math.floor(Math.random() * pool.length)], 2400);
    }
  });

  /* =====================================================================
   *  WINDOWS SPOTLIGHT WALLPAPER STORY CARD
   * ===================================================================== */
  let galleryList = [];
  let currentStoryIndex = 0;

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
    $('spotlight-pin-text').textContent = `聚焦：${wp.title}`;
    $('story-thumb').src = wp.thumbDataUrl || '';
    $('story-title').textContent = wp.title;
    $('story-loc').textContent = `📍 ${st.location || wp.category || '4K 精选'}`;
    const tags = [wp.category, st.mood, st.time].filter(Boolean);
    $('story-tags').innerHTML = tags.map(t => `<span class="story-tag">${escapeHtml(t)}</span>`).join('');
    $('story-blurb').textContent = st.blurb || '点击下方按钮可将这张 4K 超清壁纸一键设为当前主题主页。';
    $('story-credit').textContent = st.credit || `${wp.resolution || '3840×2160'} · ${wp.sizeKB} KiB`;
  }

  function openStoryCard(idx) {
    renderStoryCard(idx ?? currentStoryIndex);
    $('story-popover').hidden = false;
    FX.sound('pop');
  }
  function toggleStoryCard() {
    const box = $('story-popover');
    if (box.hidden) openStoryCard(currentStoryIndex);
    else box.hidden = true;
  }

  $('chip-story').onclick = toggleStoryCard;
  $('btn-story-close').onclick = () => { $('story-popover').hidden = true; };
  $('btn-story-next').onclick = () => {
    renderStoryCard(currentStoryIndex + 1);
    const wp = galleryList[currentStoryIndex];
    if (wp?.palette?.seeds) window.StudioEmit('preview-colors', wp.palette.seeds);
    FX.sound('select');
    say(`看看这张「${wp.title}」～`, 2000);
  };
  $('btn-story-apply').onclick = () => {
    const wp = galleryList[currentStoryIndex];
    if (wp) window.StudioEmit('spotlight-apply', wp.id);
  };

  /* =====================================================================
   *  DUAL-MODE CHAT HUB (WEB ACCOUNT LOGIN + DIRECT API MICRO-CHAT)
   * ===================================================================== */
  $('chat-tab-web').onclick = () => {
    $('chat-tab-web').classList.add('active');
    $('chat-tab-api').classList.remove('active');
    $('chat-panel-web').hidden = false;
    $('chat-panel-api').hidden = true;
  };
  $('chat-tab-api').onclick = () => {
    $('chat-tab-api').classList.add('active');
    $('chat-tab-web').classList.remove('active');
    $('chat-panel-api').hidden = false;
    $('chat-panel-web').hidden = true;
  };

  function openWebSidePane(url, label = '网页版') {
    try {
      window.sidecar?.ui?.toggleAuxPane?.({ tabType: 'browserView', uri: url });
      FX.sound('whoosh');
      say(`已在右侧打开 ${label} 标签 ✦`, 2400);
    } catch {
      openExternalUrl(url);
    }
  }
  function openExternalUrl(url) {
    if (window.sidecar?.ui?.openExternal) window.sidecar.ui.openExternal(url);
    else window.open(url, '_blank', 'noopener');
    FX.sound('whoosh');
  }

  $('btn-gemini-pane').onclick = () => openWebSidePane('https://gemini.google.com/app', 'Gemini');
  $('btn-gemini-ext').onclick = () => openExternalUrl('https://gemini.google.com/app');
  $('web-shortcuts').querySelectorAll('[data-url]').forEach(btn => {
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
    wake(); setMode('busy'); spinBusy('传给反重力');
    try {
      const convId = window.sidecar?.conversationId;
      if (convId) {
        await window.sidecar.agent.sendMessage(text, convId);
        toast('✓ 已发送到当前反重力对话');
      } else {
        const res = await window.sidecar.agent.startConversation(text);
        const id = res?.conversationId || res?.conversation_id || res?.id;
        if (id) window.sidecar.ui.toggleConversation(id);
        toast('✓ 已新开反重力对话');
      }
    } catch (err) {
      toast(err.message || '发送失败', true);
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  $('btn-bridge-gemini').onclick = async () => {
    const text = $('bridge-input').value.trim();
    if (!text) { FX.shake($('bridge-input')); FX.sound('error'); return; }
    const ok = await copyText(text);
    openWebSidePane('https://gemini.google.com/app', 'Gemini');
    toast(ok ? '已复制问题，切到右侧 Gemini 标签 Ctrl+V 即可发送' : '请手动复制', !ok);
  };
  $('btn-bridge-agy').onclick = async e => {
    const text = $('bridge-input').value.trim();
    if (!text) { FX.shake($('bridge-input')); FX.sound('error'); return; }
    await forwardToAntigravity(text, e.currentTarget);
    $('bridge-input').value = '';
  };

  /* ---------- API Micro-Chat ---------- */
  let chatMessages = [];
  let prevInteractionId = null;

  function renderApiConfig(cfg) {
    if (!cfg) return;
    $('api-provider').value = cfg.provider || 'gemini';
    $('api-model').value = cfg.model || 'gemini-4-hydrogen';
    $('api-base-url').value = cfg.baseUrl || '';
    $('api-status-text').textContent = cfg.hasKey
      ? `✓ ${cfg.provider === 'openai' ? 'OpenAI兼容' : 'Gemini'} · ${cfg.model} (${cfg.maskedKey}${cfg.fromEnv ? ' 环境变量' : ''})`
      : '未配置 API Key（点右侧「⚙ API 设置」填入）';
  }

  function renderChatLog() {
    const box = $('api-chat-log');
    if (!chatMessages.length) {
      box.innerHTML = '<div class="chat-empty">配置好 API Key 后，即可在这里直接多轮小窗聊天，每条回复都支持一键转交给反重力执行。</div>';
      return;
    }
    box.innerHTML = chatMessages.map((m, i) => `
      <div class="msg-bubble ${m.role}">
        <div>${escapeHtml(m.text)}</div>
        ${m.role === 'assistant' ? `<div class="msg-actions">
          <button class="link-btn" type="button" data-copy="${i}">📋 复制</button>
          <button class="link-btn" type="button" data-fwd="${i}">📤 转交反重力</button>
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

  $('btn-api-settings').onclick = () => { $('api-drawer').hidden = !$('api-drawer').hidden; };
  $('btn-api-clear').onclick = () => { chatMessages = []; prevInteractionId = null; renderChatLog(); };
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
      toast('✓ API 配置已安全保存在本地 .runtime/');
    } catch (err) { toast(err.message, true); }
  };
  $('btn-api-wipe').onclick = async () => {
    try {
      const res = await api('/api/chat/config', { clearKey: true, provider: $('api-provider').value, model: $('api-model').value });
      renderApiConfig(res.chatConfig);
      toast('已清除本地保存的 API Key');
    } catch (err) { toast(err.message, true); }
  };

  async function sendApiChat() {
    const text = $('api-chat-input').value.trim();
    if (!text) { FX.shake($('api-chat-input')); FX.sound('error'); return; }
    const btn = $('btn-api-send');
    btn.disabled = true;
    chatMessages.push({ role: 'user', text });
    $('api-chat-input').value = '';
    renderChatLog();
    wake(); setMode('busy'); spinBusy('API 思考中');
    try {
      const res = await api('/api/chat/send', { messages: chatMessages, previousInteractionId: prevInteractionId });
      prevInteractionId = res.interactionId || prevInteractionId;
      chatMessages.push({ role: 'assistant', text: res.reply, meta: `${res.model} · ${(res.elapsedMs / 1000).toFixed(1)}s` });
      renderChatLog();
      clearInterval(spinTimer); bubble.classList.remove('spinning');
      setMode('happy', 1500); hop(); addDust(2);
      say('收到回复啦 ✦', 1800);
      FX.sound('success');
    } catch (err) {
      chatMessages.pop();
      $('api-chat-input').value = text;
      renderChatLog();
      clearInterval(spinTimer);
      toast(err.message, true);
    } finally {
      btn.disabled = false;
    }
  }
  $('btn-api-send').onclick = sendApiChat;
  $('api-chat-input').addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); sendApiChat(); } });
  $('btn-api-to-agy').onclick = e => {
    const last = [...chatMessages].reverse().find(m => m.role === 'assistant');
    if (!last) { toast('还没有 AI 回复可转交', true); return; }
    forwardToAntigravity(last.text, e.currentTarget);
  };

  /* =====================================================================
   *  OPEN MASCOT STUDIO + 12x12 2-FRAME INTERACTIVE PAINTER
   * ===================================================================== */
  const PAINT_SWATCHES = [
    { code: 'A', label: '主强调色', getCol: () => accent },
    { code: 'B', label: '辅色', getCol: () => accent2 },
    { code: 'W', label: '纸白/墨白', getCol: () => ink },
    { code: 'O', label: '炭黑描边', getCol: () => bgCol },
    { code: 'G', label: '鼠尾草绿', getCol: () => '#5bbd86' },
    { code: 'Y', label: '暖赭黄', getCol: () => '#e5b567' },
    { code: '.', label: '橡皮擦', getCol: () => 'transparent' }
  ];
  let paintCode = 'A';
  let paintFrame = 'A';
  let frameA = [];
  let frameB = [];
  let paintingDown = false;
  let pendingCustomMascotUpload = null;

  function renderPaintPalette() {
    $('paint-palette').innerHTML = PAINT_SWATCHES.map(s => `
      <button type="button" class="paint-swatch${s.code === paintCode ? ' active' : ''}" data-code="${s.code}" title="${s.label}"
        style="background:${s.code === '.' ? 'repeating-conic-gradient(#666 0% 25%, transparent 0% 50%) 50%/8px 8px' : s.getCol()}">
        ${s.code === '.' ? '✕' : ''}
      </button>`).join('');
    $('paint-palette').querySelectorAll('button').forEach(b => {
      b.onclick = () => { paintCode = b.dataset.code; renderPaintPalette(); };
    });
  }

  function renderPixelBoard() {
    const grid = paintFrame === 'A' ? frameA : frameB;
    const cmap = { O: bgCol, A: accent, B: accent2, W: ink, E: '#11100e', G: '#5bbd86', Y: '#e5b567', R: '#e57373' };
    const board = $('pixel-board');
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
    const cell = $('pixel-board').querySelector(`[data-r="${r}"][data-c="${c}"]`);
    const sw = PAINT_SWATCHES.find(s => s.code === paintCode);
    if (cell) cell.style.background = paintCode === '.' ? '' : sw.getCol();
  }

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

  $('paint-frame-a').onclick = () => {
    paintFrame = 'A';
    $('paint-frame-a').classList.add('active');
    $('paint-frame-b').classList.remove('active');
    renderPixelBoard();
  };
  $('paint-frame-b').onclick = () => {
    paintFrame = 'B';
    $('paint-frame-b').classList.add('active');
    $('paint-frame-a').classList.remove('active');
    renderPixelBoard();
  };
  $('paint-copy-ab').onclick = () => { frameB = [...frameA]; mascotCfg.pixelFrameB = frameB; if (paintFrame === 'B') renderPixelBoard(); toast('已把帧 A 复制到帧 B，微调几格即可出掉帧动效！'); };
  $('paint-clear').onclick = () => {
    const empty = Array.from({ length: 12 }, () => '.'.repeat(12));
    if (paintFrame === 'A') frameA = empty; else frameB = empty;
    renderPixelBoard();
  };

  function syncMascotUI(cfg, themes) {
    mascotCfg = { ...mascotCfg, ...cfg };
    frameA = [...(mascotCfg.pixelFrameA || Array.from({ length: 12 }, () => '.'.repeat(12)))];
    frameB = [...(mascotCfg.pixelFrameB || frameA)];
    loadCustomImg(mascotCfg.customImageDataUrl);

    $('mascot-heading').textContent = `${mascotCfg.name || '炭笔小灵'} · 互动伙伴`;
    $('mascot-name').value = mascotCfg.name || '';
    $('mascot-motion').value = mascotCfg.motionMode || 'action';
    $('mascot-quotes').value = (mascotCfg.quotes || []).join('\n');
    $('mascot-show-main').checked = mascotCfg.showInMainWindow !== false;
    $('mascot-position').value = mascotCfg.position || 'bottom-left';
    $('mascot-grain').value = mascotCfg.paperGrain || 'soft';
    $('range-mascot-scale').value = mascotCfg.scale || 1;
    $('val-mascot-scale').textContent = `${Number(mascotCfg.scale || 1).toFixed(2)}×`;

    $('mascot-presets').querySelectorAll('.mascot-opt').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.preset === mascotCfg.preset);
    });
    $('painter-panel').hidden = mascotCfg.preset !== 'pixel';
    $('custom-mascot-panel').hidden = mascotCfg.preset !== 'custom';
    if (mascotCfg.customImageDataUrl) {
      $('mascot-custom-preview').src = mascotCfg.customImageDataUrl;
      $('mascot-custom-preview').hidden = false;
      $('mascot-custom-empty').hidden = true;
    }

    if (themes?.length) {
      const sel = $('mascot-sync-theme');
      const prev = sel.value;
      sel.innerHTML = themes.map(t => `<option value="${t.id}">${t.label}</option>`).join('');
      if (prev && themes.some(t => t.id === prev)) sel.value = prev;
    }
    renderPaintPalette();
    renderPixelBoard();
  }

  $('mascot-presets').querySelectorAll('.mascot-opt').forEach(btn => {
    btn.onclick = () => {
      mascotCfg.preset = btn.dataset.preset;
      $('mascot-presets').querySelectorAll('.mascot-opt').forEach(b => b.classList.toggle('active', b === btn));
      $('painter-panel').hidden = mascotCfg.preset !== 'pixel';
      $('custom-mascot-panel').hidden = mascotCfg.preset !== 'custom';
      hop();
    };
  });
  $('range-mascot-scale').oninput = e => { $('val-mascot-scale').textContent = `${Number(e.target.value).toFixed(2)}×`; };

  // Custom mascot image drag & drop
  const mZone = $('mascot-drop'), mFile = $('mascot-file');
  mZone.onclick = () => mFile.click();
  mZone.ondragover = e => { e.preventDefault(); mZone.classList.add('dragover'); };
  mZone.ondragleave = () => mZone.classList.remove('dragover');
  mZone.ondrop = e => { e.preventDefault(); mZone.classList.remove('dragover'); if (e.dataTransfer?.files?.[0]) handleMascotFile(e.dataTransfer.files[0]); };
  mFile.onchange = () => { if (mFile.files?.[0]) handleMascotFile(mFile.files[0]); mFile.value = ''; };

  async function handleMascotFile(file) {
    try {
      const dataUrl = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsDataURL(file); });
      if (file.name.toLowerCase().endsWith('.svg')) {
        pendingCustomMascotUpload = { mime: 'image/svg+xml', base64: dataUrl.slice(dataUrl.indexOf(',') + 1) };
        loadCustomImg(dataUrl);
      } else {
        const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = dataUrl; });
        const c = document.createElement('canvas');
        const s = Math.min(1, 220 / Math.max(img.naturalWidth, img.naturalHeight));
        c.width = Math.max(48, Math.round(img.naturalWidth * s));
        c.height = Math.max(48, Math.round(img.naturalHeight * s));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        const out = c.toDataURL('image/webp', 0.88);
        pendingCustomMascotUpload = { mime: 'image/webp', base64: out.slice(out.indexOf(',') + 1) };
        loadCustomImg(out);
      }
      $('mascot-custom-preview').src = dataUrl;
      $('mascot-custom-preview').hidden = false;
      $('mascot-custom-empty').hidden = true;
      mascotCfg.preset = 'custom';
      toast('已载入自定义吉祥物图，点底部保存并同步！');
    } catch { toast('载入吉祥物图片失败', true); }
  }

  $('btn-mascot-save').onclick = async e => {
    const btn = e.currentTarget;
    btn.disabled = true;
    try {
      const quotes = $('mascot-quotes').value.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
      const res = await api('/api/mascot/save', {
        preset: mascotCfg.preset,
        name: $('mascot-name').value.trim() || '炭笔小灵',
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
      toast('✓ 吉祥物与桌面布局已保存并同步到目标主题！重选一次 Preset 主窗口立刻更新。');
    } catch (err) { toast(err.message, true); }
    finally { btn.disabled = false; }
  };

  /* =====================================================================
   *  USAGE RADAR (agy usage --json)
   * ===================================================================== */
  function fmtReset(iso) {
    if (!iso) return '';
    const ms = Date.parse(iso) - Date.now();
    if (!Number.isFinite(ms)) return '';
    if (ms <= 0) return '即将重置';
    const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000);
    if (h >= 24) return `${Math.floor(h / 24)}天${h % 24}小时后重置`;
    return h >= 1 ? `${h}小时${m}分后重置` : `${m}分钟后重置`;
  }

  function renderUsage(data) {
    const box = $('usage-body'), status = $('usage-status');
    if (!data?.installed) {
      status.textContent = '未安装 agy';
      box.innerHTML = `<div class="usage-empty">安装官方 <code>agy</code> CLI 后即可显示额度：<code>irm https://antigravity.google/cli/install.ps1 | iex</code></div>`;
      return;
    }
    if (!data.available) {
      status.textContent = '待登录';
      box.innerHTML = `<div class="usage-empty">在终端运行一次 <code>agy</code> 登录后点「刷新」即可。</div>`;
      return;
    }
    const ago = Math.max(0, Math.round((Date.now() - data.updatedAt) / 60000));
    status.textContent = ago ? `${ago} 分钟前` : '刚刚更新';
    box.innerHTML = data.groups.map(gr => `
      <div class="usage-group">
        <div class="usage-group-name">${escapeHtml(gr.name)}</div>
        ${gr.buckets.map(b => {
          const pct = Math.round(b.fraction * 100);
          const tier = pct === 0 ? 'empty' : pct < 20 ? 'low' : pct <= 50 ? 'half' : 'ok';
          return `<div class="usage-row tier-${tier}">
            <div class="usage-row-head"><span>${escapeHtml(b.label)}</span><strong>${pct}% 剩余</strong></div>
            <div class="usage-track"><div class="usage-fill" style="width:${pct}%"></div></div>
            <div class="usage-reset">${fmtReset(b.resetTime)}</div>
          </div>`;
        }).join('')}
      </div>`).join('');
  }

  async function loadUsage(force) {
    const btn = $('btn-usage-refresh');
    btn.disabled = true;
    if (force) { wake(); setMode('busy'); spinBusy('读取额度'); }
    try {
      const data = await api(force ? '/api/usage?force=1' : '/api/usage');
      renderUsage(data);
      if (force) { clearInterval(spinTimer); setMode('idle'); say(data.available ? '额度刷新好啦 📡' : '还没读到额度哦', 2000); }
    } catch { renderUsage({ installed: true, available: false }); }
    finally { btn.disabled = false; }
  }
  $('btn-usage-refresh').onclick = () => loadUsage(true);

  /* ---------- Event Bus Sync ---------- */
  bus.addEventListener('state-ready', e => {
    const st = e.detail || {};
    galleryList = st.gallery || [];
    if (st.mascot) syncMascotUI(st.mascot, st.themes);
    if (st.chatConfig) renderApiConfig(st.chatConfig);
    renderStoryCard(findActiveWallpaperIndex(st));
  });
  bus.addEventListener('busy', e => { wake(); setMode('busy'); spinBusy(e.detail?.label); });
  bus.addEventListener('toast', e => {
    const { kind, msg } = e.detail || {};
    wake();
    if (kind === 'success') {
      setMode('happy', 1500); hop(1.1); addDoodle('✦', accent); addDust(3);
      say('完成啦 ✦', 2000);
    } else if (kind === 'error') {
      setMode('sad', 2000); say(String(msg || '出错了').slice(0, 26), 2800);
    } else if (actor.mode === 'busy') {
      setMode('idle');
    }
  });
  bus.addEventListener('wallpaper-select', e => {
    const wp = e.detail;
    if (!wp) return;
    const idx = galleryList.findIndex(x => x.id === wp.id);
    if (idx >= 0) renderStoryCard(idx);
    wake(); setMode('wave', 900);
    say(`「${wp.title}」`, 1800);
  });
  bus.addEventListener('theme-colors', () => requestAnimationFrame(() => { readColors(); renderPaintPalette(); renderPixelBoard(); }));

  /* ---------- FX Chips ---------- */
  function renderFxChips() {
    const p = FX.prefs;
    $('chip-sound').classList.toggle('active', p.sound);
    $('chip-sound').textContent = p.sound ? '🔊 纸笔音效' : '🔇 静音';
    $('chip-particles').classList.toggle('active', p.particles);
    $('chip-particles').textContent = p.particles ? '✨ 手绘火花' : '▫️ 无火花';
  }
  $('chip-sound').onclick = () => { FX.setPref('sound', !FX.prefs.sound); renderFxChips(); FX.sound('select'); };
  $('chip-particles').onclick = () => { FX.setPref('particles', !FX.prefs.particles); renderFxChips(); FX.burstAt($('chip-particles'), { count: 12 }); };
  $('chip-wave').onclick = () => {
    wake(); setMode('wave', 1300); hop(); addDoodle('♥', accent);
    const pool = mascotCfg.quotes?.length ? mascotCfg.quotes : ['嗨～ ✦'];
    say(pool[Math.floor(Math.random() * pool.length)], 2400);
  };

  async function boot() {
    readColors();
    resize();
    new ResizeObserver(resize).observe(stage);
    requestAnimationFrame(tick);
    renderFxChips();
    try { const p = await api('/api/prefs'); stardust = Number(p.stardust) || 0; } catch {}
    renderDust();
    loadUsage(false);
    setInterval(() => loadUsage(false), 5 * 60 * 1000);
    setTimeout(() => { setMode('wave', 1200); say(`嗨，我是${mascotCfg.name || '炭笔小灵'}！点左上角看壁纸故事 📍`, 3200); }, 550);
  }
  boot();
})();
