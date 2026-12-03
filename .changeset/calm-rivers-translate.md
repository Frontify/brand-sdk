---
"@frontify/guideline-blocks-settings": minor
---

feat: add `convertLegacyRichText` and `toLegacyPlainText`

`convertLegacyRichText` converts a stored legacy rich text value (Slate JSON) to a document of the new rich text editor. Its result has an outcome (`exact`, `requires-review`, `unsupported` or `invalid`) and diagnostics that hold only codes and paths.

`toLegacyPlainText` reads a stored legacy value as plain text, one line per block, at any size. The caller gives the text of each mention with `mentionText`. It returns a `status` of `text` or `no-legacy-tree`.

```ts
import { convertLegacyRichText, toLegacyPlainText } from '@frontify/guideline-blocks-settings';

const result = convertLegacyRichText(storedValue, { resolveMention });

const plain = toLegacyPlainText(storedValue, { mentionText: (kind, id) => `@${id}` });
```
