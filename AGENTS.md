# TLDR Anywhere

Local-first Chrome extension that summarizes selected text and articles in place (WXT, Manifest V3, React, TypeScript, Tailwind CSS). The workspace rules in `~/projects/AGENTS.md` apply too; read them first if they are not already in your context.

## Commands

pnpm only (`pnpm-lock.yaml`), Node 24.

| Command       | Does                                                       |
| ------------- | ---------------------------------------------------------- |
| `pnpm dev`    | WXT dev browser with the extension loaded                  |
| `pnpm check`  | TypeScript, Oxlint (type-aware), Prettier check and Vitest |
| `pnpm format` | Prettier write                                             |
| `pnpm build`  | Production extension in `.output/chrome-mv3`               |

Run `pnpm check` after your last edit, right before each commit. This machine is also the live home server: run Vitest with `--maxWorkers=3` and keep Playwright at one worker.

## Docs

- `PROJECT_SPEC.md`: the product specification and decision register. Read it before changing anything. Confirmed decisions need owner approval to change; record material deviations in the decision register and change log.
- `BACKLOG.md`: committed progress record per milestone (unlike other workspace projects, it is tracked). Mark items done with the date and commit, keep stable IDs.

## Conventions

- One backlog item per commit, with its tests and doc updates in the same commit.
- Source text never leaves the device. No telemetry, backend, paid service or cloud inference without owner approval.
- Keep the manifest free of permissions until a feature needs one; record why in the spec.
- Browser-specific AI code stays behind the `Summarizer` contract in `src/lib/ai/types.ts`.
- Treat page text and model output as untrusted: render as text, never as HTML.
- Pure logic gets Vitest tests next to the file (`*.test.ts`).
- Never claim an unrun test or benchmark passed; record real measurements only.
