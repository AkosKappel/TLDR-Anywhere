# TLDR Anywhere: Backlog

Work queue and progress per milestone. Updated 2026-12-10.

**Status:** To do | In progress | Done | Blocked | Idea (not committed).
**Priority:** P0 = MVP (M0/M1) | P1 = core (M2) | P2 = advanced (M3) | P3 = release (M4).

[SPEC.md](SPEC.md) defines scope, [DECISIONS.md](DECISIONS.md) records decisions and [FEATURES.md](FEATURES.md) describes what has shipped. This file tracks concrete work: keep stable IDs, and when an item is done add the date and commit.

## Work queue

Next: check C-01 to C-05, A-01, A-03 and A-04 in Chrome (M2 exit criteria, the real input quota and timing on a long page), then the owner runs `eval.html` in desktop Chrome so the A-05 report can be written and the modes, D16 and D17 tuned (steps in [ARCHITECTURE.md](ARCHITECTURE.md#evaluation)). Findings so far: [research/2026-12-09-m0-engine-spike.md](research/2026-12-09-m0-engine-spike.md).

## M0: Feasibility and setup

| ID   | Task                                                              | Priority | Status | Notes                                                                                                                                                                                                                                         |
| ---- | ----------------------------------------------------------------- | -------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F-01 | Repository and WXT scaffold                                       | P0       | Done   | 2026-12-09. WXT, React, strict TypeScript 7, Tailwind, Oxlint, Prettier, Vitest, CI. pnpm instead of npm (workspace rule). Load unpacked in real Chrome not yet checked.                                                                      |
| F-02 | Project docs                                                      | P0       | Done   | 2026-12-09. README, AGENTS.md, `docs/` (spec, decisions, features, architecture, troubleshooting, backlog). All tracked in Git.                                                                                                               |
| S-01 | Chrome Summarizer API spike                                       | P0       | Done   | 2026-12-09. Chrome 158 on Core Ultra 9 285H, Arc 140T: works on extension pages and in content scripts, 1 to 11 s warm, about 27 s on the first call. Faithful on news and Reddit; follows the embedded instruction, with or without a guard. |
| S-02 | Transformers.js spike                                             | P0       | Done   | 2026-12-09. distilbart-cnn-6-6 and Qwen2.5-0.5B on CPU WASM: too slow and not faithful enough as a default. WebGPU untested (no GPU).                                                                                                         |
| S-03 | Choose engine and inference context, update decision register     | P0       | Done   | 2026-12-09. Chrome Summarizer API only, in the content script; grounding check for embedded instructions (D07, D14 to D16).                                                                                                                   |
| S-04 | Permissions strategy for selection UI (activeTab vs host access)  | P0       | Done   | 2026-12-09. D18: `activeTab` and `scripting`, no host permissions at install; floating button per site via optional host permissions.                                                                                                         |
| S-05 | Remove spike harness from release builds; drop duplicate ORT WASM | P0       | Done   | 2026-12-09. Removed the spike page, probe, runner, Transformers.js, `ort/` hook, `'wasm-unsafe-eval'` CSP and COOP/COEP. Fixtures kept in `src/lib/ai/fixtures.ts`.                                                                           |

## M1: Selected-text MVP

| ID   | Task                                                       | Priority | Status | Notes                                                                                                                                                                                                                                                         |
| ---- | ---------------------------------------------------------- | -------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M-01 | Engine adapter for the chosen engine                       | P0       | Done   | 2026-12-09. `src/lib/ai/chrome-summarizer.ts`, unit-tested with a stubbed API; not yet run in Chrome (no UI). Fake adapter lands with the UI tests (M-03/M-05).                                                                                               |
| M-02 | Typed messaging with request IDs and stale-result handling | P0       | Done   | 2026-12-10, folded into M-03 (D21): nothing passes messages, the engine runs in the content script, and a new request closes the old popup and aborts it.                                                                                                     |
| M-03 | Floating TL;DR button near selection (F02)                 | P0       | Done   | 2026-12-10. Toolbar icon menu checkbox allows the current site (D21); button after selecting 8 or more words, text captured before the click. Service worker smoke-tested in headless Chromium; owner checked the button flow in Chrome.                      |
| M-04 | Shortcut via commands API, Alt+S proposed (F03)            | P0       | Done   | 2026-12-10. Alt+S injects `summarize.content.ts` under `activeTab`; summary in the console until M-05. Conflicts not checked.                                                                                                                                 |
| M-05 | In-page summary popup in Shadow DOM (F04)                  | P0       | Done   | 2026-12-10. `SummaryPopup.tsx` in a WXT shadow root, plain CSS (D19). Escape, focus in and back, `role=status`. Owner saw it work in dark mode; Escape, flip above and replace not yet checked. No browser test: Playwright cannot press extension shortcuts. |
| M-06 | Loading, setup/download, error states, retry, dismiss      | P0       | Done   | 2026-12-10. Setup with Download model button, progress bar, unsupported state, mapped errors with Try again, click-outside dismiss, close aborts. Setup and unsupported states not checked manually (model installed, supported hardware).                    |
| M-07 | Grounding check and warning for embedded instructions      | P0       | Done   | 2026-12-10. Instruction-phrase detector plus word-overlap check (D16 refinement). Owner saw the warning on the embedded-instruction text; no-warning case covered by unit tests on real spike outputs only.                                                   |

## M2: Core extension

| ID   | Task                                                 | Priority | Status | Notes                                                                                                                                                                                         |
| ---- | ---------------------------------------------------- | -------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C-01 | Context menu Summarize (F05)                         | P1       | Done   | 2026-12-10. Selection menu item injects the same script as Alt+S; no new permission. Not yet run in Chrome.                                                                                   |
| C-02 | Toolbar: full-page Readability extraction (F06/F07)  | P1       | Done   | 2026-12-10. Readability on a clone (D22), toolbar click. Synthetic Reddit fixture passes, comments dropped; real Reddit and Chrome not checked. Long articles hit the input limit until A-01. |
| C-03 | Short, Key points, Detailed modes (F08)              | P1       | Done   | 2026-12-10. Mode buttons in the popup; switching cancels and reruns (D17 mapping). Not yet run in Chrome. Format setting became the One sentence mode and the default mode (C-05).            |
| C-04 | Copy and regenerate (F09)                            | P1       | Done   | 2026-12-10. Copy (Clipboard API, message when blocked) and Regenerate on finished summaries. Not yet run in Chrome.                                                                           |
| C-05 | Theme and local preferences (F11)                    | P1       | Done   | 2026-12-10. Options page with mode and theme, `storage` permission, popup remembers the mode, One sentence mode added (D09, D17, D23). Not yet run in Chrome.                                 |
| C-06 | Movable summary panel (drag to reposition)           | P1       | Idea   | Owner request 2026-12-10. Keyboard alternative needed.                                                                                                                                        |
| C-07 | Stream the summary into the popup as it is generated | P1       | Done   | 2026-12-10, moved up by the owner. `summarizeStreaming()` behind an `onText` option. Also fixes an M-06 bug: cached sessions died when the first popup closed.                                |

## M3: Advanced AI and polish

| ID   | Task                                                 | Priority | Status      | Notes                                                                                                                                                           |
| ---- | ---------------------------------------------------- | -------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A-01 | Chunking and hierarchical summarization (F12)        | P2       | Done        | 2026-12-10. Split to the input quota, key points per part, up to 3 rounds (D24). Unit-tested with a stubbed API; quota and timing not measured in Chrome.       |
| A-02 | Model caching and optimization (F13)                 | P2       | To do       |                                                                                                                                                                 |
| A-03 | Multilingual support where validated (F14)           | P2       | Done        | 2026-12-10. Detect with `chrome.i18n`, en/es/ja/de/fr in the text's language, message for others (D26). Not run in Chrome; quality per language not validated.  |
| A-04 | Opt-in bounded summary cache (F15)                   | P2       | Done        | 2026-12-10. Options page toggle, 50 entries keyed by SHA-256, delete button (D27). Not run in Chrome.                                                           |
| A-05 | Evaluation set of 20 to 30 examples and report (F16) | P2       | In progress | 2026-12-10. 26 synthetic fixtures, automatic scoring and the `eval.html` harness (D25). Waiting for an owner run in Chrome; the report needs real measurements. |

## M4: Portfolio and release

| ID   | Task                                                      | Priority | Status | Notes                                                                                                                                                           |
| ---- | --------------------------------------------------------- | -------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R-01 | README with architecture diagram, screenshots, demo video | P3       | To do  |                                                                                                                                                                 |
| R-02 | Icon and branding                                         | P3       | Done   | 2026-12-10, moved up by the owner. Concept A "Condense" (D20): `assets/icon.svg`, PNGs in `public/icon/`. Store screenshots and promo tiles still to do (R-04). |
| R-03 | Privacy policy and license                                | P3       | To do  | License is open.                                                                                                                                                |
| R-04 | Chrome Web Store package and listing                      | P3       | To do  | Owner approval for fees. Exclude `eval.html` (D25).                                                                                                             |
