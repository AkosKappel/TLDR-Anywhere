// Runs the M0 engine spike page in Playwright's Chromium with the built
// extension loaded, one engine at a time, and prints the results as JSON with
// the browser's peak resident memory per engine.
// Usage: pnpm build && node scripts/spike.ts [engine ...]
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const extensionPath = resolve('.output/chrome-mv3');
const engines = process.argv.slice(2).length
  ? process.argv.slice(2)
  : ['native', 'distilbart', 'qwen'];
const profile = mkdtempSync(join(tmpdir(), 'tldr-spike-'));

function browserRssMb(): number {
  const out = execFileSync('ps', ['-eo', 'rss=,args='], { encoding: 'utf8' });
  const kb = out
    .split('\n')
    .filter((line) => line.includes(profile))
    .reduce((sum, line) => sum + Number.parseInt(line.trim(), 10), 0);
  return Math.round(kb / 1024);
}

const context = await chromium.launchPersistentContext(profile, {
  channel: 'chromium',
  headless: true,
  args: [
    `--disable-extensions-except=${extensionPath}`,
    `--load-extension=${extensionPath}`,
  ],
});

try {
  const worker =
    context.serviceWorkers()[0] ??
    (await context.waitForEvent('serviceworker'));
  const extensionId = new URL(worker.url()).host;
  const results = [];

  for (const engine of engines) {
    const page = await context.newPage();
    page.on('pageerror', (error) =>
      console.error(new Date().toISOString(), engine, 'pageerror', error),
    );
    page.on('console', (message) =>
      console.error(new Date().toISOString(), engine, message.text()),
    );
    await page.goto(
      `chrome-extension://${extensionId}/spike.html${process.env.SPIKE_QUERY ?? ''}`,
    );
    let peakRssMb = browserRssMb();
    const sampler = setInterval(() => {
      peakRssMb = Math.max(peakRssMb, browserRssMb());
    }, 500);
    await page.click(`#${engine}`);
    await page.waitForFunction(
      () =>
        'spikeRuns' in window &&
        Array.isArray(window.spikeRuns) &&
        window.spikeRuns.length > 0,
      undefined,
      { timeout: 20 * 60_000 },
    );
    clearInterval(sampler);
    const run: unknown = await page.evaluate(() =>
      'spikeRuns' in window && Array.isArray(window.spikeRuns)
        ? window.spikeRuns[0]
        : null,
    );
    results.push({ run, peakBrowserRssMb: peakRssMb });
    await page.close();
  }

  console.log(JSON.stringify(results, null, 2));
} finally {
  await context.close();
  rmSync(profile, { recursive: true, force: true });
}
