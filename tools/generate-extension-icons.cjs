const { mkdir, readFile, writeFile } = require('node:fs/promises');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const { chromium } = require('playwright-core');

const extension = join(__dirname, '../extension');
const art = {
  'pin-and-list': ({ ink, accent }) => `
    <path fill="${ink}" fill-rule="evenodd" d="M48 30a23 23 0 0 1 23 23c0 16-23 42-23 42S25 69 25 53a23 23 0 0 1 23-23Zm0 14a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z"/>
    <path d="M83 47h18M83 64h18M78 81h23" fill="none" stroke="${accent}" stroke-width="8" stroke-linecap="round"/>`,
  'map-index': ({ tile, ink, accent, fold }) => `
    <g stroke-width="5" stroke-linejoin="round">
      <path d="m22 38 27-9v57l-27 10Z" fill="${accent}" stroke="${accent}"/>
      <path d="m49 29 30 12v57L49 86Z" fill="${ink}" stroke="${ink}"/>
      <path d="m79 41 27-10v57L79 98Z" fill="${fold}" stroke="${fold}"/>
    </g>
    <path d="M35 53h29m-29 17h29" fill="none" stroke="${tile}" stroke-width="8" stroke-linecap="round"/>
    <circle cx="92" cy="59" r="7" fill="${ink}"/>`,
  'list-finder': ({ tile, ink, accent }) => `
    <path d="m77 77 23 23" stroke="${accent}" stroke-width="13" stroke-linecap="round"/>
    <circle cx="56" cy="56" r="28" fill="${ink}" stroke="${accent}" stroke-width="8"/>
    <path d="M43 49h26M43 63h19" fill="none" stroke="${tile}" stroke-width="7" stroke-linecap="round"/>`,
  'lens-frame': ({ tile, ink, accent }) => `
    <g stroke="${accent}" stroke-linecap="round">
      <path d="m83 83 21 21" stroke-width="14"/>
      <circle cx="56" cy="56" r="36" fill="${ink}" stroke-width="8"/>
    </g>
    <path fill="${tile}" fill-rule="evenodd" d="M43 39a13 13 0 0 1 13 13c0 9-13 22-13 22S30 61 30 52a13 13 0 0 1 13-13Zm0 8a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z"/>
    <path d="M65 49h13M65 64h13" stroke="${tile}" stroke-width="7" stroke-linecap="round"/>`,
  'search-panel': ({ tile, ink, accent }) => `
    <rect x="19" y="25" width="90" height="37" rx="18" fill="${ink}"/>
    <g fill="none" stroke="${tile}" stroke-width="7" stroke-linecap="round">
      <path d="m47 47 7 7"/>
      <circle cx="40" cy="41" r="9"/>
    </g>
    <path d="M65 42h28" stroke="${tile}" stroke-width="8" stroke-linecap="round"/>
    <path d="M24 79h42M24 97h32" stroke="${accent}" stroke-width="8" stroke-linecap="round"/>
    <path fill="${ink}" fill-rule="evenodd" d="M92 67a16 16 0 0 1 16 16c0 10-16 27-16 27S76 93 76 83a16 16 0 0 1 16-16Zm0 9a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z"/>`
};

async function generate() {
  const registry = await readFile(join(extension, 'extension-icons.js'), 'utf8');
  const { extensionIconDesigns, extensionIconPalettes, defaultExtensionIconDesign,
    defaultExtensionIconPalette, extensionIconPath } = runInNewContext(`${registry}
    ({ extensionIconDesigns, extensionIconPalettes, defaultExtensionIconDesign,
       defaultExtensionIconPalette, extensionIconPath });`);
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  try {
    const page = await browser.newPage();
    for (const design of Object.keys(extensionIconDesigns)) {
      await mkdir(join(extension, 'icons', design), { recursive: true });
      for (const [palette, themes] of Object.entries(extensionIconPalettes)) {
        for (const [theme, [tile, ink, accent, fold]] of Object.entries(themes)) {
          const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
            <rect x="4" y="4" width="120" height="120" rx="28" fill="${tile}"/>
            ${art[design]({ tile, ink, accent, fold })}
          </svg>`;
          const sizes = design === defaultExtensionIconDesign &&
            palette === defaultExtensionIconPalette && theme === 'light' ? [16, 32, 48, 128] : [16, 32];
          const images = await page.evaluate(async ({ svg, sizes }) => {
            const image = new Image();
            image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
            await image.decode();
            return sizes.map(size => {
              const canvas = document.createElement('canvas');
              canvas.width = canvas.height = size;
              canvas.getContext('2d').drawImage(image, 0, 0, size, size);
              return canvas.toDataURL('image/png').split(',')[1];
            });
          }, { svg, sizes });
          await Promise.all(sizes.map((size, index) => writeFile(
            join(extension, extensionIconPath(design, palette, theme, size)), Buffer.from(images[index], 'base64')
          )));
        }
      }
    }
  } finally {
    await browser.close();
  }
}

generate().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
