# Chrome Web Store listing (draft)

Text for the store dashboard (R-04). Not submitted; the owner reviews it and decides about publishing. Requirements checked on 2026-12-22 in Google's [listing](https://developer.chrome.com/docs/webstore/cws-dashboard-listing), [privacy](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy), [images](https://developer.chrome.com/docs/webstore/images) and [registration](https://developer.chrome.com/docs/webstore/register) pages.

## Store listing

**Name and short description** come from the manifest: "TLDR Anywhere", "Summarize anything, anywhere."

**Detailed description:**

> Get a short summary of an article or any selected text, right on the page you are reading.
>
> - Select text and press Alt+S, or right-click and choose Summarize.
> - Click the toolbar icon to summarize the whole article.
> - Choose One sentence, Short, Key points or Detailed.
> - Copy the summary, or make a new one.
> - If you like, show a TL;DR button next to selected text on the sites you choose.
>
> Summaries are made on your device by the AI model built into Chrome. No account, no API key, and the text you read is not sent anywhere.
>
> Works with English, Spanish, Japanese, German and French text.
>
> What you need: desktop Chrome with built-in AI, which takes 22 GB of free disk space and either 16 GB of RAM with 4 CPU cores or a GPU with more than 4 GB of memory. Chrome downloads its AI model (about 4 GB) the first time.
>
> AI summaries can be wrong or leave things out. Check the original text before relying on one.

**Links:** homepage `https://github.com/AkosKappel/TLDR-Anywhere`, support `https://github.com/AkosKappel/TLDR-Anywhere/issues`.

**Category and language:** choose in the dashboard; language English.

## Privacy practices

**Single purpose:** Summarize the selected text or main article of the page the user is reading.

| Permission           | Justification                                                                                                               |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `activeTab`          | Reads the selected text or article in the current tab, only after the user presses the shortcut, menu item or toolbar icon. |
| `scripting`          | Adds the script that reads that text and shows the summary in the page.                                                     |
| `contextMenus`       | Adds the Summarize item for selected text and the setting that shows the TL;DR button on a site.                            |
| `storage`            | Keeps the summary mode, theme and, only if the user turns it on, up to 50 summaries on the device.                          |
| Optional site access | Shows the TL;DR button on sites the user turns on, one at a time. Not requested at install.                                 |

**Remote code:** none. All code is in the package; the AI model is part of Chrome.

**Data usage:** the developer collects no data. Compare the dashboard's wording with [PRIVACY.md](PRIVACY.md) before certifying.

**Privacy policy:** `https://github.com/AkosKappel/TLDR-Anywhere/blob/main/docs/PRIVACY.md`

## Images

| Image            | Size                            | Status                                             |
| ---------------- | ------------------------------- | -------------------------------------------------- |
| Icon             | 128 x 128                       | Done, in the package                               |
| Screenshots      | 1280 x 800 or 640 x 400, 1 to 5 | To do, with real summaries from Chrome             |
| Small promo tile | 440 x 280, optional             | To do; items without one are listed after the rest |
| Marquee tile     | 1400 x 560, optional            | Skip unless the store wants to feature it          |

## Before submitting

1. Finish the Chrome check and the evaluation (A-05), and correct any claim above that they disprove.
2. Choose a license (R-03).
3. Register as a developer. It has a one-time fee, shown during registration; the account's email cannot be changed later.
4. Raise the version in `package.json`, run `pnpm zip` and upload the zip from `.output/`.
