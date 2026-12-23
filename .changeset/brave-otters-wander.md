---
"@frontify/guideline-blocks-settings": patch
---

fix(RichTextEditor): stop one-column text from overlapping or being cut at a page break when printed

Text in one column, including text set to more columns while its container is narrower than the column breakpoint, is no longer a CSS multi-column container, which browsers break badly across printed pages. Text laid out in two or more columns prints as before. On screen nothing moves, except that a column break left in one-column text no longer pushes the text after it out to the right.
