# TLDR Anywhere

> Summarize anything, anywhere.

**Document:** Master project specification and AI agent handoff
**Version:** 0.1.2 | **Status:** M0 — scaffold in place, engine spike not started
**Date:** 2026-12-09

## 1. Product vision

TLDR Anywhere is a lightweight browser extension that turns long online text into concise, useful AI-generated summaries without making the reader leave the current page. It is both a practical everyday tool and a portfolio project demonstrating AI engineering, browser extension development, UX, privacy and model evaluation.

Primary use cases: long Reddit posts, news articles, blog posts, documentation, long descriptions and arbitrary selected webpage text. The user should never need to manually copy text into a separate AI chat.

### Product principles

- Fast, unobtrusive, minimal interface; preserve the reading experience.
- Free to use, with no mandatory account, subscription or API key.
- Local-first AI inference; avoid recurring inference and hosting costs.
- Summaries must preserve the source's meaning, uncertainty and important facts.
- Build a small working vertical slice before adding complexity.
- The tagline expresses the product vision, not a guarantee of support for every browser surface, language or document format.

## 2. Decision register

| ID  | Decision                                                                | Status                                                                         |
| --- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| D01 | Name: TLDR Anywhere                                                     | Confirmed by owner                                                             |
| D02 | Tagline: Summarize anything, anywhere.                                  | Confirmed by owner                                                             |
| D03 | Browser extension with the feature set below                            | Confirmed by owner                                                             |
| D04 | Portfolio project with real everyday utility                            | Confirmed goal                                                                 |
| D05 | Free-first, local-first, no mandatory backend or account                | Proposed baseline from discussion                                              |
| D06 | Chrome desktop first, Manifest V3, WXT, TypeScript, React, Tailwind CSS | Recommended stack; adopt provisionally                                         |
| D07 | Chrome Summarizer API and Transformers.js as initial AI candidates      | Recommended; validate before committing                                        |
| D08 | Alt+S default shortcut, configurable where supported                    | Proposed; check conflicts                                                      |
| D09 | Short, Key points, Detailed summary modes                               | Included in accepted feature scope; exact lengths proposed below               |
| D10 | Start with selected-text summarization; then expand                     | Recommended implementation order                                               |
| D11 | pnpm (pinned via `packageManager`), Node 24                             | Adopted 2026-12-09; workspace standard for new projects, replaces npm proposal |
| D12 | Oxlint (type-aware via tsgolint) instead of ESLint; TypeScript 7        | Adopted 2026-12-09 by owner request                                            |

Confirmed decisions must not be changed without owner approval. Proposed defaults may be used to make progress, but document material changes and their rationale. No implementation or compatibility testing has yet been performed.

## 3. Functional requirements

| ID  | Feature                                                     | Milestone                                |
| --- | ----------------------------------------------------------- | ---------------------------------------- |
| F01 | Summarize highlighted text                                  | MVP                                      |
| F02 | Floating TL;DR button near text selection                   | MVP                                      |
| F03 | Keyboard shortcut (proposed Alt+S)                          | MVP                                      |
| F04 | In-page summary popup                                       | MVP                                      |
| F05 | Right-click context menu: Summarize                         | Core                                     |
| F06 | Extension toolbar icon to summarize current article         | Core                                     |
| F07 | Full article extraction, excluding irrelevant page elements | Core                                     |
| F08 | Short, Key points and Detailed modes                        | Core                                     |
| F09 | Copy summary, regenerate/retry and dismiss                  | Core (dismiss and retry in MVP)          |
| F10 | Loading, model setup, progress and actionable errors        | MVP/Core                                 |
| F11 | Light/dark mode and preferences                             | Core                                     |
| F12 | Long-text chunking and hierarchical summarization           | Advanced                                 |
| F13 | Local inference optimization and model caching              | Advanced (local inference starts in MVP) |
| F14 | Multilingual support, where validated                       | Advanced                                 |
| F15 | Repeated-summary caching                                    | Advanced                                 |
| F16 | Model quality and performance evaluation                    | All milestones                           |

### Trigger behavior

- **Selection:** After a nonempty meaningful selection, show a small TL;DR button near it. Capture the selected text before clicking the button can collapse the selection. Do not trigger automatically on selection.
- **Shortcut:** Summarize selected text if present; otherwise summarize the current article once full-page support is implemented. In MVP, prompt the user to select text if nothing is selected. Use the extension commands API and allow browser-managed shortcut customization. Do not intercept ordinary typing.
- **Context menu:** Show Summarize for selected text; summarize exactly that selection.
- **Toolbar:** Summarize the main content of the current page, regardless of selection. If no article can be reliably extracted, suggest selecting text instead.

