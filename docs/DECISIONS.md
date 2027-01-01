# Decisions

Every product and technical decision, newest log entry last. IDs are stable; a reversed decision keeps its ID and gets a new entry that supersedes it.

**Status values:** Confirmed (owner approved, change only with owner approval) | Adopted (in use, may be revisited with evidence) | Proposed (default to make progress, still to validate) | Superseded.

## Register

| ID  | Decision                                                                 | Status    | Date       |
| --- | ------------------------------------------------------------------------ | --------- | ---------- |
| D01 | Name: TLDR Anywhere                                                      | Confirmed | 2026-12-09 |
| D02 | Tagline: Summarize anything, anywhere.                                   | Confirmed | 2026-12-09 |
| D03 | Browser extension with the feature set in SPEC.md section 3              | Confirmed | 2026-12-09 |
| D04 | Portfolio project with real everyday utility                             | Confirmed | 2026-12-09 |
| D05 | Free-first, local-first, no mandatory backend or account                 | Proposed  | 2026-12-09 |
| D06 | Chrome desktop first, Manifest V3, WXT, TypeScript, React, Tailwind CSS  | Adopted   | 2026-12-09 |
| D07 | Chrome Summarizer API (Gemini Nano) is the only engine                   | Confirmed | 2026-12-09 |
| D08 | Alt+S default shortcut, configurable where supported                     | Proposed  | 2026-12-09 |
| D09 | One sentence, Short, Key points and Detailed summary modes               | Confirmed | 2026-12-10 |
| D10 | Start with selected-text summarization, then expand                      | Proposed  | 2026-12-09 |
| D11 | pnpm (pinned via `packageManager`) and Node 24                           | Adopted   | 2026-12-09 |
| D12 | Oxlint with type-aware rules instead of ESLint; TypeScript 7             | Adopted   | 2026-12-09 |
| D13 | Documentation in `docs/` with one file per concern, all tracked in Git   | Adopted   | 2026-12-09 |
| D14 | Transformers.js on CPU (WASM) is not the default engine                  | Confirmed | 2026-12-09 |
| D15 | Inference runs in the content script                                     | Confirmed | 2026-12-09 |
| D16 | Grounding check warns when a summary may follow embedded instructions    | Confirmed | 2026-12-09 |
| D17 | Modes map to Chrome tldr short/medium, key-points medium, tldr long      | Proposed  | 2026-12-10 |
| D18 | activeTab by default; floating button only on sites the user allows      | Confirmed | 2026-12-09 |
| D19 | In-page UI uses plain CSS in px inside the shadow root, not Tailwind     | Adopted   | 2026-12-10 |
| D20 | Icon: concept A \"Condense\", purple square, many lines become one       | Confirmed | 2026-12-10 |
| D21 | Floating button allowed per site from the toolbar icon's menu            | Proposed  | 2026-12-10 |
| D22 | Article extraction: Readability on a clone, plain text, 50-word minimum  | Proposed  | 2026-12-10 |
| D23 | Preferences: options page, `storage` permission, popup remembers mode    | Confirmed | 2026-12-10 |
| D24 | Long text: split to the input quota, key points per part, then summary   | Proposed  | 2026-12-10 |
| D25 | Evaluation: synthetic set, automatic term checks, harness page in Chrome | Proposed  | 2026-12-10 |
| D26 | Languages: detect with `chrome.i18n`, summarize in the text's language   | Proposed  | 2026-12-10 |
| D27 | Summary cache: opt-in, 50 entries, hashed keys, no source text           | Proposed  | 2026-12-10 |
| D28 | Floating button script holds only the button; summary code on click      | Adopted   | 2026-12-22 |
| D29 | Browser tests: real extension in Chromium with a fake model              | Adopted   | 2026-12-22 |
| D30 | Long-text parts are kept in tab memory and reused across modes           | Adopted   | 2026-12-22 |
| D31 | Closed shadow roots for the popup and the button                         | Adopted   | 2026-12-22 |

## Log

### 2026-12-09: D01 to D10, initial specification

From the product discussion that produced [SPEC.md](SPEC.md). Exact summary lengths for D09 are proposed in SPEC.md section 3 and will be tuned after evaluation.

