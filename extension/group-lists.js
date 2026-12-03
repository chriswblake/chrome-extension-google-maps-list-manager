let groupEnabled = false;
let expandGroupsByDefault = false;
let titleGroupSeparators = parsePrefixSeparators();
let groupBox;
const groupSections = new Map();

async function watchListGroupSetting() {
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || (!changes.groupLists && !changes.titlePrefixSeparators && !changes.expandGroupsByDefault)) return;
    if (changes.groupLists) groupEnabled = changes.groupLists.newValue === true;
    if (changes.expandGroupsByDefault) expandGroupsByDefault = changes.expandGroupsByDefault.newValue === true;
    if (changes.titlePrefixSeparators) {
      titleGroupSeparators = parsePrefixSeparators(changes.titlePrefixSeparators.newValue) ?? parsePrefixSeparators();
    }
    scheduleCount();
  });
  try {
    const settings = await chrome.storage.local.get(['groupLists', 'titlePrefixSeparators', 'expandGroupsByDefault']);
    groupEnabled = settings.groupLists === true;
    expandGroupsByDefault = settings.expandGroupsByDefault === true;
    titleGroupSeparators = parsePrefixSeparators(settings.titlePrefixSeparators) ?? parsePrefixSeparators();
    scheduleCount();
  } catch (error) {
    console.debug('Could not load the list group setting.', error);
  }
}

function updateListGroup(lists, toolbar) {
  if (!groupEnabled || !toolbar) {
    groupBox?.remove();
    groupBox = undefined;
    groupSections.clear();
    return;
  }
  if (!groupBox?.isConnected) {
    groupBox = document.createElement('details');
    groupBox.className = 'gmlm-list-group-controls gmlm-list-tool';
    const summary = document.createElement('summary');
    summary.textContent = 'Group';
    const field = listToolSelect('Group by', groupFields);
    const direction = listToolSelect('Group direction', { asc: 'Asc', desc: 'Desc' });
    const [savedField, savedDirection] = listViewState.group ?? [];
    if (Object.hasOwn(groupFields, savedField)) field.value = savedField;
    if (savedDirection === 'desc') direction.value = savedDirection;
    direction.disabled = field.value === 'none';
    groupBox.addEventListener('change', event => {
      if (event.target === field) groupSections.clear();
      direction.disabled = field.value === 'none';
      void saveListViewState('group', [field.value, direction.value]);
      scheduleCount();
    });
    groupBox.append(summary, decorateListToolSelect(field), decorateListToolSelect(direction));
    toolbar.insertBefore(groupBox, sortBox ?? null);
  }
  matchListToolStyle(groupBox, lists.newList);
}

function readListGrouping() {
  return groupBox ? Array.from(groupBox.querySelectorAll('select'), select => select.value) : ['none', 'asc'];
}

function titlePrefixGroup(title, separators) {
  const openings = { ']': [], ')': [] };
  const pairs = [];
  for (const { 0: character, index } of title.matchAll(/[[\]()]/g)) {
    if (character === '[' || character === '(') {
      openings[character === '[' ? ']' : ')'].push(index);
    } else if (openings[character].length) {
      pairs.push([openings[character].pop(), index + 1]);
    }
  }
  const labelRanges = [];
  for (const [start, end] of pairs.sort(([left], [right]) => left - right)) {
    const previous = labelRanges.at(-1);
    if (previous && start < previous[1]) previous[1] = Math.max(previous[1], end);
    else labelRanges.push([start, end]);
  }
  let index = 0;
  let separator;
  for (const [start, end] of [...labelRanges, [title.length, title.length]]) {
    separator = findPrefixSeparator(title.slice(index, start), separators);
    if (separator) break;
    index = end;
  }
  if (!separator) return { prefix: '', removals: [] };
  index += separator[0];

  // Keep delimited labels even when they precede the title's prefix separator.
  const removals = [];
  let prefix = '';
  let start = 0;
  for (const [open, close] of labelRanges) {
    if (open > index) break;
    prefix += title.slice(start, open);
    removals.push([start, open]);
    start = close;
  }
  prefix = (prefix + title.slice(start, index)).trim();
  if (!prefix) return { prefix, removals: [] };
  const after = index + separator[1];
  const suffix = title.slice(after);
  if (!suffix.trim()) return { prefix: '', removals: [] };
  const whitespace = start ? 0 : suffix.length - suffix.trimStart().length;
  removals.push([start, after + whitespace]);
  return { prefix, removals };
}

function labelPrefixGroups(title, separators) {
  const groups = new Map();
  for (const { wrapped, text: label, index } of readListLabels(title)) {
    const separator = findPrefixSeparator(label, separators);
    if (!separator) continue;
    const [offset, length] = separator;
    const prefix = label.slice(0, offset).trim();
    const suffix = label.slice(offset + length);
    const value = suffix.trim();
    if (!prefix || !value) continue;
    if (!groups.has(prefix)) groups.set(prefix, { values: new Map(), removals: [] });
    const group = groups.get(prefix);
    group.values.set(index, value);
    const start = index + 1 + offset + length + suffix.length - suffix.trimStart().length;
    group.removals.push([index + 1, start], [start + value.length, index + wrapped.length - 1]);
  }
  return groups;
}

function labelValueGroups(title, separators) {
  const groups = new Map();
  for (const { text: label } of readListLabels(title)) {
    const value = withoutLabelPrefix(label.trim(), separators);
    if (value) groups.set(value, null);
  }
  return groups;
}

function groupListRows(rows, direction, sortRules, labelSeparators) {
  const groups = new Map();
  for (const row of rows) {
    for (const [name, variant] of row.variants) {
      if (!groups.has(name)) groups.set(name, []);
      groups.get(name).push(variant);
    }
  }
  return Array.from(groups).sort(([left], [right]) => {
    if (!left || !right) return Number(!left) - Number(!right);
    return sortCollator.compare(left, right) * (direction === 'desc' ? -1 : 1);
  }).map(([name, members]) => [name, sortListRows(members, sortRules, labelSeparators)]);
}

function renderListGroups(groups, mode) {
  const sections = [];
  const active = new Set();
  const savedStates = new Map(listViewState.groupOpenStates?.[mode]);
  for (const [name, members] of groups) {
    const key = JSON.stringify([mode, name]);
    let section = groupSections.get(key);
    if (!section) {
      section = document.createElement('details');
      section.className = 'gmlm-list-group';
      const heading = document.createElement('summary');
      const title = document.createElement('span');
      title.textContent = name || 'Ungrouped';
      heading.append(title, document.createElement('small'));
      section.append(heading, document.createElement('div'));
      heading.addEventListener('click', event => {
        event.preventDefault();
        section.open = !section.open;
        const states = listViewState.groupOpenStates ?? {};
        const updated = new Map(states[mode]);
        updated.set(name, section.open);
        void saveListViewState('groupOpenStates', { ...states, [mode]: [...updated] });
      });
      section.addEventListener('toggle', scheduleCount);
      groupSections.set(key, section);
    }
    const open = savedStates.get(name) ?? expandGroupsByDefault;
    if (section.open !== open) section.open = open;
    const count = section.firstElementChild.lastElementChild;
    const caption = `${members.length} ${members.length === 1 ? 'list' : 'lists'}`;
    if (count.textContent !== caption) count.textContent = caption;
    replaceListChildren(section.lastElementChild, members.map(row => row.clone));
    sections.push(section);
    active.add(key);
  }
  for (const key of groupSections.keys()) {
    if (!active.has(key)) groupSections.delete(key);
  }
  return sections;
}
