import { expect, paragraph, test } from './fixtures';

const html = `<button id="before">Page button</button><p id="text">${paragraph}</p>`;

test('switching mode summarizes again and is remembered', async ({
  extension,
}) => {
  await extension.open(html);
  await extension.select('#text');
  await extension.trigger('shortcut');
  const { popup } = extension;
  await expect(popup).toContainText('(tldr medium)');
  await popup.getByRole('button', { name: 'Key points' }).click();
  await expect(popup).toContainText('(key-points medium)');
  await popup.getByRole('button', { name: 'Close summary' }).click();
  await expect(popup).toHaveCount(0);
  await extension.trigger('shortcut');
  await expect(popup).toContainText('(key-points medium)');
});

test('copies the summary', async ({ context, extension }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await extension.open(html);
  await extension.select('#text');
  await extension.trigger('shortcut');
  await extension.popup.getByRole('button', { name: 'Copy' }).click();
  await expect(
    extension.popup.getByRole('button', { name: 'Copied' }),
  ).toBeVisible();
  expect(
    await extension.page.evaluate(() => navigator.clipboard.readText()),
  ).toContain('The council approved');
});

test('Escape closes it and returns focus to the page', async ({
  extension,
}) => {
  await extension.open(html);
  await extension.page.locator('#before').focus();
  await extension.select('#text');
  await extension.trigger('shortcut');
  await expect(extension.popup).toBeFocused();
  await extension.page.keyboard.press('Escape');
  await expect(extension.popup).toHaveCount(0);
  await expect(extension.page.locator('#before')).toBeFocused();
});

test('offers the model download when setup is needed', async ({
  extension,
}) => {
  await extension.open(html, { availability: 'downloadable' });
  await extension.select('#text');
  await extension.trigger('shortcut');
  await extension.popup.getByRole('button', { name: 'Download model' }).click();
  await expect(extension.popup).toContainText('Summary ready.');
});

test('says when the device is not supported', async ({ extension }) => {
  await extension.open(html, { availability: 'unavailable' });
  await extension.select('#text');
  await extension.trigger('shortcut');
  await expect(extension.popup).toContainText('Not available on this device.');
});

test('stays inside the window when dragged past the edge', async ({
  extension,
}) => {
  await extension.open(html);
  await extension.select('#text');
  await extension.trigger('shortcut');
  await expect(extension.popup).toContainText('Summary ready.');
  const { mouse } = extension.page;
  await extension.popup.getByRole('heading').hover();
  await mouse.down();
  await mouse.move(3000, 3000, { steps: 5 });
  await mouse.up();
  const box = (await extension.popup.boundingBox())!;
  const window = extension.page.viewportSize()!;
  expect(box.x + box.width).toBeLessThanOrEqual(window.width);
  expect(box.y + box.height).toBeLessThanOrEqual(window.height);
  expect(box.x).toBeGreaterThan(300);
});
