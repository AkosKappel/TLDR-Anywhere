import { articleHtml, expect, paragraph, test } from './fixtures';

const html = `<p id="text">${paragraph}</p>`;

for (const trigger of ['shortcut', 'menu'] as const) {
  test(`${trigger} summarizes the selection`, async ({ extension }) => {
    await extension.open(html);
    await extension.select('#text');
    await extension.trigger(trigger);
    await expect(extension.popup).toContainText('Summary ready.');
    await expect(extension.popup).toContainText('(tldr medium)');
  });
}

test('toolbar icon summarizes the article', async ({ extension }) => {
  await extension.open(articleHtml);
  await extension.trigger('toolbar');
  await expect(extension.popup).toContainText('Summary ready.');
  expect((await extension.calls())[0]!.words).toBeGreaterThan(100);
});

test('toolbar icon says when there is no article', async ({ extension }) => {
  await extension.open('<p>Hello.</p>');
  await extension.trigger('toolbar');
  await expect(extension.popup).toContainText('No article found');
});
