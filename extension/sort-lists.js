const sortCollator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });

let sortEnabled = false;
let sortBox;
let sortPanel;

async function watchListSortSetting() {
  const setEnabled = value => {
    sortEnabled = value === true;
    scheduleCount();
  };
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.sortLists) setEnabled(changes.sortLists.newValue);
  });
  try {
    const { sortLists } = await chrome.storage.local.get('sortLists');
    setEnabled(sortLists);
  } catch (error) {
    console.debug('Could not load the list sort setting.', error);
  }
}

function listToolSelect(label, options) {
  const select = document.createElement('select');
  select.setAttribute('aria-label', label);
  for (const [value, text] of Object.entries(options)) select.add(new Option(text, value));
  return select;
}

function matchListToolStyle(box, newList) {
  const nativeStyle = getComputedStyle(newList);
  // Maps can paint the button on a different layer, leaving its clickable element transparent.
  const hasFill = !/^(?:transparent|rgba\(.*,\s*0\))$/.test(nativeStyle.backgroundColor);
  const styles = {
    '--gmlm-sort-fill': hasFill ? nativeStyle.backgroundColor : '',
    '--gmlm-sort-ink': hasFill ? nativeStyle.color : '',
    '--gmlm-sort-radius': /[1-9]/.test(nativeStyle.borderRadius) ? nativeStyle.borderRadius : '',
    '--gmlm-sort-font': nativeStyle.fontFamily,
    '--gmlm-sort-size': nativeStyle.fontSize,
    '--gmlm-sort-weight': hasFill ? nativeStyle.fontWeight : ''
  };
  for (const [name, value] of Object.entries(styles)) {
    if (box.style.getPropertyValue(name) !== value) box.style.setProperty(name, value);
  }
}

function createListRulePanel(type, fields, savedRules) {
  const box = document.createElement('details');
  box.className = `${type === 'sort' ? 'gmlm-list-sort' : 'gmlm-list-group-controls'} gmlm-list-tool`;
  const summary = document.createElement('summary');
  const label = type === 'sort' ? 'Sort' : 'Group';
  summary.textContent = label;
  const rules = document.createElement('ol');
  const add = document.createElement('button');
  let nextField;
  const updateControls = () => {
    nextField = updateRuleFieldOptions(rules, add, fields);
    const addRow = rules.lastElementChild ?? box;
    if (add.parentElement !== addRow) addRow.append(add);
  };
  const rulesChanged = () => {
    updateControls();
    void saveListViewState(type, readListRules(rules));
    scheduleCount();
  };
  add.type = 'button';
  add.className = 'gmlm-add-list-rule';
  add.textContent = '+';
  add.setAttribute('aria-label', `Add ${type} rule`);
  add.title = `Add ${type} rule`;
  const appendRule = (sortBy, order) => {
    const rule = document.createElement('li');
    const field = listToolSelect(`${label} by`, fields);
    const direction = listToolSelect(`${label} direction`, { asc: 'Asc', desc: 'Desc' });
    field.value = sortBy;
    direction.value = order;
    rule.addEventListener('change', rulesChanged);
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'gmlm-remove-list-rule';
    remove.append(listToolIcon('M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6zm2-10h8v10H8zm7-5-1-1h-4L9 4H4v2h16V4z'));
    remove.setAttribute('aria-label', `Remove ${type} rule`);
    remove.title = `Remove ${type} rule`;
    remove.addEventListener('click', () => {
      rule.remove();
      rulesChanged();
      add.focus();
    });
    rule.append(decorateListToolSelect(field), decorateListToolSelect(direction), remove);
    rules.append(rule);
    return field;
  };
  add.addEventListener('click', () => {
    appendRule(nextField, 'asc').focus();
    rulesChanged();
  });
  for (const [field, order] of savedRules) appendRule(field, order);
  box.append(summary, rules);
  updateControls();
  return box;
}

function listSortKeys(title, labelSeparators) {
  const label = readListLabels(title).next().value?.text.trim() ?? '';
  const [offset, length] = findPrefixSeparator(label, labelSeparators) ?? [0, 0];
  const value = offset > 0 ? label.slice(offset + length).trim() : '';
  return {
    title,
    label: value || label,
    labelPrefix: value ? label.slice(0, offset).trim() : ''
  };
}

function updateListSort(lists, toolbar) {
  if (!sortEnabled || !toolbar || sortPanel !== lists.panel) {
    sortBox?.remove();
    sortBox = undefined;
    sortPanel = undefined;
    if (!sortEnabled || !toolbar) return;
  }
  if (!sortBox?.isConnected) {
    sortBox = createListRulePanel('sort', sortFields, uniqueListRules(listViewState.sort, sortFields));
    toolbar.append(sortBox);
    sortPanel = lists.panel;
  }
  matchListToolStyle(sortBox, lists.newList);
}

function sortListRows(rows, rules, labelSeparators = parsePrefixSeparators()) {
  if (!rules.length) return rows;
  return rows.map((row, index) => ({ row, index, keys: listSortKeys(row.title, labelSeparators) })).sort((a, b) => {
    for (const [field, direction] of rules) {
      if (field === 'recency') return direction === 'desc' ? a.index - b.index : b.index - a.index;
      const left = a.keys[field];
      const right = b.keys[field];
      if (Boolean(left) !== Boolean(right)) return left ? -1 : 1;
      const comparison = sortCollator.compare(left, right);
      if (comparison) return direction === 'desc' ? -comparison : comparison;
    }
    return 0;
  }).map(entry => entry.row);
}

function sortOverlayRows(rows, rules, labelSeparators) {
  if (!rules.length) return rows;
  if (rules[0][0] === 'recency') return sortListRows(rows, rules, labelSeparators);
  const groups = new Map();
  for (const row of rows) {
    if (!groups.has(row.group)) groups.set(row.group, []);
    groups.get(row.group).push(row);
  }
  return Array.from(groups.values()).flatMap(group => sortListRows(group, rules, labelSeparators));
}
