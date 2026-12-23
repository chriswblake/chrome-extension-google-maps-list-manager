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
    groupBox = createListRulePanel('group', groupFields, readGroupRules(listViewState.group));
    toolbar.insertBefore(groupBox, sortBox ?? null);
  }
  matchListToolStyle(groupBox, lists.newList);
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

function groupRowPaths(title, fields, titleSeparators, labelSeparators) {
  const titleGroup = fields.includes('prefix') ? titlePrefixGroup(title, titleSeparators) : null;
  const byPrefix = fields.includes('label');
  const byValue = fields.includes('labelValue');
  const paths = new Map();
  const add = (prefix = '', value = '', labelGroup = null) => {
    const names = { prefix: titleGroup?.prefix ?? '', label: prefix, labelValue: value };
    const path = fields.map(field => names[field]);
    paths.set(JSON.stringify(path), { path, titleGroup, labelGroup });
  };
  if (byPrefix) {
    const matched = new Set();
    for (const [prefix, group] of labelPrefixGroups(title, labelSeparators)) {
      if (!byValue) add(prefix, '', group);
      else {
        for (const [index, value] of group.values) {
          matched.add(index);
          add(prefix, value, group);
        }
      }
    }
    if (byValue) {
      for (const { text, index } of readListLabels(title)) {
        if (!matched.has(index)) add('', withoutLabelPrefix(text.trim(), labelSeparators));
      }
    }
  } else if (byValue) {
    for (const value of labelValueGroups(title, labelSeparators).keys()) add('', value);
  }
  if (!paths.size) add();
  return paths.values();
}

function groupListRows(rows, rules, sortRules, labelSeparators, depth = 0) {
  const groups = new Map();
  for (const row of rows) {
    const name = row.path[depth];
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(row);
  }
  const [field, direction] = rules[depth];
  return Array.from(groups).sort(([left], [right]) => {
    if (!left || !right) return Number(!left) - Number(!right);
    return sortCollator.compare(left, right) * (direction === 'desc' ? -1 : 1);
  }).map(([name, members]) => ({
    field, name, count: new Set(members.map(row => row.source)).size,
    children: depth + 1 < rules.length
      ? groupListRows(members, rules, sortRules, labelSeparators, depth + 1)
      : null,
    rows: depth + 1 === rules.length ? sortListRows(members, sortRules, labelSeparators) : null
  }));
}

function renderListGroups(groups) {
  const active = new Set();
  const openStates = listViewState.groupOpenStates ?? {};
  const singleGroup = groups.length === 1;
  const render = ({ field, name, count, children, rows }, parents) => {
    const path = [...parents, [field, name]];
    const key = JSON.stringify(path);
    const mode = parents.length ? 'nested' : field;
    const stateKey = parents.length ? key : name;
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
        updated.set(stateKey, section.open);
        void saveListViewState('groupOpenStates', { ...states, [mode]: [...updated] });
      });
      section.addEventListener('toggle', scheduleCount);
      groupSections.set(key, section);
    }
    const hideHeading = singleGroup && parents.length === 0;
    const heading = section.firstElementChild;
    if (heading.hidden !== hideHeading) heading.hidden = hideHeading;
    const open = hideHeading || (openStates[mode]?.find(([id]) => id === stateKey)?.[1] ?? expandGroupsByDefault);
    if (section.open !== open) section.open = open;
    const countNode = heading.lastElementChild;
    const caption = `${count} ${count === 1 ? 'list' : 'lists'}`;
    if (countNode.textContent !== caption) countNode.textContent = caption;
    replaceListChildren(section.lastElementChild, children ? children.map(child => render(child, path)) :
      rows.map(row => row.clone));
    active.add(key);
    return section;
  };
  const sections = groups.map(group => render(group, []));
  for (const key of groupSections.keys()) {
    if (!active.has(key)) groupSections.delete(key);
  }
  return sections;
}
