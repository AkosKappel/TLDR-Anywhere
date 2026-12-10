import { sitePattern } from '@/lib/site-access';

const siteMenuId = 'floating-button-on-site';
const selectionScriptId = 'selection-button';
const selectionScriptFile = '/content-scripts/selection.js';

// The floating button runs only on sites the user allowed through the toolbar
// icon's menu (D18). One registered script covers every allowed site.
async function syncSelectionScript() {
  const { origins = [] } = await browser.permissions.getAll();
  await browser.scripting.unregisterContentScripts();
  if (origins.length === 0) return;
  await browser.scripting.registerContentScripts([
    {
      id: selectionScriptId,
      matches: origins,
      js: [selectionScriptFile],
      runAt: 'document_idle',
    },
  ]);
}

// Ticks the menu checkbox when the active tab's site is allowed. Without host
// access the tab's URL is hidden, which also means the site is not allowed.
// Known limit: follows the last focused window only.
async function updateSiteMenu() {
  const [tab] = await browser.tabs.query({
    active: true,
    lastFocusedWindow: true,
  });
  const pattern = sitePattern(tab?.url);
  const checked =
    pattern !== null &&
    (await browser.permissions.contains({ origins: [pattern] }));
  await browser.contextMenus.update(siteMenuId, { checked });
}

function refresh() {
  Promise.all([syncSelectionScript(), updateSiteMenu()]).catch(
    (error: unknown) => console.warn('TLDR Anywhere: sync failed.', error),
  );
}

export default defineBackground(() => {
  browser.runtime.onInstalled.addListener(() => {
    browser.contextMenus.create({
      id: siteMenuId,
      type: 'checkbox',
      title: 'Show TL;DR button on this site',
      contexts: ['action'],
    });
    refresh();
  });

  browser.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId !== siteMenuId) return;
    // The menu click grants activeTab, so the tab's URL is readable here.
    const pattern = sitePattern(tab?.url);
    if (pattern === null || tab?.id === undefined) {
      void updateSiteMenu();
      return;
    }
    if (info.checked) {
      // request() must run inside the click's user gesture: no await before it.
      void browser.permissions
        .request({ origins: [pattern] })
        .then(async (granted) => {
          if (!granted) return;
          // Registered scripts start on the next load; show the button now.
          await browser.scripting.executeScript({
            target: { tabId: tab.id! },
            files: [selectionScriptFile],
          });
        })
        .catch((error: unknown) =>
          console.warn('TLDR Anywhere cannot run on this page.', error),
        )
        .finally(() => void updateSiteMenu());
    } else {
      // Takes effect on the next page load; the open page keeps its button.
      void browser.permissions
        .remove({ origins: [pattern] })
        .finally(() => void updateSiteMenu());
    }
  });

  // Also covers changes made on the chrome://extensions site access page.
  browser.permissions.onAdded.addListener(refresh);
  browser.permissions.onRemoved.addListener(refresh);
  browser.tabs.onActivated.addListener(() => void updateSiteMenu());
  browser.tabs.onUpdated.addListener((_tabId, change, tab) => {
    if (tab.active && change.status) void updateSiteMenu();
  });
  browser.windows.onFocusChanged.addListener(() => void updateSiteMenu());

  // The shortcut grants activeTab for the current tab, then the summarize
  // content script is injected there (D18).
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
