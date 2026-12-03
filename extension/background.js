importScripts('list-view-defaults.js', 'extension-icons.js');

const extensionIconThemePage = 'extension-icon-theme.html';
let pendingExtensionIconUpdate = Promise.resolve();

function updateExtensionIcon() {
  pendingExtensionIconUpdate = pendingExtensionIconUpdate.then(async () => {
    const url = chrome.runtime.getURL(extensionIconThemePage);
    const contexts = await clients.matchAll({ includeUncontrolled: true });
    if (!contexts.some(context => context.url === url)) {
      await chrome.offscreen.createDocument({
        url: extensionIconThemePage,
        reasons: ['MATCH_MEDIA'],
        justification: 'Keep the toolbar icon in sync with the system appearance.'
      });
    }

    const dark = await chrome.runtime.sendMessage({ type: 'read-extension-icon-theme' });
    const theme = dark === true ? 'dark' : 'light';
    const { design, palette } = readExtensionIcon(await chrome.storage.local.get([
      extensionIconDesignKey, extensionIconPaletteKey
    ]));
    await chrome.action.setIcon({ path: {
      16: extensionIconPath(design, palette, theme, 16),
      32: extensionIconPath(design, palette, theme, 32)
    } });
  }).catch(error => console.warn('Could not update the extension icon.', error));
}

chrome.runtime.onInstalled.addListener(updateExtensionIcon);
chrome.runtime.onStartup.addListener(updateExtensionIcon);
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && (extensionIconDesignKey in changes || extensionIconPaletteKey in changes)) {
    updateExtensionIcon();
  }
});
chrome.runtime.onMessage.addListener((message, sender) => {
  if (message?.type === 'extension-icon-theme-changed' &&
      sender.url === chrome.runtime.getURL(extensionIconThemePage)) {
    updateExtensionIcon();
  }
});

chrome.runtime.onInstalled.addListener(async () => {
  try {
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

const listViewFields = {
  ...listViewDefaultFields,
  groupOpenStates: value => value !== null && typeof value === 'object' && !Array.isArray(value) &&
    Object.entries(value).every(([mode, entries]) => (mode === 'nested' || Object.hasOwn(groupFields, mode)) &&
      Array.isArray(entries) && entries.every(entry => Array.isArray(entry) && entry.length === 2 &&
        typeof entry[0] === 'string' && typeof entry[1] === 'boolean'))
};

function listViewKeys(tabId) {
  return Object.keys(listViewFields).map(field => [field, `saved-view:${tabId}:${field}`]);
}

function listViewSnapshotKey(tabId) {
  return `saved-view:${tabId}:defaults`;
}

chrome.tabs.onRemoved.addListener(async tabId => {
  try {
    await chrome.storage.session.remove([listViewSnapshotKey(tabId), ...listViewKeys(tabId).map(([, key]) => key)]);
  } catch {
    console.debug('Could not clear the closed tab’s Saved view.');
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!['get-list-view', 'set-list-view'].includes(message?.type) ||
      sender.tab?.id === undefined || sender.frameId !== 0 ||
      !/^https:\/\/www\.google\.com\/maps(?:[/?#]|$)/.test(sender.url ?? '')) return;

  const tabId = sender.tab.id;
  const keys = listViewKeys(tabId);
  (async () => {
    try {
      if (message.type === 'get-list-view') {
        const snapshotKey = listViewSnapshotKey(tabId);
        const values = await chrome.storage.session.get([snapshotKey, ...keys.map(([, key]) => key)]);
        let defaults = values[snapshotKey];
        if (!defaults) {
          defaults = readListViewDefaults(await chrome.storage.local.get(listViewDefaultKeys));
          await chrome.storage.session.set({ [snapshotKey]: defaults });
        }
        sendResponse(Object.fromEntries(keys.map(([field, key]) => [field, values[key] ?? defaults[field] ?? null])));
      } else {
        const entry = keys.find(([field]) => field === message.field);
        if (!entry || !listViewFields[entry[0]](message.value)) return sendResponse(false);
        await chrome.storage.session.set({ [entry[1]]: message.value });
        sendResponse(true);
      }
    } catch {
      sendResponse(null);
    }
  })();
  return true;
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
