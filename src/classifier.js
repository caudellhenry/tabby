import { CATEGORIES } from './categories.js';

const INTERNAL_PROTOCOLS = new Set([
  'chrome:', 'edge:', 'about:', 'chrome-extension:', 'extension:', 'edge-extension:',
  'devtools:', 'chrome-search:', 'chrome-untrusted:', 'view-source:',
]);

const PATH_BONUS = 1000;
const ANY_HOST_PATH_SCORE = 500;

function parseDomainRule(entry) {
  let host = entry;
  let path = '';
  const slash = entry.indexOf('/');
  if (slash >= 0) {
    host = entry.slice(0, slash);
    path = entry.slice(slash).toLowerCase().replace(/\/$/, '');
  }
  let kind = 'suffix';
  if (host.startsWith('*.')) {
    host = host.slice(2);
  } else if (host.startsWith('*')) {
    host = host.slice(1);
    kind = 'endsWith';
  }
  return { host: host.toLowerCase(), path, kind };
}

// Compile every rule once, with a specificity score.
const RULES = [];
const PREFIX_RULES = [];
const TITLE_RULES = [];

CATEGORIES.forEach((category, order) => {
  for (const entry of category.domains) {
    const r = parseDomainRule(entry);
    RULES.push({
      order,
      category,
      host: r.host,
      kind: r.kind,
      path: r.path,
      regex: null,
      score: r.host.length + (r.path ? PATH_BONUS + r.path.length : 0),
    });
  }
  for (const pr of category.pathRules) {
    RULES.push({
      order,
      category,
      host: pr.host ? pr.host.toLowerCase() : null,
      kind: 'suffix',
      path: '',
      regex: pr.pattern,
      score: pr.host ? PATH_BONUS + pr.host.length : ANY_HOST_PATH_SCORE,
    });
  }
  for (const prefix of category.subdomainPrefixes) {
    PREFIX_RULES.push({ order, category, prefix: prefix.toLowerCase() });
  }
  for (const kw of category.titleKeywords) {
    const escaped = kw.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    TITLE_RULES.push({
      order,
      category,
      regex: new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`, 'i'),
    });
  }
});

function hostMatches(rule, host) {
  if (rule.host === null) return true;
  if (rule.kind === 'endsWith') return host.endsWith(rule.host);
  return host === rule.host || host.endsWith(`.${rule.host}`);
}

function pathMatches(rule, pathname) {
  if (rule.regex) return rule.regex.test(pathname);
  if (!rule.path) return true;
  const p = pathname.toLowerCase();
  return p === rule.path || p.startsWith(`${rule.path}/`);
}

function result(category, reason) {
  return { id: category.id, name: category.name, color: category.color, reason };
}

const byId = (id) => CATEGORIES.find((c) => c.id === id);

export function classifyTab(tab) {
  const rawUrl = (tab && (tab.url || tab.pendingUrl)) || '';
  const title = (tab && tab.title) || '';

  let url = null;
  try {
    url = new URL(rawUrl);
  } catch {
    url = null;
  }

  if (url && INTERNAL_PROTOCOLS.has(url.protocol)) {
    return result(byId('browser'), `internal page (${url.protocol})`);
  }

  if (url) {
    const host = url.hostname.toLowerCase().replace(/\.$/, '');
    const pathname = url.pathname || '/';

    // 1 + 2: domain and path rules. The most specific rule wins.
    let best = null;
    for (const rule of RULES) {
      if (!hostMatches(rule, host) || !pathMatches(rule, pathname)) continue;
      if (
        !best ||
        rule.score > best.score ||
        (rule.score === best.score && rule.order < best.order)
      ) {
        best = rule;
      }
    }
    if (best) return result(best.category, `url rule (${best.host || 'any host'}${best.path})`);

    // 3: subdomain prefix rules.
    for (const rule of PREFIX_RULES) {
      if (host.startsWith(rule.prefix)) {
        return result(rule.category, `subdomain "${rule.prefix}"`);
      }
    }
  }

  // 4: title keywords.
  if (title) {
    const scores = new Map();
    for (const rule of TITLE_RULES) {
      if (rule.regex.test(title)) {
        scores.set(rule.category, (scores.get(rule.category) || 0) + 1);
      }
    }
    let top = null;
    let topScore = 0;
    for (const [category, score] of scores) {
      if (score > topScore) {
        top = category;
        topScore = score;
      }
    }
    if (top) return result(top, 'title keyword');
  }

  // 5: fallback.
  return result(byId('other'), 'no matching rule');
}

export function planTabGroups(tabs, options = {}) {
  const { groupUncategorized = true } = options;
  const buckets = new Map();
  const ungroupedTabIds = [];
  let skippedPinnedCount = 0;

  for (const tab of tabs || []) {
    // Chrome and Edge never allow pinned tabs in a group.
    if (tab.pinned) {
      skippedPinnedCount += 1;
      continue;
    }
    const c = classifyTab(tab);
    if (c.id === 'other' && !groupUncategorized) {
      ungroupedTabIds.push(tab.id);
      continue;
    }
    if (!buckets.has(c.id)) buckets.set(c.id, { ...c, tabs: [], tabIds: [] });
    const bucket = buckets.get(c.id);
    bucket.tabs.push(tab);
    bucket.tabIds.push(tab.id);
  }

  const groups = [];
  for (const category of CATEGORIES) {
    const bucket = buckets.get(category.id);
    if (bucket) {
      groups.push({
        id: bucket.id,
        name: bucket.name,
        color: bucket.color,
        tabs: bucket.tabs,
        tabIds: bucket.tabIds,
      });
    }
  }

  return {
    groups,
    skippedPinnedCount,
    ungroupedTabIds,
    totalGroupedTabs: groups.reduce((n, g) => n + g.tabIds.length, 0),
  };
}
