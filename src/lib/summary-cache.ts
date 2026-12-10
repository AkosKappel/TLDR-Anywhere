// Opt-in cache of finished summaries (F15, D27), in chrome.storage.local.
// Entries are keyed by a SHA-256 hash of the text, so the source text itself
// is never stored. Bounded to the most recent `limit` summaries.
import { storage } from 'wxt/utils/storage';

export const limit = 50;

interface Entry {
  key: string;
  summary: string;
}

const item = storage.defineItem<unknown>('local:summaries');

export async function cacheKey(
  text: string,
  mode: string,
  language: string,
): Promise<string> {
  const data = new TextEncoder().encode(`${mode}\n${language}\n${text}`);
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
  return Array.from(hash, (byte) => byte.toString(16).padStart(2, '0')).join(
    '',
  );
}

/** Keeps well-formed entries only: storage may hold another version's data. */
function parseEntries(raw: unknown): Entry[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((value: unknown) =>
    typeof value === 'object' &&
    value !== null &&
    'key' in value &&
    'summary' in value &&
    typeof value.key === 'string' &&
    typeof value.summary === 'string'
      ? [{ key: value.key, summary: value.summary }]
      : [],
  );
}

const entries = async () => parseEntries(await item.getValue());

export async function getCached(key: string): Promise<string | undefined> {
  return (await entries()).find((entry) => entry.key === key)?.summary;
}

/** Saves a summary as the newest entry and drops the oldest past the limit. */
export async function putCached(key: string, summary: string): Promise<void> {
  const rest = (await entries()).filter((entry) => entry.key !== key);
  await item.setValue([{ key, summary }, ...rest].slice(0, limit));
}

export async function countCached(): Promise<number> {
  return (await entries()).length;
}

export async function clearCache(): Promise<void> {
  await item.removeValue();
}
