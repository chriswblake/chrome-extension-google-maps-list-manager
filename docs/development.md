# Development

## Architecture

- **Saved lists:** `extension/count-lists.js` observes the Google Maps page to refresh the list tools and preload more lists.
- **Search and Sort:** `extension/list-overlay.js` renders a separate view from copies of Maps' rows. It leaves the original rows in place, forwards row and **New list** actions to Maps, and reuses cached rows while Maps reloads. When a native dialog opens, the overlay moves into the Lists panel's stacking context and becomes non-interactive so the native backdrop and dialog can sit above it.
- **Bracket labels:** `extension/list-labels.js` rewrites only the cloned title text and applies the first matching style rule. Search and Sort still use the original title. Label settings are stored in `chrome.storage.local`.
- **Label icons:** `extension/material-symbols.js` bundles Google's Material Symbols Outlined catalog as SVG paths, with the upstream revision and Apache 2.0 license alongside the asset. Only the settings UI loads the full catalog. Rules store their selected SVG paths so Maps can render labels offline without loading the catalog.
- **Emoji:** `extension/standard-emoji.js` lists the Unicode Emoji 17.0 sequences and names. Rules store the selected sequence as text; Chrome renders it using the device's emoji fonts.
- **Settings and tab state:** The toolbar popup and Options share `extension/popup.html`. Tool toggles use `chrome.storage.local`. The service worker stores search text and sort rules separately per tab in `chrome.storage.session`.

## Test manually in Chrome

1. Open `chrome://extensions`, enable **Developer mode**, and click **Load unpacked**.
2. Select this repository's `extension/` folder. Pin it from Chrome's **Extensions** menu to see the toolbar icon.
3. Open `https://www.google.com/maps` and click the icon to open the settings popup. Switch to another site and verify the icon is disabled.
4. Sign in to Google Maps with its interface in English and open **Saved > Lists** to try the list tools. The toolbar icon does not show a list count.

After an edit, click **Reload** on the extension card, then refresh the Maps tab. No compilation or bundling is needed.

Run `node --test tests/extension-icons.browser.cjs` with `playwright-core` available to check icon settings in the unpacked extension. Set `CHROMIUM` to use a specific Chromium executable.

## Export an icon as PNG

Chrome loads the default icons from the manifest. Each design has its own SVG in `extension/icons/`. The toolbar and settings previews apply colors from the shared palette table on demand.

1. Right-click the extension's toolbar icon and choose **Options**. Open DevTools on the Options tab and select **Console**.
2. Run the snippet below to download a 128 × 128 PNG of the default icon (Pin and List, Green, light). The helper returns PNG blobs at 16, 32, 48, and 128 px; change the size to download a different one.

   ```js
   {
     const size = 128;
     const png = (await generateDefaultExtensionIconPngs())[size];
     const url = URL.createObjectURL(png);
     const link = document.createElement('a');
     link.href = url;
     link.download = `pin-and-list-green-light-${size}.png`;
     link.click();
     setTimeout(() => URL.revokeObjectURL(url), 1000);
   }
   ```

3. To export another design or palette, replace the `const png` line with the two lines below and update `link.download` to match. Use an SVG basename from `extension/icons/`, a palette such as `purple`, and `light` or `dark`.

   ```js
   const image = await loadExtensionIconImage('lens-frame', 'purple', 'dark');
   const png = await drawExtensionIcon(image, size).canvas.convertToBlob({ type: 'image/png' });
   ```

Downloading a PNG does not change your settings or replace any packaged icons.