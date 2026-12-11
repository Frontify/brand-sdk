# Block Settings

Provides the block settings types, helpers and React components for building guideline blocks.

## Installation

Install the package together with its peer dependencies:

```sh
pnpm add @frontify/guideline-blocks-settings @frontify/app-bridge @frontify/fondue react react-dom
```

Your block provides `@frontify/app-bridge`, `@frontify/fondue`, `react` and `react-dom`, and this package uses those same copies. Their versions need to match the package's `peerDependencies`: app-bridge 4, fondue 14 and React 18.

## Example

```ts
/* (c) Copyright Frontify Ltd., all rights reserved. */

import { defineSettings } from '@frontify/guideline-blocks-settings';

export const settings = defineSettings({
    main: [
        {
            id: 'example',
            type: 'dropdown',
            defaultValue: 'solid',
            choices: [
                {
                    value: 'noline',
                    icon: 'DividerBlank',
                    label: 'Spacer (no line)',
                },
                {
                    value: 'solid',
                    icon: 'DividerSolid',
                    label: 'Line',
                },
            ],
            onChange: (bundle): void => {
                const blockWidth = Number(bundle.getBlock('widthCustom')?.value);
                if (!Number.isNaN(blockWidth)) {
                    bundle.setBlockValue('widthCustom', `${blockWidth}%`);
                }
            },
        },
    ],
});
```

# Block development helpers

## Code Structure

- `components` (React components which are reused across multiple blocks)
- `utilities` (functionality without business logic)
- `helpers` (functionality with business logic)

## Using components

To use React components, you need to add the styles import from the `@frontify/guideline-blocks-settings` package:

```ts
import '@frontify/guideline-blocks-settings/styles';
```

## Converting legacy rich text

The legacy rich text editor stores its value as Slate JSON. `convertLegacyRichText` turns a stored value into a document of the new rich text editor (`@frontify/fondue/rich-text-editor`). It never throws on a value, and the same input always gives the same result. An error that `resolveMention` throws reaches the caller.

```ts
import { convertLegacyRichText } from '@frontify/guideline-blocks-settings';

const converted = convertLegacyRichText(storedValue, { resolveMention });
```

`resolveMention(kind, id)` returns the names a mention shows: `{ status: 'resolved', username, name }`, or `{ status: 'unresolved' }`. `kind` is `undefined` for a person, or `'group'` or `'all'`. Without a resolver, every mention is unresolved. An unresolved mention keeps its legacy `value` as its name, with an empty username.

### Outcomes

| Outcome           | Document | Meaning                                                    |
| ----------------- | -------- | ---------------------------------------------------------- |
| `exact`           | yes      | Nothing was lost or guessed.                               |
| `requires-review` | yes      | The document keeps everything, but a person must check it. |
| `unsupported`     | `null`   | The value is not converted here.                           |
| `invalid`         | `null`   | The value is not a legacy value.                           |

Each result has `diagnostics`: a list of `{ code, path }`. The path holds child indexes, from the root array of the legacy value. A diagnostic never holds text, URLs or ids from the value.

### Diagnostic codes

| Code                   | Outcome           | Cause                                                                               |
| ---------------------- | ----------------- | ----------------------------------------------------------------------------------- |
| `unknown-element`      | `requires-review` | An element type the new format does not have, or an element in the wrong place, is kept as stored. So is a link or button without text, and a button with a line break or next to an equal button. |
| `unknown-property`     | `requires-review` | A property the new format does not have. It is kept as stored where the format allows it. The `chosenLink` of a link or button is not kept. |
| `mention-unresolved`   | `requires-review` | The resolver does not know the mention. Its id stays; its name is the legacy label, its username is empty.          |
| `link-unsafe`          | `requires-review` | A link or button address that is missing, empty, longer than 2048 characters, not http, https, mailto, tel or relative, or that holds a control character, `"`, `<`, `>` or credentials. The text stays without the link. An element kept as stored, and every node inside it, loses a `url`, `href`, chosen link or text link whose address is unsafe. |
| `link-conflict`        | `requires-review` | A link that shows another address or tab while it is edited than when it is viewed. It keeps what viewers see; if the chosen address is not text, it keeps the url. |
| `button-style-unknown` | `requires-review` | A button style other than primary, secondary or tertiary. It becomes a plain link.  |
| `color-unparsed`       | `requires-review` | A text colour that is not `rgb()`, `rgba()`, `#rgb`, `#rrggbb` or `#rrggbbaa`. It is removed. |
| `excluded-marks`       | `requires-review` | Text that is both subscript and superscript. It keeps subscript.                    |
| `indent-jump`          | `requires-review` | A to-do item indented more than one level below the item before it.                |
| `html-value`           | `unsupported`     | The value is HTML or plain text, not JSON.                                          |
| `reserved-type`        | `unsupported`     | An element that cannot be converted, or a node inside it, has the type name of a new-format block or inline, so it cannot be kept as stored. |
| `limit-exceeded`       | `unsupported`     | The value is over 5 MiB, 50,000 nodes, 64 levels deep or 1,000,000 characters in one text. |
| `invalid-value`        | `invalid`         | The value is JSON, but not an array.                                                |
| `invalid-node`         | `invalid`         | A node in the array is not a text or an element.                                    |

### Writing back to legacy

