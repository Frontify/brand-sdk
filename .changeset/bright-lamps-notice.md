---
"@frontify/guideline-blocks-settings": minor
---

feat: add `findUncoveredContent`

`findUncoveredContent` reports which blocks, inlines, marks and block attributes of a converted rich text document an editor cannot hold, given the content it declares by name. Each finding holds a kind, a name and a path.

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
