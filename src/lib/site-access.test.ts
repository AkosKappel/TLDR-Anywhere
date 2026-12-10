import { describe, expect, it } from 'vitest';
import { sitePattern } from './site-access';

describe('sitePattern', () => {
  it('covers the whole host of a web page', () => {
    expect(
      sitePattern('https://www.reddit.com/r/chrome/comments/1?x=1#c'),
    ).toBe('https://www.reddit.com/*');
    expect(sitePattern('http://localhost:5173/page')).toBe(
      'http://localhost/*',
    );
  });

  it('rejects pages the button cannot run on', () => {
    expect(sitePattern(undefined)).toBeNull();
    expect(sitePattern('chrome://extensions/')).toBeNull();
    expect(sitePattern('file:///home/user/a.html')).toBeNull();
    expect(sitePattern('not a url')).toBeNull();
  });
});
