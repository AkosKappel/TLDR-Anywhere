// Options page (F11): opened from the toolbar icon's right-click menu or
// chrome://extensions. Each change is saved at once.
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { SummaryMode } from '@/lib/ai/types';
import {
  getPreferences,
  setPreferences,
  type Preferences,
  type Theme,
} from '@/lib/preferences';
import { clearCache, countCached } from '@/lib/summary-cache';
import '@/styles.css';

const modeOptions: [SummaryMode, string][] = [
  ['one-sentence', 'One sentence'],
  ['short', 'Short (3 sentences)'],
  ['key-points', 'Key points (bullets)'],
  ['detailed', 'Detailed'],
];

const themeOptions: [Theme, string][] = [
  ['system', 'Same as system'],
  ['light', 'Light'],
  ['dark', 'Dark'],
];

const shortcutsUrl = 'chrome://extensions/shortcuts';

// Undefined while loading, empty when Chrome gave Alt+S to another extension.
async function getShortcut(): Promise<string> {
  const commands = await browser.commands.getAll();
  return (
    commands.find((command) => command.name === 'summarize-selection')
      ?.shortcut ?? ''
  );
}

function Options() {
  const [preferences, setState] = useState<Preferences>();
  const [saved, setSaved] = useState('');
  const [count, setCount] = useState(0);
  const [shortcut, setShortcut] = useState<string>();

  useEffect(() => {
    // All can change in another tab while this page is open.
    const refresh = () => {
      void getPreferences().then(setState);
      void countCached().then(setCount);
      void getShortcut().then(setShortcut);
    };
    refresh();
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, []);

  const clear = () =>
    clearCache().then(
      () => {
        setCount(0);
        setSaved('Saved summaries deleted.');
      },
      () => setSaved('Could not delete. Try again.'),
    );

  if (!preferences) return null;

  const change = (update: Partial<Preferences>) => {
    setState({ ...preferences, ...update });
    setPreferences(update).then(
      () => setSaved('Saved.'),
      () => setSaved('Could not save. Try again.'),
    );
  };

  return (
    <main className="max-w-md space-y-6 p-6 text-sm text-zinc-900 dark:text-zinc-100">
      <h1 className="text-lg font-bold">TLDR Anywhere options</h1>

      <section className="space-y-2">
        <h2 className="font-semibold">Keyboard shortcut</h2>
        <p>
          {shortcut === '' ? (
            'No shortcut is set. Another extension may already use Alt+S.'
          ) : (
            <>
              Press <kbd className="font-semibold">{shortcut ?? '…'}</kbd> to
              summarize the selected text, or the whole article when nothing is
              selected.
            </>
          )}
        </p>
        <button
          type="button"
          className="rounded border border-zinc-500 px-3 py-1"
          onClick={() => void browser.tabs.create({ url: shortcutsUrl })}
        >
          {shortcut === '' ? 'Set a shortcut' : 'Change shortcut'}
        </button>
      </section>

      <div className="space-y-1">
        <label htmlFor="mode" className="font-semibold">
          Summary mode
        </label>
        <select
          id="mode"
          aria-describedby="mode-help"
          className="block w-full rounded border border-zinc-500 bg-white p-2 dark:bg-zinc-900"
          value={preferences.mode}
          onChange={(event) => {
            const mode = modeOptions.find(([v]) => v === event.target.value);
            if (mode) change({ mode: mode[0] });
          }}
        >
          {modeOptions.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <p id="mode-help" className="text-zinc-600 dark:text-zinc-400">
          Summaries open in this mode. Choosing a mode in a summary changes it
          too.
        </p>
      </div>

      <fieldset className="space-y-1">
        <legend className="font-semibold">Theme</legend>
        {themeOptions.map(([value, label]) => (
          <label key={value} className="flex items-center gap-2">
            <input
              type="radio"
              name="theme"
              checked={preferences.theme === value}
              onChange={() => change({ theme: value })}
            />
            {label}
          </label>
        ))}
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="font-semibold">Saved summaries</legend>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            aria-describedby="cache-help"
            checked={preferences.cache}
            onChange={(event) => {
              change({ cache: event.target.checked });
              // Turning it off also deletes what was saved.
              if (!event.target.checked) void clear();
            }}
          />
          Remember summaries on this device
        </label>
        <p id="cache-help" className="text-zinc-600 dark:text-zinc-400">
          Summarizing the same text again then shows the saved summary at once.
          Up to 50 summaries are kept in this browser only. The page text is not
          saved, but summaries can contain private details from it.
        </p>
        <button
          type="button"
          className="rounded border border-zinc-500 px-3 py-1 disabled:opacity-50"
          disabled={count === 0}
          onClick={() => void clear()}
        >
          Delete saved summaries ({count})
        </button>
      </fieldset>

      <p role="status" className="text-zinc-600 dark:text-zinc-400">
        {saved}
      </p>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Options />
  </StrictMode>,
);
