let listOverlay;
let overlayPanel;
let cachedRows = [];
let returnDeadline = 0;
let nativeRows = new Map();
let nativeMenu;
let nativeNewList;
let nativeNewListWasInert;
let lockedRows = new Set();
const overlaySources = new WeakMap();
const overlayResize = new ResizeObserver(() => scheduleCount());

function unlockListRows() {
  for (const row of lockedRows) {
    row.inert = false;
  }
  lockedRows.clear();
}

function setNativeNewList(button) {
  if (nativeNewList === button) return;
  if (nativeNewList) {
    nativeNewList.removeAttribute('data-gmlm-native-new-list');
    nativeNewList.inert = nativeNewListWasInert;
  }
  nativeNewList = button;
  if (button) {
    nativeNewListWasInert = button.inert && button.getAttribute('data-gmlm-native-new-list') !== 'active';
    button.inert = true;
    button.setAttribute('data-gmlm-native-new-list', nativeNewListWasInert ? 'inert' : 'active');
  }
}

function hideListOverlay() {
  closeNativeListMenu();
  setNativeNewList(undefined);
  unlockListRows();
  nativeRows.clear();
  overlayResize.disconnect();
  listOverlay?.remove();
  listOverlay = undefined;
  overlayPanel = undefined;
  updateListSearch(null, null);
  updateListSort(null, null);
  updateListGroup(null, null);
}

function createListOverlay(panel) {
  const overlay = document.createElement('section');
  overlay.className = 'gmlm-list-overlay';
  overlay.setAttribute('aria-label', 'Saved lists');
  const toolbar = document.createElement('div');
  toolbar.className = 'gmlm-list-toolbar';
  const searchRow = document.createElement('div');
  const toolsRow = document.createElement('div');
  toolsRow.className = 'gmlm-list-tools';
  toolsRow.addEventListener('toggle', ({ target }) => {
    if (target.parentElement !== toolsRow || !target.open) return;
    for (const tool of toolsRow.children) {
      if (tool !== target) tool.open = false;
    }
  }, true);
  const create = document.createElement('button');
  create.type = 'button';
  create.className = 'gmlm-new-list';
  create.textContent = '+  New list';
  create.addEventListener('click', () => nativeNewList?.click());
  searchRow.append(create);
  toolbar.append(searchRow, toolsRow);
  const results = document.createElement('div');
  results.className = 'gmlm-list-results';
  results.addEventListener('click', event => {
    const control = event.target.closest(listControl);
    if (!control) return;
    event.preventDefault();
    // Let only the native control handle the click, not a copied page handler.
    event.stopPropagation();
    const action = overlaySources.get(control);
    if (!action?.control.isConnected || !nativeRows.has(action.row)) return;
    if (action.menu) {
      if (preload) finishScroll(preload, true);
      const scroller = findScroller(action.control);
      const existing = new Set(Array.from(document.querySelectorAll('[role="menu"]')).filter(isVisible));
      const menu = { control: action.control, row: action.row, scroller, scrollTop: scroller?.scrollTop, existing };
      nativeMenu = menu;
      menu.timeout = setTimeout(() => {
        if (nativeMenu === menu && !menu.popup) closeNativeListMenu();
      }, 750);
      if (scroller) {
        const viewport = scroller.getBoundingClientRect();
        const control = action.control.getBoundingClientRect();
        if (control.top < viewport.top) scroller.scrollTop += control.top - viewport.top;
        else if (control.bottom > viewport.bottom) scroller.scrollTop += control.bottom - viewport.bottom;
      }
    }
    if (lockedRows.has(action.row)) action.row.inert = false;
    action.control.click();
    scheduleCount();
  }, true);
  overlay.append(toolbar, results);
  // Keep the fixed overlay in viewport coordinates, outside Maps' transformed panel.
  document.body.append(overlay);
  overlayPanel = panel;
  overlayResize.observe(panel);
  return overlay;
}

