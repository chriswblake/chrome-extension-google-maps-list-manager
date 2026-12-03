# List Styling

## Style labels

Labels use the background color and icon from the first matching rule. Unmatched labels use the default style.

- **Exact match:** `food` can use a food icon; `food/noodles` can use a noodles icon. Rules match the whole label, without brackets, and ignore capitalization.
- **Wildcard match:** `*` matches any number of characters. Use separate rules for `c:*` and `city:*` to give both the same city icon.
- **Show prefix:** On by default for new rules. Turn it off to show only the value after the first [label prefix separator](settings-page.md#change-label-prefix-separators). For example, `[city:Okinawa]` and `[city/Okinawa]` both display as `Okinawa`. Labels without a prefix and value stay unchanged, and existing rules keep their behavior. The saved title never changes.
- **Show Value:** On by default. Turn it off for an icon-only label. If the rule has no icon, the label keeps its text.

1. In **List management → Features**, turn on **Enable labels**, then open [Label styling](settings-page.md#configure-label-style-rules).
2. Select **Add rule**, enter a pattern, and choose a **Background color** and icon. Turn off **Show prefix** to show only the value, or turn off **Show Value** for an icon-only label. Put specific rules above broader ones.
3. Open **Lists** in Google Maps to see the styled labels.
