// Loads the built extension in Chromium. Everything is real except the model:
// Gemini Nano is not available there, so a fake Summarizer is put into the
// content scripts' isolated world before a trigger runs.
import { fileURLToPath } from 'node:url';
import {
  chromium,
  test as base,
  type BrowserContext,
  type Locator,
  type Page,
  type Worker,
} from '@playwright/test';
import type { browser } from 'wxt/browser';

export { expect } from '@playwright/test';

// Chrome's event objects have dispatch(), which its types leave out.
interface Fires {
  dispatch(...args: unknown[]): void;
}
// The extension API inside the service worker.
declare const chrome: typeof browser & {
  commands: { onCommand: Fires };
  contextMenus: { onClicked: Fires };
  action: { onClicked: Fires };
  permissions: { onAdded: Fires };
};

// Built with `--mode e2e`, which adds host access to the test site: scripted
// triggers do not grant activeTab as a real click does.
const extensionPath = fileURLToPath(
  new URL('../.output/chrome-mv3-e2e', import.meta.url),
);

export const site = 'https://tldr.test/';

export const paragraph =
  'The city council approved a new bus network on Tuesday, replacing fourteen routes with nine longer and more frequent lines from March.';

export const articleHtml = `<title>News</title><nav>Home Sport Weather</nav>
  <main><article><h1>New bus network</h1>${`<p>${paragraph}</p>`.repeat(6)}</article></main>`;

export interface FakeModel {
  availability?: string;
  /** Input limit in words; no limit when missing. */
  quota?: number;
  /** Milliseconds before each summary starts. */
  delay?: number;
  output?: string;
  /** DOMException name the first summary fails with. */
  error?: string;
  /** Milliseconds a model download stays at 50%. */
  download?: number;
}

export type Trigger = 'shortcut' | 'menu' | 'toolbar';

export class Extension {
  constructor(
    readonly page: Page,
    readonly worker: Worker,
    readonly popup: Locator,
  ) {}

  /** Opens a page on the test site with this HTML and installs the fake. */
  async open(html: string, model: FakeModel = {}) {
    await this.page.route(`${site}**`, (route) =>
      route.fulfill({
        contentType: 'text/html; charset=utf-8',
        body: `<!doctype html><html lang="en"><body>${html}</body></html>`,
      }),
    );
    await this.page.goto(site);
    await this.page.bringToFront();
    await this.worker.evaluate(async (options) => {
      const [tab] = await chrome.tabs.query({ active: true });
      await chrome.scripting.executeScript({
        target: { tabId: tab!.id! },
        args: [options],
        func: (fake: FakeModel) => {
          const count = (text: string) => text.split(/\s+/).length;
          const calls: { type: string; length: string; words: number }[] = [];
          Object.assign(globalThis, {
            Summarizer: {
              availability: () =>
                Promise.resolve(fake.availability ?? 'available'),
              create: async (created: {
                type: string;
                length: string;
                monitor?: (target: EventTarget) => void;
              }) => {
                if (fake.download) {
                  const target = new EventTarget();
                  created.monitor?.(target);
                  const report = (loaded: number) =>
                    target.dispatchEvent(
                      Object.assign(new Event('downloadprogress'), { loaded }),
                    );
                  report(0.5);
                  await new Promise((resolve) =>
                    setTimeout(resolve, fake.download),
                  );
                  report(1);
                }
                return {
                  inputQuota: fake.quota,
                  measureInputUsage: (text: string) =>
                    Promise.resolve(count(text)),
                  destroy() {},
                  summarizeStreaming(
                    text: string,
                    { signal }: { signal?: AbortSignal } = {},
                  ) {
                    calls.push({ ...created, words: count(text) });
                    // Lets a test read the calls from the page.
                    document.documentElement.dataset.calls =
                      JSON.stringify(calls);
                    return new ReadableStream<string>({
                      async start(controller) {
                        signal?.addEventListener('abort', () =>
                          controller.error(signal.reason),
                        );
                        await new Promise((resolve) =>
                          setTimeout(resolve, fake.delay ?? 0),
                        );
                        if (signal?.aborted) return;
                        if (fake.error && calls.length === 1) {
                          controller.error(new DOMException('', fake.error));
                          return;
                        }
                        controller.enqueue(
                          fake.output ??
                            `The council approved a new bus network (${created.type} ${created.length}).`,
                        );
                        controller.close();
                      },
                    });
                  },
                };
              },
            },
          });
        },
      });
    }, model);
  }

  /**
   * Makes the page look like one in a private window. The test browser cannot
   * allow an extension there.
   */
  async makePrivate() {
    await this.worker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true });
      await chrome.scripting.executeScript({
        target: { tabId: tab!.id! },
        func: () => {
          Object.defineProperty(chrome.extension, 'inIncognitoContext', {
            value: true,
          });
        },
      });
    });
  }

  /** Selects the contents of the first element that matches. */
  async select(selector: string) {
    await this.page.evaluate((query) => {
      window.getSelection()!.selectAllChildren(document.querySelector(query)!);
    }, selector);
  }

  /** Fires the browser event the real shortcut, menu item or icon fires. */
  async trigger(kind: Trigger, frameId = 0) {
    await this.worker.evaluate(
      async ([name, frame]) => {
        const [tab] = await chrome.tabs.query({ active: true });
        if (name === 'shortcut') {
          chrome.commands.onCommand.dispatch('summarize-selection', tab);
        } else if (name === 'menu') {
          chrome.contextMenus.onClicked.dispatch(
            { menuItemId: 'summarize-selection', frameId: frame },
            tab,
          );
        } else {
          chrome.action.onClicked.dispatch(tab);
        }
      },
      [kind, frameId] as const,
    );
  }

  /** Adds the floating button, as allowing the site in the menu does. */
  async addFloatingButton() {
    await this.worker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true });
      await chrome.scripting.executeScript({
        target: { tabId: tab!.id! },
        files: ['/content-scripts/selection.js'],
      });
    });
  }

  /** Fires permission changes at once and waits for the background to settle. */
  async changePermissions(times: number) {
    await this.worker.evaluate(async (count) => {
      for (let i = 0; i < count; i++) chrome.permissions.onAdded.dispatch({});
      await new Promise((resolve) => setTimeout(resolve, 500));
    }, times);
  }

  /** How many content scripts the background has registered. */
  async registeredScripts(): Promise<number> {
    return this.worker.evaluate(
      async () => (await chrome.scripting.getRegisteredContentScripts()).length,
    );
  }

  /** The text on the toolbar icon for the active tab. */
  async badge(): Promise<string> {
    return this.worker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true });
      return chrome.action.getBadgeText({ tabId: tab!.id! });
    });
  }

  /** Every call the fake model has received on this page. */
  async calls(): Promise<{ type: string; length: string; words: number }[]> {
    return JSON.parse(
      (await this.page.locator('html').getAttribute('data-calls')) ?? '[]',
    );
  }
}

export const test = base.extend<{
  context: BrowserContext;
  extension: Extension;
}>({
  // Playwright reads the fixture's dependencies from this pattern.
  // oxlint-disable-next-line no-empty-pattern
  context: async ({}, use) => {
    const context = await chromium.launchPersistentContext('', {
      channel: 'chromium',
      args: [
        `--disable-extensions-except=${extensionPath}`,
        `--load-extension=${extensionPath}`,
      ],
    });
    await use(context);
    await context.close();
  },
  extension: async ({ context, page }, use) => {
    const worker =
      context.serviceWorkers()[0] ??
      (await context.waitForEvent('serviceworker'));
    await use(new Extension(page, worker, page.getByRole('dialog')));
  },
});
