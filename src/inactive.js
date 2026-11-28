export const DAY_MS = 24 * 60 * 60 * 1000;

const validTs = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);

export function getTabLastActive(tab, activityMap = {}) {
  const nativeTs = validTs(tab.lastAccessed);
  const trackedTs = validTs(activityMap[String(tab.id)]);
  return Math.max(nativeTs, trackedTs);
}

export function findInactiveTabs(tabs, activityMap = {}, options = {}) {
  const { protectPinned = true, protectAudible = true } = options;
  const now = typeof options.now === 'number' ? options.now : Date.now();
  const rawDays = Number(options.days);
  const days = Number.isFinite(rawDays) && rawDays > 0 ? Math.max(1, rawDays) : 7;
  const cutoff = now - days * DAY_MS;

  const inactiveTabs = [];
  for (const tab of tabs || []) {
    if (tab.active) continue;
    if (protectPinned && tab.pinned) continue;
    if (protectAudible && tab.audible) continue;
    const lastActive = getTabLastActive(tab, activityMap);
    if (lastActive === 0) continue; // Unknown age: never close.
    if (lastActive < cutoff) {
      inactiveTabs.push({
        tab,
        lastActive,
        inactiveDays: Math.floor((now - lastActive) / DAY_MS),
      });
    }
  }

  return {
    inactiveTabIds: inactiveTabs.map((i) => i.tab.id),
    inactiveTabs,
    cutoff,
    days,
  };
}