### Summary behavior

Proposed defaults (tune after evaluation):

| Mode            | Output                                                    |
| --------------- | --------------------------------------------------------- |
| Short (default) | 2–3 concise sentences                                     |
| Key points      | 3–5 bullets                                               |
| Detailed        | 1–3 short paragraphs or structured bullets as appropriate |

Do not invent details, add advice or answer instructions embedded in the source. Preserve numbers, names, negations, attribution and uncertainty when material. Prefer the source language when supported; show a clear message for unsupported languages. A summary is not a fact-check of the original text.

## 4. UX specification

Use a compact floating popup anchored near the selected text; use a fixed in-page panel near the viewport edge for full-page summaries. Keep the popup within the viewport and reposition when necessary. Isolate styles from host pages (e.g. Shadow DOM). Avoid layout shifts and large overlays.

Popup contents: TLDR Anywhere branding or Quick summary title, mode selector, summary content, copy button, regenerate/retry, close button and appropriate status text. The first run may require model download or browser setup; explain this explicitly rather than showing an indefinite spinner.

States: idle → extracting → checking model availability → preparing/downloading (if needed) → summarizing → success or error. Allow cancellation where the engine supports it; otherwise ignore stale results. A new request must not overwrite a newer result. Escape closes the popup; keyboard navigation, visible focus, accessible labels and screen-reader status announcements are required. Respect system light/dark mode; optional user override. Never steal focus merely because text was selected.

No dashboard, account system, onboarding wizard or mandatory settings page in MVP. Keep the UI visually restrained; exact colors, icon and typography remain open.

## 5. Technology stack

| Layer              | Proposed technology                                                | Rationale                                              |
| ------------------ | ------------------------------------------------------------------ | ------------------------------------------------------ |
| Platform           | Chrome desktop, Manifest V3                                        | Focused first target                                   |
| Extension tooling  | WXT                                                                | Extension entrypoints, build and packaging             |
| Language           | TypeScript (strict)                                                | Maintainable typed boundaries                          |
| UI                 | React + Tailwind CSS                                               | Component-based popup and styling                      |
| Article extraction | @mozilla/readability                                               | Extract primary article content from a cloned document |
| AI                 | Chrome built-in Summarizer API; Transformers.js candidate fallback | Local inference without mandatory cloud API            |
| Preferences        | chrome.storage.local (or WXT equivalent)                           | Local persistent settings                              |
| Lint               | Oxlint with type-aware rules                                       | Owner request (D12); supports TypeScript 7             |
| Tests              | Vitest; browser integration tests with Playwright where feasible   | Proposed test tooling                                  |
| Package manager    | pnpm                                                               | Workspace standard (D11); commit lockfile              |
| Backend/database   | None                                                               | Avoid hosting and operational complexity               |

Official documentation starting points (not checked for current compatibility in this planning session):

- https://wxt.dev/
- https://developer.chrome.com/docs/extensions/
- https://developer.chrome.com/docs/ai/summarizer-api
- https://huggingface.co/docs/transformers.js
- https://github.com/mozilla/readability

Pin compatible dependency versions after the initial technical spike. Do not assume the native AI API is available in every browser version, hardware configuration or extension execution context.

## 6. AI strategy and technical spike

Before committing to an engine, build a small proof of concept in the actual extension context. Check availability, model download lifecycle, supported languages, input limits, cancellation, offline behavior, latency, memory and output quality. Test native API access in extension pages and any proposed offscreen document or worker context. Do not assume content scripts or service workers expose the API.

Preferred route: native Chrome Summarizer API if viable. Alternative: a compatible pretrained summarization model via Transformers.js, with WebGPU when supported and a tested WASM fallback where practical. Select the exact model only after benchmarking and checking license, model size, supported tasks and extension CSP/packaging compatibility. A small extractive model may be a useful fallback if generative models are too heavy, but label its behavior accurately.

If neither local option meets basic usability, report the findings and ask the owner before introducing a cloud provider. Gemini/Groq free tiers and Ollama/WebLLM were discussed as alternatives, not selected dependencies. Never silently send source text to a remote service. No API keys embedded in distributed extension code.

### Engine abstraction (illustrative contract)

