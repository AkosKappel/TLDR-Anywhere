// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { fixtures } from '@/lib/ai/fixtures';
import { extractArticle } from './article';

const fixture = (id: string) => fixtures.find((f) => f.id === id)!.text;
const paragraphs = (text: string) =>
  text
    .split('\n\n')
    .map((p) => `<p>${p}</p>`)
    .join('');

function page(body: string): Document {
  return new DOMParser().parseFromString(
    `<html><head><title>Test</title></head><body>${body}</body></html>`,
    'text/html',
  );
}

// Synthetic pages shaped like a news site and a new-Reddit post page.
const newsPage = () =>
  page(`<nav><a href="/">Home</a><a href="/local">Local</a><a href="/sport">Sport</a></nav>
<main><article><h1>Council approves new bus network</h1>${paragraphs(fixture('news-numbers'))}</article></main>
<aside><h2>Most read</h2><ul><li><a href="/a">Storm closes ferry port</a></li><li><a href="/b">New library opens</a></li></ul></aside>
<footer><p>Copyright Lindenford Courier. Cookie settings. Privacy policy.</p></footer>`);

const redditPage = () =>
  page(`<header><a href="/">reddit</a><input placeholder="Search Reddit"></header>
<main><shreddit-post><h1 slot="title">Laptop keeps shutting down, overheating?</h1>
<div slot="text-body"><div class="md">${paragraphs(fixture('reddit-post'))}</div></div></shreddit-post>
<shreddit-comment-tree><shreddit-comment><div slot="comment"><p>Repaste it, it takes ten minutes and a cheap tube of paste.</p></div></shreddit-comment>
<shreddit-comment><div slot="comment"><p>lol just buy a new one</p></div></shreddit-comment></shreddit-comment-tree></main>`);

describe('extractArticle', () => {
  it('keeps the article text and its paragraph breaks', () => {
    const text = extractArticle(newsPage());
    expect(text).toContain('voted 7 to 2 on Tuesday');
    expect(text).toContain('independent review of the network');
    expect(text).toMatch(/1 March\.[^\n]*\n\nThe council did not approve/);
  });

  it('drops navigation, sidebars and footers', () => {
    const text = extractArticle(newsPage());
    expect(text).not.toContain('Most read');
    expect(text).not.toContain('Cookie settings');
  });

  it('extracts a Reddit post body', () => {
    const text = extractArticle(redditPage());
    expect(text).toContain('started shutting down randomly');
    expect(text).toContain('more than about 60 dollars');
    expect(text).not.toContain('Repaste it');
    expect(text).not.toContain('buy a new one');
  });

  it('starts with the title', () => {
    const doc = redditPage();
    doc.title = 'Laptop keeps shutting down, overheating?';
    expect(extractArticle(doc)).toMatch(
      /^Laptop keeps shutting down, overheating\?\n\n/,
    );
  });

  it('separates loose text from the block after it', () => {
    const text = extractArticle(
      page(
        `<main><article><div>July 2023<p>${fixture('news-numbers')}</p></div></article></main>`,
      ),
    );
    expect(text).toMatch(/July 2023\n\n/);
  });

  it('keeps list terms, captions and table cells apart', () => {
    const text = extractArticle(
      page(`<main><article>${paragraphs(fixture('news-numbers'))}
<dl><dt>Zone A</dt><dd>City centre</dd></dl>
<figure><img src="map.png"><figcaption>New map</figcaption></figure>
<table><tr><th>Route</th><th>Minutes</th></tr><tr><td>4</td><td>10</td></tr></table></article></main>`),
    );
    expect(text).toContain(
      'Zone A\n\nCity centre\n\nNew map\n\nRoute\n\nMinutes',
    );
  });

  it('drops citation marks and reference lists', () => {
    const text = extractArticle(
      page(`<main><article>${paragraphs(fixture('news-numbers'))}
<p>The vote was close.<sup class="reference"><a href="#n1">[1]</a></sup></p>
<h2>History<span class="mw-editsection">[edit]</span></h2><p>The old network dates from the last century.</p>
<ol class="references"><li>Lindenford Courier, page 4. Retrieved 2 March.</li></ol></article></main>`),
    );
    expect(text).toContain('The vote was close.');
    expect(text).toContain('The old network dates');
    expect(text).not.toMatch(/\[1\]|\[edit\]|Retrieved/);
  });

  it('leaves the page unchanged', () => {
    const doc = newsPage();
    const before = doc.documentElement.outerHTML;
    extractArticle(doc);
    expect(doc.documentElement.outerHTML).toBe(before);
  });

  it('returns null when the page has no article', () => {
    expect(
      extractArticle(page('<nav><a href="/">Home</a></nav><p>Sign in</p>')),
    ).toBeNull();
  });
});
