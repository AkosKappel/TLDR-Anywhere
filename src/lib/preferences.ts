// Local preferences (F11), kept in chrome.storage.local. Shared by the options
// page and the summary popup.
import { storage } from 'wxt/utils/storage';
import type { SummaryMode } from '@/lib/ai/types';

export type Theme = 'system' | 'light' | 'dark';

export interface Preferences {
  // The mode a popup opens in. Choosing a mode in the popup updates it.
  mode: SummaryMode;
  theme: Theme;
  // Remember finished summaries on this device (F15, D27). Off by default.
  cache: boolean;
}

export const modes: SummaryMode[] = [
  'one-sentence',
  'short',
  'key-points',
  'detailed',
];
export const themes: Theme[] = ['system', 'light', 'dark'];

const defaults: Preferences = { mode: 'short', theme: 'system', cache: false };

const item = storage.defineItem<unknown>('local:preferences');

/** Keeps known values only: storage may hold another version's settings. */
export function parsePreferences(raw: unknown): Preferences {
  const value: Record<string, unknown> =
    typeof raw === 'object' && raw !== null ? { ...raw } : {};
  return {
    mode: modes.find((mode) => mode === value.mode) ?? defaults.mode,
    theme: themes.find((theme) => theme === value.theme) ?? defaults.theme,
    cache: typeof value.cache === 'boolean' ? value.cache : defaults.cache,
  };
}

export async function getPreferences(): Promise<Preferences> {
  return parsePreferences(await item.getValue());
}

export async function setPreferences(
  change: Partial<Preferences>,
): Promise<void> {
  await item.setValue({ ...(await getPreferences()), ...change });
}
