const toggles = document.querySelectorAll('[data-setting]');
const errorMessage = document.querySelector('#settings-error');
const labelRuleList = document.querySelector('#label-rules');
const labelRuleTemplate = document.querySelector('#label-rule');
const addLabelRule = document.querySelector('#add-label-rule');
const prefixSettings = document.querySelectorAll('[data-prefix-setting]');
const sectionButtons = document.querySelectorAll('nav button');
const defaultFields = document.querySelector('#gmlm-default-fields');
const defaultSearch = document.querySelector('#gmlm-default-search');
const defaultRuleTemplate = document.querySelector('#gmlm-default-rule');
const extensionIconSection = document.querySelector('.gmlm-extension-icon');
const extensionIconPaletteChoices = document.querySelector('#gmlm-extension-icon-palettes');
const extensionIconDesignChoices = document.querySelector('#gmlm-extension-icon-designs');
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
let extensionIconSettings;
let extensionIconSources;

async function loadSetting() {
  try {
    const settings = await chrome.storage.local.get([
      ...Array.from(toggles, toggle => toggle.dataset.setting),
      ...Array.from(prefixSettings, group => group.dataset.prefixSetting), 'labelStyleRules',
      ...listViewDefaultKeys
    ]);
    for (const toggle of toggles) {
      toggle.checked = settings[toggle.dataset.setting] === true;
      toggle.disabled = false;
    }
    for (const group of prefixSettings) {
      loadPrefixSetting(group, settings[group.dataset.prefixSetting]);
    }
    labelPrefixSeparators = parsePrefixSeparators(settings.labelPrefixSeparators)?.join(' ') ?? defaultPrefixSeparators;
    for (const rule of readLabelStyleRules(settings.labelStyleRules)) appendLabelRule(rule);
    updateLabelRuleOrder();
    renderLabelPreviews(readLabelRules());
    addLabelRule.disabled = false;
    const { search, group, sort } = readListViewDefaults(settings);
    defaultSearch.value = search;
    loadDefaultRules('group', groupFields, group);
    loadDefaultRules('sort', sortFields, sort);
    defaultFields.disabled = false;
    await loadExtensionIconChoices();
  } catch {
    errorMessage.textContent = 'Could not load settings.';
    errorMessage.hidden = false;
  }
}

async function loadExtensionIconChoices() {
  extensionIconSources = Object.fromEntries(await Promise.all(
    Object.keys(extensionIconDesigns).map(async design => [design, await loadExtensionIconSource(design)])
  ));
  function addChoice(fieldset, key, value, text, preview) {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'radio';
    input.className = 'sr-only';
    input.name = key;
    input.value = value;
    const name = document.createElement('span');
    name.className = 'gmlm-extension-icon-name';
    name.textContent = text;
    label.append(input, preview, name);
    fieldset.lastElementChild.append(label);
  }

  for (const [palette, colors] of Object.entries(extensionIconPalettes)) {
    const swatch = document.createElement('span');
    swatch.className = 'gmlm-extension-icon-swatch';
    swatch.style.setProperty('--swatch', colors.light[0]);
    swatch.style.setProperty('--dark-swatch', colors.dark[0]);
    addChoice(extensionIconPaletteChoices, extensionIconPaletteKey, palette,
      palette[0].toUpperCase() + palette.slice(1), swatch);
  }
  for (const [design, name] of Object.entries(extensionIconDesigns)) {
    const picture = document.createElement('picture');
    const dark = document.createElement('source');
    dark.media = '(prefers-color-scheme: dark)';
    const preview = document.createElement('img');
    preview.alt = '';
    preview.width = preview.height = 32;
    picture.append(dark, preview);
    addChoice(extensionIconDesignChoices, extensionIconDesignKey, design, name, picture);
  }
  const settings = await chrome.storage.local.get([extensionIconDesignKey, extensionIconPaletteKey]);
  renderExtensionIconChoices(readExtensionIcon(settings));
  extensionIconPaletteChoices.disabled = extensionIconDesignChoices.disabled = false;
}

