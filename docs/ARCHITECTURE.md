# Architecture

How the extension is built today. The target design is in [SPEC.md](SPEC.md) section 7; update this file whenever layout, entrypoints, permissions or the AI engine change.

## Layout

```text
src/
  entrypoints/
    background.ts        service worker: Alt+S, context menu and toolbar injection, site menu, selection script registration
    summarize.content.ts runtime-injected on Alt+S, Summarize menu or TL;DR button: current selection to summary popup (D18)
    article.content.ts   runtime-injected on toolbar click, or Alt+S without a selection: main article to summary popup (F06, D22)
    selection.content.ts registered for allowed sites: floating TL;DR button only, no summary code (F02, D21, D28)
    options/             options page: summary mode, theme and saved summaries (F11, F15, D23, D27)
    eval/                unlisted eval.html: runs the evaluation set on the real engine (A-05, D25)
  components/
    SummaryPopup.tsx     in-page popup (F04), mounted in a closed WXT shadow root (D31)
    summary-popup.css    its plain CSS in px, inlined into the shadow root (D19)
    floating-button.css  plain CSS for the floating TL;DR button
  lib/
    ai/types.ts          Summarizer contract every engine adapter implements
    ai/chrome-summarizer.ts  Chrome Summarizer API adapter: availability, mode mapping, sessions
    ai/chunking.ts       splits long text into parts within the input limit (D24)
    ai/grounding.ts      warns when a summary may follow embedded instructions (D16)
    ai/language.ts       picks the summary language from chrome.i18n detection (D26)
    ai/errors.ts         maps API errors to short user messages and retry
    ai/fixtures.ts       evaluation set: 26 synthetic texts with key facts and expected terms (D25)
    eval/score.ts        automatic checks for an evaluation run: term coverage, length, grounding warning
    extraction/          text normalization and word count; article.ts: Readability on a cloned document (D22)
    ui/selection-anchor.ts  where the selection is on screen, also in text boxes
    ui/place-popup.ts    keeps the popup and button near the selection and inside the viewport
    ui/bullets.ts        turns bullet lines into list items
    ui/show-summary.tsx  runs the engine in the page and drives the popup (D15)
    messages.ts          the one message: floating button to background
    site-access.ts       match pattern for one site's optional host permission
    preferences.ts       mode, theme and cache setting in chrome.storage.local (D23)
    summary-cache.ts     opt-in saved summaries, keyed by a hash of the text (D27)
  styles.css             Tailwind entry
public/icon/             16, 32, 48 and 128 px PNGs; WXT adds them to the manifest
assets/icon.svg          icon source (D20)
docs/                    specification, decisions, features, research
```

To change the icon, edit `assets/icon.svg` and render each size by drawing the SVG on a canvas in Chrome (the 128 px size with 16 px padding), then save the PNGs to `public/icon/`. A file:// SVG taints the canvas, so load it as a data URL.

WXT generates the manifest from `wxt.config.ts` and the files in `src/entrypoints/`. Generated output goes to `.wxt/` (types) and `.output/` (builds); neither is committed.

## Manifest

- Manifest V3, Chrome desktop 138 or later (the first version with the Summarizer API).
- Permissions: `activeTab` and `scripting`, to inject the summarize script into the current tab when the user invokes the extension (D18); `contextMenus` for the site toggle in the toolbar icon's menu (D21) and the Summarize item on selected text (F05); `storage` for preferences (D23).
- Host permissions: none at install. `optional_host_permissions` covers `http` and `https`; the user grants one site at a time (D21). Both content scripts use WXT `registration: 'runtime'` without `matches`, so neither is in the manifest: the background registers `selection.js` for the granted sites.
- Action: a toolbar icon with no popup. A click summarizes the page's article (F06); its right-click menu hosts the site toggle (D21).
- Messaging: one message, from the floating button to the background, which then injects the summary script (D28). Content scripts call the engine themselves; they share the session cache and the open popup through globals in the extension's isolated world.
- Commands: `summarize-selection`, suggested Alt+S.
- Default extension CSP; no cross-origin isolation. The Transformers.js spike needed `'wasm-unsafe-eval'`, COOP/COEP and a bundled ONNX Runtime; all were removed in S-05 (D14).

## AI engine

Chrome Summarizer API (Gemini Nano), called from the content script (D07, D15). Every engine goes behind the `Summarizer` contract in `src/lib/ai/types.ts`, so the UI never depends on a browser-specific API. Spike results: [research/2026-12-09-m0-engine-spike.md](research/2026-12-09-m0-engine-spike.md); the spike harness is in Git history before S-05. The Chrome Summarizer API only exists in window contexts, so inference cannot run in the service worker. It does work in a content script's isolated world (S-01). Gemini Nano follows instructions embedded in the source, so a grounding check flags suspicious summaries (D16).

## Tooling

| Concern       | Tool                                                                           |
| ------------- | ------------------------------------------------------------------------------ |
| Build         | WXT (Vite)                                                                     |
| Types         | TypeScript 7, strict                                                           |
| Lint          | Oxlint with type-aware rules (tsgolint)                                        |
| Format        | Prettier                                                                       |
| Unit tests    | Vitest, files next to the code (`*.test.ts`); WXT plugin with a fake `browser` |
| Browser tests | Playwright in `e2e/`: the built extension in Chromium with a fake `Summarizer` |
| CI            | GitHub Actions: `pnpm check`, `pnpm build`, `pnpm test:e2e`                    |

## Browser tests

`pnpm test:e2e` builds the extension with `--mode e2e` and runs `e2e/*.spec.ts` in Playwright's Chromium. The only manifest difference is host access to `https://tldr.test/`, a page the tests serve themselves: a scripted trigger does not grant `activeTab` as a real click does. The tests fire the browser events behind the shortcut, menu item and toolbar icon, and put a fake `Summarizer` in the content scripts' isolated world, because Gemini Nano is not available there. They do not cover the model's output, its real input quota and timing, key conflicts or the permission prompt.

## Evaluation

`src/lib/ai/fixtures.ts` is the evaluation set (D25) and `src/lib/eval/score.ts` scores a summary against it. To run it on the real engine:

1. `pnpm build`, then in Chrome open `chrome://extensions`, enable Developer mode and choose **Load unpacked** with `.output/chrome-mv3`.
2. Open `chrome-extension://<extension id>/eval.html` and click **Run evaluation**. It runs 26 fixtures in 4 modes, one at a time.
3. Copy the Markdown report from the page and download the JSON. Add the GPU and RAM by hand: the page only reports the user agent and core count.
