const listRow = 'li, article, [role="listitem"]';
const listControl = 'button, a[href], [role="button"], [role="link"]';

let searchEnabled = false;
let searchBox;
let searchPanel;

function compileListSearch(query) {
  const groups = [];
  let alternative = false;
  // Only open a phrase at a term boundary; a stray quote after a word is ignored.
  for (const [token, minus, phrase] of query.toLowerCase().matchAll(/,|(?<![^\s,])(-?)"([^"]*)"?|[^\s,"]+/g)) {
    if (token === ',') {
      alternative = true;
      continue;
    }
    if (alternative && groups.length) {
      if (phrase ?? token) groups.at(-1).terms.push(phrase ?? token);
    } else {
      const exclude = phrase === undefined ? token.startsWith('-') : minus === '-';
      const term = phrase ?? (exclude ? token.slice(1) : token);
      if (term) groups.push({ exclude, terms: [term] });
    }
    alternative = false;
  }
  return title => {
    const text = title.toLowerCase();
    return groups.every(({ exclude, terms }) => terms.some(term => text.includes(term)) !== exclude);
  };
}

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

function findRowSlot(row, branchCounts, { panel, scroller, newList }) {
  let slot = row;
  for (let parent = row.parentElement; parent; parent = parent.parentElement) {
    // Maps can put a clickable row inside a separate layout slot shared by its menu and spacing.
    if (branchCounts.get(parent) > 1) {
      if (Array.from(parent.children).some(child => child !== row && branchCounts.get(child) === 1)) {
        return row;
      }
      break;
    }
    if (parent === panel || parent === scroller || parent.contains(newList)) break;
    row = parent;
    if (parent.childElementCount === 1) slot = parent;
  }
  return slot;
}

function readListRows(lists) {
  const rows = new Map();
  const { counts, newList, panel } = lists;
  const branchCounts = new Map();
  for (const metadata of counts) {
    for (let branch = metadata; branch; branch = branch.parentElement) {
      branchCounts.set(branch, (branchCounts.get(branch) ?? 0) + 1);
      if (branch === panel) break;
    }
  }
  for (const metadata of counts) {
    const row = metadata.closest(listRow) ?? metadata.closest(listControl);
    if (!row || row === panel || branchCounts.get(row) !== 1 || row.contains(newList)) continue;
    const slot = findRowSlot(row, branchCounts, lists);
    const title = document.createRange();
    title.setStart(row, 0);
    title.setEndBefore(metadata);
    const text = title.toString().trim();
    if (text) rows.set(slot, { title: text, titleRange: title });
  }
  return rows;
}

function updateListSearch(lists, toolbar) {
  if (!searchEnabled || !toolbar || searchPanel !== lists.panel) {
    searchBox?.remove();
    searchBox = undefined;
    searchPanel = undefined;
    if (!searchEnabled || !toolbar) return;
  }
  const count = lists.counts.size;
  const placeholder = `Search ${count} ${count === 1 ? 'list' : 'lists'}`;
  if (searchBox?.isConnected) {
    searchBox.firstElementChild.placeholder = placeholder;
    return;
  }
  searchBox = document.createElement('div');
  searchBox.className = 'gmlm-list-search';
  const input = document.createElement('input');
  input.type = 'search';
  input.placeholder = placeholder;
  input.setAttribute('aria-label', 'Search list titles');
  input.value = typeof listViewState.search === 'string' ? listViewState.search : '';
  input.addEventListener('input', () => {
    void saveListViewState('search', input.value);
    scheduleCount();
  });
  const status = document.createElement('div');
  status.setAttribute('role', 'status');
  searchBox.append(input, status);
  toolbar.prepend(searchBox);
  searchPanel = lists.panel;
}
