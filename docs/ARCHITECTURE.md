# Architecture

How the extension is built today. The target design is in [SPEC.md](SPEC.md) section 7; update this file whenever layout, entrypoints, permissions or the AI engine change.

## Layout

```text
src/
  entrypoints/
    background.ts        service worker (empty until commands and menus land)
    spike/               M0 engine spike page (spike.html) and fixtures; not for release
    spike-probe.content.ts  M0 probe: Summarizer API in a content script, example.com only; not for release
  lib/
    ai/types.ts          Summarizer contract every engine adapter implements
    extraction/          text normalization (selection and Readability later)
  styles.css             Tailwind entry
scripts/spike.ts         runs the spike page in Playwright's Chromium (`pnpm spike`)
docs/                    specification, decisions, features, research
```

WXT generates the manifest from `wxt.config.ts` and the files in `src/entrypoints/`. Generated output goes to `.wxt/` (types) and `.output/` (builds); neither is committed.

## Manifest

- Manifest V3, Chrome desktop.
- Permissions: none.
- Host permissions: none. The spike probe content script matches `https://example.com/*` only (removed in S-05).
- Extension page CSP: `script-src 'self' 'wasm-unsafe-eval'` so ONNX Runtime can compile WASM.
- Cross-origin isolation (COOP `same-origin`, COEP `require-corp`) so WASM inference can use threads.
- `ort/`: ONNX Runtime's loader and WASM, copied by a hook in `wxt.config.ts` because MV3 forbids loading them from a CDN.

The CSP, isolation and `ort/` files exist for the Transformers.js spike and are removed in S-05 (D14).

## AI engine

Chrome Summarizer API (Gemini Nano), called from the content script (D07, D15). Every engine goes behind the `Summarizer` contract in `src/lib/ai/types.ts`, so the UI never depends on a browser-specific API. Spike results: [research/2026-12-09-m0-engine-spike.md](research/2026-12-09-m0-engine-spike.md). The Chrome Summarizer API only exists in window contexts, so inference cannot run in the service worker. It does work in a content script's isolated world (S-01). Gemini Nano follows instructions embedded in the source, so a grounding check flags suspicious summaries (D16).

## Tooling

| Concern    | Tool                                         |
| ---------- | -------------------------------------------- |
| Build      | WXT (Vite)                                   |
| Types      | TypeScript 7, strict                         |
| Lint       | Oxlint with type-aware rules (tsgolint)      |
| Format     | Prettier                                     |
| Unit tests | Vitest, files next to the code (`*.test.ts`) |
| CI         | GitHub Actions: `pnpm check`, `pnpm build`   |
