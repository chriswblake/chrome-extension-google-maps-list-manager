# List Styling

## Style labels

Label chips use the color and icon from the first matching rule. Unmatched labels use the default style.

- **Exact match:** `food` can use a food icon; `food/noodles` can use a noodles icon. Rules match the whole label, without brackets, and ignore capitalization.
- **Wildcard match:** `*` matches any number of characters. Use separate rules for `c:*` and `city:*` to give both the same city icon.
- **Chip text:** A rule like `c:*` displays only the value, so `[c:okinawa]` shows as `okinawa`. Other rules keep the full label text. The saved title never changes.
- **Hide text:** Show only the icon. If the rule has no icon, the chip keeps its text.

1. In settings, turn on **Show list labels**, then open [Label styling](settings-page.md#configure-label-style-rules).
2. Select **Add rule**, enter a pattern, and choose a chip color and icon. Turn on **Hide text** for an icon-only chip. Put specific rules above broader ones.
3. Open **Lists** in Google Maps to see the styled chips.

![Food and city chips with text and a noodles chip with only an icon](images/style-labels.png)
