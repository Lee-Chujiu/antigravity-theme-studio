(() => {
  'use strict';

  /* ---------- Tiny event bus shared by app.js / companion.js ---------- */
  const bus = window.StudioBus || (window.StudioBus = new EventTarget());
  window.StudioEmit = (type, detail) => bus.dispatchEvent(new CustomEvent(type, { detail }));

  const prefs = { sound: true, particles: true, volume: 0.6 };
  try { Object.assign(prefs, JSON.parse(localStorage.getItem('studio-fx') || '{}')); } catch {}
  const savePrefs = () => { try { localStorage.setItem('studio-fx', JSON.stringify(prefs)); } catch {} };

  /* ---------- Synthesized UI sounds (WebAudio, zero audio files) ---------- */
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
    master.gain.value = Math.max(0, Math.min(1, prefs.volume)) * 0.9;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone({ freq = 660, to = null, type = 'sine', dur = 0.08, vol = 0.15, delay = 0, attack = 0.004 } = {}) {
    const a = audio();
    if (!a) return;
    const t0 = a.currentTime + delay;
    const osc = a.createOscillator();
    const g = a.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  function noise({ dur = 0.18, vol = 0.06, from = 2400, to = 500, delay = 0 } = {}) {
    const a = audio();
    if (!a) return;
    const len = Math.floor(a.sampleRate * dur);
    const buf = a.createBuffer(1, len, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = a.createBufferSource();
    src.buffer = buf;
    const f = a.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 1.2;
    const t0 = a.currentTime + delay;
    f.frequency.setValueAtTime(from, t0);
    f.frequency.exponentialRampToValueAtTime(Math.max(60, to), t0 + dur);
    const g = a.createGain();
    g.gain.value = vol;
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(t0);
  }

  const SOUNDS = {
    tick: () => tone({ freq: 1500, type: 'triangle', dur: 0.03, vol: 0.07 }),
    select: () => {
      tone({ freq: 880, type: 'triangle', dur: 0.05, vol: 0.1 });
      tone({ freq: 1320, type: 'triangle', dur: 0.07, vol: 0.09, delay: 0.045 });
    },
    tab: () => {
      noise({ dur: 0.12, vol: 0.05, from: 3000, to: 900 });
      tone({ freq: 740, dur: 0.06, vol: 0.07, delay: 0.03 });
    },
    success: () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      tone({ freq: f, type: 'sine', dur: 0.16, vol: 0.11, delay: i * 0.065 })),
    error: () => {
      tone({ freq: 240, to: 150, type: 'square', dur: 0.14, vol: 0.06 });
      tone({ freq: 170, to: 110, type: 'square', dur: 0.16, vol: 0.05, delay: 0.11 });
    },
    hop: () => tone({ freq: 380, to: 900, type: 'sine', dur: 0.13, vol: 0.12 }),
    pop: () => tone({ freq: 900, to: 420, type: 'sine', dur: 0.06, vol: 0.1 }),
    coin: () => {
      tone({ freq: 988, type: 'square', dur: 0.06, vol: 0.05 });
      tone({ freq: 1319, type: 'square', dur: 0.16, vol: 0.05, delay: 0.06 });
    },
    whoosh: () => noise({ dur: 0.28, vol: 0.07, from: 600, to: 3200 }),
    level: () => [659.25, 783.99, 987.77, 1318.5, 1567.98].forEach((f, i) =>
      tone({ freq: f, type: 'triangle', dur: 0.14, vol: 0.09, delay: i * 0.07 })),
    sleep: () => {
      tone({ freq: 520, to: 260, type: 'sine', dur: 0.4, vol: 0.05 });
    }
  };
  const sound = name => { try { SOUNDS[name]?.(); } catch {} };

  /* ---------- Full-window particle overlay ---------- */
  const canvas = document.createElement('canvas');
  canvas.className = 'fx-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const c2d = canvas.getContext('2d');
  let parts = [];
  let raf = 0;
  let dpr = 1;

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
  const palette = () => [cssVar('--accent', '#2fd4f0'), cssVar('--accent2', '#b48cff'), '#fde68a', '#ffffff'];

  function ensureLoop() {
    if (!raf) raf = requestAnimationFrame(loop);
  }

  function burst(x, y, { count = 26, colors = palette(), spread = 1, shape = 'mix', power = 1 } = {}) {
    if (!prefs.particles) return;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const sp = (2.2 + Math.random() * 4.2) * power;
      parts.push({
        x, y,
        vx: Math.cos(ang) * sp * spread,
        vy: Math.sin(ang) * sp * spread - 2.2 * power,
        life: 1,
        decay: 0.014 + Math.random() * 0.02,
        size: 2 + Math.random() * 3.5,
        color: colors[i % colors.length],
        rot: Math.random() * 6.28,
        vr: (Math.random() - 0.5) * 0.3,
        kind: shape === 'mix' ? (Math.random() < 0.45 ? 'star' : 'px') : shape
      });
    }
    ensureLoop();
  }

  function floatText(x, y, text, color) {
    if (!prefs.particles) return;
    parts.push({ x, y, vx: 0, vy: -1.15, life: 1, decay: 0.016, text, color: color || palette()[0], kind: 'text', size: 13 });
    ensureLoop();
  }

  function drawStar(g, r) {
    g.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      g.lineTo(Math.cos(a + Math.PI / 4) * r * 0.35, Math.sin(a + Math.PI / 4) * r * 0.35);
    }
    g.closePath();
    g.fill();
  }

  function loop() {
    c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    c2d.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(p => p.life > 0);
    for (const p of parts) {
      if (p.kind !== 'text') {
        p.vy += 0.16;
        p.vx *= 0.985;
      }
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr || 0;
      p.life -= p.decay;
      c2d.save();
      c2d.globalAlpha = Math.max(0, p.life);
      c2d.translate(p.x, p.y);
      c2d.fillStyle = p.color;
      if (p.kind === 'text') {
        c2d.font = `700 ${p.size}px system-ui, sans-serif`;
        c2d.textAlign = 'center';
        c2d.shadowColor = p.color;
        c2d.shadowBlur = 8;
        c2d.fillText(p.text, 0, 0);
      } else if (p.kind === 'star') {
        c2d.rotate(p.rot);
        c2d.shadowColor = p.color;
        c2d.shadowBlur = 6;
        drawStar(c2d, p.size * 1.6);
      } else if (p.kind === 'heart') {
        c2d.font = `${Math.round(p.size * 4)}px system-ui`;
        c2d.textAlign = 'center';
        c2d.fillText('♥', 0, 0);
      } else {
        c2d.rotate(p.rot);
        const s = Math.max(2, Math.round(p.size));
        c2d.fillRect(-s / 2, -s / 2, s, s);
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
  const burstAt = (el, opts) => {
    if (!el) return;
    const { x, y } = centerOf(el);
    burst(x, y, opts);
  };
  function restartClass(el, cls) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }
  const shake = (el = document.querySelector('.studio')) => restartClass(el, 'fx-shake');
  const pulse = el => restartClass(el, 'fx-pulse');

  /* ---------- Global tactile press: ripple + tick + spring ---------- */
  const INTERACTIVE = '.btn, .tab-btn, .wp-card, .preset-chip, .theme-pill, .mode-btn, .link-btn, .fx-tap';
  let lastPoint = { x: innerWidth / 2, y: 120 };

  document.addEventListener('pointerdown', e => {
    lastPoint = { x: e.clientX, y: e.clientY };
    const el = e.target.closest(INTERACTIVE);
    if (!el || el.disabled) return;
    const r = el.getBoundingClientRect();
    const size = Math.max(r.width, r.height) * 2.2;
    const rip = document.createElement('span');
    rip.className = 'fx-ripple';
    rip.style.width = rip.style.height = size + 'px';
    rip.style.left = (e.clientX - r.left - size / 2) + 'px';
    rip.style.top = (e.clientY - r.top - size / 2) + 'px';
    el.appendChild(rip);
    setTimeout(() => rip.remove(), 650);
    sound(el.classList.contains('tab-btn') ? 'tab' : el.classList.contains('wp-card') ? 'select' : 'tick');
    if (navigator.vibrate) { try { navigator.vibrate(8); } catch {} }
  }, { passive: true });

  /* ---------- React to studio-wide toasts ---------- */
  bus.addEventListener('toast', e => {
    const { kind } = e.detail || {};
    if (kind === 'success') {
      sound('success');
      burst(lastPoint.x, lastPoint.y, { count: 38, power: 1.15 });
      floatText(lastPoint.x, lastPoint.y - 14, '+3 ✦');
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
