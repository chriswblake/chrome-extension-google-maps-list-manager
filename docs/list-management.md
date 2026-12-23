# List Management

Due to the limited data areas of Google Maps, all data is effectively stored withing the list title.

There are 2 basic ideas. Everything is optional.

- Title prefixes/values
- Label prefixes/values

Here is an example list.

```food/coffee (jp/okinawa)```

- The title prefix is `food`
- The title value is `coffee`
- The label prefix is `jp` (for Japan)
- The label value is `okinawa`.

With all features enabled, this display like this.

<img alt="example of titles and labels" width="350px" src="images/list-title-and-label-example.png">

## Search

<img alt="search lists" width="350px" src="images/search-list-titles.png">

The **Search** box filters lists by titls as you type. 

Example search syntax:

| Search | Matches titles that… |
| --- | --- |
| `food okinawa` | Contain both `food` and `okinawa`. |
| `food,okinawa` | Contain either `food` or `okinawa`. |
| `"food okinawa"` | Contain the phrase `food okinawa`. |
| `-coffee` | Do not contain `coffee`. |
| `osaka,kyoto food` | Contain `food` and at least one of `osaka` or `kyoto`. |
| `osaka -coffee,food` | Contain `osaka` and neither `coffee` nor `food`. |

## Labels

Labels are indicated by putting the text in brackets or parenthesis. Multiple labels are allowed. These can be used by the Grouping and Sorting tools. 

Examples: `[japan]`, `[food/noodles]`, `(food/noodles)`

1. In **List management → Features**, turn on **Enable labels**.
2. Edit a list title in Google Maps. Put each label in its own pair of brackets or parentheses, as in `Beach Stops [food](okinawa)`.
3. Open **Saved > Lists** to see the labels.

### Label Styles

Labels use the background color and icon from the first matching rule. Unmatched labels use the default style.

- **Exact match:** `food` can use a food icon; `food/noodles` can use a noodles icon. Rules match the whole label, without brackets, and ignore capitalization.
- **Wildcard match:** `*` matches any number of characters. Use separate rules for `c:*` and `city:*` to give both the same city icon.
- **Show prefix:** On by default for new rules. Turn it off to show only the value after the first [label prefix separator](settings-page.md#change-label-prefix-separators). For example, `[city:Okinawa]` and `[city/Okinawa]` both display as `Okinawa`. Labels without a prefix and value stay unchanged, and existing rules keep their behavior. The saved title never changes.
- **Show Value:** On by default. Turn it off for an icon-only label. If the rule has no icon, the label keeps its text.

1. In **List management → Features**, turn on **Enable labels**, then open [Label styling](settings-page.md#configure-label-style-rules).
2. Select **+ Add style**, enter a pattern, and choose a **Background color** and icon. Turn off **Show prefix** to show only the value, or turn off **Show Value** for an icon-only label. Put specific rules above broader ones.
3. Open **Lists** in Google Maps to see the styled labels.

![Label styles and their previews in the extension settings](images/configure-label-style-rules.png)

## Grouped lists

Grouping organizes lists into collapsible sections.

<img alt="group controls" width="350px" src="images/list-group-controls.png">

<img alt="grouped lists" width="350px" src="images/grouped-lists-example.png">

1. In **List management → Features**, turn on **Enable grouping**.
2. In **Saved > Lists**, open **Group** and select the desired grouping.
3. Add additional groupings for additional nested groups.

## Sort lists

Sorting changes the display order of the lists. 

<img alt="sort controls" width="350px" src="images/list-sort-controls.png">
<img alt="alphabetical sorted list" width="350px" src="images/alphabetically-sorted-lists.png">

1. In **List management → Features**, turn on **Enable sorting**.
2. In **Saved > Lists**, open **Sort** and select the desired sorting.
3. Add additional sorting for entries that might have duplicates.
