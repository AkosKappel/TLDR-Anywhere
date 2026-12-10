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
    permissions: ['activeTab', 'scripting'],
    commands: {
      'summarize-selection': {
        suggested_key: { default: 'Alt+S' },
        description: 'Summarize the selected text',
      },
    },
  },
  vite: () => ({ plugins: [tailwindcss()] }),
});
