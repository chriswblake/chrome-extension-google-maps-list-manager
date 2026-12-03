const sortCollator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });
// Material Symbols Outlined; see material-symbols.LICENSE.
const listToolIcons = {
  none: 'M4 11h16v2H4z',
  title: 'M20 15H17Q16 15 16 14V10Q16 9 17 9H20Q21 9 21 10V11H19.5V10.5H17.5V13.5H19.5V13H21V14Q21 15 20 15ZM13.5 15H9.5V9H13.5Q14.5 9 14.5 10V11Q14.5 12 13.5 12Q14.5 12 14.5 13V14Q14.5 15 13.5 15ZM11 10.5V11.25H13V10.5ZM11 12.75V13.5H13V12.75ZM4.5 15H3V10Q3 9 4 9H7Q8 9 8 10V15H6.5V13.5H4.5ZM4.5 10.5V12H6.5V10.5Z',
  recency: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16zm-1 2v7l5 3 1-1.6-4-2.4V6z',
  label: 'M4 4h11a2 2 0 0 1 1.6.8L22 12l-5.4 7.2a2 2 0 0 1-1.6.8H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm0 2v12h11l4.5-6L15 6z',
  labelPrefix: 'M3 3h18v2H3zm0 4h12v2H3zm0 4h18v2H3zm0 4h12v2H3zm0 4h18v2H3z',
  asc: 'M13 20h-2V7.82l-5.6 5.6L4 12l8-8 8 8-1.4 1.42L13 7.82z',
  desc: 'M13 4h-2v12.18l-5.6-5.6L4 12l8 8 8-8-1.4-1.42L13 16.18z'
};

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

function listToolIcon(shape) {
  const svgNamespace = 'http://www.w3.org/2000/svg';
  const icon = document.createElementNS(svgNamespace, 'svg');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(svgNamespace, 'path');
  path.setAttribute('d', shape);
  icon.append(path);
  return icon;
}

function decorateListToolSelect(select) {
  const control = document.createElement('span');
  control.className = 'gmlm-list-select';
  const iconByOption = { prefix: 'title', labelValue: 'label' };
  const iconShape = () => listToolIcons[iconByOption[select.value] ?? select.value];
  const icon = listToolIcon(iconShape());
  select.addEventListener('change', () => icon.firstElementChild.setAttribute('d', iconShape()));
  const arrow = document.createElement('span');
  arrow.className = 'gmlm-list-select-arrow';
  arrow.setAttribute('aria-hidden', 'true');
  control.append(select, icon, arrow);
  return control;
}

function readSortRules(box) {
  return Array.from(box.querySelectorAll('li'), rule => {
    const [field, direction] = rule.querySelectorAll('select');
    return [field.value, direction.value];
  });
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

function createListSort(toolbar) {
  const box = document.createElement('details');
  box.className = 'gmlm-list-sort gmlm-list-tool';
  const summary = document.createElement('summary');
  summary.textContent = 'Sort';
  const rules = document.createElement('ol');
  const add = document.createElement('button');
  let nextField;
  const updateSortControls = () => {
    nextField = updateSortFieldOptions(rules, add);
    const addRow = rules.lastElementChild ?? box;
    if (add.parentElement !== addRow) addRow.append(add);
  };
  const rulesChanged = () => {
    updateSortControls();
    void saveListViewState('sort', readSortRules(box));
    scheduleCount();
  };
  add.type = 'button';
  add.className = 'gmlm-add-sort-rule';
  add.textContent = '+';
  add.setAttribute('aria-label', 'Add sort rule');
  add.title = 'Add sort rule';
  const appendRule = (sortBy, order) => {
    const rule = document.createElement('li');
    const field = listToolSelect('Sort by', sortFields);
    const direction = listToolSelect('Sort direction', { asc: 'Asc', desc: 'Desc' });
    field.value = sortBy;
    direction.value = order;
    rule.addEventListener('change', rulesChanged);
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'gmlm-remove-sort-rule';
    remove.append(listToolIcon('M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6zm2-10h8v10H8zm7-5-1-1h-4L9 4H4v2h16V4z'));
    remove.setAttribute('aria-label', 'Remove sort rule');
    remove.title = 'Remove sort rule';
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
  for (const [field, order] of uniqueSortRules(listViewState.sort)) appendRule(field, order);
  box.append(summary, rules);
  updateSortControls();
  toolbar.append(box);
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
    sortBox = createListSort(toolbar);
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
