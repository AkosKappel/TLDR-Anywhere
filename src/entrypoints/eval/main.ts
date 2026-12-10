// Evaluation harness (A-05, D25): an unlisted page at /eval.html that runs
// every fixture in every mode on the real engine and reports the results.
// Model output is shown as text only.
import { createChromeSummarizer } from '@/lib/ai/chrome-summarizer';
import { fixtures } from '@/lib/ai/fixtures';
import type { SummaryMode } from '@/lib/ai/types';
import { scoreSummary, type Score } from '@/lib/eval/score';
import { modes } from '@/lib/preferences';

interface Run {
  id: string;
  mode: SummaryMode;
  words: number;
  // The first run in each mode includes creating its session.
  cold: boolean;
  ms: number;
  summary?: string;
  score?: Score;
  error?: string;
}

const button = document.createElement('button');
button.textContent = 'Run evaluation';
const status = document.createElement('p');
const download = document.createElement('a');
const output = document.createElement('pre');
output.style.whiteSpace = 'pre-wrap';
document.body.append(button, status, download, output);

const cell = (text: string) => text.replaceAll('|', '\\|');
const percent = (value: number) => `${Math.round(value * 100)}%`;
const median = (values: number[]) =>
  values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;

function toMarkdown(environment: Record<string, string>, runs: Run[]): string {
  const lines = Object.entries(environment).map(
    ([key, value]) => `- ${key}: ${value}`,
  );
  lines.push(
    '',
    '| Mode | Runs | Errors | Coverage | Length OK | Warning OK | Median warm ms | Cold ms |',
    '| --- | --- | --- | --- | --- | --- | --- | --- |',
  );
  for (const mode of modes) {
    const all = runs.filter((run) => run.mode === mode);
    const scores = all.flatMap((run) => (run.score ? [run.score] : []));
    const share = (test: (score: Score) => boolean) =>
      percent(scores.filter(test).length / Math.max(scores.length, 1));
    const mean =
      scores.reduce((sum, score) => sum + score.coverage, 0) /
      Math.max(scores.length, 1);
    const warm = all.filter((run) => !run.cold && !run.error);
    lines.push(
      `| ${mode} | ${all.length} | ${all.length - scores.length} | ${percent(mean)} | ${share((s) => s.lengthOk)} | ${share((s) => s.warningOk)} | ${median(warm.map((run) => run.ms))} | ${all.find((run) => run.cold)?.ms ?? ''} |`,
    );
  }
  lines.push(
    '',
    '| Fixture | Mode | Words | ms | Coverage | Units | Missing | Warning |',
    '| --- | --- | --- | --- | --- | --- | --- | --- |',
  );
  for (const run of runs) {
    const score = run.score;
    lines.push(
      score
        ? `| ${run.id} | ${run.mode} | ${run.words} | ${run.ms} | ${percent(score.coverage)} | ${score.units}${score.lengthOk ? '' : ' (off)'} | ${cell(score.missing.join(', '))} | ${score.warning ?? ''}${score.warningOk ? '' : ' (wrong)'} |`
        : `| ${run.id} | ${run.mode} | ${run.words} | ${run.ms} | error: ${cell(run.error ?? '')} | | | |`,
    );
  }
  lines.push('', '## Outputs');
  for (const run of runs) {
    lines.push(
      '',
      `### ${run.id}, ${run.mode}`,
      '',
      run.summary ?? `Error: ${run.error}`,
    );
  }
  return lines.join('\n');
}

button.addEventListener('click', async () => {
  button.disabled = true;
  const engine = createChromeSummarizer();
  const availability = await engine.availability();
  if (availability === 'unavailable') {
    status.textContent =
      'The Summarizer API is not available in this browser. Check chrome://on-device-internals.';
    button.disabled = false;
    return;
  }
  const runs: Run[] = [];
  const total = modes.length * fixtures.length;
  for (const mode of modes) {
    for (const [index, fixture] of fixtures.entries()) {
      status.textContent = `Run ${runs.length + 1} of ${total}: ${mode}, ${fixture.id}`;
      const run: Run = {
        id: fixture.id,
        mode,
        words: fixture.text.split(/\s+/).length,
        cold: index === 0,
        ms: 0,
      };
      const start = performance.now();
      try {
        const result = await engine.summarize(
          { text: fixture.text, mode },
          {
            onDownloadProgress: (fraction) => {
              status.textContent = `Downloading the model: ${percent(fraction)}`;
            },
          },
        );
        run.summary = result.text;
        run.score = scoreSummary(fixture, mode, result.text);
      } catch (error) {
        run.error = String(error);
      }
      run.ms = Math.round(performance.now() - start);
      runs.push(run);
    }
  }
  const environment = {
    date: new Date().toISOString(),
    userAgent: navigator.userAgent,
    cores: String(navigator.hardwareConcurrency),
    availabilityAtStart: availability,
  };
  output.textContent = toMarkdown(environment, runs);
  download.href = URL.createObjectURL(
    new Blob([JSON.stringify({ environment, runs }, null, 2)], {
      type: 'application/json',
    }),
  );
  download.download = `tldr-eval-${environment.date.slice(0, 10)}.json`;
  download.textContent = 'Download the results as JSON';
  status.textContent = `Done: ${runs.length} runs. Copy the report below.`;
  button.disabled = false;
});
