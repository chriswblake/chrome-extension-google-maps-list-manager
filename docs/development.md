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

To regenerate the packaged toolbar icons, run `node tools/generate-extension-icons.cjs` with `playwright-core` available. Run `node --test tests/extension-icons.browser.cjs` to check icon settings in the unpacked extension. Both commands honor `CHROMIUM` if you need to specify a local Chromium executable.