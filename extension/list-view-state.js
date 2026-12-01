let listViewState = {};
let listViewReady = false;
let listViewLoading = false;

async function loadListViewState() {
  if (listViewLoading) return;
  listViewLoading = true;
  try {
    const saved = await chrome.runtime.sendMessage({ type: 'get-list-view' });
    if (!saved) throw new Error('Saved view unavailable');
    listViewState = saved;
  } catch {
    console.debug('Could not restore the Saved view.');
  } finally {
    listViewReady = true;
    scheduleCount();
  }
}

async function saveListViewState(key, value) {
  listViewState[key] = value;
  try {
    if (await chrome.runtime.sendMessage({ type: 'set-list-view', field: key, value })) return;
  } catch {
    // Keep the current view usable even if the extension was reloaded.
  }
  console.debug('Could not save the Saved view.');
}
