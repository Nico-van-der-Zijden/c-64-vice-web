# Deploying to IIS (c64.sannic.nl)

The site is a single static HTML page plus the Astro asset bundle. EmulatorJS itself (the WebAssembly C64 core + UI) is loaded at runtime from `cdn.emulatorjs.org`, so the IIS install only has to serve our own small build output.

## One-time setup

1. Create a new site in IIS Manager bound to `c64.sannic.nl` on port 443 (with a cert from your usual source — Let's Encrypt via win-acme works fine).
2. Set the physical path to whichever folder you'll deploy into.
3. Drop the sample `web.config` from this folder into the site root. It registers `application/wasm` and sets a long cache header for hashed assets under `/_astro/`.
4. (Optional) Make sure the **URL Rewrite** IIS module is installed if you want the cache-header rule to apply. Without it, the `<rewrite>` block is silently ignored — everything else still works.

## Deploy a build

```powershell
# In E:\Development\0500 Projects\c64
npm run build
# dist\ now contains index.html + _astro\
```

Copy the contents of `dist\` to the IIS site root, alongside the `web.config` you put there in step 3.

That's the whole deploy.

## What you don't need

- **No PHP** — the page is purely static.
- **No COOP/COEP / cross-origin isolation** — the C64 core runs single-threaded, no SharedArrayBuffer involved.
- **No CORS** — EmulatorJS's CDN sets its own headers; we just consume them.

## Verification checklist

After deploying:

1. `https://c64.sannic.nl/` loads the placeholder ("No disk loaded yet.").
2. Local file picker accepts a `.d64`, the emulator boots, the C64 READY prompt appears.
3. Open the page from the CBM Disk Editor (Disk → Open in emulator). The handshake (`ready` from us, `open-file` from the editor, `ack` back) completes and the disk auto-boots.
4. Hard-refresh shows assets under `/_astro/` returning `Cache-Control: public, max-age=31536000, immutable` (URL Rewrite must be installed for this).
