# CLAUDE.md — context for future Claude Code sessions

## What this project is

Sister project of [CBM Disk Editor](https://github.com/Nico-van-der-Zijden/d64) (lives at `E:\Development\0500 Projects\d64`, deployed at d64.sannic.nl). This repo hosts a browser C64 emulator at **c64.sannic.nl** so the disk editor can open files / disks in a real running C64 via a "Run in emulator" button.

## Architecture (current, committed)

- **Astro 6.x** static-site framework, `output: 'static'`. `npm run build` → `dist/` of plain HTML/CSS/JS. Server (IIS) needs no runtime.
- **EmulatorJS** loaded from `cdn.emulatorjs.org`. It packages the libretro `vice_x64sc` core as WebAssembly. We do **not** build VICE ourselves — that path was explored and abandoned (see "history" below).
- Single page at `src/pages/index.astro`. No routing.
- File handoff: editor → emulator page is via `postMessage`. The page wraps the received `Uint8Array` in a `Blob`, creates an object URL, sets the `EJS_*` globals, and dynamically injects the EmulatorJS loader. See the script block in `index.astro` for the protocol.

## Important constraints / decisions

- **Single-threaded core.** We do *not* enable `EJS_threads`. That means no SharedArrayBuffer, no need for COOP/COEP cross-origin isolation, no CORS headache with the CDN. Keep it this way unless you have a strong reason to add threading.
- **CDN over self-hosting** for EmulatorJS runtime. The trade-off: third-party dependency vs. ~hundreds of MB of self-hosted cores. If we self-host later, drop the assets under `public/emulatorjs/data/` and set `EJS_pathtodata` to that path.
- **postMessage protocol** (see `index.astro`):
  - Page → opener: `{ type: 'cbm-disk-editor:ready' }` on load
  - Opener → page: `{ type: 'cbm-disk-editor:open-file', payload: { name, bytes } }`
  - Page → opener: `{ type: 'cbm-disk-editor:ack', payload: { name, size } }`
- **No disk-swap at runtime.** EmulatorJS's public API doesn't expose it. A second file requires a page reload — this is documented in the README and is acceptable for the current UX.
- **Deploy target is IIS** at c64.sannic.nl. `docs/web.config` is the sample. The site is purely static — Node is only needed on the build machine.

## What's done

- Astro scaffold, postMessage receiver, EmulatorJS wiring
- Local file-picker fallback (for direct visits without an opener)
- `docs/web.config` + `docs/DEPLOY-IIS.md`
- `.gitignore`, README written

## What's open / next likely tasks

1. **Smoke-test in a real browser.** `npm run dev`, open http://localhost:4321, pick a `.d64`, confirm the EmulatorJS CDN fetches succeed and the C64 READY prompt appears. I (Claude) couldn't visually verify this.
2. **Wire up the editor side.** In the d64 repo, add a "Run in emulator" / "Open in emulator" menu action that opens `https://c64.sannic.nl/`, waits for `ready`, posts the file, awaits `ack`. The protocol is the contract.
3. **Decide on multi-disk handling.** Either accept page-reload-per-disk, or move to self-hosted EmulatorJS and dig into its internal `EJS_emulator` instance to do a soft-reset + new disk mount.
4. **Production deploy** — copy `dist/` to IIS, place `docs/web.config` next to it, hit `https://c64.sannic.nl/`.

## History — paths we tried and abandoned

- **VICE from source via Emscripten.** Cloned `VICE-Team/svn-mirror`, installed emsdk 5.0.7. VICE upstream has no WASM build path; community ports (`Sgeo/vice32.js`, `rjanicek/vice.js`) are old and patch Emscripten itself. Multi-week R&D for uncertain payoff. Abandoned in favor of EmulatorJS (which is essentially "someone else already did this work and maintains it").
- **Floooh tiny8bit `?file=URL`.** Tried in the editor side, hit URI-length errors with realistic D64s. Reverted.

If you're ever tempted to "just build VICE properly," re-read the history. The current path is intentional.

## Sister-repo cross-reference

The d64 project's auto-memory in `C:\Users\nico\.claude\projects\E--Development-0500-Projects-d64\memory\` has session notes that cover earlier iterations of the emulator-integration question. They're d64-side context, not c64-side — don't mirror them here.
