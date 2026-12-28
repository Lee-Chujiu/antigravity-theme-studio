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
  for (const [mode, fileName] of [['dark', '00-elements-sync.json'], ['light', '00b-elements-sync-light.json']]) {
    const json = buildLivingElementThemeJson(elem, mode, hasWp);
    writeAtomic(join(THEMES_DIR, fileName), JSON.stringify(json, null, 2) + '\n');
  }
}

try {
  const raw = readFileSync(0, 'utf8');
  if (!raw.trim()) process.exit(0);
  const payload = JSON.parse(raw);
  const event = String(payload.hookEventName || '');
  const convId = payload.conversationId || payload.conversation_id || '';
  const rootId = payload.rootConversationId || payload.root_conversation_id || '';
  const parentId = payload.parentConversationId || payload.parent_conversation_id || '';
  const isChild = Boolean(parentId || payload.isSubagent === true || (rootId && convId && rootId !== convId));
  if (isChild) process.exit(0);

  const prev = readJson(MODEL_STATE_FILE, {});
  const now = Date.now();
  const modelName = String(payload.modelName || '').trim();
  const resolvedElement = (event === 'SessionStart' || event === 'PreInvocation')
    ? (resolveElementFromModel(modelName) || prev.elementKey || 'atelier')
    : (prev.elementKey || 'atelier');

  const toolName = String(payload.toolCall?.name || '').toLowerCase()
    .replace(/^(?:client:|mcp:[^:]+:|default_api:|cortex_step_type_)+/, '');

  let workState = prev.workState || 'idle';
  if (event === 'PreInvocation' || event === 'PreToolUse' || event === 'PostToolUse') workState = 'running';
  else if (event === 'Stop' || event === 'SessionStart') workState = 'idle';

  const next = {
    conversationId: convId || prev.conversationId || '',
    modelName: modelName && modelName !== 'auto' ? modelName : (prev.modelName || ''),
    elementKey: resolvedElement,
    workState,
    tool: toolName || null,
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
