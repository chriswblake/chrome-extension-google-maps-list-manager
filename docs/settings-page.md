# Settings Page

The settings page groups tools in a sidebar. The same controls are available in the [toolbar popup](settings-panel.md).

1. In Chrome, right-click the extension icon.
2. Choose **Options**.

## Configure label style rules

Label style rules match the full text inside brackets, even when a chip hides its prefix. See [Style labels](list-styling.md#style-labels) for matching examples.

1. In the [toolbar popup](settings-panel.md) or **Options**, turn on **Show list labels** and open **Label styling**.
2. Select **Add rule** and enter a pattern, such as `city:*`.
3. Use **Chip color** to choose a color. Open **Icon**, then search or browse **Material Symbols** or **Emoji**. To clear an icon, empty the search and select **None**. Turn on **Hide prefix** to keep only the label value, or **Hide text** to show only the icon.
4. Drag a rule by its handle to reorder it. Put specific rules above broader ones. You can also use **Move up** or **Move down** in **Rule actions**.
5. Check the **Preview** in each rule's row to see how that rule styles a chip.

Emoji appearance depends on the device's emoji fonts.

![Exact and wildcard label style rules with an icon-only preview for noodles](images/configure-label-style-rules.png)

### Change label prefix separators

Label prefixes use `:` and `/` by default. These separators apply inside brackets, not to list titles.

1. In **Label styling**, edit **Label prefix separators** below **Add rule**. Separate each character with a space. Brackets are reserved for labels.
2. Keep `:` and `/` to add to the defaults, or remove either to replace it. For example, enter `: / |` to add `|`.
3. Turn on **Hide prefix** for the rules that should show only the value. Check the preview.

Clear the field to restore the defaults.