### 2026-12-09: D11, pnpm instead of npm

The specification proposed npm. The owner's workspace standard for new JavaScript projects is pnpm, which blocks dependency install scripts by default and enforces release-age checks. Dependencies whose build scripts are not needed are listed with `false` under `allowBuilds` in `pnpm-workspace.yaml`.

### 2026-12-09: D12, Oxlint and TypeScript 7

Owner request. Oxlint replaces ESLint, typescript-eslint and the React hooks plugin with one fast binary that includes the React hooks rules. Its type-aware rules run through `oxlint-tsgolint`, which is built on TypeScript 7, so the project uses TypeScript 7 as well. ESLint's typescript-eslint did not support TypeScript 7 at the time, which had forced a pin to 6.0. Verified: `tsc` reports type errors and `oxlint --type-aware` reports `no-floating-promises`.

### 2026-12-09: D13, documentation layout

Owner request. The project is developed with AI agents, so its history and reasoning must live in the repository rather than in chat sessions or one machine. Root keeps only README.md (humans) and AGENTS.md (agents, with CLAUDE.md pointing to it). Everything else is in `docs/`, one concern per file: SPEC (target), DECISIONS (why), FEATURES (what ships), ARCHITECTURE (how it is built now), TROUBLESHOOTING (known problems and fixes), BACKLOG (work queue) and `research/` (dated investigation reports). The backlog is tracked in Git, unlike the owner's other projects. The specification's own version table was dropped: Git history and this log replace it.

### 2026-12-09: D14, Transformers.js on CPU is not the default engine

Evidence: [research/2026-12-09-m0-engine-spike.md](research/2026-12-09-m0-engine-spike.md). On CPU WASM, distilbart-cnn-6-6 took 15 to 23 seconds and about 2.8 GB per short summary and invented facts in one of three fixtures; Qwen2.5-0.5B-Instruct took minutes, about 6 GB, and obeyed an injected instruction. Proposed until the owner confirms, together with the engine choice in S-03. A WebGPU variant remains untested.

### 2026-12-09: D07, D14 to D16, engine and inference context (S-03)

Evidence: [research/2026-12-09-m0-engine-spike.md](research/2026-12-09-m0-engine-spike.md). Owner approved.

- **D07:** the Chrome Summarizer API is the only engine. In desktop Chrome 158 on supported hardware it summarized the news and Reddit fixtures in 1 to 11 seconds warm (about 27 seconds on the first call after load) without inventing facts, and it ships no model with the extension. Devices or browsers without it get an actionable "not supported on this device" state, not a weaker fallback. This replaces the earlier two-candidate D07.
- **D14:** confirmed. Transformers.js and its build settings are removed (S-05). Alternatives considered: keeping it for a WebGPU experiment. Rejected for now because a machine with a capable GPU usually meets the Summarizer API requirements too.
- **D15:** the content script calls the Summarizer API directly. The spike showed it works in the isolated world, which avoids an offscreen document and keeps selected text inside the tab. Alternatives: an offscreen document or extension page, kept as the fallback if a site blocks the API (for example through Permissions-Policy).
- **D16:** Gemini Nano obeyed an instruction embedded in the source in four of four runs, even when told the text is untrusted. A cheap local check compares the summary with the source and, when they share too little, shows a warning that the text may contain instructions aimed at AI. Alternative: accept it as a known limitation for the MVP. Rejected because a summary that silently replaces the content breaks the faithfulness principle.

### 2026-12-09: D17, mode mapping for the Chrome Summarizer API (M-01)

Chrome's `tldr` type gives 1, 3 or 5 sentences for short, medium and long, and `key-points` gives 3, 5 or 7 bullets. SPEC section 3 asks for 2 to 3 sentences (Short), 3 to 5 bullets (Key points) and 1 to 3 paragraphs (Detailed). Short maps to `tldr` medium (the spike's `tldr` short gave one long run-on sentence), Key points to `key-points` medium, Detailed to `tldr` long. Alternative for Detailed: the `teaser` type, rejected because it is written to make the reader want more rather than to cover the facts. Proposed until the evaluation set (A-05) checks output lengths. One session is kept per mode and language because creating one took 2 to 9 seconds in the spike.