function renderExtensionIconChoices(settings) {
  extensionIconSettings = settings;
  for (const input of extensionIconPaletteChoices.querySelectorAll('input')) {
    input.checked = input.value === settings.palette;
  }
  for (const picture of extensionIconDesignChoices.querySelectorAll('picture')) {
    const input = picture.previousElementSibling;
    input.checked = input.value === settings.design;
    const source = extensionIconSources[input.value];
    picture.firstElementChild.srcset = extensionIconDataUrl(source, settings.palette, 'dark');
    picture.lastElementChild.src = extensionIconDataUrl(source, settings.palette, 'light');
  }
}

extensionIconSection.addEventListener('change', async ({ target }) => {
  try {
    await chrome.storage.local.set({ [target.name]: target.value });
    errorMessage.hidden = true;
  } catch {
    renderExtensionIconChoices(extensionIconSettings);
    errorMessage.textContent = 'Could not save your extension icon.';
    errorMessage.hidden = false;
  }
});

async function saveListDefault(field, value) {
  try {
    await chrome.storage.local.set({ [listViewDefaultKey(field)]: value });
    errorMessage.hidden = true;
  } catch {
    errorMessage.textContent = 'Could not save your default.';
    errorMessage.hidden = false;
  }
}

function loadDefaultRules(type, fields, rules) {
  const list = document.getElementById(`gmlm-default-${type}`);
  const add = document.getElementById(`gmlm-add-${type}-default`);
  const name = type === 'group' ? 'Group' : 'Sort';
  const append = ([field, direction]) => {
    const row = defaultRuleTemplate.content.firstElementChild.cloneNode(true);
    const [by, order] = row.querySelectorAll('select');
    by.setAttribute('aria-label', `${name} by`);
    order.setAttribute('aria-label', `${name} direction`);
    const remove = row.querySelector('.gmlm-remove-default-rule');
    remove.title = `Remove ${type} rule`;
    remove.setAttribute('aria-label', remove.title);
    for (const [value, text] of Object.entries(fields)) by.add(new Option(text, value));
    by.value = field;
    order.value = direction;
    row.firstElementChild.prepend(decorateListToolSelect(by), decorateListToolSelect(order));
    list.append(row);
    return by;
  };
  for (const rule of rules) append(rule);
  const updateRules = () => {
    const nextField = updateRuleFieldOptions(list, add, fields);
    add.hidden = add.disabled;
    const lastRow = list.lastElementChild?.firstElementChild;
    if (lastRow && add.parentElement !== lastRow) lastRow.append(add);
    if (!lastRow && list.nextElementSibling !== add) list.after(add);
    return nextField;
  };
  let nextField = updateRules();
  const save = () => {
    nextField = updateRules();
    void saveListDefault(type, readListRules(list));
  };
  list.addEventListener('change', save);
  list.addEventListener('click', event => {
    const row = event.target.closest('.gmlm-remove-default-rule')?.closest('li');
    if (!row) return;
    row.remove();
    save();
    add.focus();
  });
  add.addEventListener('click', () => {
    append([nextField, 'asc']).focus();
    save();
  });
}

defaultSearch.addEventListener('input', () => void saveListDefault('search', defaultSearch.value));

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
  const design = changes[extensionIconDesignKey];
  const palette = changes[extensionIconPaletteKey];
  if (extensionIconSettings && (design || palette)) {
    renderExtensionIconChoices(readExtensionIcon({
      [extensionIconDesignKey]: design ? design.newValue : extensionIconSettings.design,
      [extensionIconPaletteKey]: palette ? palette.newValue : extensionIconSettings.palette
    }));
  }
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

