const EMULATORJS_DATA = 'https://cdn.emulatorjs.org/stable/data/';
let booted = false;

function bootEmulator(bytes, suggestedName) {
  if (booted) {
    // EmulatorJS doesn't support swap-at-runtime through its public config.
    // For now, refuse a second boot and let the user reload manually.
    console.warn('[c64-vice] emulator already booted; ignoring second file', suggestedName);
    return;
  }
  booted = true;
  document.getElementById('placeholder')?.remove();

  const blob = new Blob([bytes], { type: 'application/octet-stream' });
  const blobUrl = URL.createObjectURL(blob);

  // EmulatorJS reads these globals when loader.js runs.
  window.EJS_player = '#game';
  window.EJS_core = 'c64';
  window.EJS_pathtodata = EMULATORJS_DATA;
  window.EJS_gameUrl = blobUrl;
  window.EJS_gameName = suggestedName || 'disk';
  window.EJS_startOnLoaded = true;
  window.EJS_color = '#6c5eb5';
  // Force "Direct Keyboard Input" on and "Lock Mouse" off by default.
  // These apply on every boot via changeSettingOption, overriding any prior
  // UI toggle. Internal setting keys traced in EmulatorJS emulator.js.
  window.EJS_defaultOptions = {
    keyboardInput: 'enabled',
    lockMouse: 'disabled',
  };

  const s = document.createElement('script');
  s.src = EMULATORJS_DATA + 'loader.js';
  s.async = true;
  document.body.appendChild(s);
}

// Local file picker
document.getElementById('local-file')?.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const bytes = new Uint8Array(await file.arrayBuffer());
  bootEmulator(bytes, file.name);
});

// postMessage receiver for the CBM Disk Editor
window.addEventListener('message', (event) => {
  const msg = event.data;
  if (!msg || msg.type !== 'cbm-disk-editor:open-file') return;
  const { name, bytes } = msg.payload || {};
  const data = bytes instanceof Uint8Array
    ? bytes
    : bytes instanceof ArrayBuffer ? new Uint8Array(bytes) : null;
  if (!data) return;
  try {
    event.source?.postMessage(
      { type: 'cbm-disk-editor:ack', payload: { name, size: data.byteLength } },
      { targetOrigin: event.origin },
    );
  } catch {}
  bootEmulator(data, name);
});

// Announce readiness so the opener can post the file once we're listening.
try {
  window.opener?.postMessage({ type: 'cbm-disk-editor:ready' }, '*');
} catch {}