function closeNativeListMenu() {
  if (!nativeMenu) return;
  const { scroller, scrollTop, popup, lifted, timeout } = nativeMenu;
  nativeMenu = undefined;
  clearTimeout(timeout);
  if (lifted) {
    popup.hidePopover();
    popup.removeAttribute('popover');
    popup.style.removeProperty('--gmlm-menu-left');
    popup.style.removeProperty('--gmlm-menu-top');
  }
  popup?.removeAttribute('data-gmlm-native-popup');
  if (scroller?.isConnected) scroller.scrollTop = scrollTop;
  scheduleCount();
}

document.addEventListener('click', event => {
  if (event.isTrusted && nativeMenu) setTimeout(closeNativeListMenu, 0);
}, true);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeNativeListMenu();
}, true);
document.addEventListener('focusin', event => {
  if (nativeMenu && event.target !== nativeMenu.control &&
      !event.target.closest('[role="menu"], [role="menuitem"], [role="dialog"]')) {
    closeNativeListMenu();
  }
}, true);

function makeOverlayRow(source) {
  const clone = source.cloneNode(true);
  for (const node of [clone, ...clone.querySelectorAll('*')]) {
    const labels = node.getAttribute('aria-labelledby');
    if (labels && !node.hasAttribute('aria-label')) {
      const label = labels.trim().split(/\s+/)
        .map(id => document.getElementById(id)?.textContent.trim()).filter(Boolean).join(' ');
      if (label) node.setAttribute('aria-label', label);
    }
    for (const attribute of node.getAttributeNames()) {
      if (attribute === 'id' || attribute === 'autofocus' || attribute === 'inert' ||
          attribute === 'aria-labelledby' || attribute === 'aria-controls' || attribute === 'for' ||
          attribute.startsWith('on')) node.removeAttribute(attribute);
    }
  }
  return clone;
}

function listRowControls(row) {
  return row.matches(listControl) ? [row, ...row.querySelectorAll(listControl)] : Array.from(row.querySelectorAll(listControl));
}

function isListMenu(control) {
  const label = control.getAttribute('aria-label') || control.getAttribute('title') || '';
  return ['true', 'menu'].includes(control.getAttribute('aria-haspopup')) ||
    /\b(?:more(?: options| actions)?|menu)\b/i.test(label);
}

function snapshotOverlayRows(rows, fields, groupingKey) {
  const existing = new Map(cachedRows.map(entry => [entry.source, entry]));
  const styles = labelsEnabled ? labelStyles : null;
  const titleSeparators = fields.includes('prefix') ? titleGroupSeparators : null;
  const labelSeparators = fields.some(field => field !== 'prefix') ? labelStyles.separators : null;
  return Array.from(rows, ([source, { title, titleRange }]) => {
    const signature = source.innerHTML;
    const previous = existing.get(source);
    const reuse = previous?.signature === signature && previous.title === title &&
      previous.styles === styles && previous.groupingKey === groupingKey &&
      previous.titleSeparators === titleSeparators && previous.labelSeparators === labelSeparators;
    const variants = reuse ? previous.variants : [];
    if (!reuse) {
      const text = titleRange.toString();
      for (const { path, titleGroup, labelGroup: group } of groupRowPaths(text, fields, titleSeparators, labelSeparators)) {
        const clone = makeOverlayRow(source);
        const removals = [...(titleGroup?.removals ?? []), ...(styles ? [] : group?.removals ?? [])];
        const labelGroup = (styles || removals.length) &&
          renderListTitle(source, clone, titleRange, styles, removals, group?.values);
        variants.push({ clone, labelGroup, title, source, path });
      }
    }
    const controls = listRowControls(source);
    for (const variant of variants) {
      for (const [index, control] of listRowControls(variant.clone).entries()) {
        if (!controls[index]) continue;
        const menu = isListMenu(controls[index]);
        if (menu) variant.menuControl = control;
        overlaySources.set(control, { control: controls[index], row: source, menu });
      }
    }
    return { source, title, signature, styles, groupingKey, titleSeparators, labelSeparators, variants, group: source.parentElement };
  });
}

