const placeCount = /^(?:(?:Private|Public|Shared)\s*[·•]\s*)?\d[\d,]*\s+places?$/i;
const listPanel = '[role="tabpanel"], [role="main"], main';

function isVisible(element) {
  return element.getClientRects().length > 0 && getComputedStyle(element).visibility === 'visible';
}

function countLists() {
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
  return counts.size;
}

let framePending = false;
let lastCount;

function scheduleCount() {
  if (framePending) return;
  framePending = true;
  requestAnimationFrame(async () => {
    framePending = false;
    const count = countLists();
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
