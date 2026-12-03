const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { test } = require('node:test');
const { chromium } = require('playwright-core');

async function openExtension() {
  const dir = resolve(__dirname, '../extension');
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    executablePath: process.env.CHROMIUM || undefined,
    args: [`--disable-extensions-except=${dir}`, `--load-extension=${dir}`]
  });
  try {
    const worker = context.serviceWorkers()[0] ??
      await context.waitForEvent('serviceworker', { timeout: 10000 });
    const url = new URL('popup.html', worker.url()).href;
    await worker.evaluate(async () => { await pendingExtensionIconUpdate; });
    return { context, worker, url };
  } catch (error) {
    await context.close();
    throw error;
  }
}

test('changing the palette refreshes every preview and saves the selected design', async t => {
  // Description: Exercise appearance settings in the unpacked extension, without stubbing storage.
  // Arrange
  const { context, url } = await openExtension();
  t.after(() => context.close());
  const page = await context.newPage({ viewport: { width: 900, height: 730 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error));
  const openSettings = async () => {
    await page.goto(url);
    await page.getByRole('button', { name: 'List management' }).click();
  };
  const palette = 'Purple';
  const design = 'Search Panel';
  const previewSuffix = '/purple-dark-32.png';

  // Act
  await openSettings();
  assert.equal(await page.getByRole('group', { name: 'Color palette' }).getByRole('radio').count(), 7);
  assert.equal(await page.getByRole('group', { name: 'Icon design' }).getByRole('radio').count(), 5);
  assert(await page.getByRole('radio', { name: 'Green' }).isChecked());
  assert(await page.getByRole('radio', { name: 'Pin and List' }).isChecked());
  await page.getByText(palette, { exact: true }).click();
  await page.getByText(design, { exact: true }).click();
  await page.waitForFunction(() => document.querySelector('#gmlm-extension-icon-designs img')
    .currentSrc.endsWith('/purple-light-32.png'));
  await page.emulateMedia({ colorScheme: 'dark' });
  await openSettings();

  // Assert
  await page.waitForFunction(suffix => [...document.querySelectorAll('#gmlm-extension-icon-designs img')]
    .every(img => img.complete && img.naturalWidth === 32 && img.currentSrc.endsWith(suffix)), previewSuffix);
  assert(await page.getByRole('radio', { name: palette }).isChecked());
  assert(await page.getByRole('radio', { name: design }).isChecked());
  const swatchRows = await page.locator('#gmlm-extension-icon-palettes label').evaluateAll(
    labels => new Set(labels.map(label => label.getBoundingClientRect().top)).size);
  assert.equal(swatchRows, 1);
  assert.deepEqual(errors, []);
});

test('a live appearance change updates the toolbar with settings closed', { timeout: 25000 }, async t => {
  // Description: Change the media preference in the real MV3 offscreen document.
  // Arrange
  const { context, worker } = await openExtension();
  t.after(() => context.close());
  const warnings = [];
  context.on('console', message => {
    if (message.type() === 'warning') warnings.push(message.text());
  });
  const cdp = await context.newCDPSession(context.pages()[0]);
  const { targetInfos } = await cdp.send('Target.getTargets');
  const offscreen = targetInfos.find(target => target.url.endsWith('/extension-icon-theme.html'));
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId: offscreen.targetId });
  const emulation = {
    id: 1,
    method: 'Emulation.setEmulatedMedia',
    params: { features: [{ name: 'prefers-color-scheme', value: 'dark' }] }
  };
  await worker.evaluate(() => { globalThis.toolbarUpdateBeforeThemeChange = pendingExtensionIconUpdate; });

  // Act
  await cdp.send('Target.sendMessageToTarget', { sessionId, message: JSON.stringify(emulation) });

  // Assert
  const dark = await worker.evaluate(async () => {
    const deadline = Date.now() + 20000;
    async function waitForUpdate() {
      if (toolbarUpdateBeforeThemeChange !== pendingExtensionIconUpdate) {
        await pendingExtensionIconUpdate;
        return chrome.runtime.sendMessage({ type: 'read-extension-icon-theme' });
      }
      if (Date.now() >= deadline) throw new Error('No toolbar update after the appearance changed');
      await new Promise(resolve => setTimeout(resolve, 100));
      return waitForUpdate();
    }
    return waitForUpdate();
  });
  assert.equal(dark, true);
  assert(!warnings.some(message => message.includes('Could not update the extension icon')));
});

test('opening saved lists leaves the toolbar icon unbadged', async t => {
  // Description: Check the real toolbar badge after list tools initialize on a Maps fixture.
  // Arrange
  const { context, worker } = await openExtension();
  t.after(() => context.close());
  const url = 'https://www.google.com/maps';
  const page = await context.newPage();
  const savedLists = '<main><button>New list</button><div>Weekend trips<p>Private · 2 places</p></div></main>';
  await page.route(url, route => route.fulfill({ contentType: 'text/html', body: savedLists }));
  await worker.evaluate(() => chrome.storage.local.set({ searchListTitles: true }));

  // Act
  await page.goto(url);
  await page.locator('.gmlm-list-overlay').waitFor();
  await page.bringToFront();
  const badge = await worker.evaluate(async () => {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    return chrome.action.getBadgeText({ tabId: tab.id });
  });

  // Assert
  assert.equal(badge, '');
});
