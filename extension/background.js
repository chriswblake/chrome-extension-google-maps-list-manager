chrome.runtime.onInstalled.addListener(async () => {
  try {
    await chrome.action.disable();
    const rules = chrome.declarativeContent.onPageChanged;
    await new Promise((resolve, reject) => {
      rules.removeRules(undefined, () => {
        const error = chrome.runtime.lastError;
        if (error) reject(new Error(error.message));
        else resolve();
      });
    });
    await new Promise((resolve, reject) => {
      rules.addRules([{
        id: 'google-maps',
        conditions: [
          new chrome.declarativeContent.PageStateMatcher({
            pageUrl: { schemes: ['https'], hostEquals: 'www.google.com', pathEquals: '/maps' }
          }),
          new chrome.declarativeContent.PageStateMatcher({
            pageUrl: { schemes: ['https'], hostEquals: 'www.google.com', pathPrefix: '/maps/' }
          })
        ],
        actions: [new chrome.declarativeContent.ShowAction()]
      }], () => {
        const error = chrome.runtime.lastError;
        if (error) reject(new Error(error.message));
        else resolve();
      });
    });
  } catch (error) {
    console.warn('Could not configure the Maps toolbar action.', error);
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const tabId = sender.tab?.id;
  const count = message?.count;
  if (message?.type !== 'list-count' || tabId === undefined || sender.frameId !== 0 ||
      (count !== null && (!Number.isSafeInteger(count) || count < 0))) {
    return;
  }

  (async () => {
    try {
      await chrome.action.setBadgeText({ tabId, text: count === null ? '' : String(count) });
      sendResponse(true);
    } catch (error) {
      console.warn('Could not update the list count badge.', error);
      sendResponse(false);
    }
  })();
  return true;
});
