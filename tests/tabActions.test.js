import test from 'node:test';
import assert from 'node:assert/strict';
import { createMockChrome } from '../src/previewMock.js';
import {
  closeDuplicateTabs, closeInactiveTabs, getSummary, tidyTabs, ungroupAllTabs, withRetry,
} from '../src/tabActions.js';
import { DAY_MS } from '../src/inactive.js';
import { VALID_TAB_GROUP_COLORS } from '../src/categories.js';
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from '../src/storage.js';

const NOW = Date.now();
const win = (id, tabs) => ({ id, type: 'normal', tabs });
const settings = (o = {}) => ({ ...DEFAULT_SETTINGS, ...o });

test('tidyTabs creates named, colored groups and skips pinned tabs', async () => {
  const chrome = createMockChrome({
    windows: [win(1, [
      { id: 1, url: 'https://mail.google.com/', pinned: true },
      { id: 2, url: 'https://claude.ai/' },
      { id: 3, url: 'https://chatgpt.com/' },
      { id: 4, url: 'https://github.com/a/b' },
    ])],
  });
  const r = await tidyTabs(settings(), chrome);
  assert.equal(r.groupsCreated, 2);
  assert.equal(r.groupedTabs, 3);
  assert.equal(r.skippedPinned, 1);
  const groups = await chrome.tabGroups.query({});
  assert.deepEqual(groups.map((g) => g.title).sort(), ['AI', 'Development']);
  for (const g of groups) assert.ok(VALID_TAB_GROUP_COLORS.includes(g.color));
  assert.equal(chrome._state.windows[0].tabs[0].groupId, -1);
});

test('tidyTabs run twice reuses groups', async () => {
  const chrome = createMockChrome({ windows: [win(1, [{ id: 1, url: 'https://claude.ai/' }])] });
  await tidyTabs(settings(), chrome);
  await chrome.tabs.query();
  const second = await tidyTabs(settings(), chrome);
  assert.equal(second.groupsCreated, 0);
  assert.equal((await chrome.tabGroups.query({})).length, 1);
});

test('collapseGroups keeps the active tab group open', async () => {
  const chrome = createMockChrome({
    windows: [win(1, [
      { id: 1, url: 'https://claude.ai/', active: true },
      { id: 2, url: 'https://github.com/a/b' },
    ])],
  });
  await tidyTabs(settings({ collapseGroups: true }), chrome);
  const byTitle = Object.fromEntries((await chrome.tabGroups.query({})).map((g) => [g.title, g]));
  assert.equal(byTitle.AI.collapsed, false);
  assert.equal(byTitle.Development.collapsed, true);
});

test('tidyTabs handles several windows and "all" scope', async () => {
  const chrome = createMockChrome({
    windows: [
      win(1, [{ id: 1, url: 'https://claude.ai/' }]),
      win(2, [{ id: 2, url: 'https://claude.ai/' }]),
    ],
  });
  const current = await tidyTabs(settings({ scope: 'current' }), chrome);
  assert.equal(current.groupedTabs, 1);
  const all = await tidyTabs(settings({ scope: 'all' }), chrome);
  assert.equal(all.groupedTabs, 2);
  assert.equal((await chrome.tabGroups.query({})).length, 2);
});

test('withRetry retries a transient error, then succeeds', async () => {
  const chrome = createMockChrome({ windows: [win(1, [{ id: 1, url: 'https://claude.ai/' }])] });
  chrome.failGroupTimes = 1;
  const r = await tidyTabs(settings(), chrome);
  assert.equal(r.groupedTabs, 1);
  await assert.rejects(withRetry(async () => { throw new Error('boom'); }), /boom/);
});

test('groupUncategorized false ungroups "other" tabs', async () => {
  const chrome = createMockChrome({
    windows: [win(1, [{ id: 1, url: 'https://unknown.example.org/', groupId: 50 }])],
    groups: [{ id: 50, windowId: 1, title: 'x', color: 'grey', collapsed: false }],
  });
  await tidyTabs(settings({ groupUncategorized: false }), chrome);
  assert.equal(chrome._state.windows[0].tabs[0].groupId, -1);
});

test('ungroupAllTabs', async () => {
  const chrome = createMockChrome({ windows: [win(1, [
    { id: 1, url: 'https://claude.ai/' }, { id: 2, url: 'https://github.com/x' },
  ])] });
  await tidyTabs(settings(), chrome);
  const r = await ungroupAllTabs(settings(), chrome);
  assert.equal(r.ungroupedTabs, 2);
  assert.equal((await chrome.tabGroups.query({})).length, 0);
});

test('closeDuplicateTabs respects scope', async () => {
  const mk = () => createMockChrome({
    windows: [
      win(1, [{ id: 1, url: 'https://a.com/x', active: true }, { id: 2, url: 'https://a.com/x' }]),
      win(2, [{ id: 3, url: 'https://a.com/x' }]),
    ],
  });
  const c1 = mk();
  const r1 = await closeDuplicateTabs(settings({ scope: 'current' }), c1);
  assert.equal(r1.closedCount, 1);
  assert.deepEqual(c1._state.removed, [2]);
  const c2 = mk();
  const r2 = await closeDuplicateTabs(settings({ scope: 'all' }), c2);
  assert.equal(r2.closedCount, 2);
});

test('closeInactiveTabs closes only old, unprotected tabs', async () => {
  const chrome = createMockChrome({
    windows: [win(1, [
      { id: 1, url: 'https://a.com/', lastAccessed: NOW - 10 * DAY_MS },
      { id: 2, url: 'https://b.com/', lastAccessed: NOW - 10 * DAY_MS, pinned: true },
      { id: 3, url: 'https://c.com/', lastAccessed: NOW - DAY_MS },
      { id: 4, url: 'https://d.com/', lastAccessed: NOW - 10 * DAY_MS, active: true },
    ])],
  });
  const r = await closeInactiveTabs(settings({ inactiveDays: 7 }), {}, chrome);
  assert.equal(r.closedCount, 1);
  assert.equal(r.days, 7);
  assert.deepEqual(chrome._state.removed, [1]);
});

test('getSummary reports counts and settings round-trip', async () => {
  const chrome = createMockChrome({ windows: [win(1, [
    { id: 1, url: 'https://claude.ai/' }, { id: 2, url: 'https://claude.ai/' },
  ])] });
  const s = await getSummary(settings(), {}, chrome);
  assert.equal(s.totalTabs, 2);
  assert.equal(s.duplicateResult.duplicateTabIds.length, 1);
  assert.equal(s.plannedGroups[0].name, 'AI');

  const saved = await saveSettings({ inactiveDays: 14 }, chrome);
  assert.equal(saved.inactiveDays, 14);
  assert.equal((await loadSettings(chrome)).inactiveDays, 14);
});
