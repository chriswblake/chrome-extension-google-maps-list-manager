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
    await worker.evaluate(async () => {
      const deadline = Date.now() + 5000;
      const documentUrls = [chrome.runtime.getURL('extension-icon-theme.html')];
      async function waitForInitialIcon() {
        const contexts = await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'], documentUrls });
        if (contexts.length) return pendingExtensionIconUpdate;
        if (Date.now() >= deadline) throw new Error('The icon renderer did not start');
        await new Promise(resolve => setTimeout(resolve, 50));
        return waitForInitialIcon();
      }
      await waitForInitialIcon();
    });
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
  const previewsHaveTile = color => {
    const previews = [...document.querySelectorAll('#gmlm-extension-icon-designs img')];
    return previews.length === 5 && previews.every(img => img.complete && img.naturalWidth === 128 &&
      decodeURIComponent(img.currentSrc).includes(`fill="${color}"`));
  };

  // Act
  await openSettings();
  assert.equal(await page.getByRole('group', { name: 'Color palette' }).getByRole('radio').count(), 7);
  assert.equal(await page.getByRole('group', { name: 'Icon design' }).getByRole('radio').count(), 5);
  assert(await page.getByRole('radio', { name: 'Green' }).isChecked());
  assert(await page.getByRole('radio', { name: 'Pin and List' }).isChecked());
  await page.getByText(palette, { exact: true }).click();
  await page.getByText(design, { exact: true }).click();
  await page.waitForFunction(previewsHaveTile, '#643A8A');
  await page.emulateMedia({ colorScheme: 'dark' });
  await openSettings();

  // Assert
  await page.waitForFunction(previewsHaveTile, '#E5CDFF');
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
  const settings = { extensionIconDesign: 'search-panel', extensionIconPalette: 'purple' };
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
  const pixels = await worker.evaluate(async settings => {
    const deadline = Date.now() + 20000;
    async function waitForUpdate() {
      if (toolbarUpdateBeforeThemeChange !== pendingExtensionIconUpdate) {
        await pendingExtensionIconUpdate;
        return chrome.runtime.sendMessage({ type: 'render-extension-icon', settings });
      }
      if (Date.now() >= deadline) throw new Error('No toolbar update after the appearance changed');
      await new Promise(resolve => setTimeout(resolve, 100));
      return waitForUpdate();
    }
    return waitForUpdate();
  }, settings);
  assert.equal(pixels[0].length, 16 * 16 * 4);
  assert.equal(pixels[1].length, 32 * 32 * 4);
  assert.deepEqual(pixels[0].slice(160, 164), [229, 205, 255, 255]);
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

test('the default icon generator produces a PNG at each manifest size', async t => {
  // Description: Call the generator directly without wiring it to an extension feature.
  // Arrange
  const { context, url } = await openExtension();
  t.after(() => context.close());
  const page = await context.newPage();
  await page.goto(url);
  const expected = [[16, 16, 16], [32, 32, 32], [48, 48, 48], [128, 128, 128]];

  // Act
  const pngs = await page.evaluate(async () => Promise.all(
    Object.entries(await generateDefaultExtensionIconPngs()).map(async ([size, blob]) => {
      const bytes = new DataView(await blob.arrayBuffer());
      return { type: blob.type, signature: bytes.getUint32(0), dimensions: [
        Number(size), bytes.getUint32(16), bytes.getUint32(20)
      ] };
    })
  ));

  // Assert
  assert.deepEqual(pngs.map(png => png.dimensions), expected);
  assert(pngs.every(png => png.type === 'image/png' && png.signature === 0x89504e47));
});
