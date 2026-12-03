# List Styling

## Style labels

Labels use the background color and icon from the first matching rule. Unmatched labels use the default style.

- **Exact match:** `food` can use a food icon; `food/noodles` can use a noodles icon. Rules match the whole label, without brackets, and ignore capitalization.
- **Wildcard match:** `*` matches any number of characters. Use separate rules for `c:*` and `city:*` to give both the same city icon.
- **Hide prefix:** Show only the value after the first [label prefix separator](settings-page.md#change-label-prefix-separators). For example, `[city:Okinawa]` and `[city/Okinawa]` both display as `Okinawa` when their matching rules hide the prefix. Labels without a prefix and value stay unchanged. New rules show the full label by default; existing rules that already hide a prefix keep doing so. The saved title never changes.
- **Hide text:** Show only the icon. If the rule has no icon, the label keeps its text.

1. In **List management → Features**, turn on **Enable labels**, then open [Label styling](settings-page.md#configure-label-style-rules).
2. Select **Add rule**, enter a pattern, and choose a **Background color** and icon. Turn on **Hide prefix** to show only the value, or **Hide text** for an icon-only label. Put specific rules above broader ones.
3. Open **Lists** in Google Maps to see the styled labels.
