const toggle = document.querySelector('#search-list-titles');
const errorMessage = document.querySelector('#settings-error');

async function loadSetting() {
  try {
    const { searchListTitles } = await chrome.storage.local.get('searchListTitles');
    toggle.checked = searchListTitles === true;
    toggle.disabled = false;
  } catch {
    errorMessage.textContent = 'Could not load settings.';
    errorMessage.hidden = false;
  }
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.searchListTitles) {
    toggle.checked = changes.searchListTitles.newValue === true;
  }
});

toggle.addEventListener('change', async () => {
  const enabled = toggle.checked;
  try {
    await chrome.storage.local.set({ searchListTitles: enabled });
    errorMessage.hidden = true;
  } catch {
    toggle.checked = !enabled;
    errorMessage.textContent = 'Could not save your setting.';
    errorMessage.hidden = false;
  }
});

void loadSetting();
