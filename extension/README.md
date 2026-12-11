# Orbit extension (Chrome MV3)

Build: `npm install && npm run build` -> `dist/`.
Load: chrome://extensions -> Developer mode -> Load unpacked -> select `extension/dist`.
Configure: Options page -> "Servidor" -> API base (default http://localhost:3000) -> "Probar conexión".
Other hosts require adding them to `host_permissions` in `public/manifest.json`.
Dev preview in a normal tab: `npm run dev` (popup.html / options.html; chrome.* shim only in dev).
Icons: `npm run icons`.
