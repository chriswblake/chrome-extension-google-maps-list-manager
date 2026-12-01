const placeCount = /^(?:Private|Public|Shared)\s*[·•]\s*\d[\d,]*\s+places?$/i;
const listPanel = '[role="tabpanel"], [role="main"], main';

function isVisible(element) {
  return element.getClientRects().length > 0 && getComputedStyle(element).visibility === 'visible';
}

function readLists() {
  if (!/^\/maps(?:\/|$)/.test(location.pathname)) return null;

  const newList = Array.from(document.querySelectorAll('button, [role="button"]')).find(button =>
    /^(?:\+\s*)?new list$/i.test((button.getAttribute('aria-label') || button.textContent).trim()) &&
    !button.closest('.gmlm-list-overlay') && isVisible(button)
  );
  if (!newList) return null;

  const panel = newList.closest(listPanel) ?? document.body;
  const counts = new Set();
  // Maps gives each rendered list a place-count line, sometimes split across nested spans.
  for (const element of panel.querySelectorAll('div, span, p')) {
    if (placeCount.test(element.textContent.trim()) &&
        !element.closest('.gmlm-list-overlay') && isVisible(element)) counts.add(element);
  }
  for (const element of counts) {
    for (let parent = element.parentElement; parent && parent !== panel; parent = parent.parentElement) {
      if (counts.delete(parent)) break;
    }
  }
  return { counts, newList, panel, scroller: findScroller(Array.from(counts).pop()) };
}

function findScroller(entry) {
  for (let element = entry?.parentElement; element && element !== document.body; element = element.parentElement) {
    if (/^(auto|scroll|overlay)$/.test(getComputedStyle(element).overflowY)) {
      return element;
    }
  }
  return null;
}

let preload;
// Closing Saved can discard the scroller without discarding the loaded lists.
let lastProbe;

function finishScroll(run, restore) {
  if (run.restoreFrame === undefined) return;
  cancelAnimationFrame(run.restoreFrame);
  run.restoreFrame = undefined;
  if (restore && run.scroller.isConnected) {
    run.scroller.scrollTo({ top: run.originalTop, behavior: 'instant' });
  }
}

function loadMoreLists(scroller, count) {
  if (preload?.scroller !== scroller) {
    if (preload) {
      finishScroll(preload, true);
      preload.interaction.abort();
    }
    preload = undefined;
  }
  if (!scroller || scroller.scrollHeight <= scroller.clientHeight || preload?.cancelled) return;

  const view = location.pathname + location.search;
  if (lastProbe?.view === view && lastProbe.count === count) return;
  if (!preload) {
    const run = { scroller, interaction: new AbortController() };
    const cancel = event => {
      if (!event.isTrusted || nativeMenu) return;
      run.cancelled = true;
      finishScroll(run, false);
      run.interaction.abort();
      scheduleCount();
    };
    for (const type of ['wheel', 'touchstart', 'pointerdown']) {
      scroller.addEventListener(type, cancel, { capture: true, passive: true, signal: run.interaction.signal });
    }
    preload = run;
  }

  const run = preload;
  if (run.restoreFrame === undefined) run.originalTop = scroller.scrollTop;
  else cancelAnimationFrame(run.restoreFrame);

  // Intersection observers can see this frame; scroll events run before the next animation frame callback.
  scroller.scrollTo({ top: scroller.scrollHeight, behavior: 'instant' });
  lastProbe = { view, count };
  run.restoreFrame = requestAnimationFrame(() => finishScroll(run, true));
}

let framePending = false;
let lastCount;

function scheduleCount() {
  if (framePending) return;
  framePending = true;
  requestAnimationFrame(async () => {
    framePending = false;
    const lists = readLists();
    if (lists && !listViewReady) void loadListViewState();
    const count = lists?.counts.size ?? null;
    const covered = listViewReady && updateListOverlay(lists);
    if (!lists || (!nativeMenu && (covered || (listViewReady && !hasListOverlayTools())))) {
      loadMoreLists(lists?.scroller ?? null, count);
    }
    if (count === lastCount) return;
    lastCount = count;
    try {
      const updated = await chrome.runtime.sendMessage({ type: 'list-count', count });
      if (!updated && lastCount === count) lastCount = undefined;
    } catch (error) {
      if (lastCount === count) lastCount = undefined;
      console.debug('Could not send the list count. Refresh Maps after reloading the extension.', error);
    }
  });
}

const observer = new MutationObserver(records => {
  if (records.some(({ target }) => !(target.parentElement?.closest('.gmlm-list-overlay') ||
      target.closest?.('.gmlm-list-overlay')))) scheduleCount();
});
observer.observe(document.body, {
  childList: true,
  subtree: true,
  characterData: true,
  attributes: true,
  attributeFilter: ['aria-hidden', 'aria-label', 'aria-modal', 'class', 'hidden', 'open', 'role', 'style']
});
scheduleCount();
void watchListSearchSetting();
void watchListSortSetting();
void watchListGroupSetting();
void watchListLabelSettings();
