# Chrome Web Store Listing — Google Maps List Manager Demo

> Last updated: 2026-12-23 · Draft

## Store listing

**Short description:** Search, group, and sort your saved lists in Google Maps.

**Detailed description:** Find saved lists by title, group related lists, and sort them within Google Maps. When only one top-level group is visible, see its contents without opening it. Add labels to your list names to make them easier to spot. Customize the Chrome toolbar icon to suit your setup.

**Category:** Productivity

**Primary language:** English

## Graphics and assets

- Store icon: [`extension/icons/pin-and-list/green-light-128.png`](extension/icons/pin-and-list/green-light-128.png).
- Refresh any screenshot that shows the Chrome toolbar and include the Extension icon settings in the Options screenshot if it is used.
- Refresh any search screenshot that shows a lone top-level group heading.

## Permissions justification

| Permission | Justification |
|---|---|
| `declarativeContent` | Enables the toolbar controls only when the current tab is on Google Maps. |
| `storage` | Saves settings, including the toolbar icon and its color, and remembers each tab's list controls. |
| `offscreen` | Detects light and dark appearance changes and renders the selected toolbar icon even when Options is closed. |
| `https://www.google.com/maps` and its Maps paths (content scripts) | Lets the extension show search, sorting, grouping, and labels on Google Maps saved lists. |

## Privacy and data use

List information is processed in the Maps tab. Toolbar icon preferences and other settings are stored locally. The appearance observer reads only the light/dark preference. The extension does not send this information to a server.

**Privacy policy URL:** Not yet set.

## Version history

| Version | Changes | Status |
|---|---|---|
| Unreleased | Hides a lone top-level group heading while keeping subgroup headings and list styling. | Draft |
| 0.1.0 | Adds customizable toolbar icons with automatic light and dark variants and removes the list-count badge. | Draft |
