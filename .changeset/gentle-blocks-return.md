---
"@frontify/guideline-blocks-settings": minor
---

feat: add `toLegacyRichText`

`toLegacyRichText` writes a document of the new rich text editor back as a legacy Slate tree. It always returns a tree. Its outcome is `exact` when nothing was changed, or `lossy` with one `lost-*` diagnostic per path where the closest legacy form was written.

```ts
import { toLegacyRichText } from '@frontify/guideline-blocks-settings';

const written = toLegacyRichText(document, { columns: 2 });
save(JSON.stringify(written.value));
```
