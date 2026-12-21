---
"@frontify/app-bridge": patch
---

fix: log failed chooser and viewer commands, and read block assets straight from the context

`useAssetChooser`, `useTemplateChooser` and `useAssetViewer` now log a failed `dispatch` with `console.error` instead of leaving an unhandled promise rejection. `useBlockAssets` returns the assets object of `appBridge.context('assets')` itself, and the same empty object on every render when the host provides none.
