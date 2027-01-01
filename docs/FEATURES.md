# Features

What the extension does today. A feature appears under **Shipped** only once it works in a built extension; requirement IDs (F01 to F16) come from [SPEC.md](SPEC.md) section 3.

## Status

| ID  | Feature                                        | Milestone | Status  |
| --- | ---------------------------------------------- | --------- | ------- |
| F01 | Summarize highlighted text                     | M1        | Partial |
| F02 | Floating TL;DR button near selection           | M1        | Partial |
| F03 | Keyboard shortcut                              | M1        | Partial |
| F04 | In-page summary popup                          | M1        | Partial |
| F05 | Context menu Summarize                         | M2        | Partial |
| F06 | Toolbar icon summarizes the current article    | M2        | Partial |
| F07 | Full article extraction                        | M2        | Partial |
| F08 | One sentence, Short, Key points, Detailed      | M2        | Partial |
| F09 | Copy, regenerate and dismiss                   | M1/M2     | Partial |
| F10 | Loading, model setup, progress and errors      | M1/M2     | Partial |
| F11 | Light/dark mode and preferences                | M2        | Partial |
| F12 | Long-text chunking and hierarchical summaries  | M3        | Partial |
| F13 | Local inference optimization and model caching | M3        | Planned |
| F14 | Multilingual support where validated           | M3        | Partial |
| F15 | Repeated-summary caching                       | M3        | Partial |
| F16 | Model quality and performance evaluation       | All       | Partial |

## Shipped

### F03: Keyboard shortcut, first slice (2026-12-10, M-04)

- **Behavior:** select text on a page and press Alt+S (change it at `chrome://extensions/shortcuts`). A Short summary appears in the in-page popup (F04).
- **Code:** `src/entrypoints/background.ts` (command, injection), `src/entrypoints/summarize.content.ts` (selection), `src/lib/ui/show-summary.tsx` (engine call), `wxt.config.ts` (permissions, command).
- **Limits:** does not run on `chrome://` pages or the Chrome Web Store. Alt+S conflicts with other extensions or sites are not checked.
- **Verified by:** owner run in Chrome 158 on Windows: a Wikipedia paragraph about nuclear chain reactions summarized faithfully in 8.7 s. Empty selection and `chrome://` pages not checked yet.

<!--
Entry template, newest last:

### F01: Summarize highlighted text (2026-mm-dd, abc1234)

- **Behavior:** what the user does and sees.
- **Code:** main files.
- **Limits:** pages, languages or inputs where it does not work.
- **Verified by:** tests and manual or browser checks.
-->

### F04: In-page summary popup (2026-12-10, M-05)

- **Behavior:** after the shortcut, a TL;DR panel opens below the selection (above it near the bottom of the window), shows "Summarizing…", then streams the summary in as Chrome writes it. Escape or × closes it and returns focus. A new shortcut press replaces the open panel. Follows the system dark mode.
- **Code:** `src/components/SummaryPopup.tsx`, `src/components/summary-popup.css`, `src/lib/ui/place-popup.ts`, `src/lib/ui/show-summary.tsx`.
- **Limits:** fixed position: it stays in place when the page scrolls.
- **Verified by:** unit tests for placement; owner run in Chrome 158 on a Wikipedia page in dark mode (summary shown below the selection). Escape, ×, flipping above and replacing not yet checked manually.

### F10: Setup, progress and errors, MVP part (2026-12-10, M-06)

- **Behavior:** if Chrome still needs its AI model, the popup explains the one-time download (about 4 GB) and offers **Download model**, then shows a progress bar. Unsupported devices get the hardware requirements. Errors say what to do (shorter selection, English text, another page) and offer **Try again** when it can help. Clicking outside, Escape or × closes the popup and cancels the request; a model download already running continues in Chrome.
- **Code:** `src/lib/ui/show-summary.tsx`, `src/components/SummaryPopup.tsx`, `src/lib/ai/errors.ts`, `src/lib/ai/chrome-summarizer.ts` (download progress).
- **Limits:** text too long even after splitting (A-01, D24) fails with "too long". Model state is not shown outside the popup.
- **Verified by:** unit tests for error mapping and download progress; owner run in Chrome 158: summary, click-outside dismiss, too-long selection and cancel during loading. Setup, download and unsupported states not checked manually.

### C-07: Streaming summaries (2026-12-10)

