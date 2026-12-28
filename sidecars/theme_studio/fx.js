(() => {
  'use strict';

  /* Shared event bus between app.js, companion.js, fx.js */
  const bus = window.StudioBus || (window.StudioBus = new EventTarget());
  window.StudioEmit = (type, detail) => bus.dispatchEvent(new CustomEvent(type, { detail }));

  const prefs = { sound: true, particles: true, volume: 0.6 };
  try { Object.assign(prefs, JSON.parse(localStorage.getItem('studio-fx') || '{}')); } catch {}
  const savePrefs = () => { try { localStorage.setItem('studio-fx', JSON.stringify(prefs)); } catch {} };

  /* ---------- Warm paper / wooden marimba synthesized audio (no audio files) ---------- */
  let ctx = null;
  let master = null;
  function audio() {
    if (!prefs.sound) return null;
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    if (!ctx) {
      ctx = new C();
      master = ctx.createGain();
      master.connect(ctx.destination);
    }
    master.gain.value = Math.max(0, Math.min(1, prefs.volume)) * 0.85;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone({ freq = 520, to = null, type = 'sine', dur = 0.08, vol = 0.14, delay = 0 } = {}) {
    const a = audio();
    if (!a) return;
    const t0 = a.currentTime + delay;
    const osc = a.createOscillator();
    const g = a.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(40, to), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  function paperScratch({ dur = 0.055, vol = 0.055, from = 2600, to = 1100, delay = 0 } = {}) {
    const a = audio();
    if (!a) return;
    const len = Math.max(64, Math.floor(a.sampleRate * dur));
    const buf = a.createBuffer(1, len, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = a.createBufferSource();
    src.buffer = buf;
    const f = a.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 1.6;
    const t0 = a.currentTime + delay;
    f.frequency.setValueAtTime(from, t0);
    f.frequency.exponentialRampToValueAtTime(Math.max(120, to), t0 + dur);
    const g = a.createGain();
    g.gain.value = vol;
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(t0);
  }

  const SOUNDS = {
    tick: () => { paperScratch({ dur: 0.032, vol: 0.045, from: 2200, to: 1200 }); tone({ freq: 720, to: 520, type: 'triangle', dur: 0.035, vol: 0.05 }); },
    select: () => {
      tone({ freq: 523.25, type: 'triangle', dur: 0.06, vol: 0.09 });
      tone({ freq: 659.25, type: 'triangle', dur: 0.08, vol: 0.08, delay: 0.05 });
    },
    tab: () => { paperScratch({ dur: 0.075, vol: 0.055, from: 1800, to: 850 }); tone({ freq: 440, dur: 0.05, vol: 0.06, delay: 0.02 }); },
    success: () => [392.0, 493.88, 587.33, 783.99].forEach((f, i) =>
      tone({ freq: f, type: 'triangle', dur: 0.17, vol: 0.1, delay: i * 0.07 })),
    error: () => {
      tone({ freq: 210, to: 140, type: 'triangle', dur: 0.14, vol: 0.12 });
      tone({ freq: 155, to: 105, type: 'triangle', dur: 0.16, vol: 0.1, delay: 0.11 });
    },
    hop: () => tone({ freq: 330, to: 620, type: 'triangle', dur: 0.11, vol: 0.11 }),
    pop: () => tone({ freq: 640, to: 380, type: 'sine', dur: 0.06, vol: 0.09 }),
    coin: () => {
      tone({ freq: 659.25, type: 'triangle', dur: 0.06, vol: 0.08 });
      tone({ freq: 987.77, type: 'triangle', dur: 0.14, vol: 0.08, delay: 0.06 });
    },
    whoosh: () => paperScratch({ dur: 0.18, vol: 0.07, from: 700, to: 2600 }),
    level: () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      tone({ freq: f, type: 'triangle', dur: 0.16, vol: 0.1, delay: i * 0.08 })),
    sleep: () => tone({ freq: 360, to: 220, type: 'sine', dur: 0.34, vol: 0.05 })
  };
  const sound = name => { try { SOUNDS[name]?.(); } catch {} };

  /* ---------- Stepped ~10 FPS Hand-Drawn Charcoal Particle Overlay ---------- */
  const canvas = document.createElement('canvas');
  canvas.className = 'fx-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const c2d = canvas.getContext('2d');
  let parts = [];
  let raf = 0;
  let dpr = 1;
  let lastDraw = 0;
  const STEP_MS = 92; // Deliberate ~11 FPS cel-animated stop-motion feel!

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(innerWidth * dpr);
    canvas.height = Math.round(innerHeight * dpr);
    canvas.style.width = innerWidth + 'px';
    canvas.style.height = innerHeight + 'px';
  }
  resize();
  addEventListener('resize', resize);

  const cssVar = (name, fb) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fb;
  const palette = () => [cssVar('--accent', '#de7356'), cssVar('--accent2', '#e5b567'), cssVar('--fg', '#efe9df')];

  function ensureLoop() {
    if (!raf) {
      lastDraw = 0;
      raf = requestAnimationFrame(loop);
    }
  }

  function burst(x, y, { count = 18, colors = palette(), spread = 1, power = 1 } = {}) {
    if (!prefs.particles) return;
    const kinds = ['spark', 'squiggle', 'dot'];
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const sp = (4.8 + Math.random() * 8.5) * power;
      parts.push({
        x, y,
        vx: Math.cos(ang) * sp * spread,
        vy: Math.sin(ang) * sp * spread - 5.5 * power,
        life: 1,
        decay: 0.11 + Math.random() * 0.09,
        size: 3.2 + Math.random() * 4,
        color: colors[i % colors.length],
        rot: Math.random() * 6.28,
        vr: (Math.random() - 0.5) * 0.8,
        kind: kinds[i % kinds.length]
      });
    }
    ensureLoop();
  }

  function floatText(x, y, text, color) {
    if (!prefs.particles) return;
    parts.push({ x, y, vx: 0, vy: -5.2, life: 1, decay: 0.11, text, color: color || palette()[0], kind: 'text', size: 13 });
    ensureLoop();
  }

  function loop(now) {
    if (lastDraw && now - lastDraw < STEP_MS) {
      raf = requestAnimationFrame(loop);
      return;
    }
    lastDraw = now;
    c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    c2d.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(p => p.life > 0);
    for (const p of parts) {
      if (p.kind !== 'text') {
        p.vy += 2.1;
        p.vx *= 0.88;
      }
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr || 0;
      p.life -= p.decay;
      c2d.save();
      c2d.globalAlpha = Math.max(0, Math.min(1, p.life));
      c2d.translate(p.x, p.y);
      c2d.strokeStyle = p.color;
      c2d.fillStyle = p.color;
      c2d.lineWidth = 1.7;
      c2d.lineCap = 'round';
      if (p.kind === 'text') {
        c2d.font = `700 ${p.size}px Georgia, serif`;
        c2d.textAlign = 'center';
        c2d.fillText(p.text, 0, 0);
      } else if (p.kind === 'spark') {
        c2d.rotate(p.rot);
        const r = p.size * 1.4;
        c2d.beginPath();
        c2d.moveTo(0, -r); c2d.lineTo(0, r);
        c2d.moveTo(-r, 0); c2d.lineTo(r, 0);
        c2d.stroke();
      } else if (p.kind === 'squiggle') {
        c2d.rotate(p.rot);
        c2d.beginPath();
        c2d.moveTo(-p.size, 0);
        c2d.quadraticCurveTo(0, -p.size, p.size, 0);
        c2d.stroke();
      } else {
        c2d.beginPath();
        c2d.arc(0, 0, Math.max(1.8, p.size * 0.45), 0, Math.PI * 2);
        c2d.fill();
      }
      c2d.restore();
    }
    raf = parts.length ? requestAnimationFrame(loop) : 0;
    if (!raf) c2d.clearRect(0, 0, innerWidth, innerHeight);
  }

  const centerOf = el => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };
  const burstAt = (el, opts) => { if (el) { const { x, y } = centerOf(el); burst(x, y, opts); } };
  function restartClass(el, cls) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }
  const shake = (el = document.querySelector('.studio')) => restartClass(el, 'fx-shake');
  const pulse = el => restartClass(el, 'fx-pulse');

  /* ---------- Global tactile click: dashed ink ripple + paper tap ---------- */
  const INTERACTIVE = '.btn, .tab-btn, .wp-card, .preset-chip, .theme-pill, .mode-btn, .sub-tab, .mascot-opt';
  let lastPoint = { x: innerWidth / 2, y: 120 };

  document.addEventListener('pointerdown', e => {
    lastPoint = { x: e.clientX, y: e.clientY };
    const el = e.target.closest(INTERACTIVE);
    if (!el || el.disabled) return;
    const r = el.getBoundingClientRect();
    const size = Math.max(r.width, r.height) * 1.9;
    const rip = document.createElement('span');
    rip.className = 'fx-ripple';
    rip.style.width = rip.style.height = size + 'px';
    rip.style.left = (e.clientX - r.left - size / 2) + 'px';
    rip.style.top = (e.clientY - r.top - size / 2) + 'px';
    el.appendChild(rip);
    setTimeout(() => rip.remove(), 460);
    sound(el.classList.contains('tab-btn') || el.classList.contains('sub-tab') ? 'tab' : el.classList.contains('wp-card') ? 'select' : 'tick');
    if (navigator.vibrate) { try { navigator.vibrate(8); } catch {} }
  }, { passive: true });

  bus.addEventListener('toast', e => {
    const { kind } = e.detail || {};
    if (kind === 'success') {
      sound('success');
      burst(lastPoint.x, lastPoint.y, { count: 24, power: 1.1 });
      floatText(lastPoint.x, lastPoint.y - 12, '+3 ✦');
    } else if (kind === 'error') {
      sound('error');
      shake();
    } else {
      sound('pop');
    }
  });

  window.FX = {
    sound, burst, burstAt, floatText, shake, pulse, palette,
    get prefs() { return { ...prefs }; },
    setPref(key, value) { prefs[key] = value; savePrefs(); },
    get lastPoint() { return lastPoint; }
  };
})();
