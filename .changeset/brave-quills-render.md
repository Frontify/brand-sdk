---
"@frontify/guideline-blocks-settings": minor
---

feat: add `@frontify/guideline-blocks-settings/rich-text-editor`, a rich text editor built on Fondue

To switch a block, change the import and the preset call. Load `@frontify/fondue/rich-text-editor/styles` next to `@frontify/guideline-blocks-settings/styles`. The editor on the package root does not change.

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
- Text style colours, fonts and margins come from the theme. Where the theme sets no colour or font for a text style, that text takes Fondue's near-black colour and 14px font, not the ones of the block around it. On a dark block or inside a button, such text is hard to read. Do not switch such a block yet.
- Where the theme sets no margins, blocks of text are 8px apart on the published page.
- Published to-do rows match edit mode: their text starts 10px further in, nested levels are 8px wider, row spacing and font follow the theme, and a ticked item is grey.
- List indents are measured on Fondue's 14px text, not the theme's body text, so with larger body text a list sits further left. Bullets draw in Fondue's font. Where the theme's list style has no colour of its own (`currentColor`), bullets and numbers are near-black.
- A list no longer adds 10px below itself. A bottom margin on the theme's body text also separates a list item from its own sublist.
- Inline code and bold follow the page's own `code` and `strong` styles. The page's heading margins win over the margins that the block sets.
- The placeholder is Fondue's grey, not the text's own colour.
- A column break shows its dashed line on the published page, and a field without a value takes no height there.
- From the fourth level down, a list sits one line further in, and from the seventh level two.
- A plugin set you build yourself passes `bulletListLook` and `numberedListLook` to keep the preset's list positions. The theme's link and button styles, and the 10px button margins, come only with the preset: your own `linkPlugin` needs its own `look`.
- Stored text colour, subscript and superscript show in view mode. The editor has no control for them.
- View mode draws lists for every plugin set. A set without list plugins edits them as paragraphs, and the first edit drops list markers and ticks.
- A link with a scheme the link dialog rejects (`slack://`, `ftp://`), a web link with a login, and an address with `"`, `<` or `>` show as plain text. A colour that is not hex or rgb is not drawn. The first edit removes the address or the colour and keeps the text.
- A value over the size limits (5 MB, 50,000 nodes, 1,000,000 characters in one text), or a very deeply nested list, shows as plain text, and the first edit saves it that way. If it is still over a limit as plain text, the field shows an error and the edit is not saved.
- A list item or to-do with a text style draws as plain text for now. A column break as the first block, or two in a row, cannot be saved yet. Leaving edit mode then drops the unsaved edits.
- A new value from the parent does not replace unsaved text. While editing, an outside change back to an earlier saved text may not show, and the next edit overwrites it.
- Link search needs the app-bridge `getLinkDestinations` method. Without it, typing a URL still works.

Requires `@frontify/fondue` `^14.0.0-rc.11`.
