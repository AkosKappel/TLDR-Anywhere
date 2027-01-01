import type { browser } from 'wxt/browser';
import { expect, paragraph, test, type Extension } from './fixtures';

// The extension API inside the service worker.
declare const chrome: typeof browser;

const html = `<p id="text">${paragraph}</p>`;

async function openOptions({ page, worker }: Extension) {
  await page.goto(new URL('/options.html', worker.url()).href);
}

test('mode and theme are used by the next summary', async ({ extension }) => {
  const { page, popup } = extension;
  await openOptions(extension);
  await expect(page.locator('kbd')).toHaveText('Alt+S');
  await page.getByLabel('Summary mode').selectOption('detailed');
  await page.getByLabel('Dark').check();
  await expect(page.getByRole('status')).toHaveText('Saved.');
  await extension.open(html);
  await extension.select('#text');
  await extension.trigger('shortcut');
  await expect(popup).toContainText('(tldr long)');
  await expect(popup).toHaveCSS('background-color', 'rgb(24, 24, 27)');
});

test('saved summaries are opt-in, reused and deletable', async ({
  extension,
}) => {
  const { page, popup } = extension;
  await openOptions(extension);
  await page.getByLabel('Remember summaries on this device').check();
  await expect(page.getByRole('status')).toHaveText('Saved.');
  for (const status of ['Summary ready.', 'Saved summary.']) {
    await extension.open(html);
    await extension.select('#text');
    await extension.trigger('shortcut');
    await expect(popup).toContainText(status);
  }
  expect(await extension.calls()).toEqual([]);
  await openOptions(extension);
  await page
    .getByRole('button', { name: 'Delete saved summaries (1)' })
    .click();
  await expect(
    page.getByRole('button', { name: 'Delete saved summaries (0)' }),
  ).toBeDisabled();
});

test('an open options page shows a mode chosen in a popup', async ({
  extension,
}) => {
  const { page, worker } = extension;
  await openOptions(extension);
  const mode = page.getByLabel('Summary mode');
  await expect(mode).toHaveValue('short');
  await worker.evaluate(() =>
    chrome.storage.local.set({ preferences: { mode: 'detailed' } }),
  );
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(mode).toHaveValue('detailed');
});

test('a summary is not saved when saving is turned off meanwhile', async ({
  extension,
}) => {
  const { popup, worker } = extension;
  await worker.evaluate(() =>
    chrome.storage.local.set({ preferences: { cache: true } }),
  );
  await extension.open(html, { delay: 1000 });
  await extension.select('#text');
  await extension.trigger('shortcut');
  await expect.poll(() => extension.calls()).toHaveLength(1);
  await worker.evaluate(() =>
    chrome.storage.local.set({ preferences: { cache: false } }),
  );
  await expect(popup).toContainText('Summary ready.');
  expect(
    await worker.evaluate(() => chrome.storage.local.get('summaries')),
  ).toEqual({});
});

test('a private window saves neither the summary nor the chosen mode', async ({
  extension,
}) => {
  const { popup, worker } = extension;
  const preferences = { cache: true, mode: 'short', theme: 'system' };
  await worker.evaluate(
    (saved) => chrome.storage.local.set({ preferences: saved }),
    preferences,
  );
  await extension.open(html);
  await extension.makePrivate();
  await extension.select('#text');
  await extension.trigger('shortcut');
  await expect(popup).toContainText('Summary ready.');
  await popup.getByRole('button', { name: 'Key points' }).click();
  await expect(popup).toContainText('(key-points medium)');
  expect(await worker.evaluate(() => chrome.storage.local.get())).toEqual({
    preferences,
  });
});
