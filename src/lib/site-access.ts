// Match pattern for one site's optional host permission (D18), or null for
// pages the floating button cannot run on (chrome://, the Web Store, files).
export function sitePattern(url: string | undefined): string | null {
  if (!url) return null;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
  // Match patterns have no port: the pattern covers every port of the host.
  return `${parsed.protocol}//${parsed.hostname}/*`;
}
