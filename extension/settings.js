const toggles = document.querySelectorAll('[data-setting]');
const errorMessage = document.querySelector('#settings-error');
const labelRuleList = document.querySelector('#label-rules');
const labelRuleTemplate = document.querySelector('#label-rule');
const addLabelRule = document.querySelector('#add-label-rule');
const prefixInputs = document.querySelectorAll('[data-prefix-setting]');
const sectionButtons = document.querySelectorAll('nav button');
const defaultFields = document.querySelector('#gmlm-default-fields');
const defaultSearch = document.querySelector('#gmlm-default-search');
const defaultGroup = document.querySelector('#gmlm-default-group');
const defaultGroupDirection = document.querySelector('#gmlm-default-group-direction');
const defaultSort = document.querySelector('#gmlm-default-sort');
const defaultSortTemplate = document.querySelector('#gmlm-default-sort-rule');
const addDefaultSortRule = document.querySelector('#gmlm-add-sort-default');
const iconPicker = document.querySelector('#icon-picker');
const iconLibraries = document.querySelector('#icon-libraries');
const iconSearch = document.querySelector('#icon-search');
const iconResults = document.querySelector('#icon-results');
const iconCount = document.querySelector('#icon-count');
const moreIcons = document.querySelector('#more-icons');
const symbolNames = ['none', ...Object.keys(materialSymbolNames).sort()];
const emojiNames = ['none', ...Object.keys(standardEmoji)];
const iconPageSize = 72;
let editingIcon;
let matchingIcons = [];
let iconLibrary;
let draggedRule;
let dropRule;
let labelPrefixSeparators = defaultPrefixSeparators;
let nextDefaultSortField;

async function loadSetting() {
  try {
    const settings = await chrome.storage.local.get([
      ...Array.from(toggles, toggle => toggle.dataset.setting),
      ...Array.from(prefixInputs, input => input.dataset.prefixSetting), 'labelStyleRules',
      ...listViewDefaultKeys
    ]);
    for (const toggle of toggles) {
      toggle.checked = settings[toggle.dataset.setting] === true;
      toggle.disabled = false;
    }
    for (const input of prefixInputs) {
      input.value = parsePrefixSeparators(settings[input.dataset.prefixSetting])?.join(' ') ?? defaultPrefixSeparators;
      input.disabled = false;
    }
    labelPrefixSeparators = parsePrefixSeparators(settings.labelPrefixSeparators)?.join(' ') ?? defaultPrefixSeparators;
    for (const rule of readLabelStyleRules(settings.labelStyleRules)) appendLabelRule(rule);
    updateLabelRuleOrder();
    renderLabelPreviews(readLabelRules());
    addLabelRule.disabled = false;
    const { search, group, sort } = readListViewDefaults(settings);
    defaultSearch.value = search;
    for (const [value, text] of Object.entries(groupFields)) defaultGroup.add(new Option(text, value));
    [defaultGroup.value, defaultGroupDirection.value] = group;
    defaultGroupDirection.disabled = defaultGroup.value === 'none';
    for (const rule of sort) appendDefaultSortRule(rule);
    nextDefaultSortField = updateSortFieldOptions(defaultSort, addDefaultSortRule);
    defaultFields.disabled = false;
  } catch {
    errorMessage.textContent = 'Could not load settings.';
    errorMessage.hidden = false;
  }
}

async function saveListDefault(field, value) {
  try {
    await chrome.storage.local.set({ [listViewDefaultKey(field)]: value });
    errorMessage.hidden = true;
  } catch {
    errorMessage.textContent = 'Could not save your default.';
    errorMessage.hidden = false;
  }
}

function saveSortDefaults() {
  nextDefaultSortField = updateSortFieldOptions(defaultSort, addDefaultSortRule);
  return saveListDefault('sort', Array.from(defaultSort.children, row =>
    Array.from(row.querySelectorAll('select'), select => select.value)
  ));
}

function appendDefaultSortRule([field, direction]) {
  const row = defaultSortTemplate.content.firstElementChild.cloneNode(true);
  const [sortBy, sortDirection] = row.querySelectorAll('select');
  for (const [value, text] of Object.entries(sortFields)) sortBy.add(new Option(text, value));
  sortBy.value = field;
  sortDirection.value = direction;
  defaultSort.append(row);
  return sortBy;
}