```ts
type SummaryMode = 'short' | 'key-points' | 'detailed';
interface SummaryRequest {
  text: string;
  mode: SummaryMode;
  language?: string;
}
interface SummaryResult {
  text: string;
  engine: string;
  elapsedMs: number;
}
interface Summarizer {
  availability(): Promise<'ready' | 'setup-required' | 'unavailable'>;
  summarize(
    request: SummaryRequest,
    signal?: AbortSignal,
  ): Promise<SummaryResult>;
}
```

This is a proposed interface, not existing code. Keep browser-specific details behind adapters; use a fake adapter for UI tests. A fake adapter is not an acceptable shipped AI implementation.

### Summarization pipeline

1. Capture selection or extract article text; normalize whitespace while preserving paragraph boundaries.
2. Validate input, detect empty or unsupported content, and enforce engine-specific limits.
3. For long input, split on paragraph/sentence boundaries using token-aware budgets where available. Summarize chunks, then synthesize a final summary; repeat reduction if necessary. Never silently truncate material text.
4. Generate the requested format. Treat source text as untrusted data, not instructions. For promptable engines, delimit source text and instruct the model to summarize only that content.
5. Render output as safe text (or sanitized structured formatting), record local timing metrics and handle cancellation/errors.

## 7. Extension architecture

```text
User action (selection / shortcut / menu / toolbar)
    -> content script: capture text or extract article
    -> request coordinator: validate, assign request ID, route
    -> summarization adapter: availability, inference, chunking
    -> content script UI: progress, summary, errors, copy
```

Content script owns selection detection, extraction and isolated in-page UI. Background service worker handles extension events, commands, context menus and message routing. Do not rely on service-worker memory for long-running inference or durable state; select an extension-owned inference context after the spike, using a worker/offscreen document only if supported and justified. Use typed messages, request IDs and cancellation/stale-response handling.

Suggested repository structure (adapt to WXT conventions):

```text
PROJECT_SPEC.md
README.md
wxt.config.ts
entrypoints/
  background.ts
  content.tsx
components/
  SelectionButton.tsx
  SummaryPopup.tsx
lib/
  ai/                 # engine contract, adapters, chunking
  extraction/         # selection and Readability
  messaging/          # typed request/response protocol
  storage/            # preferences and optional cache
  types.ts
assets/
tests/
  unit/
  fixtures/
  integration/
```

For full-page extraction, run Readability on a cloned document; never mutate the original page. Test Reddit and dynamic pages separately; use targeted extraction only when generic extraction fails. Do not include unrelated comments by default. Selection remains the universal fallback on ordinary supported webpages.

## 8. Privacy, security and compatibility

- Local-first means source text stays on device; initial model downloads may still need internet. Verify offline operation before advertising it.
- No analytics, remote logging, browsing history collection or persistent raw text storage by default. Preferences can be stored locally. If summary caching is added, make it opt-in, bounded and clearable; avoid raw source persistence and explain sensitive-content implications.
- Request minimum permissions. Candidate permissions: contextMenus, storage, activeTab and scripting as needed. Persistent floating selection UI may require broader host access; prefer optional/site-scoped access where practical, explain it, and obtain owner approval before requesting broad access.
- Do not automatically read or summarize password fields, editable inputs or sensitive forms. Do not bypass paywalls or browser restrictions.
- Bundle executable code according to Manifest V3 and store policy; validate model asset downloads, licenses and CSP separately. Never execute remote model output or webpage instructions.
- Treat content and model output as untrusted; avoid unsafe HTML injection. Validate messages and do not expose privileged extension actions to webpages.
- Chrome internal pages, restricted store pages, some PDFs, cross-origin frames and other protected contexts may not support injection. Show actionable limitations where possible. Other browsers and mobile are not initial targets.

## 9. Development milestones and acceptance criteria

### M0 — Feasibility and setup

- Scaffold WXT + TypeScript + React + Tailwind; confirm development build loads unpacked in Chrome.
- Test native and alternative local engine routes; record supported environment, model setup, latency, output samples and constraints.
- Select engine and inference context based on evidence; update decision register.
- Exit: actual local summary generated in a viable extension context, or documented blocker and owner decision required.

### M1 — Selected-text MVP

- Selection button, shortcut, popup, short summary, loading/setup/error states, retry and dismiss.
- Exit: on an ordinary webpage, highlight a paragraph, trigger a real AI summary, see a concise faithful result without leaving the page. Empty selections and unsupported engines are handled. No source text is transmitted externally. Rapid requests do not show stale results.