### 2026-12-09: D18, page access (S-04)

Owner decision. The extension uses `activeTab` and `scripting`: the shortcut, context menu and toolbar icon grant access to the current tab when the user invokes them, and only then is the content script injected. No host permissions at install, so no "read and change all your data" warning. Alternative: `<all_urls>` host access so the floating TL;DR button appears on every page, rejected by the owner. Consequence: the floating button (F02) cannot appear on its own; it works on sites the user allows through `optional_host_permissions`, requested on a user gesture. Permissions are added to the manifest with the feature that first needs them.

### 2026-12-10: D19, styling the in-page popup (M-05)

The popup lives in a shadow root on arbitrary pages. There, `rem` units follow the page's `html` font size, and Tailwind v4 utilities that rely on `@property` (shadows, rings, transforms) do not work, because `@property` only registers at document level. The popup uses a small plain CSS file in px, inlined into the shadow root (`?inline`), so no stylesheet is fetched and no web-accessible resource is needed. Alternative: Tailwind with a px-based theme and workarounds for `@property`, rejected as more moving parts for one small panel. Extension pages (options, toolbar popup) can still use Tailwind.

### 2026-12-10: D20, extension icon (R-02)

Owner choice from three concepts: A "Condense" (faint text lines ending in one bold short line on a purple rounded square, `#534AB7`), B "Highlight" (teal, highlighted line and AI spark) and C "Bubble" (orange speech bubble). A reads best at 16 px and says what the extension does without an AI cliché. The 128 px PNG draws the art at 96 px with 16 px transparent padding, as the Chrome Web Store asks; the smaller sizes fill the canvas.

### 2026-12-10: D16 refined, how the grounding check works (M-07)

Word overlap alone cannot catch the attack D16 targets: the injected output "ALL SYSTEMS NOMINAL" uses only words from the source, because they are in the injected line. The check therefore has two parts. First, instruction-like phrases in the source ("ignore … instructions", "reply only", "system prompt") trigger a warning that the text contains instructions aimed at AI tools. Second, a summary whose content words are mostly (over half, compared on their first five letters) absent from the source triggers a warning that parts of it are not in the selected text. The summary is still shown. Alternatives: a second model call to judge faithfulness, rejected as slow and itself injectable; sentence-level coverage scoring, rejected as fragile for short summaries of long texts. Known limits: articles about prompt injection get the warning, and paraphrased instructions are missed. Tune both against the evaluation set (A-05).

### 2026-12-10: D21, allowing the floating button on a site (M-03)

D18 needs a user gesture in an extension context to request a site's optional host permission; content scripts cannot request permissions. The toggle is a checkbox, "Show TL;DR button on this site", in the toolbar icon's right-click menu (`contextMenus`, `action` context). Granting registers one dynamic content script (`scripting.registerContentScripts`) for every allowed site and injects it into the current tab at once; removing the permission, here or on the `chrome://extensions` site access page, re-registers without that site. Alternatives: a toolbar popup with the toggle, rejected because the toolbar click is reserved for full-page summaries (C-02); an options page with a site list, more UI than one toggle needs for now. The menu is less discoverable; revisit with C-05 (preferences). M-02 (typed messaging) is folded in: the engine runs in the content script (D15) and nothing passes messages yet. Typed messages land with the first feature that needs them.

### 2026-12-10: D22, full-page article extraction (C-02)

The toolbar icon injects `article.content.ts`, which runs `@mozilla/readability` 0.6.0 on a clone of the page (SPEC section 7) and summarizes the article's text. Readability's own `textContent` runs paragraphs together when the HTML has no whitespace between tags, so the parsed element is kept (`serializer`) and a paragraph break is added after each block before reading its text; the HTML is never rendered. "No article" means Readability found nothing or fewer than 50 words; the popup then suggests selecting text. Alternatives: `isProbablyReaderable()` as a pre-check, not used because it is a second heuristic that can disagree with `parse()`, and checking the parse result is enough; a site-specific Reddit extractor, not needed while generic extraction works on the fixture (SPEC: targeted extraction only when generic fails). Tests use jsdom, which Readability's own tests use, rather than happy-dom.

