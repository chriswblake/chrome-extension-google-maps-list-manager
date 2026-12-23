const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { test } = require('node:test');
const { chromium } = require('playwright-core');

test('search hides only the sole top-level heading and preserves grouped list styling', async t => {
  // Description: Filter to one parent and then restore its original collapsed state.
  // Arrange
  const dir = resolve(__dirname, '../extension');
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    executablePath: process.env.CHROMIUM || undefined,
    args: [`--disable-extensions-except=${dir}`, `--load-extension=${dir}`]
  });
  t.after(() => context.close());
  const worker = context.serviceWorkers()[0] ??
    await context.waitForEvent('serviceworker', { timeout: 10000 });
  const url = 'https://www.google.com/maps';
  const savedLists = `<main><button>New list</button>
    <article>Trips: Beach [food/noodles]<p>Private · 2 places</p></article>
    <article>Trips: Beach Park [outdoors/hiking]<p>Private · 3 places</p></article>
    <article>Local: Museum [art/gallery]<p>Private · 4 places</p></article></main>`;
  const page = await context.newPage();
  await page.route(url, route => route.fulfill({ contentType: 'text/html; charset=utf-8', body: savedLists }));
  await worker.evaluate(() => chrome.storage.local.set({
    searchListTitles: true,
    groupLists: true,
    showListLabels: true,
    'list-view-default:group': [['prefix', 'asc'], ['label', 'asc']]
  }));
  page.setDefaultTimeout(5000);
  await page.goto(url);
  const search = page.locator('.gmlm-list-search input');
  const groups = page.locator('.gmlm-list-results > details');
  const trips = groups.filter({ has: page.locator('summary > span', { hasText: /^Trips$/ }) });
  const tripsHeading = trips.locator(':scope > summary');
  const foodHeading = trips.locator('div > details > summary').filter({ hasText: /^food/ });
  const outdoorsHeading = trips.locator('div > details > summary').filter({ hasText: /^outdoors/ });
  const title = trips.locator('.gmlm-list-title-line').getByText('Beach', { exact: true });
  const label = trips.locator('.gmlm-list-labels', { hasText: /^noodles$/ });

  // Act
  await tripsHeading.waitFor();
  await search.fill('Beach');
  await foodHeading.waitFor();
  const topHeadingVisible = await tripsHeading.isVisible();
  const otherSubgroupVisible = await outdoorsHeading.isVisible();
  const titleInsideCollapsedSubgroupVisible = await title.isVisible();
  await foodHeading.click();
  await title.waitFor();
  const groupedLabelVisible = await label.isVisible();
  await search.fill('');
  await tripsHeading.waitFor();

  // Assert
  assert.equal(topHeadingVisible, false);
  assert.equal(otherSubgroupVisible, true);
  assert.equal(titleInsideCollapsedSubgroupVisible, false);
  assert.equal(groupedLabelVisible, true);
  assert.equal(await groups.count(), 2);
  assert.equal(await trips.getAttribute('open'), null);
});