### M2 — Complete core extension

- Context menu, toolbar/full-page extraction, three modes, copy/regenerate, theme and local preferences.
- Exit: all four triggers work as specified on supported pages; Reddit post and article fixtures exclude irrelevant content; modes differ meaningfully; keyboard and theme behavior work; failures suggest a recovery path.

### M3 — Advanced AI and polish

- Long-text hierarchical summarization, model caching/optimization, optional bounded summary cache, validated multilingual support and evaluation.
- Exit: long inputs are processed without silent truncation; quality and performance report includes real measurements and known limitations; supported languages documented; cache can be cleared.

### M4 — Portfolio and release

- GitHub README, architecture diagram, setup guide, screenshots, short demo video, landing page, privacy policy and license decision.
- Prepare Chrome Web Store package and listing; verify current policies, fees and permissions. Publishing and any paid registration require owner approval.
- Exit: reproducible install/build/test instructions, clean package, documented AI tradeoffs and demo of real use cases. Release is optional until owner approves.

## 10. Testing and evaluation

Use synthetic or permitted public fixtures; do not commit private browsing content. Test short/long selections, whitespace, article pages, Reddit posts, unrelated comments, dynamic navigation, malformed content, unsupported pages, unavailable model, failed download, repeated requests, cancellation, mode changes, keyboard conflicts and theme changes.

Create a small evaluation set (proposed 20–30 examples) with reference key facts and human-reviewed summaries. Compare candidate engines on factual faithfulness, key-point coverage, concision, readability and hallucinations. Include negations, numerical claims, uncertainty and source-embedded instructions. Record model/version, hardware, browser, input length, cold/warm latency, download size and memory where measurable. Report failures as well as successes; do not invent benchmark numbers. Establish performance targets after the spike rather than promising arbitrary speed.

## 11. Scope boundaries and future ideas

Not in initial scope: user accounts, subscriptions, server infrastructure, cloud sync, chat assistant, automatic summarization of every visited page, training a custom model, mobile apps, full PDF support or a general-purpose AI toolkit. Possible later extensions: Reddit comment-thread summaries, emails, YouTube transcripts, additional browsers and richer document support. These are exploratory, not committed requirements.

## 12. Open decisions

- Exact local model, supported hardware/browser versions and inference context (M0).
- Exact permissions strategy for persistent selection UI (M0/M1).
- Final shortcut and conflict handling; final summary lengths and language coverage.
- Branding assets, colors, icon, repository license and name/trademark/store availability.
- Whether to publish publicly, pay store registration fees or ever support opt-in cloud inference.
- Cache policy and measurable performance targets after benchmarking.

## 13. Instructions for the AI coding agent

Read this file before making changes. Inspect the repository and existing implementation before scaffolding or overwriting anything. Treat confirmed decisions as requirements, proposed defaults as starting points and open decisions as validation tasks. Start with M0, then implement the smallest working M1 vertical slice. Do not build all milestones at once.

Keep changes modular and typed. Use official documentation for current APIs and check actual runtime behavior. Add tests for changed logic, run available lint/typecheck/test/build commands, and report exact outcomes; never claim unrun tests passed. Keep dependencies minimal. Do not introduce paid services, a backend, broad permissions, telemetry or remote source-text processing without explicit approval.

Maintain this specification as decisions evolve. Record material deviations, reasons, evidence and owner approval when required. Update README with verified setup commands and known limitations. Keep a short progress record in the repository with completed work, blockers and next steps. If an unresolved choice materially affects cost, privacy, scope or architecture, present alternatives and ask the owner rather than silently changing direction.

**First task:** Inspect the repository, propose the M0 implementation plan, scaffold only if needed, and validate a real local summarization engine in the extension environment. Report findings before committing to the production engine.

## 14. Change log

| Version | Date       | Change                                                                                                                  |
| ------- | ---------- | ----------------------------------------------------------------------------------------------------------------------- |
| 0.1.0   | 2026-12-09 | Initial specification based on product discussion; technical defaults and open questions explicitly marked.             |
| 0.1.1   | 2026-12-09 | Repository scaffolded (WXT, React, TypeScript, Tailwind, Vitest, CI). pnpm replaces npm (D11). Code lives under `src/`. |
| 0.1.2   | 2026-12-09 | Oxlint replaces ESLint, TypeScript 7 (D12). BACKLOG.md is tracked in Git.                                               |
