---
"@frontify/guideline-blocks-settings": minor
---

feat: add `@frontify/guideline-blocks-settings/rich-text-editor`, an entry with the 1.0 rich text editor built on Fondue

To switch a block, change the import and the preset call, and load `@frontify/guideline-blocks-settings/rich-text-editor/styles`. The legacy editor on the package root does not change.

```tsx
import { getDefaultPluginsWithLinkChooser, RichTextEditor } from '@frontify/guideline-blocks-settings/rich-text-editor';

<RichTextEditor isEditing value={value} onTextChange={save} plugins={getDefaultPluginsWithLinkChooser(appBridge)} />
```

Stored values stay legacy Slate JSON, and opening a value saves nothing. A value the editor reads exactly is written back with the same content; a text colour is written in rgba form. A value it has to normalize to open is saved normalized on the first edit, with a console warning. This includes blocks the plugin set cannot hold, such as a list in a title: the editor opens them as paragraphs with their text and marks. A list nested too deeply for the legacy reader opens as its text.

A title set that had autoformat adds `typographyPlugin()` from `@frontify/fondue/rich-text-editor/plugins`.

Behaviour changes:

- The legacy Button toolbar item is the Style select in the Link form. Ctrl+Shift+K is gone; Mod-K opens the form.
- Link search needs the app-bridge `getLinkDestinations` method. Without it the search shows as failed and URL entry still works.
- `_x_` gives italic, where the legacy editor gave underline.
- Stored text colour, subscript and superscript show in view mode. The editor has no control for them.
- View mode draws bulleted, numbered and to-do lists for every plugin set. A set without list plugins, such as a title set, edits them as paragraphs, and the first edit drops list markers and ticks.
- The editor applies the legacy limits to every plugin set, so a set built from Fondue's `defaultPlugins` needs no wrapper.
- A list item or to-do with a text style, such as a heading, keeps the style in storage and draws as plain text for now.
- A column break as the first block, or two in a row, cannot be saved yet: the field shows an error and keeps the text on screen, and leaving edit mode drops the unsaved edits.
- A column count that is not a whole number from 1 to 5, such as `NaN`, draws one column, as the legacy editor does.
- A link with a scheme the link dialog rejects, such as `slack://` or `ftp://`, shows as plain text, and the first edit drops its address.
- A web link that carries a login, such as `https://user@host`, and an address containing `"`, `<` or `>` are dropped the same way.
- A text colour that is not hex or rgb, such as `red` or a CSS variable, is not drawn, and the first edit drops it.
- A value over the legacy limits (5 MB, 50,000 nodes, 1,000,000 characters in one text) opens as plain text, and the first edit saves it without formatting. One text over 1,000,000 characters cannot be saved until it is shortened.
- A new value from the parent replaces the editor's text only when nothing is unsaved. Once the author has typed, a value the editor saved itself (the last 20) no longer replaces it, because a late hand-back and an outside change look the same.
- So while editing, an outside change back to a text the editor saved earlier may not show, and the next edit overwrites it; it shows once edit mode is entered again.
- To-do lists take Fondue's look. A published to-do row differs from the legacy editor, and view and edit mode now match.
- While typing, `--` becomes an en dash and `---` an em dash; the legacy editor made `--` an em dash. `=>`, `<=`, fractions, superscripts and subscripts stay as typed. `<->`, `+/-`, `!=` and `(sm)` now become `↔`, `±`, `≠` and `℠`.
- A list at the fourth or seventh level starts one line height further in than in the legacy editor.

Requires `@frontify/fondue` `^14.0.0-rc.11`.