- **Behavior:** the summary appears piece by piece under "Writing the summary…", then "Summary ready." Repeated shortcut presses in one tab reuse the model session and start faster.
- **Code:** `src/lib/ai/chrome-summarizer.ts` (`summarizeStreaming`, `onText`), `src/components/SummaryPopup.tsx`, `src/lib/ui/show-summary.tsx`.
- **Limits:** Chrome streams new pieces of text (checked in Chrome 158); if a future version streams the text so far, the adapter would repeat text.
- **Verified by:** unit tests for streaming, session reuse, cancel and recovery; owner run in Chrome 158: streaming, several summaries in one tab, cancel while streaming then summarize again.

### M-07: Warning for summaries that may follow embedded instructions (2026-12-10)

- **Behavior:** when the selected text contains instructions aimed at AI tools, or the summary is mostly not in the selected text, an amber warning appears above the summary and the status says "Summary ready, with a warning." The summary is still shown.
- **Code:** `src/lib/ai/grounding.ts`, `src/components/SummaryPopup.tsx`.
- **Limits:** phrase patterns cover the five summary languages, narrower outside English, and miss paraphrased instructions; texts that discuss prompt injection get the warning too.
- **Verified by:** unit tests on real faithful outputs from the M0 spike and on injected and off-topic examples; owner run in Chrome 158 on the embedded-instruction text, where the model replied "ALL SYSTEMS NOMINAL" and the warning appeared.

### F02: Floating TL;DR button (2026-12-10, M-03)

- **Behavior:** right-click the toolbar icon and tick **Show TL;DR button on this site**, then allow access to that site. After selecting 8 or more words, a TL;DR button appears below the selection; clicking it opens the summary popup (F04) without moving focus. Unticking the box turns the button off from the next page load.
- **Code:** `src/entrypoints/selection.content.ts`, `src/components/floating-button.css`, `src/entrypoints/background.ts` (site menu, script registration), `src/lib/site-access.ts`, `wxt.config.ts` (permissions).
- **Limits:** only on sites the user allows, one at a time (D18, D21). Hides when the page scrolls. The menu checkbox follows the last focused window. Does not run on `chrome://` pages, the Chrome Web Store or local files.
- **Verified by:** unit tests for site patterns; service worker smoke test in headless Chromium (menu created, script registration accepted); owner run in Chrome: allowing a site and summarizing from the button work.

### F05: Context menu Summarize (2026-12-10, C-01)

- **Behavior:** select text, right-click and choose **Summarize with TLDR Anywhere**. The summary opens in the in-page popup (F04), as with Alt+S. Works on any page, with no site access needed.
- **Code:** `src/entrypoints/background.ts` (menu item, injection shared with Alt+S), `src/entrypoints/summarize.content.ts`.
- **Limits:** does not run on `chrome://` pages or the Chrome Web Store. Selections in frames from another site are not read; the toolbar icon then shows "!".
- **Verified by:** browser test (Chromium, fake model). Not yet run in Chrome.

### F06 and F07: Toolbar icon summarizes the article (2026-12-10, C-02)

- **Behavior:** click the toolbar icon. The page's main article (not menus, sidebars, footers or Reddit comments) is summarized in the popup at the top right of the window, whatever is selected. If no article is found, the popup says to select text and use the right-click menu.
- **Code:** `src/lib/extraction/article.ts` (Readability on a clone, D22), `src/entrypoints/article.content.ts`, `src/entrypoints/background.ts` (toolbar click).
- **Limits:** long articles are summarized in parts (F12), which is slower. The Wikipedia page "Nuclear chain reaction" extracts to 5,376 words. Image captions and "External links" lists are included. Dynamic pages are read as they are at the click.
- **Verified by:** unit tests on synthetic news and new-Reddit pages (article kept with paragraph breaks; navigation, sidebar, footer and comments dropped; page unchanged; no article gives null). Extraction run on the real Wikipedia page above in jsdom: no navigation or footer text. Real Reddit pages not checked (Reddit refuses scripted fetches). Not yet run in Chrome.

### F08: One sentence, Short, Key points and Detailed modes (2026-12-10, C-03)

- **Behavior:** the popup has four buttons: One sentence, Short (3 sentences), Key points (5 bullets) and Detailed (5 sentences), mapped as in D17. A popup opens in the last mode chosen (Short at first). Choosing another mode cancels the running summary and summarizes the same text again in the new mode. The buttons are hidden during model setup and on unsupported devices.
- **Code:** `src/components/SummaryPopup.tsx` (buttons), `src/lib/ui/show-summary.tsx` (cancel and rerun), `src/lib/ai/chrome-summarizer.ts` (mode mapping, one session per mode).
- **Limits:** the first use of each mode creates a new Chrome session, which took 2 to 9 s in the spike.
- **Verified by:** `pnpm check` and `pnpm build`. Not yet run in Chrome, so how different the modes' outputs are is not checked.

