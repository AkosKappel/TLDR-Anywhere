import { defineConfig } from 'wxt';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  srcDir: 'src',
  manifestVersion: 3,
  // The evaluation page (D25) is for development, not for users.
  zip: { zipSources: false, exclude: ['eval.html', 'chunks/eval-*.js'] },
  modules: ['@wxt-dev/module-react'],
  manifest: ({ mode }) => ({
    name: 'TLDR Anywhere',
    description: 'Summarize anything, anywhere.',
    // The first stable version with the Summarizer API.
    minimum_chrome_version: '138',
    // activeTab + scripting: inject into the current tab only when the user
    // invokes the extension, no host permissions at install (D18).
    // The floating button runs only on sites the user allows, one at a time,
    // from the toolbar icon's menu (contextMenus). No access at install.
    // storage: local preferences for the options page and popup (F11).
    permissions: ['activeTab', 'scripting', 'contextMenus', 'storage'],
    optional_host_permissions: ['https://*/*', 'http://*/*'],
    action: { default_title: 'TLDR Anywhere' },
    commands: {
      'summarize-selection': {
        suggested_key: { default: 'Alt+S' },
        description: 'Summarize the selected text',
      },
    },
    // Browser tests cannot make the real click that grants activeTab.
    ...(mode === 'e2e' && { host_permissions: ['https://tldr.test/*'] }),
  }),
  vite: () => ({ plugins: [tailwindcss()] }),
});
