---
"@frontify/guideline-blocks-settings": minor
---

feat: add `@frontify/guideline-blocks-settings/rich-text-editor`, a rich text editor built on Fondue

To switch a block, change the import and the preset call, and load `@frontify/guideline-blocks-settings/rich-text-editor/styles`. The editor on the package root does not change.

```tsx
import { getDefaultPluginsWithLinkChooser, RichTextEditor } from '@frontify/guideline-blocks-settings/rich-text-editor';

<RichTextEditor isEditing value={value} onTextChange={save} plugins={getDefaultPluginsWithLinkChooser(appBridge)} />
```

Stored values keep the current format, and opening a value saves nothing. A value the editor must adjust to open it is saved adjusted on its first edit, with a console warning.

What changes when a block switches:

- The Button toolbar item is now the Style select in the Link form. Ctrl+Shift+K is gone, and Mod-K opens the form.
- `_x_` gives italic, not underline.
- While an author types, `--` becomes an en dash and `---` an em dash once a space or punctuation follows, so `word--word` stays as typed. `=>`, `<=`, degrees, fractions, superscripts and subscripts stay as typed. `<->`, `+/-`, `!=` and `(sm)` become `↔`, `±`, `≠` and `℠`.
- A title set gets these shortcuts only if it adds `typographyPlugin()` from `@frontify/fondue/rich-text-editor/plugins`.
- Published to-do rows match edit mode: their text starts 10px further in, nested levels are 8px wider, and row spacing and font follow the theme.
- From the fourth level down, a list sits one line further in, and from the seventh level two.
- A plugin set you build yourself passes `bulletListLook` and `numberedListLook` to keep the preset's list positions. Button margins come with the preset only.
- Stored text colour, subscript and superscript show in view mode. The editor has no control for them.
- View mode draws lists for every plugin set. A set without list plugins edits them as paragraphs, and the first edit drops list markers and ticks.
- The first edit drops a link with a scheme the link dialog rejects (`slack://`, `ftp://`), a web link with a login, an address with `"`, `<` or `>`, and a colour that is not hex or rgb.
- A very large value, or a very deeply nested list, is saved as plain text on its first edit.
- A list item or to-do with a text style draws as plain text for now. A column break as the first block, or two in a row, cannot be saved yet.
- A new value from the parent does not replace unsaved text. While editing, an outside change back to an earlier saved text may not show, and the next edit overwrites it.
- Link search needs the app-bridge `getLinkDestinations` method. Without it, typing a URL still works.

Requires `@frontify/fondue` `^14.0.0-rc.11`.
