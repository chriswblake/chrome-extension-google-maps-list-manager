const toggles = document.querySelectorAll('[data-setting]');
const errorMessage = document.querySelector('#settings-error');
const labelRuleList = document.querySelector('#label-rules');
const labelRuleTemplate = document.querySelector('#label-rule');
const addLabelRule = document.querySelector('#add-label-rule');
const labelPreview = document.querySelector('#label-preview');
const sectionButtons = document.querySelectorAll('nav button');

async function loadSetting() {
  try {
    const settings = await chrome.storage.local.get([
      ...Array.from(toggles, toggle => toggle.dataset.setting), 'labelStyleRules'
    ]);
    for (const toggle of toggles) {
      toggle.checked = settings[toggle.dataset.setting] === true;
      toggle.disabled = false;
    }
    for (const rule of readLabelStyleRules(settings.labelStyleRules)) appendLabelRule(rule);
    updateLabelRuleOrder();
    renderLabelPreview(readLabelRules());
    addLabelRule.disabled = false;
  } catch {
    errorMessage.textContent = 'Could not load settings.';
    errorMessage.hidden = false;
  }
}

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

function appendLabelRule(rule) {
  const row = labelRuleTemplate.content.firstElementChild.cloneNode(true);
  const pattern = row.querySelector('[name="pattern"]');
  pattern.value = rule.pattern;
  const color = row.querySelector('[name="color"]');
  color.value = rule.color;
  color.nextElementSibling.textContent = color.value;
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

function readLabelRules() {
  return Array.from(labelRuleList.children, row => ({
    pattern: row.querySelector('[name="pattern"]').value,
    color: row.querySelector('[name="color"]').value
  }));
}

function renderLabelPreview(rules) {
  const styles = compileLabelStyles(rules);
  const examples = ['food', 'food/noodles', 'c:okinawa', 'city:tokyo'];
  const matchingStyle = label => styles.find(style => style.matches(label.toLowerCase()));
  const shownStyles = new Set(examples.map(matchingStyle));
  for (const rule of styles) {
    if (!shownStyles.has(rule)) {
      const sample = rule.pattern.replaceAll('*', 'example');
      if (matchingStyle(sample) === rule) examples.push(sample);
    }
  }
  labelPreview.replaceChildren(...examples.map(label => makeLabelChip(label, styles)));
}

async function saveLabelRules() {
  const labelStyleRules = readLabelRules();
  renderLabelPreview(labelStyleRules);
  try {
    await chrome.storage.local.set({ labelStyleRules });
    errorMessage.hidden = true;
  } catch {
    errorMessage.textContent = 'Could not save your label rules.';
    errorMessage.hidden = false;
  }
}

addLabelRule.addEventListener('click', () => {
  const pattern = appendLabelRule({ pattern: '', color: defaultLabelColor });
  updateLabelRuleOrder();
  pattern.focus();
  void saveLabelRules();
});
labelRuleList.addEventListener('input', event => {
  if (event.target.name === 'pattern') void saveLabelRules();
  if (event.target.name === 'color') {
    event.target.nextElementSibling.textContent = event.target.value;
    renderLabelPreview(readLabelRules());
  }
});
labelRuleList.addEventListener('change', event => {
  if (event.target.name !== 'pattern') void saveLabelRules();
});
labelRuleList.addEventListener('click', event => {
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
