import { createInterface } from 'node:readline';
import * as BC from '../sidecars/theme_studio/clawd-engine.mjs';

const LEGACY_CREW_MAP = {
  wizard: 'wizards',
  pirate: 'pirates',
  detective: 'gentlemen',
  chef: 'kitchen',
  astronaut: 'space'
};

function resolveEveryone(crewKey) {
  const key = LEGACY_CREW_MAP[crewKey] || crewKey;
  const crew = key && key !== 'none' ? BC.CREWS[key] : null;
  if (!crew) return BC.everyoneFrom(undefined);
  return BC.everyoneFrom({ him: crew.him, minis: crew.minis });
}

const ROOM = 2;
const state = {
  act: 'idle',
  task: 'code',
  computer: 0,
  helpers: [],
  born: 0,
  mail: [],
  spent: undefined
};
let mailSeq = 0;
let crewKey = 'none';
let live = BC.begin({ ...state }, resolveEveryone(crewKey), 0, ROOM, {}, Date.now(), {});

function drawCurrent() {
  BC.paint.isCoarse = false;
  BC.paint.isCoarsest = false;
  BC.greet(live, false);
  const helpers = BC.typing(live);
  const parts = BC.frame(
    live.scene,
    BC.timeOf(live),
    live.computer,
    live.shown,
    { helpers, room: ROOM, most: live.most, swarm: live.swarm, tiny: live.tiny },
    BC.dropOf(live),
    BC.idleOf(live),
    live.lids.shut > 0,
    BC.betweenOf(live)
  );
  return BC.fitting(parts);
}

function applyCommand(msg) {
  if (!msg || typeof msg !== 'object') return;
  if (typeof msg.crew === 'string' && msg.crew !== crewKey) {
    crewKey = msg.crew;
    live.wants = resolveEveryone(crewKey);
  }
  let changed = false;
  if (typeof msg.act === 'string' && msg.act !== state.act) {
    state.act = msg.act;
    if (['code', 'command', 'read', 'web', 'reply'].includes(msg.act)) state.task = msg.act;
    if (msg.act === 'spent') {
      state.spent = {
        how: msg.spentHow || 'nightcap',
        isAtDesk: false,
        from: Date.now() - 60000,
        ...(msg.resetAt ? { until: msg.resetAt } : {})
      };
    } else {
      state.spent = undefined;
    }
    changed = true;
  }
  if (Number.isInteger(msg.helperCount)) {
    const n = Math.max(0, Math.min(ROOM, msg.helperCount));
    if (n !== state.helpers.length) {
      if (n > state.helpers.length) {
        const next = [...state.helpers];
        while (next.length < n) { state.born += 1; next.push(state.born); }
        state.helpers = next;
      } else {
        state.helpers = state.helpers.slice(0, n);
      }
      changed = true;
    }
  }
  if (msg.plane) {
    mailSeq += 1;
    const target = state.helpers.length > 0 ? state.helpers[mailSeq % state.helpers.length] : undefined;
    state.mail = [...state.mail.slice(-4), { id: mailSeq, way: 'out', ...(target !== undefined ? { to: target } : {}) }];
    changed = true;
  }
  let gracefulDismiss = false;
  if (msg.dismiss || msg.dismissNow) {
    state.helpers = [];
    state.mail = [];
    gracefulDismiss = true;
    changed = true;
  }
  if (changed) {
    live.now = Date.now();
    BC.hear(live, { ...state });
    if (gracefulDismiss && live.helpers.length > 0) {
      // Stagger outermost mini Clawds first: instant happy ^ ^ hop + golden sparkles + smooth sink below horizon!
      const ordered = [...live.helpers].sort((a, b) => (b.place ?? 0) - (a.place ?? 0));
      ordered.forEach((h, idx) => {
        delete h.cut;
        delete h.reads;
        h._fastDismiss = true;
        h.leaving = Math.max(h.leaving ?? 0, idx === 0 ? 2.4 : Math.max(0, 2.4 - idx * 2.4));
      });
    }
  }
  if (msg.click && Number.isFinite(msg.click.x) && Number.isFinite(msg.click.y)) {
    const ev = {
      x: Math.floor(msg.click.x / BC.PER_COLUMN),
      y: Math.floor(msg.click.y / BC.PER_ROW),
      fine: { x: msg.click.x / BC.PER_COLUMN, y: msg.click.y / BC.PER_ROW }
    };
    BC.press(live, ROOM, ev, () => drawCurrent(), () => {});
  }
}

// Synchronous snapshot mode for visual QA verification
if (process.argv.includes('--snapshot')) {
  const idx = process.argv.indexOf('--snapshot');
  const spec = JSON.parse(process.argv[idx + 1] || '{}');
  crewKey = spec.crew || 'pirates';
  const helpers = Array.from({ length: Math.min(ROOM, Number(spec.helperCount || 0)) }, (_, i) => i + 1);
  const act = spec.act || 'code';
  const doing = {
    act,
    task: ['code', 'command', 'read', 'web', 'reply'].includes(act) ? act : 'code',
    computer: Number(spec.computer || 0),
    helpers,
    born: helpers.length,
    ...(spec.plane ? { mail: [{ id: 1, way: 'out', ...(helpers[0] ? { to: helpers[0] } : {}) }] } : {}),
    ...(act === 'spent' ? { spent: { how: spec.spentHow || 'nightcap', isAtDesk: false, from: Date.now() - 120000, until: Date.now() + 3600000 } } : {})
  };
  live = BC.begin(doing, resolveEveryone(crewKey), 0, ROOM, {}, Date.now(), {});
  const ticks = Number(spec.frames || 95);
  for (let i = 0; i < ticks; i++) {
    live.now = Date.now();
    if (spec.plane && i === Math.max(20, ticks - 16)) {
      BC.hear(live, { ...doing, mail: [{ id: 2, way: 'out', ...(helpers[0] ? { to: helpers[0] } : {}) }] });
    }
    if (i % BC.FRAMES_PER_TICK === 0) BC.tick(live, true, ROOM);
    BC.deliver(live, ROOM, false);
    BC.move(live, ROOM, false);
    BC.step(live, false);
  }
  process.stdout.write(JSON.stringify(drawCurrent()));
  process.exit(0);
}

// Persistent streaming worker mode for WPF Floating Desktop Clawd
const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', line => {
  const trimmed = line.replace(/^\uFEFF/, '').trim();
  if (!trimmed) return;
  try { applyCommand(JSON.parse(trimmed)); } catch {}
});
rl.on('close', () => process.exit(0));

let frameIdx = 0;
let lastKey = '';
const STEP_MS = 50; // smooth 20fps streaming, tiny CPU
setInterval(() => {
  live.now = Date.now();
  // Crisp ~1.35s tempo for explicit squad farewell (happy hop + sparkles + smooth glide beneath horizon)
  for (const h of live.helpers) {
    if (h._fastDismiss && h.leaving !== undefined && h.leaving < 13) {
      h.leaving += 0.30;
    }
  }
  frameIdx = (frameIdx + 1) % 2;
  if (frameIdx === 0) BC.tick(live, true, ROOM);
  BC.deliver(live, ROOM, false);
  BC.move(live, ROOM, false);
  BC.step(live, false);
  const parts = drawCurrent();
  const key = JSON.stringify(parts);
  if (key !== lastKey) {
    lastKey = key;
    process.stdout.write(key + '\n');
  }
}, STEP_MS);
