const darkIconTheme = matchMedia('(prefers-color-scheme: dark)');
let lastReportedDark = darkIconTheme.matches;

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== 'render-extension-icon' || sender.id !== chrome.runtime.id ||
      sender.url !== chrome.runtime.getURL('background.js')) return;
  const { design, palette } = readExtensionIcon(message.settings ?? {});
  const theme = darkIconTheme.matches ? 'dark' : 'light';
  void (async () => {
    try {
      sendResponse(await renderExtensionIcon(design, palette, theme));
    } catch (error) {
      console.warn('Could not render the extension icon.', error);
      sendResponse(null);
    }
  })();
  return true;
});

async function renderExtensionIcon(design, palette, theme) {
  const image = await loadExtensionIconImage(design, palette, theme);
  return [16, 32].map(size => Array.from(drawExtensionIcon(image, size).getImageData(0, 0, size, size).data));
}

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
