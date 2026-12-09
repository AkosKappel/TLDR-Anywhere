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
  },
  vite: () => ({ plugins: [tailwindcss()] }),
});
