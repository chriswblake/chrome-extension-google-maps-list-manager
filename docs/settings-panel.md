# Settings Panel

## Change settings from the toolbar

The toolbar popup provides the same controls as the [settings page](settings-page.md), including the full label rules table with inline previews.

1. Click the extension icon in the Chrome toolbar. If it isn't pinned, open Chrome's **Extensions** menu and select the extension.
2. Settings opens on **Defaults**. Under **List management**, use **Features** to turn tools on or off and **Config** to set title and label prefix separators.
3. Click outside the popup to return to Google Maps.

## Set defaults

Select **Defaults** to set the starting values for the Lists toolbar. Changes save automatically.

- **Search:** Enter title text, or leave it blank to start without a search.
- **Group:** Add rules for **Title Prefix**, **Label Prefix**, or **Label Value** in the nesting order you want. Choose a direction for each. Leave the rules empty for a flat list.
- **Sort:** Add one or more rules and choose a different field for each. Leave the rules empty to keep the original list order.

Search, Group, and Sort defaults are saved across browser restarts and apply the first time you open **Saved > Lists** in a tab. Changing those defaults doesn't affect tabs that have already opened **Lists**. Use **List management → Features** to turn the tools on.

The **Search** field shows these rules: spaces require all terms (`food okinawa`), commas match any term (`food,okinawa`), quotes match a phrase (`"food okinawa"`), and a leading minus excludes a term (`-coffee`).

**Group** and **Sort** show unnumbered rules with icons for the selected field and direction. Select **+** to add the first rule or add another beside the last rule. When all fields are in use, **+** is hidden and the rows stay aligned. Select a rule's trash icon to remove it, or use **Asc** and **Desc** to set its direction.

Use **Expand all** to start groups expanded. This also applies in open tabs to groups you haven't manually expanded or collapsed.

![Defaults set to search for Beach, group by title prefix then label prefix, and sort by title](images/list-view-defaults.png)