defaultSearch.addEventListener('input', () => void saveListDefault('search', defaultSearch.value));
for (const select of [defaultGroup, defaultGroupDirection]) {
  select.addEventListener('change', () => {
    defaultGroupDirection.disabled = defaultGroup.value === 'none';
    void saveListDefault('group', [defaultGroup.value, defaultGroupDirection.value]);
  });
}
defaultSort.addEventListener('change', saveSortDefaults);
defaultSort.addEventListener('click', event => {
  const row = event.target.closest('button')?.closest('li');
  if (!row) return;
  row.remove();
  void saveSortDefaults();
  addDefaultSortRule.focus();
});
addDefaultSortRule.addEventListener('click', () => {
  appendDefaultSortRule([nextDefaultSortField, 'asc']).focus();
  void saveSortDefaults();
});

async function sizeToolbarPopup() {
  try {
    document.body.classList.toggle('toolbar-popup', !(await chrome.tabs.getCurrent()));
  } catch {
    // Narrow surfaces also use the compact layout through the viewport media query.
  }
}

for (const button of sectionButtons) {
  button.addEventListener('click', () => {
    for (const sectionButton of sectionButtons) {
      const active = sectionButton === button;
      sectionButton.setAttribute('aria-pressed', active);
      document.getElementById(sectionButton.getAttribute('aria-controls')).hidden = !active;
    }
  });
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  for (const toggle of toggles) {
    const change = changes[toggle.dataset.setting];
    if (change) toggle.checked = change.newValue === true;
  }
});

document.addEventListener('change', async event => {
  const toggle = event.target;
  const key = toggle.dataset.setting;
  if (!key) return;
  const enabled = toggle.checked;
  try {
    await chrome.storage.local.set({ [key]: enabled });
    errorMessage.hidden = true;
  } catch {
    toggle.checked = !enabled;
    errorMessage.textContent = 'Could not save your setting.';
    errorMessage.hidden = false;
  }
});

for (const input of prefixInputs) {
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.isComposing) input.blur();
  });
  input.addEventListener('change', async () => {
    const separators = parsePrefixSeparators(input.value);
    if (!separators) {
      errorMessage.textContent = 'Enter one character per separator, separated by spaces. Brackets cannot be separators.';
      errorMessage.hidden = false;
      input.setAttribute('aria-invalid', 'true');
      return;
    }
    const key = input.dataset.prefixSetting;
    const value = separators.join(' ');
    input.removeAttribute('aria-invalid');
    try {
      await chrome.storage.local.set({ [key]: value });
      if (parsePrefixSeparators(input.value)?.join(' ') === value) input.value = value;
      if (key === 'labelPrefixSeparators') {
        labelPrefixSeparators = value;
        renderLabelPreviews(readLabelRules());
      }
      errorMessage.hidden = true;
    } catch {
      errorMessage.textContent = 'Could not save your prefix separators.';
      errorMessage.hidden = false;
    }
  });
}

function appendLabelRule(rule) {
  const row = labelRuleTemplate.content.firstElementChild.cloneNode(true);
  const pattern = row.querySelector('[name="pattern"]');
  pattern.value = rule.pattern;
  const color = row.querySelector('[name="color"]');
  color.value = rule.color;
  color.nextElementSibling.textContent = color.value;
  row.querySelector('[name="hideText"]').checked = rule.hideText;
  row.querySelector('[name="hidePrefix"]').checked = rule.hidePrefix;
  const symbol = legacyLabelIcons[rule.icon]?.[0] ?? rule.icon;
  const icon = Object.hasOwn(standardEmoji, rule.emoji) ? rule.emoji :
    (Object.hasOwn(materialSymbolNames, symbol) ? symbol : 'none');
  setRuleIcon(row.querySelector('.choose-icon'), icon);
  labelRuleList.append(row);
  return pattern;
}

function updateLabelRuleOrder() {
  Array.from(labelRuleList.children).forEach((row, index, rules) => {
    row.setAttribute('aria-label', `Rule ${index + 1}`);
    row.querySelector('[data-action="up"]').disabled = index === 0;
    row.querySelector('[data-action="down"]').disabled = index === rules.length - 1;
  });
}

function markRuleDrop(row, edge) {
  if (dropRule && dropRule !== row) dropRule.removeAttribute('data-drop-edge');
  dropRule = row;
  if (row) row.dataset.dropEdge = edge;
}

function ruleDropPosition(event) {
  const row = event.target.closest('tr');
  if (!draggedRule || row?.parentElement !== labelRuleList || row === draggedRule) return {};
  const { top, height } = row.getBoundingClientRect();
  const edge = event.clientY < top + height / 2 ? 'before' : 'after';
  return { row, edge };
}

