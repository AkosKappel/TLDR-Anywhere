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

test('two quick triggers leave one popup', async ({ extension }) => {
  await extension.open(html);
  await extension.select('#text');
  await Promise.all([
    extension.trigger('shortcut'),
    extension.trigger('toolbar'),
    extension.trigger('shortcut'),
  ]);
  await expect(extension.popup).toContainText('Summary ready.');
  await expect(extension.popup).toHaveCount(1);
});

test('keeps focus when a pressed button disappears', async ({ extension }) => {
  await extension.open(html, { delay: 300 });
  await extension.select('#text');
  await extension.trigger('shortcut');
  await extension.popup.getByRole('button', { name: 'Regenerate' }).focus();
  await extension.page.keyboard.press('Enter');
  await expect(extension.popup).toContainText('Summarizing…');
  await expect(extension.popup).toBeFocused();
});

test('does not pass keys on to the page', async ({ extension }) => {
  await extension.open(html);
  await extension.page.evaluate(() => {
    document.addEventListener('keydown', (event) => {
      document.title += event.key;
    });
  });
  await extension.select('#text');
  await extension.trigger('shortcut');
  await expect(extension.popup).toBeFocused();
  await extension.page.keyboard.press('j');
  await extension.page.keyboard.press('Escape');
  await expect(extension.popup).toHaveCount(0);
  expect(await extension.page.title()).toBe('');
});

test('shows bullets as a list and marks the language', async ({
  extension,
}) => {
  await extension.open(
    `<p id="text">Der Stadtrat hat am Dienstag ein neues Busnetz beschlossen, das vierzehn Linien durch neun längere und häufigere Linien ersetzt.</p>`,
    { output: '* Neues Busnetz\n* Neun Linien' },
  );
  await extension.select('#text');
  await extension.trigger('shortcut');
  await expect(extension.popup.getByRole('listitem')).toHaveText([
    'Neues Busnetz',
    'Neun Linien',
  ]);
  await expect(extension.popup.getByRole('list')).toHaveAttribute('lang', 'de');
  await expect(extension.popup).toHaveAttribute('lang', 'en');
});

test('fits a small window and keeps the close button in view', async ({
  extension,
}) => {
  await extension.open(html, { output: `${paragraph} `.repeat(10) });
  await extension.page.setViewportSize({ width: 320, height: 256 });
  await extension.select('#text');
  await extension.trigger('shortcut');
  await expect(extension.popup).toContainText('Summary ready.');
  await extension.popup.getByRole('button', { name: 'Copy' }).click();
  await expect(extension.popup).toContainText('Summary copied.');
  const box = (await extension.popup.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(320);
  await expect(
    extension.popup.getByRole('button', { name: 'Close summary' }),
  ).toBeInViewport({ ratio: 1 });
});

test('shows download progress, also in a popup opened later', async ({
  extension,
}) => {
  await extension.open(html, { availability: 'downloadable', download: 4000 });
  await extension.select('#text');
  await extension.trigger('shortcut');
  const download = extension.popup.getByRole('button', {
    name: 'Download model',
  });
  await download.click();
  const progress = extension.popup.getByRole('progressbar');
  await expect(progress).toHaveAttribute('value', '0.5');
  await extension.page.keyboard.press('Escape');
  await extension.trigger('shortcut');
  await download.click();
  await expect(progress).toHaveAttribute('value', '0.5');
  await expect(extension.popup).toContainText('Summary ready.');
});

test('explains a failure and recovers with Try again', async ({
  extension,
}) => {
  await extension.open(html, { error: 'UnknownError' });
  await extension.select('#text');
  await extension.trigger('shortcut');
  await expect(extension.popup).toContainText('Something went wrong.');
  await extension.popup.getByRole('button', { name: 'Try again' }).click();
  await expect(extension.popup).toContainText('Summary ready.');
});

test('does not offer Try again when it cannot help', async ({ extension }) => {
  await extension.open(html, { error: 'QuotaExceededError' });
  await extension.select('#text');
  await extension.trigger('shortcut');
  await expect(extension.popup).toContainText('The text is too long.');
  await expect(
    extension.popup.getByRole('button', { name: 'Try again' }),
  ).toHaveCount(0);
});