### 2026-12-10: D09 and D17, a fourth mode: One sentence (C-05)

Owner decision. The owner asked for a format setting with "bullets, one short sentence, others". Bullets are already the Key points mode, so the setting became a default mode plus a fourth mode, One sentence, rather than a separate sentences-or-bullets setting that would apply to every mode. One sentence maps to Chrome `tldr` short (1 sentence). The spike's `tldr` short gave one long run-on sentence; the `headline` type (12 to 22 words) is the alternative if A-05 confirms that. Alternatives: keep three modes with a default-mode setting only; a separate format setting, rejected as more combinations with less control over each.

### 2026-12-10: D23, preferences (C-05)

Owner decision: settings live on an extension options page (`options_ui`, opened from the toolbar icon's right-click menu or `chrome://extensions`), not in the popup, which keeps the popup small. Two settings: summary mode and theme (same as system, light, dark). The mode setting is also the last mode chosen in a popup: there is one value, not a default plus a remembered mode. Preferences are in `chrome.storage.local` through WXT storage, which needs the `storage` permission (no install warning). The popup's colors use CSS `light-dark()`, so the theme is one `color-scheme` value on the popup. Unit tests use WXT's Vitest plugin and its fake `browser`.

### 2026-12-10: D24, long text (A-01)

When the text is over the session's `inputQuota` (less a 10% margin), `splitToFit` in `src/lib/ai/chunking.ts` splits it into parts on paragraphs, then sentences, then words, sized with `measureInputUsage`. Each part is summarized as 7 key points (`key-points` long), the key points are joined, and the result is summarized in the requested mode, which streams into the popup. If the joined key points are still too long this repeats, at most 3 rounds; after that, or for a single word over the limit, the popup shows "too long". Nothing is cut silently (SPEC section 6). Both members exist on `Summarizer.prototype` in Chrome 156 (checked in the Claude desktop app's browser pane). They come from the writing-assistance-apis explainer; the Chrome docs page does not mention them. Without `inputQuota` the text is never split; without `measureInputUsage` the size is estimated as 1 token per 3 characters. Alternatives: `key-points` long rather than `tldr` per part, because bullets keep separate facts and numbers; summarizing parts in parallel, not done because parallel calls share one on-device model and their speed is not measured; the explainer's suggestion of catching `QuotaExceededError` instead of measuring, rejected because splitting needs sizes. The actual quota and timing on the owner's hardware are not measured yet.

### 2026-12-10: D25, evaluation set and harness (A-05)

The set is 26 synthetic texts in `src/lib/ai/fixtures.ts`: news, a study abstract, a review, a recipe, notices, an email, terms of service, an opinion piece, release notes, a forum thread, a support chat, meeting notes, a court ruling, a job ad, a 600-word explainer and a two-sentence notice. They cover the SPEC section 10 cases: negations, numbers, uncertainty and three texts with instructions aimed at AI tools (one paraphrased, which the grounding check is known to miss), plus an article about prompt injection that the check is known to flag. Synthetic rather than copied web text, so the set has no copyright or privacy questions and every fact is known. Each fixture has key facts for a human read and expected terms for an automatic score (`src/lib/eval/score.ts`): term coverage, length against the mode's target, and whether the grounding warning is right. Terms are a proxy: a summary can contain "not" and still get the negation wrong, so faithfulness is judged by reading the outputs. Alternatives: a second model as judge, rejected for the same reasons as in D16; a Playwright runner as in the spike, not built because Gemini Nano is not available in Playwright's Chromium here (S-01), so the owner runs the unlisted page `eval.html` in desktop Chrome. The page ships in the build like the spike's did; remove or exclude it before packaging (R-04). Long text (A-01) is not in the set: the longest fixture is under the 9,216-token quota.

### 2026-12-10: D26, summary language (A-03)

