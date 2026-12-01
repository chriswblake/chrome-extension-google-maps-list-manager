const sortFields = { title: 'Title', prefix: 'Prefix', label: 'Label' };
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
  const updateSummary = () => {
    const count = rules.childElementCount;
    summary.textContent = count ? `Sort (${count})` : 'Sort';
  };
  const rulesChanged = () => {
    updateSummary();
    void saveListViewState('sort', readSortRules(box));
    scheduleCount();
  };
  add.type = 'button';
  add.textContent = 'Add sort rule';
  const appendRule = (sortBy, order) => {
    const rule = document.createElement('li');
    const field = listToolSelect('Sort by', sortFields);
    const direction = listToolSelect('Sort direction', { asc: 'Ascending', desc: 'Descending' });
    field.value = sortBy;
    direction.value = order;
    rule.addEventListener('change', rulesChanged);
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', 'Remove sort rule');
    remove.addEventListener('click', () => {
      rule.remove();
      add.focus();
      rulesChanged();
    });
    rule.append(field, direction, remove);
    rules.append(rule);
    return field;
  };
  add.addEventListener('click', () => {
    appendRule('title', 'asc').focus();
    rulesChanged();
  });
  if (Array.isArray(listViewState.sort)) {
    for (const savedRule of listViewState.sort) {
      if (!Array.isArray(savedRule)) continue;
      const [field, order] = savedRule;
      if (Object.hasOwn(sortFields, field) && (order === 'asc' || order === 'desc')) appendRule(field, order);
    }
  }
  updateSummary();
  box.append(summary, rules, add);
  toolbar.append(box);
  return box;
}

function listSortKeys(title) {
  const plainTitle = title.replace(/\[[^\]]*\]/g, '');
  const separator = plainTitle.search(/[:/]/);
  return {
    title,
    prefix: separator > 0 ? plainTitle.slice(0, separator).trim() : '',
    label: title.match(/\[([^\]]*)\]/)?.[1].trim() ?? ''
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

function sortListRows(rows, rules) {
  if (!rules.length) return rows;
  return rows.map(row => ({ row, keys: listSortKeys(row.title) })).sort((a, b) => {
    for (const [field, direction] of rules) {
      const left = a.keys[field];
      const right = b.keys[field];
      if (Boolean(left) !== Boolean(right)) return left ? -1 : 1;
      const comparison = sortCollator.compare(left, right);
      if (comparison) return direction === 'desc' ? -comparison : comparison;
    }
    return 0;
  }).map(entry => entry.row);
}

function sortOverlayRows(rows, rules) {
  if (!rules.length) return rows;
  const groups = new Map();
  for (const row of rows) {
    if (!groups.has(row.group)) groups.set(row.group, []);
    groups.get(row.group).push(row);
  }
  return Array.from(groups.values()).flatMap(group => sortListRows(group, rules));
}
