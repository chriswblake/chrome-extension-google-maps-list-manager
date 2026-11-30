# Development

## Architecture

- **Saved lists:** `extension/count-lists.js` observes the Google Maps page for list changes and sends the count to the service worker for the toolbar badge.
- **Search and Sort:** `extension/list-overlay.js` renders a separate view from copies of Maps' rows. It leaves the original rows in place, forwards row and **New list** actions to Maps, and reuses cached rows while Maps reloads. When a native dialog opens, the overlay moves into the Lists panel's stacking context and becomes non-interactive so the native backdrop and dialog can sit above it.
- **Settings and tab state:** The toolbar popup and Options share `extension/popup.html`. Tool toggles use `chrome.storage.local`. The service worker stores search text and sort rules separately per tab in `chrome.storage.session`.

## Test manually in Chrome

1. Open `chrome://extensions`, enable **Developer mode**, and click **Load unpacked**.
2. Select this repository's `extension/` folder. Pin it from Chrome's **Extensions** menu so the badge is visible.
3. Open `https://www.google.com/maps` and click the icon to open the settings popup. Switch to another site and verify the icon is disabled.
4. For the badge, sign in to Google Maps with its interface in English and open **Saved > Lists**.

After an edit, click **Reload** on the extension card, then refresh the Maps tab. No compilation or bundling is needed.