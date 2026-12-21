---
"@frontify/guideline-blocks-settings": minor
---

feat: add the 1.0 rich text editor as `@frontify/guideline-blocks-settings/rich-text-editor`

The new entry point holds a `RichTextEditor` built on `@frontify/fondue/rich-text-editor` (Fondue 14.0.0-rc.11 or a later 14 release), and presets made of Fondue plugins. The legacy `RichTextEditor`, its presets and its plugins at the package root do not change. Its styles are a separate stylesheet, `@frontify/guideline-blocks-settings/rich-text-editor/styles`, so the root stylesheet does not change. The stylesheet carries the Tailwind utilities its markup needs, so a block needs no safelist or container-queries plugin for it.

The stored value stays legacy Slate JSON: `value` and `onTextChange` are the same strings as before. The editor reads them through `convertLegacyRichText` and writes them through `toLegacyRichText`, both from `@frontify/fondue/rich-text-editor`. `columns` is used to read as well as to save.

To move a block, change the import path and the preset calls:

```tsx
import { getDefaultPluginsWithLinkChooser, getTitlePlugins, RichTextEditor } from '@frontify/guideline-blocks-settings/rich-text-editor';

<RichTextEditor isEditing value={value} onTextChange={save} plugins={getDefaultPluginsWithLinkChooser(appBridge)} />
<RichTextEditor isEditing value={title} onTextChange={saveTitle} plugins={getTitlePlugins()} />
```

To build your own set, add the configured parts to Fondue plugins:

```tsx
import { withLegacyRichTextLimits } from '@frontify/fondue/rich-text-editor';
import { boldPlugin, bulletListPlugin, italicPlugin, linkPlugin } from '@frontify/fondue/rich-text-editor/plugins';
import { TextStylePluginsWithoutImage, bulletListLook } from '@frontify/guideline-blocks-settings/rich-text-editor';

const plugins = withLegacyRichTextLimits([
    ...TextStylePluginsWithoutImage,
    boldPlugin(),
    italicPlugin(),
    linkPlugin({ kinds: ['text', 'button'] }),
    bulletListPlugin({ look: bulletListLook }),
]);
```

Without the guideline's link search, `linkPlugin` offers URL entry only. Use `getDefaultPluginsWithLinkChooser` for the link search.

What the entry point holds:

- `RichTextEditor`, accepting `isEditing`, `value`, `placeholder`, `columns`, `gap`, `plugins` (a list of Fondue plugins), `showSerializedText`, `showToolbar` (default `true`, replacing `new PluginComposer({ noToolbar: true })` while keeping every plugin's shortcuts and typing rules), `onTextChange`, and `aria-label` and `aria-labelledby` to give each field its own accessible name.
- `getDefaultPluginsWithLinkChooser(appBridge, textStylePlugins = TextStylePluginsWithoutImage)`, `getTitlePlugins(textStylePlugins = AllTextStylePlugins)`, `TextStylePluginsWithoutImage`, `AllTextStylePlugins`, and the looks `bulletListLook` and `numberedListLook`. Each look reads the same `--f-theme-settings-*` variables as the legacy plugins, and keeps the legacy room between the list marker and the item text.
- `columns` and `gap` add Fondue's column break with container-width collapse (`collapse: true`), so a block does not add a column break plugin itself.
- `getDefaultPluginsWithLinkChooser` searches link targets through the app-bridge `getLinkDestinations` method when available. The `@frontify/app-bridge` peer dependency stays at `^4.0.0` so blocks can adopt this release without upgrading `@frontify/app-bridge` at the same time; when a bridge has no `api` method internal search is omitted, and when a host or `^4.0.0` stub does not implement `getLinkDestinations` the link form reports a failed search while URL entry still works. An answer that is not a list of link destinations, or a list with a malformed item, also shows as a failed search.
- Links follow the guideline's link text decoration (`--f-theme-settings-link-text-decoration`), as the legacy editor did.
- The legacy Button toolbar item is the Style select in the link form: choose primary, secondary or tertiary there, and a stored `button` element opens and saves unchanged. The legacy Ctrl+Shift+K shortcut for a button is gone; Mod-K opens the link form, which holds the Style select. A custom plugin list needs `linkPlugin({ kinds: ['text', 'button'] })` to offer the Style select.
- Typed text is rewritten as in the legacy editor: `--` gives an em dash, and arrows, legal signs, sub- and superscripts and fractions convert as before. Quotes stay as typed. `_x_` gives italic, where the legacy editor gave underline.

In edit mode every stored value opens editable:

- A value that needs review, or holds content the plugins do not cover, opens as converted. The uncovered content is kept and written back.
- An HTML or plain text value opens as `parseHtml` reads it.
- A value Fondue normalizes to open (for example a column break moved after its list, a check item indent clamped, or an unknown element made a paragraph) opens editable, and the change codes are logged with `console.warn` once each time the field opens for editing (the codes only, never text).
- A value the converter leaves unconverted (over the size limits) opens as its plain text, one paragraph per line. Its first edit saves that text as legacy JSON. When the read lost formatting, the save is logged with `console.warn` (the code only, never text).
- A JSON value that is not a list, or JSON that does not parse, opens as its raw text, one paragraph per line.

Opening a value alone saves nothing.

Edits save through `onTextChange` 500 ms after typing stops (the delay of the legacy editor), on blur, and when the editor closes (such as when leaving edit mode, switching tabs, or reordering cards) with unsaved changes. When `toLegacyRichText` returns `lossy` or `not-reversible`, the editor skips saving on blur, marks the field as invalid, shows a message under it, and keeps the page's warning about unsaved changes. The presets, and the default set the editor mounts when `plugins` is omitted, are wrapped in `withLegacyRichTextLimits`, so the list shapes the legacy format cannot hold (a bulleted or numbered list in a to-do item, a to-do list in a bulleted or numbered list, an in-progress to-do item) cannot be made. Every `lossy` or `not-reversible` result is refused, for example a document over the legacy reader's limits (size, nodes or depth). A plugin set you build yourself is not wrapped for you: pass it through `withLegacyRichTextLimits`. On unmount the dropped edit is reported with `console.error` (codes and paths only, never text). Leaving edit mode by clicking elsewhere blurs the field first, so the error is on screen before the field closes.
