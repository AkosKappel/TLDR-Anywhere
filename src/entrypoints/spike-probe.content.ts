// M0 spike (docs/BACKLOG.md S-01): checks whether the Summarizer API works in a
// content script's isolated world. Limited to example.com; removed in S-05.
import { runNative, type EngineRun } from './spike/native';

export default defineContentScript({
  matches: ['https://example.com/*'],
  main() {
    const button = document.createElement('button');
    button.textContent = 'TLDR spike: Summarizer in content script';
    const log = document.createElement('pre');
    log.style.whiteSpace = 'pre-wrap';
    document.body.append(button, log);
    button.addEventListener('click', async () => {
      const run: EngineRun = {
        engine: 'native-content-script',
        environment: { userAgent: navigator.userAgent },
        results: [],
      };
      log.textContent = 'running...';
      try {
        await runNative(run);
      } catch (error) {
        run.error = error instanceof Error ? error.message : String(error);
      }
      log.textContent = JSON.stringify(run, null, 2);
    });
  },
});
