# TLDR Anywhere

> Summarize anything, anywhere.

A lightweight Chrome extension that summarizes selected text and articles in place, using on-device AI. No account, no API key, and source text stays on your device.

**Status:** in development, not yet in the Chrome Web Store. The features below are built; checks on real pages and a quality evaluation are in progress. See [docs/FEATURES.md](docs/FEATURES.md) for what each feature does and how it was verified.

## Features

- Summarize highlighted text from a keyboard shortcut (Alt+S), the context menu or a floating TL;DR button on sites you allow
- Summarize the main article of a page from the toolbar icon, or with the shortcut when nothing is selected
- Long articles are summarized in parts, never cut off silently
- A warning when a summary may follow instructions hidden in the text
- One sentence, Short, Key points and Detailed modes, and an options page for the default mode and theme
- Optional saved summaries on your device, off by default and deletable
- Summaries in the language of the text: English, Spanish, Japanese, German and French
- Local inference with the Chrome Summarizer API (Gemini Nano); needs desktop Chrome on supported hardware

## How it works

```mermaid
flowchart LR
  trigger["Shortcut, menu,<br>toolbar icon or button"] --> background["Service worker"]
  background -->|injects on demand| script["Content script"]
  script --> text["Selected text or article<br>(Readability on a copy)"]
  text --> engine["Chrome Summarizer API<br>(Gemini Nano, on device)"]
  engine -->|long text: part by part| engine
  engine --> check["Grounding check"]
  check --> popup["Summary popup<br>(React in a shadow root)"]
```

The extension has no access to any page until you use it there, and nothing leaves the device. [ARCHITECTURE.md](docs/ARCHITECTURE.md) has the details.

## Getting started

Requirements: Node 24 and pnpm (the version pinned in `package.json`). With Corepack, `corepack enable` installs the right pnpm automatically.

```bash
pnpm install
pnpm dev      # opens a dev browser with the extension loaded
pnpm check    # typecheck, lint, format check and unit tests
pnpm build    # production build in .output/chrome-mv3
pnpm test:e2e # browser tests; first run: pnpm exec playwright install chromium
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
| [PRIVACY.md](docs/PRIVACY.md)                 | What is read, stored and sent, and permissions  |
| [STORE_LISTING.md](docs/STORE_LISTING.md)     | Draft text for the Chrome Web Store             |
| [BACKLOG.md](docs/BACKLOG.md)                 | Work queue and progress per milestone           |
| [research/](docs/research/)                   | Engine spikes, benchmarks and evaluations       |
| [AGENTS.md](AGENTS.md)                        | Instructions for AI coding agents               |

## Privacy

No analytics, no remote logging and no backend. Summaries are generated on device; the first run may download a model. See the [privacy policy](docs/PRIVACY.md).
