import test from 'node:test';
import assert from 'node:assert/strict';
import { findDuplicateTabs, normalizeUrl } from '../src/duplicates.js';

test('normalizeUrl handles tracking params, order, slashes, ports, case', () => {
  assert.equal(normalizeUrl('https://Example.com/path/?utm_source=a&b=2&a=1'), 'https://example.com/path?a=1&b=2');
  assert.equal(normalizeUrl('https://example.com/?b=2&a=1'), normalizeUrl('https://example.com?a=1&b=2'));
  assert.equal(normalizeUrl('https://example.com:443/x'), 'https://example.com/x');
  assert.equal(normalizeUrl('http://example.com:80/'), 'http://example.com');
  assert.equal(normalizeUrl('https://example.com/x?fbclid=1&gclid=2&msclkid=3'), 'https://example.com/x');
});

test('normalizeUrl fragments', () => {
  assert.equal(normalizeUrl('https://example.com/page#section'), 'https://example.com/page');
  assert.equal(normalizeUrl('https://example.com/app#/inbox'), 'https://example.com/app#/inbox');
  assert.equal(normalizeUrl('https://example.com/app#!/inbox'), 'https://example.com/app#!/inbox');
});

test('normalizeUrl internal and malformed input', () => {
  assert.equal(normalizeUrl('chrome://newtab/'), 'internal://newtab');
  assert.equal(normalizeUrl('edge://newtab/'), 'internal://newtab');
  assert.equal(normalizeUrl('  not a url '), 'not a url');
  assert.equal(normalizeUrl(''), '');
  assert.equal(normalizeUrl(undefined), '');
});

test('findDuplicateTabs keep priority: pinned > active > audible > recent > index', () => {
  const u = 'https://example.com/a';
  const r1 = findDuplicateTabs([
    { id: 1, url: u, index: 0, lastAccessed: 5 },
    { id: 2, url: u, index: 1, lastAccessed: 9 },
  ]);
  assert.deepEqual(r1.keptTabIds, [2]);
  assert.deepEqual(r1.duplicateTabIds, [1]);

  const r2 = findDuplicateTabs([
    { id: 1, url: u, index: 0, lastAccessed: 9 },
    { id: 2, url: u, index: 1, lastAccessed: 1, active: true },
  ]);
  assert.deepEqual(r2.keptTabIds, [2]);

  const r3 = findDuplicateTabs([
    { id: 1, url: u, index: 0, active: true },
    { id: 2, url: u, index: 1, pinned: true },
  ]);
  assert.deepEqual(r3.keptTabIds, [2]);

  const r4 = findDuplicateTabs([
    { id: 1, url: u, index: 0, lastAccessed: 9 },
    { id: 2, url: u, index: 1, lastAccessed: 1, audible: true },
  ]);
  assert.deepEqual(r4.keptTabIds, [2]);

  const r5 = findDuplicateTabs([
    { id: 1, url: u, index: 3 },
    { id: 2, url: u, index: 1 },
  ]);
  assert.deepEqual(r5.keptTabIds, [2]);
});

test('findDuplicateTabs protects pinned tabs and ignores empty URLs', () => {
  const u = 'https://example.com/a';
  const tabs = [
    { id: 1, url: u, pinned: true },
    { id: 2, url: u, pinned: true },
    { id: 3, url: u },
    { id: 4, url: '' },
    { id: 5, url: '' },
  ];
  const protectedRun = findDuplicateTabs(tabs);
  assert.deepEqual(protectedRun.duplicateTabIds.sort(), [3]);
  assert.equal(protectedRun.groupsCount, 1);

  const open = findDuplicateTabs(tabs, { protectPinned: false });
  assert.equal(open.duplicateTabIds.length, 2);
});

test('findDuplicateTabs finds duplicates that differ only by tracking and order', () => {
  const r = findDuplicateTabs([
    { id: 1, url: 'https://e.com/p?a=1&b=2' },
    { id: 2, url: 'https://e.com/p/?b=2&a=1&utm_source=x' },
  ]);
  assert.equal(r.duplicateTabIds.length, 1);
});
