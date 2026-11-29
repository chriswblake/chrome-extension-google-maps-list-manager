const listRow = 'li, article, [role="listitem"]';
const listControl = 'button, a[href], [role="button"], [role="link"]';
const searchHidden = 'data-gmlm-search-hidden';

let searchEnabled = false;
let searchBox;
let searchPanel;
let searchRows = new Map();
const filteredRows = new Set();

async function watchListSearchSetting() {
  const setEnabled = value => {
    searchEnabled = value === true;
    scheduleCount();
  };
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.searchListTitles) {
      setEnabled(changes.searchListTitles.newValue);
    }
  });
  try {
    const { searchListTitles } = await chrome.storage.local.get('searchListTitles');
    setEnabled(searchListTitles);
  } catch (error) {
    console.debug('Could not load the list search setting.', error);
  }
}

function showUnfilteredLists() {
  for (const row of filteredRows) row.removeAttribute(searchHidden);
  filteredRows.clear();
}

function applyListSearch() {
  if (!searchBox) return;
  const query = searchBox.firstElementChild.value.trim().toLowerCase();
  let matches = 0;
  for (const [row, title] of searchRows) {
    if (!title.includes(query)) {
      row.setAttribute(searchHidden, '');
      filteredRows.add(row);
    } else {
      matches++;
    }
  }
  const status = searchBox.lastElementChild;
  const message = query && matches === 0 ? 'No matches in loaded lists.' : '';
  if (status.textContent !== message) status.textContent = message;
}

function updateListSearch(lists) {
  if (!searchEnabled || !lists || searchPanel !== lists.panel) {
    searchBox?.remove();
    searchBox = undefined;
    searchPanel = undefined;
    searchRows.clear();
    if (!searchEnabled || !lists) return;
  }

  const { counts, newList, panel } = lists;
  searchRows = new Map();
  let firstRow;
  for (const metadata of counts) {
    const row = metadata.closest(listRow) ?? metadata.closest(listControl);
    if (!row || row === panel || !panel.contains(row) || row.contains(newList)) continue;
    firstRow ??= row;
    const title = document.createRange();
    title.setStart(row, 0);
    title.setEndBefore(metadata);
    const text = title.toString().trim();
    if (text) searchRows.set(row, text.toLowerCase());
  }

  if (searchBox?.isConnected) return;
  const anchor = firstRow ?? Array.from(counts)[0];
  if (!anchor) return;
  let branch = anchor;
  while (branch.parentElement && !branch.parentElement.contains(newList)) branch = branch.parentElement;
  if (!branch.parentElement || branch.contains(newList)) return;

  searchBox = document.createElement('div');
  searchBox.className = 'gmlm-list-search';
  const input = document.createElement('input');
  input.type = 'search';
  input.placeholder = 'Search list titles';
  input.setAttribute('aria-label', 'Search list titles');
  input.addEventListener('input', scheduleCount);
  const status = document.createElement('div');
  status.setAttribute('role', 'status');
  searchBox.append(input, status);
  branch.before(searchBox);
  searchPanel = panel;
}
