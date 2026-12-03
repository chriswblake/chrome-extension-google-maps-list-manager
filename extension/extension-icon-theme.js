const darkIconTheme = matchMedia('(prefers-color-scheme: dark)');

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'read-extension-icon-theme' && sender.id === chrome.runtime.id && !sender.tab) {
    sendResponse(darkIconTheme.matches);
  }
});

darkIconTheme.addEventListener('change', async () => {
  try {
    await chrome.runtime.sendMessage({ type: 'extension-icon-theme-changed' });
  } catch (error) {
    console.warn('Could not report the extension icon theme change.', error);
  }
});
