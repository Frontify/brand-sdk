---
"@frontify/guideline-blocks-settings": minor
---

feat: add the 1.0 rich text editor as `@frontify/guideline-blocks-settings/rich-text-editor`

The new entry point holds a `RichTextEditor` built on `@frontify/fondue/rich-text-editor` (Fondue 14.0.0-rc.6 or later), and presets made of Fondue plugins. The legacy `RichTextEditor`, its presets and its plugins at the package root do not change. Its styles are a separate stylesheet, `@frontify/guideline-blocks-settings/rich-text-editor/styles`, so the root stylesheet does not change. The stylesheet carries the Tailwind utilities its markup needs, so a block needs no safelist or container-queries plugin for it.

The stored value stays legacy Slate JSON: `value` and `onTextChange` are the same strings as before. The editor reads them through `convertLegacyRichText` and writes them through `toLegacyRichText`, both from `@frontify/fondue/rich-text-editor`.

To move a block, change the import path and the preset calls:

```tsx
import { getDefaultPluginsWithLinkChooser, getTitlePlugins, RichTextEditor } from '@frontify/guideline-blocks-settings/rich-text-editor';

<RichTextEditor isEditing value={value} onTextChange={save} plugins={getDefaultPluginsWithLinkChooser(appBridge)} />
<RichTextEditor isEditing value={title} onTextChange={saveTitle} plugins={getTitlePlugins()} />
```

To build your own set, add the configured parts to Fondue plugins:

```tsx
import { boldPlugin, bulletListPlugin, italicPlugin, linkPlugin } from '@frontify/fondue/rich-text-editor/plugins';
import { TextStylePluginsWithoutImage, bulletListLook } from '@frontify/guideline-blocks-settings/rich-text-editor';

const plugins = [
    ...TextStylePluginsWithoutImage,
    boldPlugin(),
    italicPlugin(),
    linkPlugin({ kinds: ['text', 'button'] }),
    bulletListPlugin({ look: bulletListLook }),
];
```

Without the guideline's link search, `linkPlugin` offers URL entry only. Use `getDefaultPluginsWithLinkChooser` for the link search.

What the entry point holds:

- `RichTextEditor`, accepting `isEditing`, `value`, `placeholder`, `columns`, `gap`, `plugins` (a list of Fondue plugins), `showSerializedText`, `showToolbar` (default `true`, replacing `new PluginComposer({ noToolbar: true })` while keeping every plugin's shortcuts and typing rules), `onTextChange`, and `aria-label` and `aria-labelledby` to give each field its own accessible name. Legacy props such as `id`, `border`, `padding`, `readonly`, and `onBlur` are dropped.
- `getDefaultPluginsWithLinkChooser(appBridge, textStylePlugins = TextStylePluginsWithoutImage)`, `getTitlePlugins(textStylePlugins = AllTextStylePlugins)`, `TextStylePluginsWithoutImage`, `AllTextStylePlugins`, and the looks `bulletListLook` and `numberedListLook`. Each look reads the same `--f-theme-settings-*` variables as the legacy plugins, and keeps the legacy room between the list marker and the item text.
- `columns` and `gap` add Fondue's column break with container-width collapse (`collapse: true`), so a block does not add a column break plugin itself.
- `getDefaultPluginsWithLinkChooser` searches link targets through the app-bridge `getLinkDestinations` method when available. The `@frontify/app-bridge` peer dependency stays at `^4.0.0` so blocks can adopt this release without upgrading `@frontify/app-bridge` at the same time; when a bridge has no `api` method internal search is omitted, and when a host or `^4.0.0` stub does not implement `getLinkDestinations` the link form reports a failed search while URL entry still works. An answer that is not a list of link destinations, or a list with a malformed item, also shows as a failed search.
- Links keep their underline. The `--f-theme-settings-link-text-decoration` variable does not apply in the new editor, because a link must not be told apart by colour alone (WCAG 1.4.1).

These stored values are shown read-only in edit mode so existing content is not lost on load:

- a value whose conversion needs a review (for example a link with an unsafe address, a link whose two stored addresses differ, or an element the new editor does not have);
- a value with content that the mounted plugins cannot hold.

An HTML or plain text value opens editable, as the editor reads that HTML. Its first edit saves legacy JSON, as the legacy editor did; opening it alone saves nothing.

A value that holds a block or inline type the mounted plugins do not register, or that the converter rejects (a type name of the new format used for another element, or a value over 5 MiB, 50,000 nodes or 1,000,000 characters in one text), shows only its text, one line per block. A value nested deeper than 64 levels or that is not a legacy value shows nothing, as before.

Edits save through `onTextChange` 500 ms after typing stops (the delay of the legacy editor), on blur, and when the editor closes (such as when leaving edit mode, switching tabs, or reordering cards) with unsaved changes. When `toLegacyRichText` returns `lossy` or `not-reversible`, the editor skips saving on blur, marks the field as invalid, shows a message under it, and keeps the page's warning about unsaved changes. The presets are wrapped in `withLegacyRichTextLimits`, so the list shapes the legacy format cannot hold (a bulleted or numbered list in a to-do item, a to-do list in a bulleted or numbered list, an in-progress to-do item) cannot be made. Every `lossy` or `not-reversible` result is refused, for example a document over the legacy reader's limits (size, nodes or depth). On unmount the dropped edit is reported with `console.error` (codes and paths only, never text). Leaving edit mode by clicking elsewhere blurs the field first, so the error is on screen before the field closes.
