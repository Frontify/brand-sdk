---
"@frontify/frontify-cli": patch
---

fix: accept all file extensions and asset types on the `logoLibrary` surface of a platform app manifest

The manifest validation no longer limits `surfaces.logoLibrary` to `svg`, `jpg`, `jpeg`, `ai`, `eps`, `png`, `tif` and `tiff`, and `logoLibrary.assetAction.type` is no longer limited to `image`. The logo library now follows the same rules as the media and document libraries: every extension is valid except `exe`, `dmg`, `cmd`, `sh` and `bat`.
