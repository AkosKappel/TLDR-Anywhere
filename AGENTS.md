# TLDR Anywhere

Local-first Chrome extension that summarizes selected text and articles in place (WXT, Manifest V3, React, TypeScript 7, Tailwind CSS). This file is the entry point for AI coding agents; `CLAUDE.md` points here. If a parent folder has its own `AGENTS.md` (the owner's workspace), read that too: its machine and git rules apply on that machine.

## Commands

pnpm only (`pnpm-lock.yaml`), Node 24 (`.node-version`).

| Command         | Does                                                                |
| --------------- | ------------------------------------------------------------------- |
| `pnpm dev`      | WXT dev browser with the extension loaded                           |
| `pnpm check`    | TypeScript, Oxlint (type-aware), Prettier check and Vitest          |
| `pnpm format`   | Prettier write                                                      |
| `pnpm build`    | Production extension in `.output/chrome-mv3`                        |
| `pnpm test:e2e` | Browser tests: builds with `--mode e2e`, real extension, fake model |

Run `pnpm check` after your last edit, right before each commit. Keep Vitest at `--maxWorkers=3` or fewer and Playwright at one worker.

## Docs

Read `docs/SPEC.md` and `docs/BACKLOG.md` before starting work. Every change keeps `docs/` current in the same commit:

| File                      | Update when                                                             |
| ------------------------- | ----------------------------------------------------------------------- |
| `docs/SPEC.md`            | Scope or requirements change (owner approval for confirmed decisions)   |
| `docs/DECISIONS.md`       | You choose between real alternatives: register row plus dated log entry |
| `docs/FEATURES.md`        | A feature works in a built extension: status and a Shipped entry        |
| `docs/ARCHITECTURE.md`    | Layout, entrypoints, permissions, messaging or the AI engine change     |
| `docs/TROUBLESHOOTING.md` | A problem took more than a few minutes to solve                         |
| `docs/BACKLOG.md`         | Work starts or finishes: status, date and commit; keep stable IDs       |
| `docs/research/`          | An investigation or benchmark finishes: `YYYY-MM-DD-topic.md`           |
| `docs/PRIVACY.md`         | Permissions, stored data or network use change                          |
| `README.md`               | Setup commands, features or known limitations change                    |

## Working rules

- Build the smallest working slice for the current milestone; do not build ahead.
- Treat confirmed decisions as requirements, proposed ones as defaults to validate. Ask the owner before anything that changes cost, privacy, scope or architecture.
- Check current official documentation and real runtime behavior before relying on an API.
- Never claim an unrun test passed, and record only real measurements, with hardware and browser.
- One backlog item per commit, with its tests and doc updates. Concise imperative commit messages, no AI attribution.

## Code conventions

- Source text never leaves the device. No telemetry, backend, paid service or cloud inference without owner approval.
- Keep the manifest free of permissions until a feature needs one, and record why in `docs/DECISIONS.md`.
- Browser-specific AI code stays behind the `Summarizer` contract in `src/lib/ai/types.ts`.
- Treat page text and model output as untrusted: render as text, never as HTML.
- Pure logic gets Vitest tests next to the file (`*.test.ts`); user flows get Playwright tests in `e2e/`.
- UI text is plain English: short sentences that tell the user what to do.
