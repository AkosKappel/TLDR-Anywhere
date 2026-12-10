import { defineConfig } from 'wxt';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  srcDir: 'src',
  manifestVersion: 3,
  zip: { zipSources: false },
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'TLDR Anywhere',
    description: 'Summarize anything, anywhere.',
    // activeTab + scripting: inject into the current tab only when the user
    // invokes the extension, no host permissions at install (D18).
    // The floating button runs only on sites the user allows, one at a time,
    // from the toolbar icon's menu (contextMenus). No access at install.
    permissions: ['activeTab', 'scripting', 'contextMenus'],
    optional_host_permissions: ['https://*/*', 'http://*/*'],
    action: { default_title: 'TLDR Anywhere' },
    commands: {
      'summarize-selection': {
        suggested_key: { default: 'Alt+S' },
        description: 'Summarize the selected text',
      },
    },
  },
  vite: () => ({ plugins: [tailwindcss()] }),
});
