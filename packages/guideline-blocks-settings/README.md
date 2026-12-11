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

The legacy rich text editor stores its value as Slate JSON. `convertLegacyRichText` turns a stored value into a document of the new rich text editor (`@frontify/fondue/rich-text-editor`). The function is pure: it never throws, and the same input always gives the same result.

```ts
import { convertLegacyRichText } from '@frontify/guideline-blocks-settings';

const converted = convertLegacyRichText(storedValue);
```

### Outcomes

| Outcome           | Document | Meaning                                                    |
| ----------------- | -------- | ---------------------------------------------------------- |
| `exact`           | yes      | Nothing was lost or guessed.                               |
| `requires-review` | yes      | The document keeps everything, but a person must check it. |
| `unsupported`     | `null`   | The value is not converted here.                           |
| `invalid`         | `null`   | The value is not a legacy value.                           |

Links, buttons and mentions are not read yet. A link or button is kept whole for review (`unknown-element`), and a value with a mention is `unsupported` (`reserved-type`).

Each result has `diagnostics`: a list of `{ code, path }`. The path holds child indexes, from the root array of the legacy value. A diagnostic never holds text, URLs or ids from the value.

### Diagnostic codes

| Code                   | Outcome           | Cause                                                                               |
| ---------------------- | ----------------- | ----------------------------------------------------------------------------------- |
| `unknown-element`      | `requires-review` | An element type the new format does not have, or an element in the wrong place. It is kept as stored. |
| `unknown-property`     | `requires-review` | A property the new format does not have. It is kept as stored where the format allows it. |
| `color-unparsed`       | `requires-review` | A text colour that is not `rgb()`, `rgba()`, `#rgb`, `#rrggbb` or `#rrggbbaa`. It is removed. |
| `excluded-marks`       | `requires-review` | Text that is both subscript and superscript. It keeps subscript.                    |
| `indent-jump`          | `requires-review` | A to-do item indented more than one level below the item before it.                |
| `html-value`           | `unsupported`     | The value is HTML or plain text, not JSON.                                          |
| `reserved-type`        | `unsupported`     | An element that cannot be converted, or a node inside it, has the type name of a new-format block or inline, so it cannot be kept as stored. |
| `limit-exceeded`       | `unsupported`     | The value is over 5 MiB, 50,000 nodes, 64 levels deep or 1,000,000 characters in one text. |
| `invalid-value`        | `invalid`         | The value is JSON, but not an array.                                                |
| `invalid-node`         | `invalid`         | A node in the array is not a text or an element.                                    |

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
