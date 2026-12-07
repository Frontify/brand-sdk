---
"@frontify/guideline-blocks-settings": minor
---

feat: add `toLegacyRichText`

`toLegacyRichText` writes a document of the new rich text editor back as a legacy Slate tree. Its outcome is `exact` when nothing was changed, or `lossy` with one `lost-*` diagnostic per path where the closest legacy form was written; both hold the tree. A value that is not a document gives `not-reversible`, with no tree and one `lost-document` diagnostic, so a host saves nothing.

A very large document does not write: when its tree would exceed a limit of the legacy reader, the outcome is `not-reversible` with one `limit-exceeded` diagnostic. Keep the draft and tell the user the document is too large.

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
