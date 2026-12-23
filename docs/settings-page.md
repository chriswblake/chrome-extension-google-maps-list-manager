# Settings Page

The settings page groups tools in a sidebar. The same controls are available in the [toolbar popup](settings-panel.md).
Use **Defaults** to set the [starting Search, Group, and Sort values](settings-panel.md#set-defaults) for each Maps tab.

1. In Chrome, right-click the extension icon.
2. Choose **Options**.

## Change title prefix separators

Both `:` and `/` are enabled by default, so `Trips: Beach Stops` and `Trips / Beach Stops` have the same prefix. The first matching separator in the title ends the prefix. If two separators match at the same spot, the longer one wins. Spaces around a separator are ignored, and separators inside labels do not count.

1. In **List management → Config → Title prefix separators**, enter one separator per box, up to three characters. Select **+** to add a box. Spaces and square brackets are not allowed.
2. Use any configured separator between the prefix and name in your list titles.

## Extension icon

Change the icon shown in the Chrome toolbar. The default is **Pin and List** in **Green**. The icon and previews automatically follow the system's light or dark appearance. Requires Chrome 109 or later.

1. In **Options → List management → Config → Extension icon**, choose from the single row of color swatches: **Gray**, **Red**, **Orange**, **Yellow**, **Green**, **Blue**, or **Purple**. All five previews update to show that palette.
2. Select **Pin and List**, **Map Index**, **List Finder**, **Lens Frame**, or **Search Panel**. The selected icon's name is highlighted; the artwork stays unframed. A ring marks the selected color swatch. Your choices are saved automatically and applied to the toolbar.

![Extension icon settings showing all seven palettes in one row and five unframed icon previews](images/settings-extension-icon.png)

## Configure label style rules

Label style rules match the full label text, without brackets or parentheses, even when a label hides its prefix. See [Style labels](list-styling.md#style-labels) for matching examples.

1. In the [toolbar popup](settings-panel.md) or **Options**, turn on **Enable labels** under **List management → Features**, then open **Label styling**.
2. Select **Add rule** and enter a pattern, such as `city:*`.
3. Choose a **Background color**. Open **Icon**, then search or browse **Material Symbols** or **Emoji**. To clear an icon, empty the search and select **None**. Turn off **Show prefix** to keep only the label value, or turn off **Show Value** for an icon-only label.
4. Drag a rule by its handle to reorder it. Put specific rules above broader ones. Select the trash icon to delete a rule.
5. Check the **Preview** in each rule's row. When the pattern allows it, the preview uses a matching example with a configured prefix separator. For example, `usa*` can preview `usa:example`. Long previews wrap so the full label stays visible.

Emoji appearance depends on the device's emoji fonts.

![Exact and wildcard label style rules with an icon-only preview for noodles](images/configure-label-style-rules.png)

### Change label prefix separators

Label prefixes use `:` and `/` by default. These separators apply inside labels, not to list titles.

1. In **List management → Config → Label prefix separators**, enter one separator per box, up to three characters. Select **+** to add a box.
2. Clear a box to remove that separator. Press Enter or leave the box to save. If you clear every separator, `:` and `/` are restored.
3. In **Label styling**, turn off **Show prefix** for the rules that should show only the value. Check the preview.
