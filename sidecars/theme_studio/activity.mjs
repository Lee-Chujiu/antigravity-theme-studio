import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const BRAIN_ROOTS = [
  join(homedir(), '.gemini', 'antigravity', 'brain'),
  join(homedir(), '.gemini', 'antigravity-cli', 'brain'),
  join(homedir(), '.gemini', 'antigravity-ide', 'brain')
];

// Per-file parsed summary cache keyed by absolute path -> { mtimeMs, size, entries }
const fileCache = new Map();

function prettyModel(raw) {
  const s = String(raw || '').trim();
  if (!s) return '未知模型';
  const low = s.toLowerCase();
  if (low.includes('orchestrator')) return 'Orchestrator';
  if (low.includes('neon')) return 'Gemini 4 Neon';
  if (low.includes('carbon')) return 'Gemini 4 Carbon';
  if (low.includes('helium')) return 'Gemini 4 Helium';
  if (low.includes('hydrogen')) return 'Gemini 4 Hydrogen';
  if (low.includes('opus')) return 'Claude Opus';
  if (low.includes('sonnet')) return 'Claude Sonnet';
  if (low.includes('haiku')) return 'Claude Haiku';
  if (low.includes('gpt')) return s.toUpperCase().slice(0, 14);
  return s.replace(/^models\//, '').slice(0, 18);
}

function parseTranscriptFile(filePath, mtimeMs, size) {
  const cached = fileCache.get(filePath);
  if (cached && cached.mtimeMs === mtimeMs && cached.size === size) {
    return cached.entries;
  }
  const entries = [];
  let text = '';
  try {
    text = readFileSync(filePath, 'utf8');
  } catch {
    return entries;
  }
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || line[0] !== '{') continue;
    let obj;
    try { obj = JSON.parse(line); } catch { continue; }
    const type = obj.type || '';
    if (type !== 'PLANNER_RESPONSE' && type !== 'USER_INPUT') continue;
    const ts = Date.parse(obj.created_at || obj.timestamp || '');
    if (!Number.isFinite(ts)) continue;
    if (type === 'USER_INPUT') {
      entries.push({ ts, kind: 'user', steps: 0, tools: 0, inTok: 0, cacheTok: 0, outTok: 0, model: '' });
    } else {
      const inTok = Math.max(0, Number(obj.input_tokens) || 0);
      const cacheTok = Math.max(0, Number(obj.cache_read_tokens) || 0);
      const outTok = Math.max(0, Number(obj.output_tokens) || 0);
      const tools = Array.isArray(obj.tool_calls) ? obj.tool_calls.length : 0;
      entries.push({
        ts,
        kind: 'step',
        steps: 1,
        tools,
        inTok,
        cacheTok,
        outTok,
        model: prettyModel(obj.model)
      });
    }
  }
  // Keep cache bounded so memory stays tiny
  if (fileCache.size > 400) {
    const firstKey = fileCache.keys().next().value;
    if (firstKey) fileCache.delete(firstKey);
  }
  fileCache.set(filePath, { mtimeMs, size, entries });
  return entries;
}

function localDayStartMs(nowDate) {
  return new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate()).getTime();
}

function findMostRecentConversationId() {
  let bestId = '', bestMtime = 0;
  for (const root of BRAIN_ROOTS) {
    if (!existsSync(root)) continue;
    let dirs = [];
    try { dirs = readdirSync(root); } catch { continue; }
    for (const dir of dirs) {
      const tp = join(root, dir, '.system_generated', 'logs', 'transcript.jsonl');
      if (!existsSync(tp)) continue;
      try {
        const mt = statSync(tp).mtimeMs;
        if (mt > bestMtime) { bestMtime = mt; bestId = dir; }
      } catch {}
    }
  }
  return bestId;
}

