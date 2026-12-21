---
"@frontify/guideline-blocks-settings": patch
---

chore(deps): require `@frontify/fondue` 14.0.0-rc.11 or later

The peer dependency range of `@frontify/fondue` is now `^14.0.0-rc.11`. Fondue 14.0.0-rc.11 is the first published release that ships the legacy rich text converter (`convertLegacyRichText`, `toLegacyRichText`) this package uses. If your app uses an earlier Fondue release candidate, update it to 14.0.0-rc.11 or later.
