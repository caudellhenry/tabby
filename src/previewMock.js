// In-memory fake of the chrome.* APIs Tabby uses.
// It powers the popup preview in a normal browser tab, and the unit tests.
import { VALID_TAB_GROUP_COLORS } from './categories.js';

const DAY = 24 * 60 * 60 * 1000;
const clone = (v) => structuredClone(v);

export function sampleWindows(now = Date.now()) {
  const t = (url, title, extra = {}) => ({ url, title, lastAccessed: now - 60 * 1000, ...extra });
  return [
    {
      id: 1,
      type: 'normal',
      tabs: [
        t('https://outlook.office.com/mail/inbox', 'Inbox - Outlook', { pinned: true }),
        t('https://outlook.office.com/calendar/view/week', 'Calendar - Outlook'),
        t('https://contoso.sharepoint.com/sites/team/SitePages/Home.aspx', 'Team Home - SharePoint'),
        t('https://contoso.sharepoint.com/:w:/r/sites/team/Doc.docx', 'Plan.docx', { lastAccessed: now - 10 * DAY }),
        t('https://docs.google.com/document/d/abc/edit', 'Project brief - Google Docs'),
        t('https://chatgpt.com/c/123', 'ChatGPT', { active: true }),
        t('https://claude.ai/chat/456', 'Claude'),
        t('https://github.com/acme/app/pull/12', 'Pull request #12'),
        t('https://github.com/acme/app/pull/12?utm_source=mail', 'Pull request #12'),
        t('https://www.linkedin.com/feed/', 'LinkedIn'),
        t('https://x.com/home', 'Home / X', { lastAccessed: now - 12 * DAY }),
        t('https://en.wikipedia.org/wiki/Tab_(interface)', 'Tab (interface) - Wikipedia'),
        t('https://arxiv.org/abs/1706.03762', 'Attention Is All You Need'),
        t('https://www.youtube.com/watch?v=xyz', 'A video - YouTube', { audible: true }),
        t('https://www.amazon.co.uk/dp/B000', 'Amazon.co.uk: a thing', { lastAccessed: now - 20 * DAY }),
        t('https://www.google.com/maps/place/London', 'London - Google Maps'),
        t('https://www.bbc.co.uk/news', 'BBC News'),
        t('https://unknown-site.example.org/page', 'Something else'),
        t('chrome://extensions/', 'Extensions'),
      ],
    },
  ];
}

export function createMockChrome({ windows, groups = [], now = Date.now() } = {}) {
  const state = {
    windows: clone(windows || sampleWindows(now)),
    groups: new Map(),
    nextGroupId: 100,
    nextTabId: 1,
    local: {},
    sync: {},
    failGroup: 0,
    removed: [],
  };

  for (const g of groups) state.groups.set(g.id, clone(g));
  const usedIds = new Set();
  for (const win of state.windows) {
    win.type = win.type || 'normal';
    win.tabs.forEach((tab, index) => {
      if (tab.id === undefined) {
        while (usedIds.has(state.nextTabId)) state.nextTabId += 1;
        tab.id = state.nextTabId;
      }
      usedIds.add(tab.id);
      tab.windowId = win.id;
      tab.index = index;
      if (tab.groupId === undefined) tab.groupId = -1;
      tab.pinned = Boolean(tab.pinned);
      tab.active = Boolean(tab.active);
    });
  }

  const findTab = (id) => {
    for (const win of state.windows) {
      const tab = win.tabs.find((x) => x.id === id);
      if (tab) return { win, tab };
    }
    throw new Error(`No tab with id: ${id}.`);
  };
  const snapshot = (win, populate) => {
    const copy = clone(win);
    if (!populate) delete copy.tabs;
    return copy;
  };
  const dropEmptyGroups = () => {
    for (const id of [...state.groups.keys()]) {
      const used = state.windows.some((w) => w.tabs.some((t) => t.groupId === id));
      if (!used) state.groups.delete(id);
    }
  };
  const makeArea = (store) => ({
    async get(keys) {
      if (keys === null || keys === undefined) return clone(store);
      const list = Array.isArray(keys) ? keys : [keys];
      const out = {};
      for (const k of list) if (k in store) out[k] = clone(store[k]);
      return out;
    },
    async set(obj) {
      Object.assign(store, clone(obj));
    },
  });

  const api = {
    _state: state,
    set failGroupTimes(n) {
      state.failGroup = n;
    },
    windows: {
      WINDOW_ID_NONE: -1,
      async getCurrent({ populate } = {}) {
        return snapshot(state.windows[0], populate);
      },
      async getLastFocused({ populate } = {}) {
        return snapshot(state.windows[0], populate);
      },
      async getAll({ populate, windowTypes } = {}) {
        return state.windows
          .filter((w) => !windowTypes || windowTypes.includes(w.type))
          .map((w) => snapshot(w, populate));
      },
    },
    tabs: {
      async query() {
        return clone(state.windows.flatMap((w) => w.tabs));
      },
      async group({ tabIds, groupId, createProperties }) {
        if (state.failGroup > 0) {
          state.failGroup -= 1;
          throw new Error('Tabs cannot be edited right now (user may be dragging a tab).');
        }
        const ids = Array.isArray(tabIds) ? tabIds : [tabIds];
        for (const id of ids) {
          if (findTab(id).tab.pinned) throw new Error('Cannot group pinned tabs.');
        }
        let gid = groupId;
        if (gid === undefined) {
          gid = state.nextGroupId;
          state.nextGroupId += 1;
          const windowId = createProperties?.windowId ?? findTab(ids[0]).win.id;
          state.groups.set(gid, { id: gid, windowId, title: '', color: 'grey', collapsed: false });
        }
        for (const id of ids) findTab(id).tab.groupId = gid;
        dropEmptyGroups();
        return gid;
      },
      async ungroup(tabIds) {
        const ids = Array.isArray(tabIds) ? tabIds : [tabIds];
        for (const id of ids) findTab(id).tab.groupId = -1;
        dropEmptyGroups();
      },
      async remove(tabIds) {
        const ids = Array.isArray(tabIds) ? tabIds : [tabIds];
        for (const id of ids) {
          const { win } = findTab(id);
          win.tabs = win.tabs.filter((t) => t.id !== id);
          win.tabs.forEach((t, i) => {
            t.index = i;
          });
          state.removed.push(id);
        }
        dropEmptyGroups();
      },
    },
    tabGroups: {
      async query({ windowId, title } = {}) {
        return clone(
          [...state.groups.values()].filter(
            (g) => (windowId === undefined || g.windowId === windowId) && (title === undefined || g.title === title),
          ),
        );
      },
      async update(id, props) {
        const g = state.groups.get(id);
        if (!g) throw new Error(`No group with id: ${id}.`);
        if (props.color !== undefined && !VALID_TAB_GROUP_COLORS.includes(props.color)) {
          throw new Error(`Invalid color: ${props.color}.`);
        }
        Object.assign(g, props);
        return clone(g);
      },
    },
    storage: { local: makeArea(state.local), sync: makeArea(state.sync) },
  };
  return api;
}
