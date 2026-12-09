# TLDR Anywhere

> Summarize anything, anywhere.

A lightweight Chrome extension that summarizes selected text and articles in place, using on-device AI. No account, no API key, and source text stays on your device.

**Status:** early development. The extension scaffold builds; no summarization feature works yet. The local AI engine is still being evaluated (milestone M0 in [PROJECT_SPEC.md](PROJECT_SPEC.md)).

## Planned features

- Summarize highlighted text from a floating TL;DR button, a keyboard shortcut or the context menu
- Summarize the main article of a page from the toolbar icon
- Short, Key points and Detailed modes
- Local inference with the Chrome Summarizer API or Transformers.js

## Stack

WXT, Manifest V3, TypeScript (strict), React, Tailwind CSS, Vitest. pnpm and Node 24.

## Development

```bash
pnpm install
pnpm dev      # opens a dev browser with the extension loaded
pnpm check    # typecheck, lint, format check and unit tests
pnpm build    # production build in .output/chrome-mv3
```

To load a build manually, open `chrome://extensions`, enable Developer mode and choose **Load unpacked** with `.output/chrome-mv3`.

## Privacy

No analytics, no remote logging and no backend. Summaries are generated on device; the first run may download a model.
