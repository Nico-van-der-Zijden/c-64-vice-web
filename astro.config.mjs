import { defineConfig } from 'astro/config';

// Static build — `astro build` outputs plain HTML/JS/CSS to `dist/`, which IIS
// can serve as-is. The C64 core runs single-threaded, so we don't need
// SharedArrayBuffer / cross-origin isolation, and we can pull EmulatorJS data
// straight from its CDN without COEP/CORP gymnastics.
export default defineConfig({
  output: 'static',
  build: {
    assets: '_astro',
  },
});
