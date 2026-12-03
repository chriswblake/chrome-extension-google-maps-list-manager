const darkIconTheme = matchMedia('(prefers-color-scheme: dark)');
let lastReportedDark = darkIconTheme.matches;

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'read-extension-icon-theme' && sender.id === chrome.runtime.id && !sender.tab) {
    sendResponse(darkIconTheme.matches);
  }
});

async function reportIconThemeChange() {
  const dark = darkIconTheme.matches;
  if (dark === lastReportedDark) return;
  lastReportedDark = dark;
  try {
    await chrome.runtime.sendMessage({ type: 'extension-icon-theme-changed' });
  } catch (error) {
    lastReportedDark = !dark;
    console.warn('Could not report the extension icon theme change.', error);
  }
}

darkIconTheme.addEventListener('change', reportIconThemeChange);
// Chromium can defer media-query change events in a hidden document.
setInterval(reportIconThemeChange, 10_000);