function listOverlayBounds(lists) {
  const header = lists.newList.getBoundingClientRect();
  const panel = lists.panel.getBoundingClientRect();
  const tabs = Array.from(document.querySelectorAll('[role="tablist"]')).find(bar =>
    Array.from(bar.querySelectorAll('[role="tab"]')).some(tab =>
      tab.getAttribute('aria-selected') === 'true' &&
      (tab.getAttribute('aria-controls') === lists.panel.id && lists.panel.id ||
        /^lists$/i.test(tab.textContent.trim()))) &&
    isVisible(bar) && bar.getBoundingClientRect().bottom <= header.top);
  const tabBounds = tabs?.getBoundingClientRect();
  const scroller = lists.scroller?.getBoundingClientRect();
  const dedicatedPanel = lists.panel.matches('[role="tabpanel"]');
  const horizontal = dedicatedPanel ? panel : tabBounds ?? scroller ?? panel;
  const left = Math.max(0, horizontal.left);
  const right = Math.min(innerWidth, horizontal.right);
  const top = Math.max(0, tabBounds?.bottom ?? (dedicatedPanel ? Math.min(panel.top, header.top) : header.top));
  const bottom = Math.min(innerHeight, panel.bottom);
  if (right <= left || bottom <= top) return null;
  return { left, top, width: right - left, height: bottom - top };
}

function hasListOverlayTools() {
  return searchEnabled || sortEnabled || labelsEnabled || groupEnabled;
}

function replaceListChildren(container, children) {
  if (children.length !== container.childElementCount ||
      children.some((child, index) => container.children[index] !== child)) {
    container.replaceChildren(...children);
  }
}

