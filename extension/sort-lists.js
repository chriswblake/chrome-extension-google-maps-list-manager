const sortFields = { title: 'Title', prefix: 'Prefix', label: 'Label' };
const sortCollator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });

let sortEnabled = false;
let sortBox;
let sortPanel;
const originalSortRows = new Map();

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

function sortSelect(label, options) {
  const select = document.createElement('select');
  select.setAttribute('aria-label', label);
  for (const [value, text] of Object.entries(options)) select.add(new Option(text, value));
  select.addEventListener('change', scheduleCount);
  return select;
}

function matchListSortStyle(newList) {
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
    if (sortBox.style.getPropertyValue(name) !== value) sortBox.style.setProperty(name, value);
  }
}

function createListSort(anchor) {
  const box = document.createElement('details');
  box.className = 'gmlm-list-sort';
  const summary = document.createElement('summary');
  summary.textContent = 'Sort';
  const rules = document.createElement('ol');
  const add = document.createElement('button');
  const rulesChanged = () => {
    const count = rules.childElementCount;
    summary.textContent = count ? `Sort (${count})` : 'Sort';
    scheduleCount();
  };
  add.type = 'button';
  add.textContent = 'Add sort rule';
  add.addEventListener('click', () => {
    const rule = document.createElement('li');
    const field = sortSelect('Sort by', sortFields);
    const direction = sortSelect('Sort direction', { asc: 'Ascending', desc: 'Descending' });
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
    field.focus();
    rulesChanged();
  });
  box.append(summary, rules, add);
  anchor.before(box);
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

function reorderListRows(current, desired) {
  const moves = [];
  const active = document.activeElement;
  for (const [index, row] of current.entries()) {
    if (row === desired[index]) continue;
    // Replace only row slots; keep native headers, separators and pagination sentinels in place.
    const slot = document.createComment('');
    row.replaceWith(slot);
    moves.push([slot, desired[index]]);
  }
  for (const [slot, row] of moves) slot.replaceWith(row);
  if (active?.isConnected && document.activeElement !== active) active.focus({ preventScroll: true });
}

function restoreListOrder() {
  for (const [parent, rows] of originalSortRows) {
    const desired = rows.filter(row => row.parentElement === parent);
    const tracked = new Set(desired);
    reorderListRows(Array.from(parent.children).filter(row => tracked.has(row)), desired);
  }
  originalSortRows.clear();
}

function updateListSort(lists, rows) {
  if (!sortEnabled || !lists || sortPanel !== lists.panel) {
    restoreListOrder();
    sortBox?.remove();
    sortBox = undefined;
    sortPanel = undefined;
    if (!sortEnabled || !lists) return;
  }
  if (!sortBox?.isConnected) {
    const anchor = listToolbarAnchor(lists, rows);
    if (!anchor) return;
    sortBox = createListSort(anchor);
    sortPanel = lists.panel;
  }
  matchListSortStyle(lists.newList);

  const rules = Array.from(sortBox.querySelectorAll('li'), rule => {
    const [field, direction] = rule.querySelectorAll('select');
    return [field.value, direction.value === 'desc' ? -1 : 1];
  });
  if (!rules.length) {
    restoreListOrder();
    return;
  }

  const groups = new Map();
  const keys = new Map();
  for (const [row, title] of rows) {
    const parent = row.parentElement;
    if (!groups.has(parent)) groups.set(parent, []);
    groups.get(parent).push(row);
    keys.set(row, listSortKeys(title));
  }
  for (const parent of originalSortRows.keys()) {
    if (!groups.has(parent) && !parent.isConnected) originalSortRows.delete(parent);
  }
  for (const [parent, current] of groups) {
    const original = (originalSortRows.get(parent) ?? []).filter(row => row.parentElement === parent && keys.has(row));
    const known = new Set(original);
    original.push(...current.filter(row => !known.has(row)));
    originalSortRows.set(parent, original);
    const desired = [...original].sort((a, b) => {
      for (const [field, direction] of rules) {
        const left = keys.get(a)[field];
        const right = keys.get(b)[field];
        if (Boolean(left) !== Boolean(right)) return left ? -1 : 1;
        const comparison = sortCollator.compare(left, right);
        if (comparison) return direction * comparison;
      }
      return 0;
    });
    reorderListRows(current, desired);
  }
}
