// The shortcut grants activeTab for the current tab, then the summarize content
// script is injected there (D18). Context menu and toolbar land in M2.
export default defineBackground(() => {
  browser.commands.onCommand.addListener((command, tab) => {
    if (command !== 'summarize-selection' || tab?.id === undefined) return;
    // Fails on pages extensions cannot script (chrome://, the Web Store).
    browser.scripting
      .executeScript({
        target: { tabId: tab.id },
        files: ['/content-scripts/summarize.js'],
      })
      .catch((error: unknown) =>
        console.warn('TLDR Anywhere cannot run on this page.', error),
      );
  });
});
