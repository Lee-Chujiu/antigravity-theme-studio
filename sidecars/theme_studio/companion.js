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

  /* =====================================================================
   *  Original pixel astronaut "小奇点" — drawn on canvas, visor follows theme
   * ===================================================================== */
  const SPRITE = [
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
  const WAVE_ROWS = {
    9: '.OOWWWWWWO..',
    10: 'OWOOWAAWOWO.',
    11: '.O.OWWWWOWO.'
  };
  const PX = 5;
  const SW = SPRITE[0].length * PX;
  const SH = (SPRITE.length + 2) * PX;

  const stage = $('astro-stage');
  const cvs = $('astro-canvas');
  const bubble = $('astro-bubble');
  const g = cvs.getContext('2d');
  let dpr = 1;
  let W = 300;
  let H = 140;

  const astro = {
    x: 60, y: 0, vy: 0, targetX: 160, face: 1,
    mode: 'idle', modeUntil: 0, squash: 1, spin: 0,
    blinkAt: performance.now() + 2500, blinking: false,
    lastInteract: performance.now(), sleeping: false
  };
  const stars = Array.from({ length: 26 }, () => ({ x: Math.random(), y: Math.random(), s: Math.random() < 0.2 ? 2 : 1, tw: Math.random() * 6.28 }));
  const hearts = [];
  let stardust = 0;
  let accent = '#2fd4f0';
  let accent2 = '#b48cff';

  function readColors() {
    const cs = getComputedStyle(document.documentElement);
    accent = cs.getPropertyValue('--accent').trim() || accent;
    accent2 = cs.getPropertyValue('--accent2').trim() || accent2;
  }

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(220, stage.clientWidth);
    H = 140;
    cvs.width = Math.round(W * dpr);
    cvs.height = Math.round(H * dpr);
    cvs.style.width = W + 'px';
    cvs.style.height = H + 'px';
    astro.x = Math.min(astro.x, W - SW - 8);
  }

  function cellColor(ch) {
    switch (ch) {
      case 'O': return '#1b2235';
      case 'W': return '#eef2fa';
      case 'A': return accent2;
      case 'B': return '#6b7894';
      case 'V': return accent;
      case 'H': return '#ffffff';
      case 'E': return '#0b1020';
      default: return null;
    }
  }

  function drawAstro(now) {
    const baseY = H - SH - 14;
    const bob = astro.sleeping ? Math.sin(now / 900) * 1.5 : Math.sin(now / 420) * 3;
    const drawX = Math.round(astro.x);
    const drawY = Math.round(baseY + astro.y + bob);

    // soft glow shadow
    g.save();
    g.globalAlpha = 0.28;
    g.fillStyle = accent;
    g.beginPath();
    g.ellipse(drawX + SW / 2, H - 10, SW * 0.42 * (1 - Math.min(0.5, -astro.y / 120)), 4, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();

    g.save();
    g.translate(drawX + SW / 2, drawY + SH / 2);
    if (astro.spin) g.rotate(astro.spin);
    g.scale(astro.face * (2 - astro.squash), astro.squash);
    g.translate(-SW / 2, -SH / 2);

    const waving = astro.mode === 'happy' || astro.mode === 'wave';
    const wavePhase = waving && Math.floor(now / 160) % 2 === 0;
    SPRITE.forEach((row, r) => {
      const useRow = wavePhase && WAVE_ROWS[r] ? WAVE_ROWS[r] : row;
      for (let c = 0; c < useRow.length; c++) {
        let ch = useRow[c];
        if (ch === 'E' && (astro.blinking || astro.sleeping)) {
          g.fillStyle = '#0b1020';
          g.fillRect(c * PX, r * PX + PX * 0.6, PX, PX * 0.4);
          continue;
        }
        if (ch === 'E' && astro.mode === 'sad') {
          g.fillStyle = '#0b1020';
          g.fillRect(c * PX, r * PX + PX * 0.2, PX, PX * 0.8);
          continue;
        }
        const col = cellColor(ch);
        if (!col) continue;
        g.fillStyle = col;
        g.fillRect(c * PX, r * PX, PX, PX);
      }
    });

    // jetpack flames
    const flameRow = SPRITE.length;
    const busy = astro.mode === 'busy';
    const flick = Math.floor(now / (busy ? 70 : 130)) % 2;
    const flameLen = astro.y < -2 || busy ? 2 + flick : flick;
    if (!astro.sleeping) {
      for (let i = 0; i < flameLen; i++) {
        g.fillStyle = i === 0 ? '#fde68a' : (i === 1 ? '#fb923c' : accent2);
        g.fillRect(4 * PX, (flameRow + i) * PX, PX, PX);
        g.fillRect(7 * PX, (flameRow + i) * PX, PX, PX);
      }
    }
    g.restore();

    // sweat drop when sad
    if (astro.mode === 'sad') {
      g.fillStyle = '#7dd3fc';
      g.fillRect(drawX + SW - 6, drawY + 14 + (now / 40) % 10, 3, 4);
    }

    // Zzz when sleeping
    if (astro.sleeping) {
      g.fillStyle = accent;
      g.font = '700 12px ui-monospace, monospace';
      const t = (now / 1000) % 3;
      ['z', 'z', 'Z'].forEach((z, i) => {
        const k = (t + i) % 3;
        g.globalAlpha = Math.max(0, 1 - k / 3);
        g.fillText(z, drawX + SW + 2 + k * 6, drawY + 6 - k * 9);
      });
      g.globalAlpha = 1;
    }

    return { cx: drawX + SW / 2, top: drawY };
  }

  function drawStars(now) {
    for (const s of stars) {
      const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(now / 700 + s.tw));
      g.globalAlpha = a;
      g.fillStyle = s.s === 2 ? accent : '#ffffff';
      g.fillRect(Math.round(s.x * W), Math.round(s.y * (H - 24)), s.s, s.s);
      s.x -= 0.00006 * (s.s === 2 ? 2 : 1);
      if (s.x < 0) s.x = 1;
    }
    g.globalAlpha = 1;
  }

  function drawHearts() {
    for (let i = hearts.length - 1; i >= 0; i--) {
      const h = hearts[i];
      h.y -= 0.7;
      h.x += Math.sin(h.y / 8) * 0.4;
      h.life -= 0.014;
      if (h.life <= 0) { hearts.splice(i, 1); continue; }
      g.globalAlpha = h.life;
      g.fillStyle = h.color;
      const p = 2;
      const pattern = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
      pattern.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === 'X') g.fillRect(h.x + c * p, h.y + r * p, p, p); }));
    }
    g.globalAlpha = 1;
  }

  let lastFrame = 0;
  let bubbleAnchor = { cx: 0, top: 0 };
  function frame(now) {
    if (document.hidden) { requestAnimationFrame(frame); return; }
    const dt = Math.min(48, now - (lastFrame || now));
    lastFrame = now;

    // AI-ish wander
    if (!astro.sleeping && astro.mode !== 'busy' && Math.abs(astro.targetX - astro.x) < 2 && Math.random() < 0.006) {
      astro.targetX = 8 + Math.random() * Math.max(10, W - SW - 16);
    }
    const dx = astro.targetX - astro.x;
    if (!astro.sleeping && Math.abs(dx) > 1) {
      astro.x += Math.sign(dx) * Math.min(Math.abs(dx), 0.045 * dt);
      astro.face = dx > 0 ? 1 : -1;
    }

    // physics (hop)
    astro.vy += 0.035 * dt;
    astro.y += astro.vy * (dt / 16);
    if (astro.y > 0) {
      if (astro.vy > 2) astro.squash = 0.82;
      astro.y = 0;
      astro.vy = 0;
    }
    astro.squash += (1 - astro.squash) * 0.18;
    if (astro.spin) {
      astro.spin += 0.02 * dt;
      if (astro.spin >= Math.PI * 2) astro.spin = 0;
    }

    // blink
    if (now > astro.blinkAt) {
      astro.blinking = true;
      if (now > astro.blinkAt + 130) {
        astro.blinking = false;
        astro.blinkAt = now + 2200 + Math.random() * 3200;
      }
    }

    // mode timeout
    if (astro.modeUntil && now > astro.modeUntil) {
      astro.mode = 'idle';
      astro.modeUntil = 0;
    }

    // sleep after 50s idle
    if (!astro.sleeping && now - astro.lastInteract > 50000 && astro.mode === 'idle') {
      astro.sleeping = true;
      say('呼…先眯一会儿 💤', 2600);
      FX.sound('sleep');
    }

    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    drawStars(now);
    bubbleAnchor = drawAstro(now);
    drawHearts();
    positionBubble();
    requestAnimationFrame(frame);
  }

  /* ---------- Speech bubble with typewriter + Claude-Code-like spinner ---------- */
  const SPIN = ['·', '✢', '✳', '✶', '✻', '✽', '✻', '✶', '✳', '✢'];
  const VERBS = ['调频星图', '校准轨道', '渲染星尘', '曲率跃迁', '编织霓虹', '压缩 4K 像素', '计算引力透镜', '点亮信标', '对齐赛博网格'];
  let typeTimer = 0;
  let hideTimer = 0;
  let spinTimer = 0;

  function positionBubble() {
    if (bubble.hidden) return;
    const bw = bubble.offsetWidth;
    const left = Math.max(6, Math.min(W - bw - 6, bubbleAnchor.cx - bw / 2));
    bubble.style.left = left + 'px';
    bubble.style.top = Math.max(4, bubbleAnchor.top - bubble.offsetHeight - 6) + 'px';
  }

  function say(text, ms = 2600) {
    clearInterval(typeTimer);
    clearTimeout(hideTimer);
    clearInterval(spinTimer);
    bubble.hidden = false;
    bubble.classList.remove('spinning');
    bubble.textContent = '';
    let i = 0;
    const chars = [...text];
    typeTimer = setInterval(() => {
      bubble.textContent += chars[i++] || '';
      if (i >= chars.length) clearInterval(typeTimer);
    }, 28);
    if (ms > 0) hideTimer = setTimeout(() => { bubble.hidden = true; }, ms);
  }

  function spinBusy(label) {
    clearInterval(typeTimer);
    clearTimeout(hideTimer);
    clearInterval(spinTimer);
    bubble.hidden = false;
    bubble.classList.add('spinning');
    let k = 0;
    const verb = label || VERBS[Math.floor(Math.random() * VERBS.length)];
    const t0 = performance.now();
    spinTimer = setInterval(() => {
      const secs = ((performance.now() - t0) / 1000).toFixed(1);
      bubble.textContent = `${SPIN[k++ % SPIN.length]} ${verb}… ${secs}s`;
    }, 90);
  }

  function setMode(mode, ms = 0) {
    astro.mode = mode;
    astro.modeUntil = ms ? performance.now() + ms : 0;
  }

  function wake() {
    astro.lastInteract = performance.now();
    if (astro.sleeping) {
      astro.sleeping = false;
      say('啊！我醒着呢～', 1600);
    }
  }

  function hop(power = 1) {
    if (astro.y < -1) return;
    astro.vy = -5.2 * power;
    astro.squash = 1.22;
    FX.sound('hop');
  }

  function addHeart(color) {
    hearts.push({ x: bubbleAnchor.cx - 7 + (Math.random() * 16 - 8), y: bubbleAnchor.top - 4, life: 1, color: color || '#fb7185' });
  }

  /* ---------- Stardust & levels ---------- */
  const level = () => Math.floor(stardust / 30) + 1;
  function renderDust() {
    $('stardust-count').textContent = stardust;
    $('stardust-level').textContent = `Lv.${level()}`;
    const pct = ((stardust % 30) / 30) * 100;
    $('stardust-bar').style.width = pct + '%';
  }
  let saveDustTimer = 0;
  function addDust(n) {
    const before = level();
    stardust += n;
    renderDust();
    FX.pulse($('stardust-chip'));
    if (level() > before) {
      setTimeout(() => {
        FX.sound('level');
        const r = cvs.getBoundingClientRect();
        FX.burst(r.left + bubbleAnchor.cx, r.top + bubbleAnchor.top + 30, { count: 60, power: 1.4 });
        astro.spin = 0.01;
        say(`升级啦！Lv.${level()} 🚀`, 2600);
      }, 260);
    }
    clearTimeout(saveDustTimer);
    saveDustTimer = setTimeout(() => api('/api/prefs', { stardust }).catch(() => {}), 800);
  }

  /* ---------- Click / poke interactions ---------- */
  const POKE_LINES = ['嘿！✨', '要换哪张 4K 壁纸？', '今天也要写出漂亮代码！', '我的面罩会跟着主题变色哦', '戳我会掉星尘～', '要不要试试赛博雨巷？', '用量我帮你盯着 👀'];
  let pokes = [];
  cvs.addEventListener('pointerdown', e => {
    const r = cvs.getBoundingClientRect();
    const px = e.clientX - r.left;
    const hit = Math.abs(px - bubbleAnchor.cx) < SW * 0.8;
    wake();
    if (!hit) {
      astro.targetX = Math.max(8, Math.min(W - SW - 8, px - SW / 2));
      FX.sound('tick');
      return;
    }
    const now = performance.now();
    pokes = pokes.filter(t => now - t < 1400);
    pokes.push(now);
    hop(pokes.length >= 3 ? 1.35 : 1);
    addHeart(pokes.length % 2 ? '#fb7185' : accent);
    FX.burst(e.clientX, e.clientY, { count: 14, power: 0.7 });
    FX.floatText(e.clientX, e.clientY - 10, '+1 ✦');
    FX.sound('coin');
    addDust(1);
    if (pokes.length >= 5) {
      astro.spin = 0.01;
      setMode('sad', 1800);
      say('晕了晕了…别戳啦 😵', 2000);
      pokes = [];
    } else {
      setMode('wave', 1200);
      say(POKE_LINES[Math.floor(Math.random() * POKE_LINES.length)], 2200);
    }
  });

  /* ---------- Bus reactions ---------- */
  bus.addEventListener('busy', e => { wake(); setMode('busy'); spinBusy(e.detail?.label); });
  bus.addEventListener('toast', e => {
    const { kind, msg } = e.detail || {};
    wake();
    if (kind === 'success') {
      setMode('happy', 1800);
      hop(1.25);
      setTimeout(() => hop(1), 420);
      addHeart();
      addDust(3);
      say(['跃迁完成！✓', '漂亮！主题已就位 ✨', '搞定～去 Preset 点一下就能看到啦'][Math.floor(Math.random() * 3)], 2600);
    } else if (kind === 'error') {
      setMode('sad', 2200);
      say('呜…出错了：' + String(msg || '').slice(0, 26), 3200);
    } else {
      if (astro.mode === 'busy') setMode('idle');
      say(String(msg || '').slice(0, 30), 2200);
    }
  });
  bus.addEventListener('wallpaper-select', e => {
    const wp = e.detail;
    wake();
    if (!wp) return;
    const r = cvs.getBoundingClientRect();
    astro.targetX = astro.x < W / 2 ? W - SW - 16 : 12;
    setMode('wave', 900);
    say(`「${wp.title}」，好眼光！`, 2000);
    void r;
  });
  bus.addEventListener('theme-colors', () => requestAnimationFrame(readColors));
  ['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, () => { astro.lastInteract = performance.now(); }, { passive: true }));

  /* =====================================================================
   *  Usage radar (official agy CLI: `agy usage --json`)
   * ===================================================================== */
  function fmtReset(iso) {
    if (!iso) return '';
    const ms = Date.parse(iso) - Date.now();
    if (!Number.isFinite(ms)) return '';
    if (ms <= 0) return '即将重置';
    const h = Math.floor(ms / 3600000);
    const m = Math.floor((ms % 3600000) / 60000);
    if (h >= 24) return `${Math.floor(h / 24)}天${h % 24}小时后重置`;
    if (h >= 1) return `${h}小时${m}分后重置`;
    return `${m}分钟后重置`;
  }

  let warnedLow = false;
  function renderUsage(data) {
    const box = $('usage-body');
    const status = $('usage-status');
    if (!data?.installed) {
      status.textContent = '未安装';
      box.innerHTML = `<div class="usage-empty">需要官方 <code>agy</code> CLI 才能读取额度。<br/>在终端运行：<code>irm https://antigravity.google/cli/install.ps1 | iex</code></div>`;
      return;
    }
    if (!data.available) {
      status.textContent = '待登录';
      box.innerHTML = `<div class="usage-empty">${data.error ? `读取失败：${escapeHtml(data.error).slice(0, 140)}<br/>` : ''}首次使用请在终端运行一次 <code>agy</code> 完成 Google 登录，然后点「刷新」。</div>`;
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
            <div class="usage-row-head"><span>${escapeHtml(b.label)}</span><strong>${pct}%<small> 剩余</small></strong></div>
            <div class="usage-track"><div class="usage-fill" style="width:${pct}%"></div></div>
            <div class="usage-reset">${fmtReset(b.resetTime)}</div>
          </div>`;
        }).join('')}
      </div>`).join('');
    const low = data.groups.flatMap(gr => gr.buckets).find(b => b.fraction < 0.2);
    if (low && !warnedLow) {
      warnedLow = true;
      setMode('sad', 2400);
      say(`${low.label} 只剩 ${Math.round(low.fraction * 100)}% 了，省着点用～`, 3400);
    }
  }

  function escapeHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  async function loadUsage(force) {
    const btn = $('btn-usage-refresh');
    btn.disabled = true;
    if (force) spinBusy('读取额度');
    try {
      const data = await api(force ? '/api/usage?force=1' : '/api/usage');
      renderUsage(data);
      if (force) {
        bubble.classList.remove('spinning');
        clearInterval(spinTimer);
        say(data.available ? '额度已刷新 📡' : '还读不到额度，要先登录 agy 哦', 2400);
        setMode('idle');
      }
    } catch (err) {
      renderUsage({ installed: true, available: false, error: err.message });
      if (force) { clearInterval(spinTimer); say('读取失败了…', 2000); }
    } finally {
      btn.disabled = false;
    }
  }
  $('btn-usage-refresh').onclick = () => loadUsage(true);

  /* =====================================================================
   *  Gemini web launcher — side-by-side with Antigravity
   * ===================================================================== */
  const GEMINI_URL = 'https://gemini.google.com/app';

  function openGeminiPane() {
    try {
      window.sidecar?.ui?.toggleAuxPane?.({ tabType: 'browserView', uri: GEMINI_URL });
      FX.sound('whoosh');
      FX.burstAt($('btn-gemini-pane'), { count: 22 });
      say('已在右侧开 Gemini 标签～登录一次就记住啦', 2800);
    } catch {
      openGeminiExternal();
    }
  }
  function openGeminiExternal() {
    if (window.sidecar?.ui?.openExternal) window.sidecar.ui.openExternal(GEMINI_URL);
    else window.open(GEMINI_URL, '_blank', 'noopener');
    FX.sound('whoosh');
    say('已在系统浏览器打开 Gemini ↗', 2400);
  }
  $('btn-gemini-pane').onclick = openGeminiPane;
  $('btn-gemini-ext').onclick = openGeminiExternal;

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch {}
      ta.remove();
      return ok;
    }
  }

  $('btn-bridge-gemini').onclick = async () => {
    const text = $('bridge-input').value.trim();
    if (!text) { FX.shake($('bridge-input')); FX.sound('error'); return; }
    const ok = await copyText(text);
    openGeminiPane();
    toast(ok ? '已复制，到 Gemini 里 Ctrl+V 发送' : '复制失败，请手动复制', !ok);
  };

  $('btn-bridge-agy').onclick = async e => {
    const text = $('bridge-input').value.trim();
    if (!text) { FX.shake($('bridge-input')); FX.sound('error'); return; }
    const btn = e.currentTarget;
    btn.disabled = true;
    window.StudioEmit('busy', { label: '发送给反重力' });
    try {
      const convId = window.sidecar?.conversationId;
      if (convId) {
        await window.sidecar.agent.sendMessage(text, convId);
        toast('✓ 已发到当前反重力对话');
      } else {
        const res = await window.sidecar.agent.startConversation(text);
        const id = res?.conversationId || res?.conversation_id || res?.id;
        if (id) window.sidecar.ui.toggleConversation(id);
        toast('✓ 已新开一个反重力对话');
      }
      $('bridge-input').value = '';
    } catch (err) {
      toast(err.message || '发送失败', true);
    } finally {
      btn.disabled = false;
    }
  };

  /* ---------- FX preference chips ---------- */
  function renderFxChips() {
    const p = FX.prefs;
    $('chip-sound').classList.toggle('active', p.sound);
    $('chip-sound').textContent = p.sound ? '🔊 音效开' : '🔇 音效关';
    $('chip-particles').classList.toggle('active', p.particles);
    $('chip-particles').textContent = p.particles ? '✨ 粒子开' : '▫️ 粒子关';
  }
  $('chip-sound').onclick = () => { FX.setPref('sound', !FX.prefs.sound); renderFxChips(); FX.sound('select'); };
  $('chip-particles').onclick = () => { FX.setPref('particles', !FX.prefs.particles); renderFxChips(); FX.burstAt($('chip-particles'), { count: 16 }); };
  $('chip-wave').onclick = () => { wake(); setMode('wave', 1400); hop(); say(POKE_LINES[Math.floor(Math.random() * POKE_LINES.length)], 2200); };

  /* ---------- Boot ---------- */
  async function boot() {
    readColors();
    resize();
    new ResizeObserver(resize).observe(stage);
    requestAnimationFrame(frame);
    renderFxChips();
    try {
      const p = await api('/api/prefs');
      stardust = Number(p.stardust) || 0;
    } catch {}
    renderDust();
    setTimeout(() => { setMode('wave', 1500); hop(); say('嗨，我是小奇点！戳戳我试试 ✨', 3000); }, 500);
    loadUsage(false);
    setInterval(() => loadUsage(false), 5 * 60 * 1000);
  }
  boot();

  window.Companion = { say, hop, setMode, spinBusy };
})();
