import { COLOR_SWATCHES } from './categories.js';
import { DEFAULT_SETTINGS, loadActivityMap, loadSettings, saveSettings } from './storage.js';
import {
  closeDuplicateTabs, closeInactiveTabs, getSummary, tidyTabs, ungroupAllTabs,
} from './tabActions.js';

const $ = (id) => document.getElementById(id);
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

let api = globalThis.chrome;
let settings = { ...DEFAULT_SETTINGS };
let busy = false;

// Outside an extension (for example a preview in a normal browser tab),
// use an in-memory fake so the page still works.
async function initApi() {
  if (api?.tabs && api?.tabGroups) return;
  const { createMockChrome } = await import('./previewMock.js');
  api = createMockChrome();
  $('status').textContent = 'Preview mode: sample tabs, not your real tabs.';
}

function setStatus(text, kind = 'ok') {
  const el = $('status');
  el.textContent = text;
  el.className = `status ${kind}`;
}

async function render() {
  const activity = await loadActivityMap(api).catch(() => ({}));
  const s = await getSummary(settings, activity, api);

  $('tab-count').textContent = plural(s.totalTabs, 'tab');

  const chips = $('chips');
  chips.textContent = '';
  if (!s.plannedGroups.length) {
    const empty = document.createElement('span');
    empty.className = 'chip empty';
    empty.textContent = 'No tabs to group';
    chips.append(empty);
  }
  for (const g of s.plannedGroups) {
    const chip = document.createElement('span');
    chip.className = 'chip';
    const dot = document.createElement('i');
    dot.style.background = COLOR_SWATCHES[g.color];
    chip.append(dot, `${g.name} ${g.count}`);
    chips.append(chip);
  }

  const dups = s.duplicateResult.duplicateTabIds.length;
  $('dup-badge').textContent = dups ? `${dups} found` : 'None';
  $('dup-badge').classList.toggle('hot', dups > 0);
  $('btn-dupes').disabled = busy || dups === 0;

  const stale = s.inactiveResult.inactiveTabIds.length;
  $('stale-badge').textContent = stale ? `${stale} stale` : 'None';
  $('stale-badge').classList.toggle('hot', stale > 0);
  $('btn-stale').disabled = busy || stale === 0;

  $('btn-tidy').disabled = busy || s.plannedGroups.length === 0;
  $('btn-ungroup').disabled = busy || s.groupedTabsCount === 0;

  for (const b of document.querySelectorAll('[data-scope]')) {
    b.setAttribute('aria-checked', String(b.dataset.scope === settings.scope));
  }
  for (const b of document.querySelectorAll('[data-days]')) {
    b.classList.toggle('on', Number(b.dataset.days) === settings.inactiveDays);
  }
  if (document.activeElement !== $('days')) $('days').value = settings.inactiveDays;
  $('opt-pinned').checked = settings.protectPinned;
  $('opt-collapse').checked = settings.collapseGroups;
  $('opt-other').checked = settings.groupUncategorized;
}

async function run(action, message) {
  if (busy) return;
  busy = true;
  try {
    const result = await action();
    setStatus(message(result), 'ok');
  } catch (err) {
    setStatus(`Error: ${err.message}`, 'err');
  } finally {
    busy = false;
    await render();
  }
}

async function change(partial) {
  settings = await saveSettings(partial, api);
  await render();
}

function wire() {
  for (const b of document.querySelectorAll('[data-scope]')) {
    b.addEventListener('click', () => change({ scope: b.dataset.scope }));
  }
  for (const b of document.querySelectorAll('[data-days]')) {
    b.addEventListener('click', () => change({ inactiveDays: Number(b.dataset.days) }));
  }
  $('days').addEventListener('change', () => {
    const n = Math.floor(Number($('days').value));
    if (Number.isFinite(n) && n >= 1) change({ inactiveDays: Math.min(n, 365) });
    else render();
  });
  $('opt-pinned').addEventListener('change', (e) => change({ protectPinned: e.target.checked }));
  $('opt-collapse').addEventListener('change', (e) => change({ collapseGroups: e.target.checked }));
  $('opt-other').addEventListener('change', (e) => change({ groupUncategorized: e.target.checked }));

  $('btn-tidy').addEventListener('click', () =>
    run(() => tidyTabs(settings, api), (r) =>
      `Done. ${plural(r.groupedTabs, 'tab')} are now in ${plural(r.groupBreakdown.length, 'group')}.` +
      (r.skippedPinned ? ` ${plural(r.skippedPinned, 'pinned tab')} left alone.` : '')));
  $('btn-ungroup').addEventListener('click', () =>
    run(() => ungroupAllTabs(settings, api), (r) => `Done. ${plural(r.ungroupedTabs, 'tab')} ungrouped.`));
  $('btn-dupes').addEventListener('click', () =>
    run(() => closeDuplicateTabs(settings, api), (r) => `Done. ${plural(r.closedCount, 'duplicate tab')} closed.`));
  $('btn-stale').addEventListener('click', async () => {
    const activity = await loadActivityMap(api).catch(() => ({}));
    run(() => closeInactiveTabs(settings, activity, api), (r) =>
      `Done. ${plural(r.closedCount, 'tab')} closed. They were inactive for more than ${plural(r.days, 'day')}.`);
  });
}

(async () => {
  await initApi();
  settings = await loadSettings(api);
  wire();
  await render();
})();
