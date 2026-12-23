---
"@frontify/guideline-blocks-settings": patch
---

fix(RichTextEditor): print text with the `columns` prop without overlapping or cut lines at a page break

One-column text is no longer rendered as a CSS multi-column container, which browsers break badly across printed pages. The layout on screen stays the same.