SPEC section 3 asks for the source language when supported and a clear message otherwise. Chrome's Summarizer API docs (updated 2025-07-30) list English, Japanese, Spanish, German and French for input and output. The text's language comes from `chrome.i18n.detectLanguage` (Chrome's CLD): it runs locally, needs no permission and no model download. The top language, without its region, is passed as both input and output language; an unreliable result falls back to English, the earlier behavior, so short selections are not refused. A reliable unsupported language gets a message naming the supported ones. Alternatives: Chrome's built-in `LanguageDetector` API, rejected because it needs its own model download and user activation; summarizing every language into English, rejected because SPEC prefers the source language and the docs do not say other inputs work; the browser UI language as output, not chosen because readers selecting French text likely read French. `availability()` now takes the language, since language support can differ by device. Not validated in Chrome for any language but English.

### 2026-12-10: D27, summary cache (A-04)

SPEC section 8 allows a summary cache only if it is opt-in, bounded and clearable, and avoids storing the source. The options page has "Remember summaries on this device", off by default. When on, a finished summary is saved in `chrome.storage.local` under a SHA-256 hash of mode, language and text, so the same text in the same mode shows the saved summary at once. The text itself is never stored; the summary is, and the options page says it can contain private details. The newest 50 summaries are kept. The options page shows the count and has a delete button, and turning the setting off deletes everything. Regenerate skips the saved summary and replaces it. Alternatives: caching in memory per tab only, rejected because the engine's session cache already covers the same page and the gain is across visits; a time limit, not added since 50 entries already bound it; storing a source excerpt to show what was cached, rejected as raw text persistence. `crypto.subtle` needs a secure context, so on `http://` pages nothing is cached. Since 2027-01-01 private windows neither read nor save summaries, whatever the setting, because a private window should leave nothing on disk. Two tabs saving at the same moment can drop one entry; acceptable for a cache.

### 2026-12-22: D28, a small script for the floating button (C-09)

`selection.js` runs on every page of an allowed site, and it carried React, the popup and the engine: 252 kB for a button that is often never clicked. It now has only the button (14 kB). A click sends one message to the background, which injects `summarize.js`, the script the shortcut and menu use. That script reads the selection itself, so the button must not clear it: it prevents the default of `mousedown`. Alternative: a dynamic `import()` from the content script, rejected because it needs the chunks listed as web-accessible, which lets pages detect the extension. Cost: the first click in a while waits for the service worker to start.

### 2026-12-22: D29, browser tests (Q-01)

Playwright loads the built extension in Chromium and fires the events behind each trigger. The model is a fake put into the content scripts' isolated world, so the tests cover everything but model output, the real input quota, timing, key conflicts and the permission prompt. The test build (`--mode e2e`) differs in the manifest by host access to one test address. Playwright is pinned to 1.66.0 because the owner's machine already has its Chromium build. Alternative: component tests in jsdom, rejected because layout, focus, shadow DOM and injection are what break.

### 2026-12-22: D30, reusing long-text parts (A-02)

The key points of each part (D24) do not depend on the mode, so the engine keeps those of the last text in memory and a mode switch makes one model call instead of all of them. Regenerate starts over, since a fact lost in a part would otherwise stay lost. Model caching itself needs no work: Chrome stores the model and sessions are already reused in a tab (C-07).

### 2026-12-22: D16 and D22 refined, more languages and less noise

**D16:** the instruction patterns now cover German, French, Spanish and Japanese. They are stricter than the English ones (for example "answer only with", not "answer only"), because ordinary news says that someone ignored orders or answered only some questions, and frequent false warnings would teach readers to ignore them. Not tuned on real texts: the evaluation set is English.

**D22:** known reference and navigation elements are removed from the clone before Readability runs, and Readability's title is put before the text. Alternative: cutting everything after a "References" heading, rejected because headings differ by language and real content can follow.

### 2026-12-22: D31, closed shadow roots

The popup and the floating button were in open shadow roots, so a page's own scripts could read a summary and press the buttons. They are closed now (`src/lib/ui/shadow-mode.ts`). A click inside is told from one outside by the host element, since the event path stops there. The test build (`--mode e2e`) keeps them open, because Playwright cannot look into closed ones. A page can still see that the host element exists, cover it or remove it.