function loadPrefixSetting(group, saved) {
  const add = group.querySelector('button');
  const inputs = () => Array.from(group.querySelectorAll('input'));
  const name = group.querySelector('legend').textContent.startsWith('Title') ? 'Title' : 'Label';
  const labelInputs = () => inputs().forEach((input, index) =>
    input.setAttribute('aria-label', `${name} prefix separator ${index + 1}`));
  const append = (value = '') => {
    const input = document.createElement('input');
    input.type = 'text';
    input.spellcheck = false;
    input.maxLength = 3;
    input.value = value;
    add.before(input);
    labelInputs();
    return input;
  };
  for (const separator of parsePrefixSeparators(saved) ?? parsePrefixSeparators()) append(separator);
  add.addEventListener('click', () => (inputs().find(input => !input.value) ?? append()).focus());
  group.addEventListener('keydown', event => {
    if (event.target.matches('input') && event.key === 'Enter' && !event.isComposing) event.target.blur();
  });
  group.addEventListener('change', async () => {
    const seen = new Set();
    let invalid = false;
    for (const input of inputs()) {
      const bad = input.value !== '' && !isPrefixSeparator(input.value);
      if (bad) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
      invalid ||= bad;
    }
    if (invalid) {
      errorMessage.textContent = 'Use 1 to 3 characters per separator, without spaces or square brackets.';
      errorMessage.hidden = false;
      return;
    }
    for (const input of inputs()) {
      if (!input.value || seen.has(input.value)) input.remove();
      else seen.add(input.value);
    }
    if (!seen.size) {
      for (const separator of parsePrefixSeparators()) append(separator);
    }
    labelInputs();
    const key = group.dataset.prefixSetting;
    const value = [...seen].join(' ') || defaultPrefixSeparators;
    try {
      await chrome.storage.local.set({ [key]: value });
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
  group.disabled = false;
}

function appendLabelRule(rule) {
  const row = labelRuleTemplate.content.firstElementChild.cloneNode(true);
  const pattern = row.querySelector('[name="pattern"]');
  pattern.value = rule.pattern;
  const color = row.querySelector('[name="color"]');
  color.value = rule.color;
  color.nextElementSibling.textContent = color.value;
  row.querySelector('[name="showText"]').checked = rule.showText;
  row.querySelector('[name="showPrefix"]').checked = rule.showPrefix;
  const symbol = legacyLabelIcons[rule.icon]?.[0] ?? rule.icon;
  const icon = Object.hasOwn(standardEmoji, rule.emoji) ? rule.emoji :
    (Object.hasOwn(materialSymbolNames, symbol) ? symbol : 'none');
  setRuleIcon(row.querySelector('.choose-icon'), icon);
  labelRuleList.append(row);
  return pattern;
}

function updateLabelRuleOrder() {
  Array.from(labelRuleList.children).forEach((row, index) => {
    row.setAttribute('aria-label', `Rule ${index + 1}`);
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
      showText: row.querySelector('[name="showText"]').checked,
      showPrefix: row.querySelector('[name="showPrefix"]').checked
    };
  });
}

function renderLabelPreviews(rules) {
  rules.forEach((rule, index) => {
    const styles = compileLabelStyles([{ ...rule, pattern: rule.pattern.trim() || 'Example' }], labelPrefixSeparators);
    const preview = labelRuleList.children[index].querySelector('.rule-preview');
    const label = labelPreviewSample(styles.rules[0], styles.separators);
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
  const pattern = appendLabelRule({ pattern: '', color: defaultLabelColor, icon: 'none', showText: true, showPrefix: true });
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
  const button = event.target.closest('.gmlm-remove-label-rule');
  if (!button) return;
  const row = button.closest('tr');
  const next = row.nextElementSibling ?? row.previousElementSibling;
  row.remove();
  (next?.querySelector('[name="pattern"]') ?? addLabelRule).focus();
  updateLabelRuleOrder();
  void saveLabelRules();
});

void sizeToolbarPopup();
void loadSetting();