function readLabelRules() {
  return Array.from(labelRuleList.children, row => {
    const choice = row.querySelector('.choose-icon').dataset.icon;
    const emoji = Object.hasOwn(standardEmoji, choice) ? choice : '';
    const icon = emoji ? 'none' : choice;
    return {
      pattern: row.querySelector('[name="pattern"]').value,
      color: row.querySelector('[name="color"]').value,
      icon,
      iconPath: materialSymbolPath(icon),
      emoji,
      hideText: row.querySelector('[name="hideText"]').checked,
      hidePrefix: row.querySelector('[name="hidePrefix"]').checked
    };
  });
}

function renderLabelPreviews(rules) {
  const examples = ['food', 'food/noodles', 'c:okinawa', 'city:tokyo'];
  rules.forEach((rule, index) => {
    const styles = compileLabelStyles([{ ...rule, pattern: rule.pattern.trim() || 'Example' }], labelPrefixSeparators);
    const [style] = styles.rules;
    const preview = labelRuleList.children[index].querySelector('.rule-preview');
    const samples = examples.filter(style.matches);
    if (!samples.length) {
      samples.push(style.pattern.replaceAll('*', 'example'));
      const [start, ...rest] = style.pattern.split('*');
      if (rest.length) samples.push(`${start || 'prefix'}${styles.separators[0]}example${rest.join('example')}`);
    }
    const prefixed = rule.hidePrefix && samples.find(sample => withoutLabelPrefix(sample, styles.separators) !== sample);
    const label = prefixed || samples[0];
    const element = makeListLabel(label, styles);
    if (element.lastChild.nodeType === Node.TEXT_NODE) {
      const text = document.createElement('span');
      text.className = 'rule-preview-text';
      text.textContent = element.lastChild.textContent;
      element.lastChild.replaceWith(text);
      element.title = text.textContent;
    }
    preview.replaceChildren(element);
  });
}

async function saveLabelRules() {
  const labelStyleRules = readLabelRules();
  renderLabelPreviews(labelStyleRules);
  try {
    await chrome.storage.local.set({ labelStyleRules });
    errorMessage.hidden = true;
  } catch {
    errorMessage.textContent = 'Could not save your label rules.';
    errorMessage.hidden = false;
  }
}

function materialSymbolPath(name) {
  return materialSymbolPaths[materialSymbolNames[name]] ?? '';
}

function iconTitle(name) {
  const title = Object.hasOwn(standardEmoji, name) ? standardEmoji[name] : name.replaceAll('_', ' ');
  return title[0].toUpperCase() + title.slice(1);
}

function createPickerIcon(name) {
  return Object.hasOwn(standardEmoji, name) ? createLabelEmoji(name) : createLabelIcon(materialSymbolPath(name));
}

function setRuleIcon(button, name) {
  const title = iconTitle(name);
  const label = document.createElement('span');
  label.textContent = title;
  const icon = createPickerIcon(name);
  button.replaceChildren(...(icon ? [icon, label] : [label]));
  button.dataset.icon = name;
  button.setAttribute('aria-label', `Icon: ${title}`);
  button.title = title;
}

function appendIconPage() {
  const start = iconResults.childElementCount;
  const end = Math.min(start + iconPageSize, matchingIcons.length);
  const page = document.createDocumentFragment();
  for (const name of matchingIcons.slice(start, end)) {
    const button = document.createElement('button');
    const title = iconTitle(name);
    button.type = 'button';
    button.dataset.icon = name;
    button.title = title;
    button.setAttribute('aria-label', title);
    button.setAttribute('aria-pressed', name === editingIcon.dataset.icon);
    const icon = createPickerIcon(name);
    const caption = document.createElement('span');
    caption.textContent = title;
    if (icon) button.append(icon);
    button.append(caption);
    page.append(button);
  }
  iconResults.append(page);
  moreIcons.hidden = end === matchingIcons.length;
  iconCount.textContent = end ? `${end.toLocaleString()} of ${matchingIcons.length.toLocaleString()} icons` : 'No matching icons.';
}

function filterIcons() {
  const query = iconSearch.value.toLowerCase().trim();
  const terms = query.split(/[\s_-]+/).filter(Boolean);
  const names = iconLibrary === 'emoji' ? emojiNames : symbolNames;
  const glyph = query.replaceAll('\uFE0F', '');
  matchingIcons = names.filter(name => {
    const title = iconLibrary === 'emoji' ? (standardEmoji[name] ?? name).toLowerCase() : name;
    return (glyph && name.replaceAll('\uFE0F', '') === glyph) || terms.every(term => title.includes(term));
  });
  iconResults.replaceChildren();
  appendIconPage();
}