function updateListOverlay(lists) {
  if (!lists || !hasListOverlayTools()) {
    hideListOverlay();
    if (!hasListOverlayTools()) {
      cachedRows = [];
    }
    return false;
  }
  const rows = readListRows(lists);
  if (listOverlay && overlayPanel !== lists.panel) hideListOverlay();
  const emptied = nativeRows.size && !rows.size;
  nativeRows = rows;
  const bounds = listOverlayBounds(lists);
  if (!bounds) {
    if (listOverlay) hideListOverlay();
    return false;
  }
  if (!listOverlay) {
    listOverlay = createListOverlay(lists.panel);
  }
  const dialogOpen = Array.from(document.querySelectorAll('dialog[open], [role="dialog"], [role="alertdialog"], [aria-modal="true"]'))
    .some(dialog => !dialog.closest('.gmlm-list-overlay, [aria-hidden="true"]') && isVisible(dialog));
  // During a dialog, paint Lists in the native panel's layer so the Maps backdrop dims it.
  const overlayParent = dialogOpen ? lists.panel : document.body;
  if (listOverlay.parentElement !== overlayParent) {
    const results = listOverlay.lastElementChild;
    const scrollTop = results.scrollTop;
    overlayParent.append(listOverlay);
    results.scrollTop = scrollTop;
  }
  listOverlay.toggleAttribute('data-gmlm-dialog-open', dialogOpen);
  listOverlay.inert = dialogOpen;
  if ((emptied || !listOverlay.style.height) && !nativeMenu) {
    returnDeadline = cachedRows.length ? Date.now() + 1000 : 0;
    if (returnDeadline > Date.now()) setTimeout(scheduleCount, returnDeadline - Date.now());
  }
  const [toolbar, results] = listOverlay.children;
  const [searchRow, toolsRow] = toolbar.children;
  updateListSearch(lists, searchRow);
  updateListSort(lists, toolsRow);
  updateListGroup(lists, toolsRow);
  const groupRules = groupBox ? readListRules(groupBox.querySelector('ol')) : [];
  const fields = groupRules.map(([field]) => field);
  const groupingKey = fields.join(',');
  if (rows.size >= cachedRows.length || Date.now() >= returnDeadline || cachedRows[0]?.groupingKey !== groupingKey) {
    cachedRows = snapshotOverlayRows(rows, fields, groupingKey);
  }
  setNativeNewList(lists.newList);
  if (nativeMenu?.popup && !isVisible(nativeMenu.popup)) closeNativeListMenu();
  if (nativeMenu && !nativeMenu.popup) {
    const popup = document.getElementById(nativeMenu.control.getAttribute('aria-controls')) ??
      Array.from(document.querySelectorAll('[role="menu"]')).find(menu => !nativeMenu.existing.has(menu) && isVisible(menu));
    if (popup && isVisible(popup)) {
      nativeMenu.popup = popup;
      popup.setAttribute('data-gmlm-native-popup', '');
      const { left, top, width, height } = popup.getBoundingClientRect();
      const hit = document.elementFromPoint(left + width / 2, top + height / 2);
      if (listOverlay.contains(hit) && popup.showPopover && !popup.hasAttribute('popover')) {
        popup.style.setProperty('--gmlm-menu-left', `${left}px`);
        popup.style.setProperty('--gmlm-menu-top', `${top}px`);
        popup.setAttribute('popover', 'manual');
        popup.setAttribute('data-gmlm-native-popup', 'lifted');
        nativeMenu.lifted = true;
        popup.showPopover();
      }
    }
  }
  const panelStyle = getComputedStyle(lists.panel);
  for (const name of ['fontFamily', 'fontSize', 'color', 'colorScheme']) {
    if (listOverlay.style[name] !== panelStyle[name]) listOverlay.style[name] = panelStyle[name];
  }
  const containingBlock = listOverlay.offsetParent;
  if (containingBlock) {
    const origin = containingBlock.getBoundingClientRect();
    bounds.left -= origin.left + containingBlock.clientLeft - containingBlock.scrollLeft;
    bounds.top -= origin.top + containingBlock.clientTop - containingBlock.scrollTop;
  }
  for (const [name, value] of Object.entries(bounds)) {
    const dimension = `${value}px`;
    if (listOverlay.style[name] !== dimension) listOverlay.style[name] = dimension;
  }
  for (const row of lockedRows) {
    if (!rows.has(row)) {
      row.inert = false;
      lockedRows.delete(row);
    }
  }
  for (const row of rows.keys()) {
    if (row === nativeMenu?.row) continue;
    if (!row.inert) {
      row.inert = true;
      lockedRows.add(row);
    }
  }

  const query = searchBox?.firstElementChild.value.trim() ?? '';
  const matchesTitle = compileListSearch(query);
  const matches = cachedRows.filter(row => matchesTitle(row.title));
  const sortRules = sortBox ? readListRules(sortBox.querySelector('ol')) : [];
  const variants = [];
  for (const { source, variants: copies } of matches) {
    for (const variant of copies) {
      variant.clone.inert = !rows.has(source);
      variants.push(variant);
    }
  }
  const children = groupRules.length ?
    renderListGroups(groupListRows(variants, groupRules, sortRules, labelStyles.separators)) :
    sortOverlayRows(matches, sortRules, labelStyles.separators).map(row => row.variants[0].clone);
  replaceListChildren(results, children);
  if (searchBox) {
    const status = searchBox.lastElementChild;
    const message = query && !matches.length ? 'No matches in loaded lists.' : '';
    if (status.textContent !== message) status.textContent = message;
  }
  reserveLabelMenuSpace(variants);
  return !dialogOpen;
}

window.addEventListener('resize', () => scheduleCount());
document.addEventListener('scroll', event => {
  if (!event.target.closest?.('.gmlm-list-overlay') && listOverlay) scheduleCount();
}, true);
