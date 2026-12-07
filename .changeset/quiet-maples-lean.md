---
"@frontify/guideline-blocks-settings": patch
---

chore(deps): require `@frontify/fondue` 14.0.0-rc.6 or later

The peer dependency range of `@frontify/fondue` is now `^14.0.0-rc.6`. `convertLegacyRichText` keeps a stored `start` or `end` alignment and refuses the block types that Fondue 14.0.0-rc.6 declares. Earlier release candidates do not accept these alignments in their types. If your app uses an earlier Fondue release candidate, update it to 14.0.0-rc.6 or later.
