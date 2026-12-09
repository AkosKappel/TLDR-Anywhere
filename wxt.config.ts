import { defineConfig } from 'wxt';
import tailwindcss from '@tailwindcss/vite';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

// ONNX Runtime's multithreaded WASM starts its worker threads from its own
// loader script. Bundled by Vite, that loader is inlined into the page chunk
// and the workers hang, so the loader and its WASM ship as separate files.
// Known limit: Vite still emits a second copy of the WASM (docs/BACKLOG.md S-05).
const require = createRequire(import.meta.url);
const ortDist = dirname(
  createRequire(require.resolve('@huggingface/transformers')).resolve(
    'onnxruntime-web',
  ),
);
const ortFiles = [
  'ort-wasm-simd-threaded.asyncify.mjs',
  'ort-wasm-simd-threaded.asyncify.wasm',
];

export default defineConfig({
  srcDir: 'src',
  manifestVersion: 3,
  zip: { zipSources: false },
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'TLDR Anywhere',
    description: 'Summarize anything, anywhere.',
    // Cross-origin isolation enables SharedArrayBuffer, which ONNX Runtime
    // needs to run WASM inference on more than one thread.
    cross_origin_embedder_policy: { value: 'require-corp' },
    cross_origin_opener_policy: { value: 'same-origin' },
    content_security_policy: {
      extension_pages:
        "script-src 'self' 'wasm-unsafe-eval'; object-src 'self'",
    },
  },
  hooks: {
    'build:publicAssets': (_, assets) => {
      for (const file of ortFiles) {
        assets.push({
          absoluteSrc: join(ortDist, file),
          relativeDest: `ort/${file}`,
        });
      }
    },
  },
  vite: () => ({ plugins: [tailwindcss()] }),
});