export function readActivityStats({ range = 'today', conversationId = '' } = {}) {
  const now = new Date();
  const nowMs = now.getTime();
  const todayStart = localDayStartMs(now);
  const weekStart = todayStart - 6 * 86400000;

  const targetConvId = range === 'session' ? (conversationId || findMostRecentConversationId()) : '';
  const isSession = range === 'session' && Boolean(targetConvId);
  const isWeek = range === '7d';
  const cutoffMs = isSession ? 0 : isWeek ? weekStart : todayStart;

  const seenPaths = new Set();
  const activeConvs = new Set();
  const modelMap = new Map();

  // Sparkline buckets: 24 hours for 'today', 7 days for '7d', 12 timeline slots for 'session'
  const bucketCount = isWeek ? 7 : isSession ? 12 : 24;
  const buckets = Array.from({ length: bucketCount }, () => ({ steps: 0, tokens: 0 }));

  let steps = 0;
  let userTurns = 0;
  let toolCalls = 0;
  let inputTokens = 0;
  let cacheReadTokens = 0;
  let outputTokens = 0;
  const sessionEvents = [];

  for (const root of BRAIN_ROOTS) {
    if (!existsSync(root)) continue;
    let dirs = [];
    try {
      dirs = isSession ? [targetConvId] : readdirSync(root);
    } catch { continue; }

    for (const dir of dirs) {
      if (!dir || dir.includes('..') || dir.includes('/') || dir.includes('\\')) continue;
      const tp = resolve(join(root, dir, '.system_generated', 'logs', 'transcript.jsonl'));
      if (seenPaths.has(tp) || !existsSync(tp)) continue;
      seenPaths.add(tp);

      let st;
      try { st = statSync(tp); } catch { continue; }
      if (!isSession && st.mtimeMs < cutoffMs) continue;

      const entries = parseTranscriptFile(tp, st.mtimeMs, st.size);
      for (const e of entries) {
        if (!isSession && e.ts < cutoffMs) continue;
        activeConvs.add(dir);
        if (e.kind === 'user') {
          userTurns += 1;
          continue;
        }
        steps += e.steps;
        toolCalls += e.tools;
        inputTokens += e.inTok;
        cacheReadTokens += e.cacheTok;
        outputTokens += e.outTok;
        const tot = e.inTok + e.cacheTok + e.outTok;

        const m = modelMap.get(e.model) || { name: e.model, steps: 0, tools: 0, tokens: 0, outputTokens: 0 };
        m.steps += e.steps;
        m.tools += e.tools;
        m.tokens += tot;
        m.outputTokens += e.outTok;
        modelMap.set(e.model, m);

        if (isSession) {
          sessionEvents.push({ ts: e.ts, steps: e.steps, tokens: tot });
        } else if (isWeek) {
          const dayIdx = Math.max(0, Math.min(6, Math.floor((e.ts - weekStart) / 86400000)));
          buckets[dayIdx].steps += e.steps;
          buckets[dayIdx].tokens += tot;
        } else {
          const hr = new Date(e.ts).getHours();
          if (hr >= 0 && hr < 24) {
            buckets[hr].steps += e.steps;
            buckets[hr].tokens += tot;
          }
        }
      }
    }
  }

  if (isSession && sessionEvents.length) {
    const chunk = Math.max(1, Math.ceil(sessionEvents.length / bucketCount));
    for (let i = 0; i < sessionEvents.length; i++) {
      const idx = Math.min(bucketCount - 1, Math.floor(i / chunk));
      buckets[idx].steps += sessionEvents[i].steps;
      buckets[idx].tokens += sessionEvents[i].tokens;
    }
  }

  const totalTokens = inputTokens + cacheReadTokens + outputTokens;
  const billedInputTotal = inputTokens + cacheReadTokens;
  const cacheHitRate = billedInputTotal > 0 ? Math.round((cacheReadTokens / billedInputTotal) * 100) : 0;
  const models = [...modelMap.values()].sort((a, b) => b.steps - a.steps || b.tokens - a.tokens).slice(0, 4);

  const dayLabels = [];
  if (isWeek) {
    const wk = ['日', '一', '二', '三', '四', '五', '六'];
    for (let i = 0; i < 7; i++) {
      const d = new Date(weekStart + i * 86400000);
      dayLabels.push(i === 6 ? '今' : `周${wk[d.getDay()]}`);
    }
  }

  return {
    range: isSession ? 'session' : isWeek ? '7d' : 'today',
    updatedAt: nowMs,
    steps,
    userTurns,
    toolCalls,
    conversations: activeConvs.size,
    tokens: {
      total: totalTokens,
      input: inputTokens,
      cacheRead: cacheReadTokens,
      output: outputTokens,
      cacheHitRate
    },
    models,
    buckets,
    dayLabels,
    currentHour: now.getHours()
  };
}
