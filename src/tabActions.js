import { planTabGroups } from './classifier.js';
import { findDuplicateTabs } from './duplicates.js';
import { findInactiveTabs } from './inactive.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Chrome and Edge refuse some edits while the user drags a tab. Retry those.
export async function withRetry(fn, retries = 2, delayMs = 60) {
  let attempt = 0;
  for (;;) {
    try {
      return await fn();
    } catch (err) {
      const transient = /cannot be edited|dragging/i.test(String(err && err.message));
      if (!transient || attempt >= retries) throw err;
      attempt += 1;
      await sleep(delayMs);
    }
  }
}

export async function getTargetWindows(scope, chromeApi = globalThis.chrome) {
  if (scope === 'all') {
    const wins = await chromeApi.windows.getAll({ populate: true, windowTypes: ['normal'] });
    return wins.filter((w) => !w.type || w.type === 'normal');
  }
  let win = await chromeApi.windows.getCurrent({ populate: true });
  if (!win || (win.type && win.type !== 'normal')) {
    win = await chromeApi.windows.getLastFocused({ populate: true, windowTypes: ['normal'] });
  }
  return win ? [win] : [];
}

const allTabs = (windows) => windows.flatMap((w) => w.tabs || []);
const isGrouped = (tab) => typeof tab.groupId === 'number' && tab.groupId !== -1;

export async function getSummary(settings, activityMap, chromeApi = globalThis.chrome) {
  const windows = await getTargetWindows(settings.scope, chromeApi);
  const tabs = allTabs(windows);

  const byGroup = new Map();
  let skippedPinned = 0;
  for (const win of windows) {
    const plan = planTabGroups(win.tabs || [], settings);
    skippedPinned += plan.skippedPinnedCount;
    for (const g of plan.groups) {
      const entry = byGroup.get(g.id) || { id: g.id, name: g.name, color: g.color, count: 0 };
      entry.count += g.tabIds.length;
      byGroup.set(g.id, entry);
    }
  }

  return {
    totalTabs: tabs.length,
    groupedTabsCount: tabs.filter(isGrouped).length,
    windowCount: windows.length,
    plannedGroups: [...byGroup.values()],
    skippedPinned,
    duplicateResult: findDuplicateTabs(tabs, { protectPinned: settings.protectPinned }),
    inactiveResult: findInactiveTabs(tabs, activityMap, {
      days: settings.inactiveDays,
      protectPinned: settings.protectPinned,
    }),
  };
}

export async function tidyTabs(settings, chromeApi = globalThis.chrome) {
  const windows = await getTargetWindows(settings.scope, chromeApi);
  const breakdown = new Map();
  let groupedTabs = 0;
  let groupsCreated = 0;
  let skippedPinned = 0;

  for (const win of windows) {
    const plan = planTabGroups(win.tabs || [], settings);
    skippedPinned += plan.skippedPinnedCount;

    // Reuse a group that already has the same name, so a second run
    // does not create duplicate groups.
    const existing = await chromeApi.tabGroups.query({ windowId: win.id });
    const byTitle = new Map();
    for (const g of existing) if (g.title && !byTitle.has(g.title)) byTitle.set(g.title, g);

    for (const group of plan.groups) {
      const reuse = byTitle.get(group.name);
      const args = reuse
        ? { tabIds: group.tabIds, groupId: reuse.id }
        : { tabIds: group.tabIds, createProperties: { windowId: win.id } };
      const groupId = await withRetry(() => chromeApi.tabs.group(args));
      const hasActiveTab = group.tabs.some((t) => t.active);
      await withRetry(() =>
        chromeApi.tabGroups.update(groupId, {
          title: group.name,
          color: group.color,
          collapsed: Boolean(settings.collapseGroups) && !hasActiveTab,
        }),
      );
      byTitle.set(group.name, { id: groupId, title: group.name });
      if (!reuse) groupsCreated += 1;
      groupedTabs += group.tabIds.length;
      const item = breakdown.get(group.id) || { name: group.name, color: group.color, count: 0 };
      item.count += group.tabIds.length;
      breakdown.set(group.id, item);
    }

    if (!settings.groupUncategorized && plan.ungroupedTabIds.length > 0) {
      const grouped = (win.tabs || [])
        .filter((t) => plan.ungroupedTabIds.includes(t.id) && isGrouped(t))
        .map((t) => t.id);
      if (grouped.length) await withRetry(() => chromeApi.tabs.ungroup(grouped));
    }
  }

  return {
    groupedTabs,
    groupsCreated,
    groupBreakdown: [...breakdown.values()],
    skippedPinned,
  };
}

export async function ungroupAllTabs(settings, chromeApi = globalThis.chrome) {
  const windows = await getTargetWindows(settings.scope, chromeApi);
  const tabIds = allTabs(windows).filter(isGrouped).map((t) => t.id);
  if (tabIds.length) await withRetry(() => chromeApi.tabs.ungroup(tabIds));
  return { ungroupedTabs: tabIds.length };
}

export async function closeDuplicateTabs(settings, chromeApi = globalThis.chrome) {
  const windows = await getTargetWindows(settings.scope, chromeApi);
  const { duplicateTabIds, groupsCount } = findDuplicateTabs(allTabs(windows), {
    protectPinned: settings.protectPinned,
  });
  if (duplicateTabIds.length) await chromeApi.tabs.remove(duplicateTabIds);
  return { closedCount: duplicateTabIds.length, groupsCount };
}

export async function closeInactiveTabs(settings, activityMap, chromeApi = globalThis.chrome) {
  const windows = await getTargetWindows(settings.scope, chromeApi);
  const { inactiveTabIds, days } = findInactiveTabs(allTabs(windows), activityMap, {
    days: settings.inactiveDays,
    protectPinned: settings.protectPinned,
  });
  if (inactiveTabIds.length) await chromeApi.tabs.remove(inactiveTabIds);
  return { closedCount: inactiveTabIds.length, days };
}