function selectIconLibrary(library) {
  iconLibrary = library;
  for (const button of iconLibraries.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', button.dataset.library === library);
  }
  filterIcons();
  iconPicker.scrollTop = 0;
}

iconLibraries.addEventListener('click', event => {
  const button = event.target.closest('[data-library]');
  if (button) selectIconLibrary(button.dataset.library);
});
iconSearch.addEventListener('input', filterIcons);
iconSearch.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  event.preventDefault();
  iconPicker.close();
});
moreIcons.addEventListener('click', () => {
  const firstNew = iconResults.childElementCount;
  appendIconPage();
  iconResults.children[firstNew]?.focus();
});
iconResults.addEventListener('click', event => {
  const option = event.target.closest('[data-icon]');
  if (!option) return;
  setRuleIcon(editingIcon, option.dataset.icon);
  iconPicker.close();
  void saveLabelRules();
});
iconPicker.addEventListener('close', () => {
  editingIcon?.focus();
  editingIcon = undefined;
});

addLabelRule.addEventListener('click', () => {
  const pattern = appendLabelRule({ pattern: '', color: defaultLabelColor, icon: 'none', hideText: false, hidePrefix: false });
  updateLabelRuleOrder();
  pattern.focus();
  void saveLabelRules();
});
labelRuleList.addEventListener('input', event => {
  if (event.target.name === 'pattern') void saveLabelRules();
  if (event.target.name === 'color') {
    event.target.nextElementSibling.textContent = event.target.value;
    renderLabelPreviews(readLabelRules());
  }
});
labelRuleList.addEventListener('change', event => {
  if (event.target.name !== 'pattern') void saveLabelRules();
});
labelRuleList.addEventListener('dragstart', event => {
  const handle = event.target.closest('.rule-drag-handle');
  if (!handle) return;
  const row = handle.closest('tr');
  if (labelRuleList.childElementCount < 2) {
    event.preventDefault();
    return;
  }
  draggedRule = row;
  row.classList.add('is-dragging');
  event.dataTransfer.effectAllowed = 'move';
  event.dataTransfer.setDragImage(row, event.offsetX, event.offsetY);
});
labelRuleList.addEventListener('dragover', event => {
  const { row, edge } = ruleDropPosition(event);
  markRuleDrop(row, edge);
  if (!row) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = 'move';
});
labelRuleList.addEventListener('dragleave', event => {
  if (!labelRuleList.contains(event.relatedTarget)) markRuleDrop();
});
labelRuleList.addEventListener('drop', event => {
  const { row, edge } = ruleDropPosition(event);
  if (!row) return;
  event.preventDefault();
  markRuleDrop();
  const movedRule = draggedRule;
  movedRule.classList.remove('is-dragging');
  draggedRule = undefined;
  if ((edge === 'before' ? row.previousElementSibling : row.nextElementSibling) === movedRule) return;
  row[edge](movedRule);
  updateLabelRuleOrder();
  void saveLabelRules();
});
labelRuleList.addEventListener('dragend', () => {
  draggedRule?.classList.remove('is-dragging');
  draggedRule = undefined;
  markRuleDrop();
});
labelRuleList.addEventListener('click', event => {
  const iconButton = event.target.closest('.choose-icon');
  if (iconButton) {
    editingIcon = iconButton;
    iconSearch.value = '';
    selectIconLibrary(Object.hasOwn(standardEmoji, iconButton.dataset.icon) ? 'emoji' : 'symbols');
    iconPicker.showModal();
    iconPicker.scrollTop = 0;
    return;
  }
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const menu = button.closest('details');
  const row = button.closest('tr');
  const { action } = button.dataset;
  menu.open = false;
  if (action === 'remove') {
    const next = row.nextElementSibling ?? row.previousElementSibling;
    row.remove();
    (next?.querySelector('[name="pattern"]') ?? addLabelRule).focus();
  } else {
    if (action === 'up' && row.previousElementSibling) row.previousElementSibling.before(row);
    if (action === 'down' && row.nextElementSibling) row.nextElementSibling.after(row);
  }
  updateLabelRuleOrder();
  if (action !== 'remove') {
    menu.querySelector('summary').focus();
  }
  void saveLabelRules();
});

document.addEventListener('click', event => {
  for (const menu of labelRuleList.querySelectorAll('details[open]')) {
    if (!menu.contains(event.target)) menu.open = false;
  }
});
labelRuleList.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  const menu = event.target.closest('details[open]');
  if (!menu) return;
  menu.open = false;
  menu.querySelector('summary').focus();
});

void sizeToolbarPopup();
void loadSetting();
