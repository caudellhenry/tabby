import test from 'node:test';
import assert from 'node:assert/strict';
import { DAY_MS, findInactiveTabs, getTabLastActive } from '../src/inactive.js';

const NOW = 1_800_000_000_000;

test('getTabLastActive uses the newest of native and tracked time', () => {
  assert.equal(getTabLastActive({ id: 1, lastAccessed: 100 }, { 1: 200 }), 200);
  assert.equal(getTabLastActive({ id: 1, lastAccessed: 300 }, { 1: 200 }), 300);
  assert.equal(getTabLastActive({ id: 1 }, {}), 0);
  assert.equal(getTabLastActive({ id: 1, lastAccessed: -5 }, { 1: 'x' }), 0);
});

test('threshold is exact: older than N days closes, exactly N days stays', () => {
  const tabs = [
    { id: 1, lastAccessed: NOW - 7 * DAY_MS - 1 },
    { id: 2, lastAccessed: NOW - 7 * DAY_MS },
    { id: 3, lastAccessed: NOW - 1 * DAY_MS },
  ];
  const r = findInactiveTabs(tabs, {}, { days: 7, now: NOW });
  assert.deepEqual(r.inactiveTabIds, [1]);
  assert.equal(r.days, 7);
  assert.equal(r.inactiveTabs[0].inactiveDays, 7);
});

test('activity map keeps a recently used tab alive', () => {
  const tabs = [{ id: 1, lastAccessed: NOW - 30 * DAY_MS }];
  const r = findInactiveTabs(tabs, { 1: NOW - DAY_MS }, { days: 7, now: NOW });
  assert.deepEqual(r.inactiveTabIds, []);
});

test('protects active, pinned and audible tabs; skips unknown age', () => {
  const old = NOW - 40 * DAY_MS;
  const tabs = [
    { id: 1, lastAccessed: old, active: true },
    { id: 2, lastAccessed: old, pinned: true },
    { id: 3, lastAccessed: old, audible: true },
    { id: 4 },
    { id: 5, lastAccessed: old },
  ];
  assert.deepEqual(findInactiveTabs(tabs, {}, { days: 7, now: NOW }).inactiveTabIds, [5]);
  const open = findInactiveTabs(tabs, {}, { days: 7, now: NOW, protectPinned: false, protectAudible: false });
  assert.deepEqual(open.inactiveTabIds, [2, 3, 5]);
});

test('invalid days fall back to 7 and small values clamp to 1', () => {
  assert.equal(findInactiveTabs([], {}, { days: 'abc', now: NOW }).days, 7);
  assert.equal(findInactiveTabs([], {}, { days: -3, now: NOW }).days, 7);
  assert.equal(findInactiveTabs([], {}, { days: 0.2, now: NOW }).days, 1);
});
