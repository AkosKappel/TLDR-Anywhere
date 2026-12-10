# TLDR Anywhere

> Summarize anything, anywhere.

A lightweight Chrome extension that summarizes selected text and articles in place, using on-device AI. No account, no API key, and source text stays on your device.

**Status:** early development. The extension scaffold builds; no summarization feature works yet. The engine is chosen: the Chrome Summarizer API (milestone M0); the selected-text MVP (M1) is next. See [docs/BACKLOG.md](docs/BACKLOG.md) for progress.

## Planned features

- Summarize highlighted text from a floating TL;DR button, a keyboard shortcut or the context menu
- Summarize the main article of a page from the toolbar icon
- One sentence, Short, Key points and Detailed modes, and an options page for the default mode and theme
- Optional saved summaries on your device, off by default and deletable
- Summaries in the language of the text: English, Spanish, Japanese, German and French
- Local inference with the Chrome Summarizer API (Gemini Nano); needs desktop Chrome on supported hardware

## Getting started

Requirements: Node 24 and pnpm (the version pinned in `package.json`). With Corepack, `corepack enable` installs the right pnpm automatically.

```bash
pnpm install
pnpm dev      # opens a dev browser with the extension loaded
pnpm check    # typecheck, lint, format check and unit tests
pnpm build    # production build in .output/chrome-mv3
```

To load a build manually, open `chrome://extensions`, enable Developer mode and choose **Load unpacked** with `.output/chrome-mv3`.

## Documentation

| Document                                      | Contents                                        |
| --------------------------------------------- | ----------------------------------------------- |
| [SPEC.md](docs/SPEC.md)                       | Product vision, requirements, UX and milestones |
| [DECISIONS.md](docs/DECISIONS.md)             | Decision register and dated rationale           |
| [FEATURES.md](docs/FEATURES.md)               | What the extension does today and its limits    |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md)       | Code layout, manifest, AI engine and tooling    |
| [TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md) | Known problems and fixes                        |
| [BACKLOG.md](docs/BACKLOG.md)                 | Work queue and progress per milestone           |
| [research/](docs/research/)                   | Engine spikes, benchmarks and evaluations       |
| [AGENTS.md](AGENTS.md)                        | Instructions for AI coding agents               |

## Privacy

No analytics, no remote logging and no backend. Summaries are generated on device; the first run may download a model.
