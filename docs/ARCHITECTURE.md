# Architecture

How the extension is built today. The target design is in [SPEC.md](SPEC.md) section 7; update this file whenever layout, entrypoints, permissions or the AI engine change.

## Layout

```text
src/
  entrypoints/
    background.ts        service worker (empty until commands and menus land)
  lib/
    ai/types.ts          Summarizer contract every engine adapter implements
    extraction/          text normalization (selection and Readability later)
  styles.css             Tailwind entry
docs/                    specification, decisions, features, research
```

WXT generates the manifest from `wxt.config.ts` and the files in `src/entrypoints/`. Generated output goes to `.wxt/` (types) and `.output/` (builds); neither is committed.

## Manifest

- Manifest V3, Chrome desktop.
- Permissions: none.
- Host permissions: none.

## AI engine

Not chosen yet. Every engine goes behind the `Summarizer` contract in `src/lib/ai/types.ts`, so the UI never depends on a browser-specific API. The M0 spike compares the Chrome Summarizer API and Transformers.js; its results go in `docs/research/`.

## Tooling

| Concern    | Tool                                         |
| ---------- | -------------------------------------------- |
| Build      | WXT (Vite)                                   |
| Types      | TypeScript 7, strict                         |
| Lint       | Oxlint with type-aware rules (tsgolint)      |
| Format     | Prettier                                     |
| Unit tests | Vitest, files next to the code (`*.test.ts`) |
| CI         | GitHub Actions: `pnpm check`, `pnpm build`   |
