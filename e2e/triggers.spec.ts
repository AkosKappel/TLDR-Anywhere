import { articleHtml, expect, paragraph, site, test } from './fixtures';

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

test('an http page is named as the reason there is no summary', async ({
  extension,
}) => {
  const { page } = extension;
  const url = site.replace('https:', 'http:');
  await page.route(`${url}**`, (route) =>
    route.fulfill({ contentType: 'text/html', body: articleHtml }),
  );
  await page.goto(url);
  await extension.trigger('toolbar');
  await expect(extension.popup).toContainText('only on secure (https) pages');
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

test('shortcut without a selection summarizes the article', async ({
  extension,
}) => {
  await extension.open(articleHtml);
  await extension.trigger('shortcut');
  await expect(extension.popup).toContainText('Summary ready.');
  expect((await extension.calls())[0]!.words).toBeGreaterThan(100);
});

test('shortcut finds a selection inside a frame', async ({ extension }) => {
  await extension.open(
    `<iframe width="500" height="400" srcdoc="<p>${paragraph}</p>"></iframe>`,
  );
  const frame = extension.page.frameLocator('iframe');
  await frame
    .locator('p')
    .evaluate((element) =>
      element.ownerDocument.getSelection()!.selectAllChildren(element),
    );
  await extension.trigger('shortcut');
  // The fake model is only in the top frame, so the popup says unsupported.
  await expect(frame.getByRole('dialog')).toBeVisible();
});

test('marks the icon on pages it cannot run on', async ({ extension }) => {
  await extension.page.goto('chrome://version');
  await extension.trigger('toolbar');
  await expect.poll(() => extension.badge()).toBe('!');
  await extension.open(articleHtml);
  await extension.trigger('toolbar');
  await expect(extension.popup).toContainText('Summary ready.');
  await expect.poll(() => extension.badge()).toBe('');
});

test('floating button appears for a selection and summarizes it', async ({
  extension,
}) => {
  await extension.open(html);
  await extension.addFloatingButton();
  const button = extension.page.getByRole('button', {
    name: 'Summarize the selected text',
  });
  await expect(button).toBeHidden();
  await extension.page.locator('#text').click({ clickCount: 3 });
  await button.click();
  await expect(extension.popup).toContainText('(tldr medium)');
  await expect(button).toBeHidden();
});

test('text selected in a text box is summarized next to the box', async ({
  extension,
}) => {
  await extension.open(
    `<div style="height: 200px"></div><textarea rows="4" cols="60" style="margin-left: 200px">${paragraph}</textarea>`,
  );
  await extension.addFloatingButton();
  const area = extension.page.locator('textarea');
  await area.click();
  await extension.page.keyboard.press('ControlOrMeta+A');
  const button = extension.page.getByRole('button', {
    name: 'Summarize the selected text',
  });
  await expect(button).toBeVisible();
  const box = (await area.boundingBox())!;
  const besideBox = { x: box.x, y: box.y + box.height + 8 };
  expect(await button.boundingBox()).toMatchObject(besideBox);
  await button.click();
  await expect(extension.popup).toContainText('Summary ready.');
  expect(await extension.popup.boundingBox()).toMatchObject(besideBox);
});

test('permission changes in quick succession register the button once', async ({
  extension,
}) => {
  const warnings: string[] = [];
  extension.worker.on('console', (message) => warnings.push(message.text()));
  await extension.open(html);
  await extension.changePermissions(5);
  await expect.poll(() => extension.registeredScripts()).toBe(1);
  expect(warnings).toEqual([]);
});
