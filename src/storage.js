export const DEFAULT_SETTINGS = Object.freeze({
  inactiveDays: 7,
  scope: 'current',
  protectPinned: true,
  collapseGroups: false,
  groupUncategorized: true,
});

const SETTINGS_KEY = 'settings';
const ACTIVITY_KEY = 'tabActivity';

function areas(chromeApi) {
  const list = [];
  if (chromeApi?.storage?.sync) list.push(chromeApi.storage.sync);
  if (chromeApi?.storage?.local) list.push(chromeApi.storage.local);
  return list;
}

async function readFirst(chromeApi, key) {
  for (const area of areas(chromeApi)) {
    try {
      const data = await area.get(key);
      return data ? data[key] : undefined;
    } catch {
      // Try the next storage area.
    }
  }
  return undefined;
}

export async function loadSettings(chromeApi = globalThis.chrome) {
  const stored = await readFirst(chromeApi, SETTINGS_KEY);
  const merged = { ...DEFAULT_SETTINGS, ...(stored || {}) };
  const days = Number(merged.inactiveDays);
  merged.inactiveDays = Number.isFinite(days) && days >= 1 ? Math.floor(days) : DEFAULT_SETTINGS.inactiveDays;
  if (merged.scope !== 'all') merged.scope = 'current';
  return merged;
}

export async function saveSettings(partial, chromeApi = globalThis.chrome) {
  const next = { ...(await loadSettings(chromeApi)), ...partial };
  for (const area of areas(chromeApi)) {
    try {
      await area.set({ [SETTINGS_KEY]: next });
      return next;
    } catch {
      // Try the next storage area.
    }
  }
  return next;
}

export async function loadActivityMap(chromeApi = globalThis.chrome) {
  try {
    const data = await chromeApi.storage.local.get(ACTIVITY_KEY);
    return (data && data[ACTIVITY_KEY]) || {};
  } catch {
    return {};
  }
}

export async function saveActivityMap(map, chromeApi = globalThis.chrome) {
  await chromeApi.storage.local.set({ [ACTIVITY_KEY]: map });
}
