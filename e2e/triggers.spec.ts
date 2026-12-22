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

test('long article is summarized in parts once, for every mode', async ({
  extension,
}) => {
  await extension.open(articleHtml, { quota: 60 });
  await extension.trigger('toolbar');
  await expect(extension.popup).toContainText('Summary ready.');
  const before = (await extension.calls()).length;
  expect(before).toBeGreaterThan(2);
  await extension.popup.getByRole('button', { name: 'Key points' }).click();
  await expect(extension.popup).toContainText('(key-points medium)');
  expect(await extension.calls()).toHaveLength(before + 1);
});

test('Japanese article without spaces is found and summarized', async ({
  extension,
}) => {
  const text =
    '市議会は火曜日に新しいバス路線網を承認しました。十四の路線が九つのより長く便利な路線に置き換えられます。';
  await extension.open(
    `<main><article><h1>新しいバス路線網</h1>${`<p>${text}</p>`.repeat(6)}</article></main>`,
    { output: '市議会は新しいバス路線網を承認しました。' },
  );
  await extension.trigger('toolbar');
  await expect(extension.popup).toContainText('Summary ready.');
  await expect(extension.popup.locator('.summary')).toHaveAttribute(
    'lang',
    'ja',
  );
});
