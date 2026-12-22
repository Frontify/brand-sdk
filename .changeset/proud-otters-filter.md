---
"@frontify/guideline-blocks-settings": patch
---

fix(RichTextEditor): do not render unsafe links or injected markup from a stored value

A rich text value is stored in the block settings, so it can contain links and markup that never went through the link modals. `RichTextEditor` now checks a stored value again when it renders it:

- In view mode, a link or button only keeps its `href` if it is a web, mail or phone link (`javascript:`, `data:` and similar are dropped), `target` is limited to the standard keywords, links that open in a new tab get `rel="noopener"`, and elements, attributes and event handlers that are not part of the rich text markup are removed.
- In edit mode, links, buttons and the link preview popovers apply the same link check.
