import test from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIES, VALID_TAB_GROUP_COLORS } from '../src/categories.js';
import { classifyTab, planTabGroups } from '../src/classifier.js';

const id = (url, title = '') => classifyTab({ url, title }).id;

test('there are 22 categories and every color is valid', () => {
  assert.equal(CATEGORIES.length, 22);
  for (const c of CATEGORIES) assert.ok(VALID_TAB_GROUP_COLORS.includes(c.color), `${c.id} color ${c.color}`);
  assert.ok(!VALID_TAB_GROUP_COLORS.includes('gray'));
});

test('every category is reachable by at least one sample URL', () => {
  const samples = {
    email: 'https://mail.google.com/mail/u/0/',
    calendar: 'https://calendar.google.com/',
    sharepoint: 'https://contoso.sharepoint.com/sites/team',
    documents: 'https://docs.google.com/document/d/1',
    files: 'https://drive.google.com/drive/my-drive',
    ai: 'https://claude.ai/chat/1',
    chat: 'https://app.slack.com/client/T1',
    development: 'https://github.com/a/b',
    projects: 'https://linear.app/team/issue/1',
    design: 'https://www.figma.com/file/1',
    research: 'https://en.wikipedia.org/wiki/Tab',
    social: 'https://www.reddit.com/r/x',
    business: 'https://app.hubspot.com/contacts',
    finance: 'https://www.paypal.com/myaccount',
    news: 'https://www.theguardian.com/uk',
    media: 'https://www.youtube.com/watch?v=1',
    shopping: 'https://www.ebay.co.uk/itm/1',
    travel: 'https://www.booking.com/hotel/x',
    learning: 'https://www.coursera.org/learn/x',
    health: 'https://www.strava.com/dashboard',
    browser: 'chrome://settings/',
    other: 'https://unknown.example.org/x',
  };
  for (const [cat, url] of Object.entries(samples)) assert.equal(id(url), cat, url);
});

test('outlook: mail vs calendar', () => {
  assert.equal(id('https://outlook.office.com/mail/inbox'), 'email');
  assert.equal(id('https://outlook.office.com/calendar/view/week'), 'calendar');
  assert.equal(id('https://outlook.live.com/calendar/0/view'), 'calendar');
});

test('sharepoint: site vs document editor vs personal OneDrive', () => {
  assert.equal(id('https://contoso.sharepoint.com/sites/team/SitePages/Home.aspx'), 'sharepoint');
  assert.equal(id('https://contoso.sharepoint.com/:w:/r/sites/team/Doc.docx'), 'documents');
  assert.equal(id('https://contoso.sharepoint.com/sites/x/_layouts/15/Doc.aspx?id=1'), 'documents');
  assert.equal(id('https://contoso-my.sharepoint.com/personal/a_b/Documents/x'), 'files');
});

test('google: search vs maps vs flights vs mail', () => {
  assert.equal(id('https://www.google.com/search?q=x'), 'research');
  assert.equal(id('https://www.google.com/maps/place/London'), 'travel');
  assert.equal(id('https://www.google.com/travel/flights'), 'travel');
  assert.equal(id('https://mail.google.com/mail'), 'email');
});

test('m365 chat is AI, other m365 pages are documents', () => {
  assert.equal(id('https://m365.cloud.microsoft/chat'), 'ai');
  assert.equal(id('https://m365.cloud.microsoft/launch/Word'), 'documents');
});

test('specific gov sites beat generic gov wildcard', () => {
  assert.equal(id('https://www.hmrc.gov.uk/'), 'finance');
  assert.equal(id('https://www.nhs.uk/conditions'), 'health');
  assert.equal(id('https://tfl.gov.uk/status'), 'travel');
  assert.equal(id('https://www.gov.uk/browse'), 'research');
  assert.equal(id('https://www.ox.ac.uk/'), 'research');
});

test('other path rules', () => {
  assert.equal(id('https://www.linkedin.com/learning/x'), 'learning');
  assert.equal(id('https://www.linkedin.com/feed/'), 'social');
  assert.equal(id('https://www.bbc.co.uk/iplayer'), 'media');
  assert.equal(id('https://www.bbc.co.uk/news'), 'news');
  assert.equal(id('https://acme.atlassian.net/wiki/spaces/X'), 'documents');
  assert.equal(id('https://acme.atlassian.net/browse/ABC-1'), 'projects');
  assert.equal(id('https://example.org/files/report.pdf'), 'documents');
});

test('subdomain prefixes and localhost', () => {
  assert.equal(id('https://mail.acme-corp.com/'), 'email');
  assert.equal(id('https://wiki.acme-corp.com/'), 'documents');
  assert.equal(id('https://jira.acme-corp.com/'), 'projects');
  assert.equal(id('http://localhost:3000/'), 'development');
});

test('title keywords are the fallback, URL rules win over titles', () => {
  assert.equal(id('https://unknown.example.org/', 'My Inbox'), 'email');
  assert.equal(id('https://github.com/x', 'Reddit thread'), 'development');
  assert.equal(id('', 'Some page'), 'other');
});

test('internal pages and pendingUrl', () => {
  assert.equal(id('chrome://extensions'), 'browser');
  assert.equal(id('edge://settings'), 'browser');
  assert.equal(id('chrome-extension://abc/page.html'), 'browser');
  assert.equal(classifyTab({ url: '', pendingUrl: 'https://claude.ai/' }).id, 'ai');
});

test('planTabGroups skips pinned, orders groups, handles uncategorized option', () => {
  const tabs = [
    { id: 1, url: 'https://mail.google.com/', pinned: true },
    { id: 2, url: 'https://claude.ai/' },
    { id: 3, url: 'https://outlook.office.com/mail' },
    { id: 4, url: 'https://unknown.example.org/' },
  ];
  const plan = planTabGroups(tabs);
  assert.equal(plan.skippedPinnedCount, 1);
  assert.deepEqual(plan.groups.map((g) => g.id), ['email', 'ai', 'other']);
  assert.equal(plan.totalGroupedTabs, 3);

  const noOther = planTabGroups(tabs, { groupUncategorized: false });
  assert.deepEqual(noOther.groups.map((g) => g.id), ['email', 'ai']);
  assert.deepEqual(noOther.ungroupedTabIds, [4]);
});
