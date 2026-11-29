const placeCount = /^(?:Private|Public|Shared)\s*[·•]\s*\d[\d,]*\s+places?$/i;
const listPanel = '[role="tabpanel"], [role="main"], main';
const loadQuietMs = 3000;

function isVisible(element) {
  return element.getClientRects().length > 0 && getComputedStyle(element).visibility === 'visible';
}

function readLists() {
  if (!/^\/maps(?:\/|$)/.test(location.pathname)) return null;

  const newList = Array.from(document.querySelectorAll('button, [role="button"]')).find(button =>
    /^(?:\+\s*)?new list$/i.test((button.getAttribute('aria-label') || button.textContent).trim()) &&
    isVisible(button)
  );
  if (!newList) return null;

  const panel = newList.closest(listPanel) ?? document.body;
  const counts = new Set();
  // Maps gives each rendered list a place-count line, sometimes split across nested spans.
  for (const element of panel.querySelectorAll('div, span, p')) {
    if (placeCount.test(element.textContent.trim()) && isVisible(element)) counts.add(element);
  }
  for (const element of counts) {
    for (let parent = element.parentElement; parent && parent !== panel; parent = parent.parentElement) {
      if (counts.delete(parent)) break;
    }
  }
  return { count: counts.size, scroller: findScroller(Array.from(counts).pop()) };
}

function findScroller(entry) {
  for (let element = entry?.parentElement; element && element !== document.body; element = element.parentElement) {
    if (element.scrollHeight > element.clientHeight &&
        /^(auto|scroll|overlay)$/.test(getComputedStyle(element).overflowY)) {
      return element;
    }
  }
  return null;
}

let preload;

function finishPreload(run, restore) {
  if (run.timer === undefined) return;
  clearTimeout(run.timer);
  run.timer = undefined;
  run.interaction.abort();
  if (restore && run.scroller.isConnected) {
    run.scroller.scrollTo({ top: run.originalTop, behavior: 'instant' });
  }
}

function loadMoreLists(scroller, count) {
  if (preload?.scroller !== scroller) {
    if (preload) finishPreload(preload, true);
    preload = undefined;
  }
  if (!scroller || preload?.cancelled) return;

  const height = scroller.scrollHeight;
  if (preload?.height === height && preload.count === count) return;
  if (!preload || preload.timer === undefined) {
    const run = { scroller, originalTop: scroller.scrollTop, interaction: new AbortController() };
    const cancel = event => {
      if (!event.isTrusted) return;
      run.cancelled = true;
      finishPreload(run, false);
    };
    for (const type of ['wheel', 'touchstart', 'pointerdown']) {
      scroller.addEventListener(type, cancel, { capture: true, passive: true, signal: run.interaction.signal });
    }
    preload = run;
  }

  const run = preload;
  run.height = height;
  run.count = count;
  clearTimeout(run.timer);
  run.timer = setTimeout(() => finishPreload(run, true), loadQuietMs);
  // Each added batch can move Maps' lazy-load trigger farther down the pane.
  scroller.scrollTo({ top: height, behavior: 'instant' });
}

let framePending = false;
let lastCount;

function scheduleCount() {
  if (framePending) return;
  framePending = true;
  requestAnimationFrame(async () => {
    framePending = false;
    const lists = readLists();
    const count = lists?.count ?? null;
    loadMoreLists(lists?.scroller ?? null, count);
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

const observer = new MutationObserver(scheduleCount);
observer.observe(document.body, {
  childList: true,
  subtree: true,
  characterData: true,
  attributes: true,
  attributeFilter: ['aria-label', 'class', 'hidden', 'style']
});
scheduleCount();
