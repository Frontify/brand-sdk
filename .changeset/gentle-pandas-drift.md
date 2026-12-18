---
"@frontify/app-bridge": patch
---

fix(useAssetViewer): return the same `open` function on every render, so it can be used as a hook dependency without re-running the effect
