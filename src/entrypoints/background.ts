import { sitePattern } from '@/lib/site-access';

const siteMenuId = 'floating-button-on-site';
const summarizeMenuId = 'summarize-selection';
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

// The shortcut, menu click or toolbar click grants activeTab for the tab, then
// a content script is injected there (D18). Fails on pages extensions cannot
// script (chrome://, the Web Store).
function injectInTab(
  tabId: number,
  script: 'summarize' | 'article' = 'summarize',
) {
  browser.scripting
    .executeScript({
      target: { tabId },
      files: [`/content-scripts/${script}.js`],
    })
    .catch((error: unknown) =>
      console.warn('TLDR Anywhere cannot run on this page.', error),
    );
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
    browser.contextMenus.create({
      id: summarizeMenuId,
      title: 'Summarize with TLDR Anywhere',
      contexts: ['selection'],
    });
    refresh();
  });

  browser.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === summarizeMenuId) {
      // The page keeps its selection, so the script reads it as Alt+S does.
      if (tab?.id !== undefined) injectInTab(tab.id);
      return;
    }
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

  browser.commands.onCommand.addListener((command, tab) => {
    if (command === 'summarize-selection' && tab?.id !== undefined)
      injectInTab(tab.id);
  });

  // The toolbar icon summarizes the page's main article (F06).
  browser.action.onClicked.addListener((tab) => {
    if (tab.id !== undefined) injectInTab(tab.id, 'article');
  });
});
