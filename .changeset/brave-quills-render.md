---
"@frontify/guideline-blocks-settings": minor
---

feat: add `@frontify/guideline-blocks-settings/rich-text-editor`, an entry with the 1.0 rich text editor built on Fondue

To switch a block, change the import and the preset call, and load `@frontify/guideline-blocks-settings/rich-text-editor/styles`. The legacy editor on the package root does not change.

```tsx
import { getDefaultPluginsWithLinkChooser, RichTextEditor } from '@frontify/guideline-blocks-settings/rich-text-editor';

<RichTextEditor isEditing value={value} onTextChange={save} plugins={getDefaultPluginsWithLinkChooser(appBridge)} />
```

Stored values stay legacy Slate JSON. `value` and `onTextChange` are the same strings, read and written byte-identically.

A title set that had autoformat adds `legacyAutoformatPlugin()` from the same entry.

Behaviour changes:

- The legacy Button toolbar item is the Style select in the Link form. Ctrl+Shift+K is gone; Mod-K opens the form.
- Link search needs the app-bridge `getLinkDestinations` method. Without it the search shows as failed and URL entry still works.
- `_x_` gives italic, where the legacy editor gave underline.

Requires `@frontify/fondue` `^14.0.0-rc.11`.
