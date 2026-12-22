import { expect, paragraph, test, type Extension } from './fixtures';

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
