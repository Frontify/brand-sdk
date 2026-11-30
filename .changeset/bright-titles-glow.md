---
"@frontify/app-bridge-theme": minor
---

feat(AppBridgeTheme): add the `highlightedSettingId` context and the `useHighlightedSettingId` hook

While the editor hovers or keyboard-focuses a theme setting in the theme sidebar, the host sets `highlightedSettingId` to that setting's id, so the theme can highlight the part of the page it controls. It is `null` otherwise, and only set in edit mode.
