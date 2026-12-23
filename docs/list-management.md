# List Management

The Lists toolbar puts **Search** beside **New list**, with **Group** and **Sort** side by side below it when enabled. Opening either one closes the other. When expanded, the field and direction sit on the same line.

1. Enable the tools you want in [settings](settings-page.md).
2. In Google Maps, open **Lists** in the left panel.

The first time you open **Saved > Lists** in a tab, it starts with the [saved defaults](settings-panel.md#set-defaults). If you haven't set any, it starts with a blank search, no grouping, and no sort rules. Toolbar changes stay in that tab when you refresh or reopen **Saved** and do not change the defaults.

Search, Group, Sort, and list labels affect only **Lists**. You can still create lists, use list menus, and switch to **Labeled** or **Maps**. Turn off all four tools to return to the standard Google Maps Lists view.

## Search list titles

**Search** filters list titles as you type. It matches parts of titles without regard to capitalization. Search is off by default.

| Search | Matches titles that… |
| --- | --- |
| `food okinawa` | Contain both `food` and `okinawa`. |
| `food,okinawa` | Contain either `food` or `okinawa`. |
| `"food okinawa"` | Contain the phrase `food okinawa`. |
| `-coffee` | Do not contain `coffee`. |
| `osaka,kyoto food` | Contain `food` and at least one of `osaka` or `kyoto`. |
| `osaka -coffee,food` | Contain `osaka` and neither `coffee` nor `food`. |

1. In **List management → Features**, turn on **Enable general search**.
2. In Google Maps, open **Saved > Lists**.
3. Type part of a title in the search box. Its placeholder shows how many lists are loaded.
4. Clear the box to show all lists again.

## Add labels

Show text in square brackets or parentheses as labels aligned to the right of each list title, without changing the saved title. Both formats work with label styling, grouping, and sorting.

- A title can have several labels, such as `food`, `food/noodles`, or `c:okinawa`.
- Empty or unmatched brackets and parentheses stay in the displayed title.

1. In **List management → Features**, turn on **Enable labels**.
2. Edit a list title in Google Maps. Put each label in its own pair of brackets or parentheses, as in `Beach Stops [food](c:okinawa)`.
3. Open **Saved > Lists** to see the labels. To change their appearance, see [Style labels](list-styling.md#style-labels).

## Group lists

Grouping organizes lists into collapsible sections. It is off by default and works with Search and Sort.

- **By title prefix:** `Trips / Beach Stops` displays as `Beach Stops` under **Trips**.
- **By label prefix:** `[food/noodles]` displays as `noodles` under **food**. A list appears once per distinct label prefix.
- **By label value:** `[food/noodles]` and `[noodles]` both group under **noodles**. A list appears once per distinct label value. Grouping by value does not change the displayed labels.
- All modes use `:` and `/` by default. Change title or label separators separately in [settings](settings-page.md). Saved titles stay unchanged.
- Lists without a matching prefix or value appear in **Ungrouped**, after the named groups in either direction.
- When only one top-level group is visible, such as after a search, its heading is hidden and its contents are shown. Subgroups keep their headings and expand or collapse as usual. Individual lists keep their normal grouped styling.

1. In **List management → Features**, turn on **Enable grouping**.
2. In **Saved > Lists**, open **Group** and select **+**. Choose **Title Prefix**, **Label Prefix**, or **Label Value** and a direction.
3. Groups start collapsed. To change this, open [Defaults](settings-panel.md#set-defaults) and turn on **Expand all**. Select a group heading to override the setting for that group. Your choice is restored after refreshing the same Maps tab.
4. Add another rule to nest groups inside the previous level. Use each field only once. If you use both **Label Prefix** and **Label Value**, they come from the same label. Sort rules apply within the innermost groups.
5. Remove all grouping rules to return to a flat list.

![Label values nested under their label prefixes](images/nested-grouping.png)

## Sort lists

Sort by title, recency, label value, or label prefix without changing your saved lists. Sorting works with Search and is off by default.

- **Recency** uses the order Google Maps provides, not a separate timestamp. **Desc** keeps that order; **Asc** reverses it. Within a group it uses that group's original list order.
- **Label Value** uses the first label, ignoring its optional prefix. **Label Prefix** uses the prefix of that same label. Both follow the configured label separators. Lists missing the selected label value or prefix sort last.
- Rules run from top to bottom. If grouping is on, rules apply within each group.
- Each sort field can be used once, even with a different direction. To reuse a field, change or remove its existing rule.

1. In **List management → Features**, turn on **Enable sorting**.
2. In **Saved > Lists**, open **Sort**. Select **+** to add a rule, choose **Title**, **Recency**, **Label Value**, or **Label Prefix**, then choose ascending or descending.
3. Use **+** beside the last rule's trash icon to add a tie-breaker. For example, sort by label prefix ascending, then by label value descending.
4. Select a rule's trash icon to remove it. Remove all rules to restore the original order; **+** stays available.

![Sorting by label prefix ascending and label value descending](images/sort-lists.png)
