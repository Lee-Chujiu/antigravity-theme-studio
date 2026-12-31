// Antigravity Theme Studio — Copyright (c) 2026 Lee-Chujiu (初九)
// Licensed under CC BY-NC-SA 4.0 (Non-Commercial, Attribution Required): https://github.com/Lee-Chujiu/antigravity-theme-studio
// Graceful pixel farewell choreography:
//   Small mini Clawd leaps in a parabolic arc onto Medium mini Clawd's head,
//   then the stacked duo leaps together BEHIND Big Clawd's back and vanishes with sparkles!
(function (root) {
  'use strict';

  const HEIGHT = 48;
  const HELPER_ZONE_X = 76;
  const SPARKLE_GOLD = '#f2bd4b';
  const DUST_WARM = '#c9b8a3';
  const CLAWD_TERRA = '#d97757';

  const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
  const easeOutQuad = t => 1 - (1 - t) * (1 - t);
  const easeInQuad = t => t * t;
  const easeInOutSine = t => 0.5 - 0.5 * Math.cos(Math.PI * t);
  const arc4 = t => 4 * t * (1 - t);
  const snapHalf = v => Math.round(v * 2) / 2;

  function sliceHelperSprites(parts) {
    const smallBody = [];
    const smallLaptop = [];
    const medBody = [];
    const medLaptop = [];

    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (!p || p.length < 5) continue;
      const [x, y, w, h] = p;
      const cx = x + w * 0.5;
      if (cx >= HELPER_ZONE_X) continue;
      if (cx < 38) {
        if (x >= 16 && y >= 32) smallLaptop.push(p);
        else smallBody.push(p);
      } else {
        if (x >= 54 && y >= 32) medLaptop.push(p);
        else medBody.push(p);
      }
    }

    const bounds = (rects, fallbackCx) => {
      if (!rects.length) return { cx: fallbackCx, topY: 36, bottomY: HEIGHT };
      let minX = 999, maxX = -999, minY = 999, maxY = -999;
      for (let i = 0; i < rects.length; i++) {
        const [x, y, w, h] = rects[i];
        if (x < minX) minX = x;
        if (x + w > maxX) maxX = x + w;
        if (y < minY) minY = y;
        if (y + h > maxY) maxY = y + h;
      }
      return { cx: (minX + maxX) * 0.5, topY: minY, bottomY: Math.min(HEIGHT, maxY) };
    };

    return {
      smallBody,
      smallLaptop,
      smallMeta: bounds(smallBody, 9),
      medBody,
      medLaptop,
      medMeta: bounds(medBody, 47)
    };
  }

  function findBigClawdAnchor(mainParts) {
    let minX = 999, maxX = -999, minY = 999;
    let foundTerra = false;
    for (let i = 0; i < mainParts.length; i++) {
      const [x, y, w, h, col] = mainParts[i];
      if (x < HELPER_ZONE_X) continue;
      if (String(col).toLowerCase() === CLAWD_TERRA && w >= 4 && y >= 22) {
        foundTerra = true;
        if (x < minX) minX = x;
        if (x + w > maxX) maxX = x + w;
        if (y < minY) minY = y;
      }
    }
    if (foundTerra && maxX > minX) {
      return { cx: (minX + maxX) * 0.5, topY: minY };
    }
    return { cx: 111, topY: 28 };
  }

  function transformRects(rects, anchorX, anchorY, sx, sy, targetX, targetY, out, clipYMax = HEIGHT) {
    for (let i = 0; i < rects.length; i++) {
      const [x, y, w, h, col] = rects[i];
      const nx = snapHalf(targetX + (x - anchorX) * sx);
      const ny = snapHalf(targetY + (y - anchorY) * sy);
      const nw = Math.max(0.5, snapHalf(w * sx));
      const nh = Math.max(0.5, snapHalf(h * sy));
      const top = Math.max(0, ny);
      const bot = Math.min(clipYMax, ny + nh);
      if (nw > 0 && bot > top) {
        out.push([nx, top, nw, snapHalf(bot - top), col]);
      }
    }
  }

  function addSparkles(out, cx, cy, u, radiusX = 9, radiusY = 7) {
    if (u <= 0 || u >= 1) return;
    const ease = easeOutQuad(u);
    const sz = u > 0.65 ? 1 : 1.5;
    const pts = [
      [-radiusX, -radiusY * 0.55],
      [0, -radiusY],
      [radiusX, -radiusY * 0.55]
    ];
    for (let i = 0; i < pts.length; i++) {
      const px = snapHalf(cx + pts[i][0] * ease);
      const py = snapHalf(cy + pts[i][1] * ease);
      if (py >= 0 && py + sz <= HEIGHT) {
        out.push([px, py, sz, sz, SPARKLE_GOLD]);
      }
    }
  }

  function addDustPuff(out, cx, baseY, u) {
    if (u <= 0 || u >= 1) return;
    const spread = 5 * easeOutQuad(u);
    const lift = 2.5 * easeOutQuad(u);
    const sz = u > 0.6 ? 1 : 1.5;
    out.push([snapHalf(cx - 3 - spread), snapHalf(baseY - 1.5 - lift), sz, sz, DUST_WARM]);
    out.push([snapHalf(cx + 2 + spread), snapHalf(baseY - 1.5 - lift), sz, sz, DUST_WARM]);
  }

  function createSquadFarewell() {
    let seq = null;

    function start(currentParts, nowMs = Date.now()) {
      const sliced = sliceHelperSprites(currentParts || []);
      const hasSmall = sliced.smallBody.length > 0;
      const hasMed = sliced.medBody.length > 0;
      if (!hasSmall && !hasMed) {
        seq = null;
        return false;
      }
      seq = {
        startedAt: nowMs,
        mode: (hasSmall && hasMed) ? 'stack' : 'single',
        durationMs: (hasSmall && hasMed) ? 1680 : 1080,
        ...sliced
      };
      return true;
    }

    function cancel() {
      seq = null;
    }

    function isActive(nowMs = Date.now()) {
      if (!seq) return false;
      if (nowMs - seq.startedAt >= seq.durationMs) {
        seq = null;
        return false;
      }
      return true;
    }

    function compose(mainParts, nowMs = Date.now()) {
      if (!seq) return mainParts;
      const t = nowMs - seq.startedAt;
      if (t >= seq.durationMs) {
        seq = null;
        return mainParts;
      }

      const big = findBigClawdAnchor(mainParts);
      const behind = [];
      const front = [];

      // 0..220ms: mini laptops smoothly sink below horizon
      if (t < 240) {
        const lu = clamp01(t / 220);
        const drop = 18 * easeInQuad(lu);
        if (seq.smallLaptop.length) {
          transformRects(seq.smallLaptop, 0, 0, 1, 1, 0, drop, front);
        }
        if (seq.medLaptop.length) {
          transformRects(seq.medLaptop, 0, 0, 1, 1, 0, drop, front);
        }
      }

      if (seq.mode === 'single') {
        const body = seq.medBody.length ? seq.medBody : seq.smallBody;
        const meta = seq.medBody.length ? seq.medMeta : seq.smallMeta;
        if (t < 180) {
          // Anticipation crouch
          const u = clamp01(t / 180);
          const sy = 1 - 0.16 * Math.sin(u * Math.PI);
          const sx = 1 + 0.10 * Math.sin(u * Math.PI);
          transformRects(body, meta.cx, meta.bottomY, sx, sy, meta.cx, meta.bottomY, front);
        } else if (t < 760) {
          // Arc straight behind Big Clawd's back!
          const u = clamp01((t - 180) / 580);
          if (u < 0.25) addDustPuff(front, meta.cx, meta.bottomY, u / 0.25);
          const px = meta.cx + (big.cx - meta.cx) * easeInOutSine(u);
          const arcY = -19 * arc4(u);
          const tuck = u > 0.58 ? 22 * easeInQuad((u - 0.58) / 0.42) : 0;
          const sy = u < 0.2 ? 1.12 : 1.0;
          const sx = u < 0.2 ? 0.92 : 1.0;
          const layer = u >= 0.42 ? behind : front;
          const clipY = u > 0.72 ? 43 : HEIGHT;
          transformRects(body, meta.cx, meta.bottomY, sx, sy, px, meta.bottomY + arcY + tuck, layer, clipY);
        }
        if (t >= 700 && t < 1020) {
          addSparkles(front, big.cx, Math.max(10, big.topY - 2), clamp01((t - 700) / 320), 11, 7);
        }
        return [...behind, ...mainParts, ...front];
      }

      // === MODE 'stack': Small (#2) -> jumps onto Medium (#1) -> stacked duo jumps BEHIND Big Clawd! ===
      const sm = seq.smallMeta;
      const md = seq.medMeta;
      // Distinct size hierarchy: Small (0.86x) -> Medium (1.10x) -> Big (Main Clawd)
      const smBase = 0.86;
      const mdBase = 1.10;
      const mdVisualHeight = Math.max(10, (md.bottomY - Math.max(29, md.topY + 1)) * mdBase);
      const stackSeatOffsetY = -Math.min(13.5, Math.max(9.5, mdVisualHeight * 0.78));

      if (t < 210) {
        // Phase 0: Small crouches to jump, Medium gently puffs up to catch it!
        const u = clamp01(t / 210);
        const smSquash = Math.sin(u * Math.PI);
        const mdGrow = 1 + (mdBase - 1) * easeOutQuad(u);
        transformRects(seq.medBody, md.cx, md.bottomY, mdGrow, mdGrow, md.cx, md.bottomY, front);
        transformRects(
          seq.smallBody, sm.cx, sm.bottomY,
          smBase * (1 + 0.12 * smSquash), smBase * (1 - 0.18 * smSquash),
          sm.cx, sm.bottomY, front
        );
      } else if (t < 640) {
        // Phase 1: Small arcs gracefully onto Medium's head!
        const u = clamp01((t - 210) / 430);
        if (u < 0.28) addDustPuff(front, sm.cx, sm.bottomY, u / 0.28);
        const sxPos = sm.cx + (md.cx - sm.cx) * easeInOutSine(u);
        const startY = sm.bottomY;
        const endY = md.bottomY + stackSeatOffsetY;
        const linY = startY + (endY - startY) * u;
        const arcY = -16 * arc4(u);
        const stretch = 1 + 0.14 * Math.sin(u * Math.PI);
        transformRects(seq.medBody, md.cx, md.bottomY, mdBase, mdBase, md.cx, md.bottomY, front);
        transformRects(
          seq.smallBody, sm.cx, sm.bottomY,
          smBase * (2 - stretch) * 0.96, smBase * stretch,
          sxPos, linY + arcY, front
        );
      } else if (t < 860) {
        // Phase 2: Impact squash + 3 golden sparkles + joint crouch before big leap!
        const u = clamp01((t - 640) / 220);
        // Two-beat bounce: impact squash (0..0.45), then takeoff crouch (0.55..1.0)
        const squash = u < 0.48
          ? Math.sin((u / 0.48) * Math.PI) * 0.20
          : Math.sin(((u - 0.48) / 0.52) * Math.PI) * 0.16;
        const mdSy = mdBase * (1 - squash);
        const mdSx = mdBase * (1 + squash * 0.65);
        const seatY = md.bottomY + stackSeatOffsetY * (1 - squash);
        transformRects(seq.medBody, md.cx, md.bottomY, mdSx, mdSy, md.cx, md.bottomY, front);
        transformRects(
          seq.smallBody, sm.cx, sm.bottomY,
          smBase * (1 + squash * 0.45), smBase * (1 - squash * 0.65),
          md.cx, seatY, front
        );
        addSparkles(front, md.cx, Math.max(8, seatY - 12), clamp01(u / 0.85), 9, 6);
      } else if (t < 1420) {
        // Phase 3: Stacked duo leaps TOGETHER in a big parabolic arc right BEHIND Big Clawd!
        const u = clamp01((t - 860) / 560);
        if (u < 0.22) addDustPuff(front, md.cx, md.bottomY, u / 0.22);
        const px = md.cx + (big.cx - md.cx) * easeInOutSine(u);
        const arcY = -20 * arc4(u);
        // Once they pass behind Big Clawd (u >= 0.42), render BEHIND mainParts and glide down behind his body!
        const tuck = u > 0.48 ? 26 * easeInQuad((u - 0.48) / 0.52) : 0;
        // Small rides playfully 1.8px aloft at apex, then tucks snugly behind Medium as they drop behind Big Clawd
        const smRideOffset = stackSeatOffsetY - 1.8 * arc4(u) + (u > 0.50 ? 11 * easeInQuad((u - 0.50) / 0.50) : 0);
        const layer = u >= 0.42 ? behind : front;
        const clipY = u > 0.72 ? 43 : HEIGHT;
        const stretch = u < 0.32 ? (1 + 0.10 * Math.sin((u / 0.32) * Math.PI)) : 1.0;

        // Draw Small behind Medium when tucking behind Big Clawd so nothing peeks above Big Clawd's head or below torso
        transformRects(
          seq.smallBody, sm.cx, sm.bottomY,
          smBase, smBase * stretch,
          px, md.bottomY + arcY + smRideOffset + tuck, layer, clipY
        );
        transformRects(
          seq.medBody, md.cx, md.bottomY,
          mdBase, mdBase * stretch,
          px, md.bottomY + arcY + tuck, layer, clipY
        );
      }

      // Phase 4: Sparkle burst behind Big Clawd's shoulders as the duo disappears behind him!
      if (t >= 1300 && t < 1660) {
        const su = clamp01((t - 1300) / 360);
        addSparkles(front, big.cx, Math.max(8, big.topY - 2), su, 12, 8);
      }

      return [...behind, ...mainParts, ...front];
    }

    return { start, cancel, isActive, compose };
  }

  const api = { createSquadFarewell };
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.SquadFarewell = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