### F09: Copy and regenerate (2026-12-10, C-04)

- **Behavior:** a finished summary has **Copy** and **Regenerate** buttons. Copy puts the summary text on the clipboard and changes to "Copied". If the page blocks the clipboard, the popup says to select the summary and press Ctrl+C. Regenerate summarizes the same text again in the current mode. Dismiss and Try again shipped with M-06.
- **Code:** `src/components/SummaryPopup.tsx`, `src/lib/ui/show-summary.tsx`.
- **Limits:** copy uses `navigator.clipboard` from the content script, which needs an https page whose policy allows clipboard writes. Whether Regenerate gives a different summary is not checked: Chrome's Summarizer API has no setting for randomness.
- **Verified by:** `pnpm check` and `pnpm build`. Not yet run in Chrome.

### F11: Theme and preferences, plus the One sentence mode (2026-12-10, C-05)

- **Behavior:** right-click the toolbar icon and choose **Options**. Choose the summary mode popups open in (One sentence, Short, Key points, Detailed) and the theme (same as system, light, dark); each change saves at once. Choosing a mode in a popup also changes the saved mode. The popup has a fourth mode button, One sentence.
- **Code:** `src/entrypoints/options/`, `src/lib/preferences.ts`, `src/components/summary-popup.css` (`light-dark()` colors), `src/lib/ui/show-summary.tsx`.
- **Limits:** the theme applies when a popup opens, not to one already open, and not to the options page, which follows the system. The floating TL;DR button has one color in both themes.
- **Verified by:** unit tests for reading, validating and saving preferences (fake `browser`) and for the One sentence mapping; `pnpm check` and `pnpm build` (manifest has `storage` and `options_ui`). Not yet run in Chrome.

### F12: Long text in parts (2026-12-10, A-01)

- **Behavior:** text over Chrome's input limit is split into parts on paragraph and sentence boundaries. The popup shows "Long text: summarizing part 2 of 5…" while each part becomes key points, then the final summary streams in as usual. Works for selections and the toolbar's article summary, in every mode.
- **Code:** `src/lib/ai/chunking.ts` (splitting), `src/lib/ai/chrome-summarizer.ts` (rounds, D24), `src/components/SummaryPopup.tsx` (part progress).
- **Limits:** each part is a separate model call, so long pages take several times longer; timing is not measured. Text still too long after 3 rounds fails with "too long". Facts can be lost between the key points of a part and the final summary; the grounding check (D16) still compares the final summary with the full text.
- **Verified by:** unit tests for splitting (no text dropped or reordered, every part within the limit) and for the adapter's rounds with a stubbed API (part calls, progress, final summary, too-long failure). `inputQuota` and `measureInputUsage` exist in Chrome 156. Not yet run on a long page in Chrome.

### F14: Summaries in the language of the text (2026-12-10, A-03)

- **Behavior:** the text's language is detected on the device. English, Spanish, Japanese, German and French text is summarized in that language. Other languages show "This text looks like Hungarian. TLDR Anywhere can summarize English, Spanish, Japanese, German and French text." When detection is unsure (short or mixed text), English is used, as before. The popup's own text stays English.
- **Code:** `src/lib/ai/language.ts` (choice and message), `src/lib/ui/show-summary.tsx` (detection with `chrome.i18n.detectLanguage`), `src/lib/ai/grounding.ts` (Japanese gets only the instruction check).
- **Limits:** the language list comes from Chrome's docs, not from a run: no language other than English has been summarized in Chrome yet, so quality is unknown ("where validated" in SPEC is still open). Japanese summaries get no word-overlap check. A language Chrome has not installed may start a download; on a device without it, the popup says Chrome cannot summarize this language yet.
- **Verified by:** unit tests for the language choice, the message and the Japanese grounding case. Not run in Chrome.

### F15: Saved summaries, opt-in (2026-12-10, A-04)

- **Behavior:** on the options page, "Remember summaries on this device" (off by default). When on, summarizing the same text in the same mode again shows the saved summary at once; Regenerate makes a new one and saves it instead. Up to 50 summaries, newest kept. "Delete saved summaries (n)" deletes them all, and so does turning the setting off.
- **Code:** `src/lib/summary-cache.ts`, `src/lib/ui/show-summary.tsx`, `src/entrypoints/options/main.tsx` (D27).
- **Limits:** not used in private windows, where the chosen mode is not saved either. Not available on `http://` pages (no `crypto.subtle`). A changed mode mapping still shows older saved summaries until they are deleted or regenerated.
- **Verified by:** unit tests with WXT's fake storage (hashed keys, no source text in storage, replace, the 50-entry limit, delete, malformed data) and preference parsing. Not run in Chrome.

