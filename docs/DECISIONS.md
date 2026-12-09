# Decisions

Every product and technical decision, newest log entry last. IDs are stable; a reversed decision keeps its ID and gets a new entry that supersedes it.

**Status values:** Confirmed (owner approved, change only with owner approval) | Adopted (in use, may be revisited with evidence) | Proposed (default to make progress, still to validate) | Superseded.

## Register

| ID  | Decision                                                                | Status    | Date       |
| --- | ----------------------------------------------------------------------- | --------- | ---------- |
| D01 | Name: TLDR Anywhere                                                     | Confirmed | 2026-12-09 |
| D02 | Tagline: Summarize anything, anywhere.                                  | Confirmed | 2026-12-09 |
| D03 | Browser extension with the feature set in SPEC.md section 3             | Confirmed | 2026-12-09 |
| D04 | Portfolio project with real everyday utility                            | Confirmed | 2026-12-09 |
| D05 | Free-first, local-first, no mandatory backend or account                | Proposed  | 2026-12-09 |
| D06 | Chrome desktop first, Manifest V3, WXT, TypeScript, React, Tailwind CSS | Adopted   | 2026-12-09 |
| D07 | Chrome Summarizer API and Transformers.js as initial AI candidates      | Proposed  | 2026-12-09 |
| D08 | Alt+S default shortcut, configurable where supported                    | Proposed  | 2026-12-09 |
| D09 | Short, Key points and Detailed summary modes                            | Confirmed | 2026-12-09 |
| D10 | Start with selected-text summarization, then expand                     | Proposed  | 2026-12-09 |
| D11 | pnpm (pinned via `packageManager`) and Node 24                          | Adopted   | 2026-12-09 |
| D12 | Oxlint with type-aware rules instead of ESLint; TypeScript 7            | Adopted   | 2026-12-09 |
| D13 | Documentation in `docs/` with one file per concern, all tracked in Git  | Adopted   | 2026-12-09 |
| D14 | Transformers.js on CPU (WASM) is not the default engine                 | Proposed  | 2026-12-09 |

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
