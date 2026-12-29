import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildLivingElementThemeJson, getElementByKey, resolveElementFromModel } from '../sidecars/theme_studio/elements.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const PLUGIN_ROOT = resolve(HERE, '..');
const RUNTIME_DIR = join(PLUGIN_ROOT, '.runtime');
const PREFS_FILE = join(RUNTIME_DIR, 'prefs.json');
const MODEL_STATE_FILE = join(RUNTIME_DIR, 'model-state.json');
const THEMES_DIR = join(PLUGIN_ROOT, 'themes');

function writeAtomic(filePath, content) {
  mkdirSync(dirname(filePath), { recursive: true });
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  writeFileSync(tmp, content, 'utf8');
  renameSync(tmp, filePath);
}

function readJson(filePath, fallback) {
  try { return JSON.parse(readFileSync(filePath, 'utf8')); } catch { return fallback; }
}

function applyElementToLivingThemes(elementKey) {
  const elem = getElementByKey(elementKey);
  const hasWp = existsSync(join(PLUGIN_ROOT, elem.wallpaperSrc));
  for (const [mode, fileName] of [['dark', '00-diy-studio.json'], ['light', '00b-diy-studio-light.json']]) {
    const json = buildLivingElementThemeJson(elem, mode, hasWp);
    writeAtomic(join(THEMES_DIR, fileName), JSON.stringify(json, null, 2) + '\n');
  }
}

try {
  const raw = readFileSync(0, 'utf8').replace(/^\uFEFF/, '');
  if (!raw.trim()) process.exit(0);
  const payload = JSON.parse(raw);
  const event = String(payload.hookEventName || '');
  const convId = payload.conversationId || payload.conversation_id || '';
  const rootId = payload.rootConversationId || payload.root_conversation_id || '';
  const parentId = payload.parentConversationId || payload.parent_conversation_id || '';
  const isChild = Boolean(parentId || payload.isSubagent === true || (rootId && convId && rootId !== convId));

  const prev = readJson(MODEL_STATE_FILE, {});
  const now = Date.now();
  const toolName = String(payload.toolCall?.name || '').toLowerCase()
    .replace(/^(?:client:|mcp:[^:]+:|default_api:|cortex_step_type_)+/, '');

  // Prune stale subagents (> 25s without activity)
  const subagents = {};
  for (const [sid, info] of Object.entries(prev.subagents || {})) {
    if (info && info.updatedAt && (now - info.updatedAt) < 25000) subagents[sid] = info;
  }

  // Child subagent event -> spawn/update/remove Mini Desk Fox without hijacking main model theme!
  if (isChild) {
    const key = convId || `child-${now}`;
    if (event === 'Stop') {
      delete subagents[key];
    } else {
      delete subagents.pending;
      subagents[key] = { id: key, tool: toolName || 'thinking', updatedAt: now };
    }
    writeAtomic(MODEL_STATE_FILE, JSON.stringify({ ...prev, subagents, updatedAt: now }, null, 2) + '\n');
    process.exit(0);
  }

  const modelName = String(payload.modelName || '').trim();
  const resolvedElement = (event === 'SessionStart' || event === 'PreInvocation')
    ? (resolveElementFromModel(modelName) || prev.elementKey || 'atelier')
    : (prev.elementKey || 'atelier');

  let workState = prev.workState || 'idle';
  if (event === 'PreInvocation' || event === 'PreToolUse' || event === 'PostToolUse') workState = 'running';
  else if (event === 'Stop' || event === 'SessionStart') workState = 'idle';

  // Map tool to authentic busy-clawd acts: command | code | read | web | reply
  let workPhase = prev.workPhase || 'code';
  if (toolName) {
    if (/run_command|command_status|send_command|terminal|shell|bash|exec/.test(toolName)) workPhase = 'command';
    else if (/search_web|read_url|browser|fetch|web/.test(toolName)) workPhase = 'web';
    else if (/read|view|grep|find|list|doc|inspect/.test(toolName)) workPhase = 'read';
    else if (/edit|write|replace|create|patch|save/.test(toolName)) workPhase = 'code';
    else workPhase = 'reply';
  }
  let lastPaperPlaneAt = prev.lastPaperPlaneAt || 0;
  if (event === 'PreToolUse' && /send_message|invoke_subagent|swarm/.test(toolName)) {
    lastPaperPlaneAt = now;
    if (/invoke_subagent|swarm/.test(toolName) && Object.keys(subagents).length === 0) {
      subagents.pending = { id: 'pending', tool: 'spawn', updatedAt: now };
    }
  }
  if (event === 'Stop') {
    delete subagents.pending;
  }

  const next = {
    conversationId: convId || prev.conversationId || '',
    modelName: modelName && modelName !== 'auto' ? modelName : (prev.modelName || ''),
    elementKey: resolvedElement,
    workState,
    workPhase,
    tool: toolName || null,
    subagents,
    lastPaperPlaneAt,
    event,
    updatedAt: now
  };
  writeAtomic(MODEL_STATE_FILE, JSON.stringify(next, null, 2) + '\n');

  // Optional (NOT forced!) model-driven theme auto-sync:
  // Only updates the dedicated living preset `Elements · 随模型换装` when user opted in.
  if (event === 'SessionStart' || event === 'PreInvocation') {
    const prefs = readJson(PREFS_FILE, {});
    if (prefs.autoSwitchByModel === true && resolvedElement && resolvedElement !== prefs.lastAutoElement) {
      applyElementToLivingThemes(resolvedElement);
      writeAtomic(PREFS_FILE, JSON.stringify({ ...prefs, lastAutoElement: resolvedElement }, null, 2) + '\n');
    }
  }
} catch {
  // Observer-only hook: never block agent execution or emit malformed stdout
}
process.exit(0);
