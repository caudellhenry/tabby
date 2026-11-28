const TRACKING_PARAMS = new Set([
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_id',
  'fbclid', 'gclid', 'msclkid', 'mc_cid', 'mc_eid', 'ref_src',
]);

export function normalizeUrl(rawUrl) {
  const raw = String(rawUrl || '').trim();
  if (!raw) return '';

  let u;
  try {
    u = new URL(raw);
  } catch {
    return raw;
  }

  if (u.protocol === 'chrome:' || u.protocol === 'edge:') {
    const name = u.host.toLowerCase();
    if (name === 'newtab' || name === 'new-tab-page') return 'internal://newtab';
    return raw;
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return raw;

  for (const key of [...u.searchParams.keys()]) {
    if (TRACKING_PARAMS.has(key.toLowerCase())) u.searchParams.delete(key);
  }
  u.searchParams.sort();
  const search = u.searchParams.toString();

  // Keep a hash only when it is a client-side route (#/ or #!).
  const hash = /^#[/!]/.test(u.hash) ? u.hash : '';

  const path = u.pathname === '/' ? '' : u.pathname.replace(/\/+$/, '');
  return `${u.protocol}//${u.host}${path}${search ? `?${search}` : ''}${hash}`;
}

function keepOrder(a, b) {
  const flag = (x, y) => Number(Boolean(y)) - Number(Boolean(x));
  return (
    flag(a.pinned, b.pinned) ||
    flag(a.active, b.active) ||
    flag(a.audible, b.audible) ||
    (b.lastAccessed || 0) - (a.lastAccessed || 0) ||
    (a.index || 0) - (b.index || 0)
  );
}

export function findDuplicateTabs(tabs, options = {}) {
  const { protectPinned = true } = options;
  const buckets = new Map();

  for (const tab of tabs || []) {
    const key = normalizeUrl(tab.url || tab.pendingUrl || '');
    if (!key) continue;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(tab);
  }

  const duplicateTabs = [];
  const keptTabIds = [];
  let groupsCount = 0;

  for (const bucket of buckets.values()) {
    if (bucket.length < 2) continue;
    groupsCount += 1;
    const sorted = [...bucket].sort(keepOrder);
    keptTabIds.push(sorted[0].id);
    for (const tab of sorted.slice(1)) {
      if (protectPinned && tab.pinned) continue;
      duplicateTabs.push(tab);
    }
  }

  return {
    duplicateTabIds: duplicateTabs.map((t) => t.id),
    duplicateTabs,
    keptTabIds,
    groupsCount,
  };
}
