# C64 VICE — web

[VICE](https://vice-emu.sourceforge.io/) (the Commodore 64 emulator) running in the browser via [EmulatorJS](https://emulatorjs.org/) (which packages the libretro `vice_x64sc` core as WebAssembly). Hosted as a single Astro static page, designed to be loaded standalone or driven from the [CBM Disk Editor](https://d64.sannic.nl/) over `postMessage`.

**Hosted at:** <https://c64.sannic.nl> (planned)

## Project layout

```
src/
  pages/index.astro     The single page — embeds EmulatorJS + postMessage receiver
  layouts/Layout.astro  Shared HTML/CSS shell
public/                 Static assets copied verbatim to dist/
astro.config.mjs        Static build
```

## Development

```powershell
npm install
npm run dev     # http://localhost:4321
npm run build   # static output → dist/
npm run preview # serve dist/ for a final smoke test
```

## How it works

The page loads with no game. When a file arrives (either via the local file picker or via `postMessage` from another window) we:

1. Wrap the bytes in a `Blob` and call `URL.createObjectURL(...)`.
2. Set the EmulatorJS configuration globals (`EJS_player`, `EJS_core = 'c64'`, `EJS_gameUrl = <blob url>`, `EJS_pathtodata = <CDN>`).
3. Inject `loader.js` from the EmulatorJS CDN. EmulatorJS picks up the globals and boots the VICE core.

EmulatorJS does not expose a "swap disk at runtime" API in its public config, so a second file currently requires a page reload.

## Integration with the CBM Disk Editor

The receiver in `src/pages/index.astro` listens for:

```js
window.postMessage({
  type: 'cbm-disk-editor:open-file',
  payload: { name: 'demo.d64', bytes: /* Uint8Array | ArrayBuffer */ },
}, '<this-origin>');
```

…and acks back with `{ type: 'cbm-disk-editor:ack', payload: { name, size } }`. On load the page also posts `{ type: 'cbm-disk-editor:ready' }` to `window.opener`, so the editor knows when it's safe to send the file.

The CBM editor side will:

1. Open this page in a new tab via `window.open('https://c64.sannic.nl/')`.
2. Wait for the `cbm-disk-editor:ready` postMessage from the new tab.
3. Post `{ type: 'cbm-disk-editor:open-file', payload: { name, bytes } }`.
4. Receive the `cbm-disk-editor:ack`.

## Deploy (IIS)

1. `npm run build` on the build machine.
2. Copy `dist/` to the IIS site root.
3. `web.config` only needs a MIME entry for `.wasm` so IIS serves it as `application/wasm`. EmulatorJS runtime data is fetched from `cdn.emulatorjs.org`, so no extra MIME or CORS configuration is needed on the IIS side itself.

A sample `web.config` will live in `docs/` once the first deploy is done.

## License

The project scaffolding is MIT (see `LICENSE`). EmulatorJS and the VICE libretro core are GPL-licensed; loading them from their CDN does not relicense this scaffolding repo.
