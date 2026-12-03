---
"@frontify/guideline-blocks-settings": minor
---

feat: add `convertLegacyRichText`

`convertLegacyRichText` converts a stored legacy rich text value (Slate JSON) to a document of the new rich text editor. Its result has an outcome (`exact`, `requires-review`, `unsupported` or `invalid`) and diagnostics that hold only codes and paths.

```ts
import { convertLegacyRichText } from '@frontify/guideline-blocks-settings';

const result = convertLegacyRichText(storedValue);
```
