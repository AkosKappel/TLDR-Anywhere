# Privacy policy

TLDR Anywhere summarizes text on your device. The developer receives no data from it.

- **Page text:** read only when you ask for a summary, from the page you are on. On sites where you turned on the TL;DR button, the extension also looks at the text you select, to decide whether to show the button. The text goes to the AI model built into Chrome, which runs on your device. The extension does not send it anywhere and does not store it.
- **Stored on your device:** your summary mode, theme and saved-summaries setting. If you turn on "Remember summaries on this device" (off by default), the newest 50 summaries are stored too, each under a hash of its text. A summary can contain private details from the page. You can delete them on the options page, and turning the setting off deletes them. In a private window the extension saves neither summaries nor the mode you choose. If you turn on the TL;DR button for a site there, Chrome remembers that site access, as it does in a normal window.
- **Network:** the extension makes no requests of its own. Chrome downloads its AI model from Google the first time it is needed.
- **No tracking:** no analytics, accounts, ads or remote logging.

## Permissions

| Permission             | Why                                                                        |
| ---------------------- | -------------------------------------------------------------------------- |
| `activeTab`            | Read the current page when you use the shortcut, menu item or toolbar icon |
| `scripting`            | Show the summary in that page                                              |
| `contextMenus`         | The Summarize menu item and the per-site TL;DR button setting              |
| `storage`              | Keep your settings and, if you turn them on, saved summaries               |
| Site access (optional) | Show the TL;DR button on a site; asked per site, and removable at any time |

Questions: open an issue in the [GitHub repository](https://github.com/AkosKappel/TLDR-Anywhere/issues).
