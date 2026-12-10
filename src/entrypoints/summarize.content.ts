// Injected by the background on each shortcut press (D18), so it is not in the
// manifest. Summarizes the selection in the page (D15). The in-page popup
// (M-05) replaces the console output.
import { createChromeSummarizer } from '@/lib/ai/chrome-summarizer';
import type { Summarizer } from '@/lib/ai/types';
import { normalizeText } from '@/lib/extraction/normalize';

declare global {
  // Survives re-injection in the same document, so the session cache is kept.
  var tldrEngine: Summarizer | undefined;
}

export default defineContentScript({
  registration: 'runtime',
  async main() {
    const text = normalizeText(window.getSelection()?.toString() ?? '');
    if (!text) {
      console.info('TLDR Anywhere: select some text, then press the shortcut.');
      return;
    }
    const engine = (globalThis.tldrEngine ??= createChromeSummarizer());
    try {
      const result = await engine.summarize({ text, mode: 'short' });
      console.info(`TLDR Anywhere (${result.elapsedMs} ms):\n${result.text}`);
    } catch (error) {
      console.warn('TLDR Anywhere could not summarize.', error);
    }
  },
});