`toLegacyRichText` turns a document of the new rich text editor back into a legacy Slate tree, so content can go back to the legacy editor. It returns a tree for every document within the limits of `convertLegacyRichText`. Where the legacy format cannot hold part of the document, it writes the closest legacy form and keeps the text. An unknown block or inline that the legacy format can hold whole is legacy content that `convertLegacyRichText` kept, so it is written back as stored. It never throws, and the same input always gives the same result.

```ts
import { toLegacyRichText } from '@frontify/guideline-blocks-settings';

const written = toLegacyRichText(document, { columns: 2 });
if (written.outcome === 'not-reversible') {
    keepDraft(document);
    if (written.diagnostics[0].code === 'limit-exceeded') {
        showTooLargeMessage();
    }
} else {
    save(JSON.stringify(written.value));
}
```

| Outcome | Meaning                                                      |
| ------- | ------------------------------------------------------------ |
| `exact` | Nothing was changed or dropped. `diagnostics` is empty.      |
| `lossy` | Part of the document was changed or dropped. `diagnostics` says where. |
| `not-reversible` | There is no tree, so nothing can be saved. `diagnostics` holds one `lost-document` when the value is not a document, or one `limit-exceeded` when the tree would be over a limit of `convertLegacyRichText`. Keep the draft and tell the user the document is too large. |

`columns` is the column count of the legacy editor. The first `columns - 1` column breaks are active, the others inactive. The default is `1`.

`toLegacyRichText` writes a mention's `name` as its legacy `value`, the label legacy readers show.

An alignment is written unchanged, `start` and `end` included.

Each diagnostic is a `{ code, path }`. There is at most one diagnostic per code and path, so one path can have several codes. The path holds child indexes from `blocks`.

| Code             | Cause |
| ---------------- | ----- |
| `lost-document`  | The value is not an object with `version` 1 and a list of blocks. The outcome is `not-reversible`. |
| `limit-exceeded` | The tree would be over 50,000 nodes or 1,000,000 characters in one text, or writing it would copy over 1,000,000 values. The outcome is `not-reversible`. |
| `lost-block`     | An entry in `blocks` that is not a node is skipped. A block the legacy format does not have, such as a table, or a block in a place it does not allow. It becomes the closest legacy block that holds its text. An empty list gets one empty item. A column break with no block before it is dropped. A column break past `columns - 1` becomes an inactive break, which the legacy format does not show. A check list right after another one joins it. |
| `lost-inline`    | An inline the legacy format does not have, or a text that is not a string. It becomes plain text, or is dropped when it has no text. A line feed in a text stays and shows as a line break. |
| `lost-mark`      | A mark, colour or link the legacy format cannot hold. It is dropped and the text stays. A link keeps its known tab and appearance and drops only the unknown part: an undeclared key is left out, an `openInNewTab` other than true opens in the same tab, and an unknown appearance makes a plain link. Text that is both subscript and superscript keeps subscript. |
| `lost-property`  | A key the legacy format cannot hold: one the legacy editor reads with another meaning, one with an unsafe address, a link or button `target` other than `_blank` or `_self`, a numbered list `start`, or a key on the document, a mention, a break or a column break. It is dropped. A to-do state other than checked becomes unchecked. |
| `lost-alignment` | An alignment that is not text. It is dropped. |

## Reading legacy rich text as plain text

`toLegacyPlainText` reads a stored legacy value as plain text. It has no size limit, so it also reads values that `convertLegacyRichText` refuses as `unsupported`. It never throws on a value, and it returns one of two results: `{ status: 'text', text }`, or `{ status: 'no-legacy-tree' }` when the value is HTML, plain text, JSON that is not an array, or JSON nested deeper than a legacy tree can be. An empty value (`null`, `undefined`, `''`, `'null'`, `'<br />'`) gives empty text.

```ts
import { toLegacyPlainText } from '@frontify/guideline-blocks-settings';

const result = toLegacyPlainText(storedValue, {
    mentionText: (kind, id) => `@${id}`,
});

if (result.status === 'text') {
    console.log(result.text);
}
```

Each block gives one line, and the lines are joined with `\n`. A block's text, links, buttons, emojis and mentions form its line, in reading order. A block inside a block, such as a nested list, starts its own lines. A block without children gives no line. An element type that is not a link, button, mention or emoji counts as a block. Text is read as written, with no marks, list markers, alignment or link addresses.

`mentionText(kind, id)` is required and returns the text of a mention. `kind` is `undefined` for a person, or `'group'` or `'all'`. A mention without an id, or with an unknown category, reads as its own children.

## Development

The package uses the workspace versions of `@frontify/sidebar-settings` and `@frontify/app-bridge` from their `dist` folders, so build those first. From the repository root:

```sh
pnpm install
pnpm build:sidebar-settings
pnpm build:app-bridge
```

Then, in `packages/guideline-blocks-settings`:

| Command          | What it does                                                    |
| ---------------- | --------------------------------------------------------------- |
| `pnpm build`     | Builds the package; linked packages pick up the change directly |
| `pnpm test`      | Runs the tests                                                  |
| `pnpm lint`      | Runs the linter                                                 |
| `pnpm typecheck` | Runs the type checker                                           |

CI also checks the package against a published app-bridge version. To do the same locally, install that version temporarily from the repository root:

```sh
pnpm add @frontify/app-bridge@^4.0.0 --filter {packages/guideline-blocks-settings}
```

To switch back, restore `packages/guideline-blocks-settings/package.json` and `pnpm-lock.yaml`, then run `pnpm install`.
