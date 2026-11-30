const toggles = document.querySelectorAll('[data-setting]');
const errorMessage = document.querySelector('#settings-error');

async function loadSetting() {
  try {
    const settings = await chrome.storage.local.get(Array.from(toggles, toggle => toggle.dataset.setting));
    for (const toggle of toggles) {
      toggle.checked = settings[toggle.dataset.setting] === true;
      toggle.disabled = false;
    }
  } catch {
    errorMessage.textContent = 'Could not load settings.';
    errorMessage.hidden = false;
  }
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

void loadSetting();
