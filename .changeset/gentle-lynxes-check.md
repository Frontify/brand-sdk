---
"@frontify/guideline-blocks-settings": patch
---

fix(RichTextEditor): validate the link of a pasted button

Pasting HTML that contains an `<a class="btn">` created a button with whatever `href` the anchor carried, including `javascript:` URLs. A pasted button now has to pass the same link check as one created in the button modal, otherwise it is pasted as plain text. The `target` of a pasted button is limited to `_blank` and `_self`.
