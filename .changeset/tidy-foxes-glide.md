---
"@frontify/guideline-blocks-settings": patch
---

fix: keep the attachments context stable between renders, and stop flyout toolbar buttons from sharing a React key

`useAttachmentOperations`, `useAttachments` and the attachments providers now return the same handlers and context value until the attachments change, so components that read `useAttachmentsContext` no longer re-render on every parent render. Flyout items in the `BlockItemWrapper` toolbar are keyed by their `flyoutId`, which fixes duplicate keys when the tooltip is not a string. A failure while browsing for, uploading or replacing an attachment is now logged with `console.error` instead of becoming an unhandled promise rejection. The `Attachments` component also leaves its loading state when `onBrowse`, `onUpload`, `onReplaceWithBrowse` or `onReplaceWithUpload` rejects, or when an upload fails, instead of showing the loading indicator forever.
