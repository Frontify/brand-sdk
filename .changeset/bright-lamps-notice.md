---
"@frontify/guideline-blocks-settings": minor
---

feat: add `findUncoveredContent`

`findUncoveredContent` reports what an editor cannot hold in a converted rich text document: the blocks, inlines, marks and block attributes it does not declare by name, and text runs inside a block that holds blocks. Each finding holds a kind and a path; every kind but `text` also holds a name.

```ts
import { convertLegacyRichText, findUncoveredContent } from '@frontify/guideline-blocks-settings';

const result = convertLegacyRichText(storedValue);
if (result.document !== null) {
    const uncovered = findUncoveredContent(result.document, {
        blocks: { quote: { content: 'text', attributes: [] } },
        marks: ['bold'],
        inlines: [],
        blockAttributes: ['align'],
    });
}
```
