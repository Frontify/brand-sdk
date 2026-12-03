---
"@frontify/guideline-blocks-settings": patch
---

chore(deps): require `@frontify/fondue` 14.0.0-rc.5 or later

The peer dependency range of `@frontify/fondue` is now `^14.0.0-rc.5`. `convertLegacyRichText` keeps a stored `start` or `end` alignment, and only the Fondue types from 14.0.0-rc.5 accept these values. If your app uses an earlier Fondue release candidate, update it to 14.0.0-rc.5 or later.
