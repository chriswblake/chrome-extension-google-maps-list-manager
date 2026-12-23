# Chrome Extension: List Manager for Google Maps

<img width="300px" align="right" src="screenshot.png" />

**List Manager for Google Maps** adds tools to help organize the **Lists** area of Google Maps.

It is not affiliated with Google. See the [privacy policy](PRIVACY.md).

## List Management

The **Lists** toolbar puts Search beside **New list**, with Group and Sort side by side below it. Each tool can be enabled or disabled in settings.

- [x] Add a **Defaults** section for the starting Search, Group, and Sort values in each Maps tab.

- [x] Add an open text "Search" box above the list. Searches titles.
- [x] Treat text in brackets or parentheses as labels. Example: `List Name [food](okinawa)`
  - Show labels beside the list name. Keep the saved title unchanged.
  - Set label background colors, icons, and text visibility with exact or wildcard rules. For example, `food` could show a fork icon with text, but `food/noodles` show just a noodles icon.
  - Configure label prefix separators and let each rule hide the prefix on its labels. Default separators: `:` and `/`.

- [x] Group lists by prefix into folding regions
  - by title prefix (Default `:` and `/`), asc/desc.
  - by label prefix, asc/desc
  - add multiple grouping rules to create nested sections.
  - Sorting applies within a single group.
  - [x] Hide the top-level heading when only one group is visible. Keep subgroup headings and list styling unchanged.

- [x]  Sort lists - Apply 1 or more layers of sorting. Example: `by label prefix (asc) then label value (desc)`
  - Alphabetically, asc/desc
  - By Recency (Google Maps list order), asc/desc
  - By Label Value, asc/desc
  - By Label Prefix, asc/desc

## Extension appearance

- [x] Customize the Chrome toolbar icon in [Options → List management → Config → Extension icon](docs/settings-page.md#extension-icon).

## Docs

- [List Management](docs/list-management.md)
- [List Styling](docs/list-styling.md)
- [Settings Page](docs/settings-page.md)
- [Settings Panel](docs/settings-panel.md)

## Contributing

Contributions are welcome.

- Fixes and minor adjustments: Submit a PR directly.
- New functionality: Create an issue first to get architectural feedback first.