### C-06: Movable summary panel (2026-12-22)

- **Behavior:** drag the panel by its header, or focus the grip button left of the title and press the arrow keys (24 px each). The panel always stays inside the window, and once moved it stays where it was put while the summary grows, instead of going back to the selection.
- **Code:** `src/components/SummaryPopup.tsx` (pointer and key handlers), `src/lib/ui/place-popup.ts` (`clampPopup`, `nudge`), `src/components/summary-popup.css`.
- **Limits:** the position is not remembered: the next panel opens at its selection again.
- **Verified by:** unit tests for the limits and the arrow keys; the component driven by Playwright in headless Chromium on a test page (drag, growing summary, arrow keys without page scroll, drag past the edge, ×). Not yet run as an extension in Chrome.

### Q-01: Browser tests (2026-12-22)

- **Covers:** every trigger, the setup, download, error, unsupported and no-article states, mode switching, copy, regenerate focus, drag limits, small windows, long text in parts, German and Japanese pages, options, saved summaries and blocked pages, in the built extension with a fake model (D29). For F02 to F12, F14 and F15 this replaces "not yet run" for the extension's own behavior; the real model, its quota and timing still need Chrome.

### C-08: Popup accessibility and robustness (2026-12-22)

- **Behavior:** focus stays in the popup when a pressed button disappears (Regenerate, Try again, Download model) and returns to the page without scrolling it. Keys typed in the popup do not trigger the page's shortcuts, and Escape closes only the popup. Key points are a real list. The summary is marked with its own language and the popup with English, for screen readers. "Summary copied." and "Saved summary." are announced. The popup fits narrow and zoomed windows, its header stays in view while scrolling, and high contrast mode shows the chosen mode.
- **Fixed:** two quick triggers could open two popups. A popup opened during a model download showed no progress. Closing a popup while its session was created still sent the text to the model.
- **Verified by:** browser and unit tests; screenshots in light, dark and high contrast. Not checked with a screen reader.

### C-09: Triggers (2026-12-22)

- **Behavior:** Alt+S with nothing selected summarizes the article (SPEC section 3). Alt+S and the menu item also read selections inside frames of the same site. On pages where the extension cannot run, the toolbar icon shows "!" and its tooltip says so. The floating button's script went from 252 kB to 14 kB per page (D28).
- **Limits:** in a small frame, the popup is limited to that frame.
- **Verified by:** browser tests.

### C-10: Options page (2026-12-22)

- **Behavior:** shows the current shortcut, says when none is set, and links to Chrome's shortcut page.
- **Fixed:** in dark mode the labels were almost invisible (light text on a white page).
- **Verified by:** browser tests and a dark mode screenshot.

### A-02: Faster long text, and Japanese (2026-12-22)

- **Behavior:** switching mode on a long text reuses its parts (D30). Japanese articles and selections are recognized (words were counted by spaces) and long Japanese text splits on its own sentence marks.
- **Verified by:** unit and browser tests with a fake model. Real time saved is not measured.

### C-02: Article extraction on real sites (2026-12-22)

- **Behavior:** the article's title is included. Citation marks, reference lists, edit links and link boxes are left out.
- **Verified by:** extraction run in Chromium on 18 public pages (Wikipedia in English, German and Japanese, MDN, React, Python, web.dev, GitHub, GOV.UK, NASA, blogs and others). Text was extracted on 15. Two sites refused the browser, and one Hacker News item had no article. The change was compared on 7 of them: text sent to the model shrank by 30% (English), 8% (German) and 19% (Japanese) on the Wikipedia tram articles.
- **Limits:** "External links" lists, image captions and code samples are still included. A list page, such as the Hacker News front page, counts as an article. Reddit and news sites are not checked.

### Q-02: Audit fixes (2026-12-23)

- **Fixed:** for text selected in a text box, the popup and the TL;DR button opened in the top left corner of the window; they now open next to the box. Definition lists, captions and table headers ran together in extracted articles. An open options page kept showing old settings after a mode was chosen in a popup. A summary that finished after "Remember summaries on this device" was turned off was still saved.
- **Requires:** Chrome 138 or later, the first version with the Summarizer API (`minimum_chrome_version`).
- **Verified by:** unit and browser tests with a fake model.

### Q-03: Audit fixes (2027-01-01)

- **Fixed:** a private window saved summaries (with "Remember summaries on this device" on) and the chosen mode. On an `http://` page, where Chrome does not offer its AI, the popup blamed the device. An AI session that failed was replaced but never closed.
- **Verified by:** unit and browser tests with a fake model. The private window is simulated, because the test browser cannot allow an extension there.
