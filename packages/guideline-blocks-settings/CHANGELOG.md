# @frontify/guideline-blocks-settings

## 4.0.3

### Patch Changes

- [#1867](https://github.com/Frontify/brand-sdk/pull/1867) [`2f96480`](https://github.com/Frontify/brand-sdk/commit/2f9648058880662ad95a985b9dcf9a7912cbb038) Thanks [@ragi96](https://github.com/ragi96)! - fix(RichTextEditor): stop one-column text from overlapping or being cut at a page break when printed
  
  Text in one column, including text set to more columns while its container is narrower than the column breakpoint, is no longer a CSS multi-column container, which browsers break badly across printed pages. Text laid out in two or more columns prints as before. On screen nothing moves, except that a column break left in one-column text no longer pushes the text after it out to the right.

## 4.0.2

### Patch Changes

- [#1863](https://github.com/Frontify/brand-sdk/pull/1863) [`0195b92`](https://github.com/Frontify/brand-sdk/commit/0195b921be647c48b760c413f651d11d8a9dfdf4) Thanks [@ragi96](https://github.com/ragi96)! - fix(RichTextEditor): validate the link of a pasted button
  
  Pasting HTML that contains an `<a class="btn">` created a button with whatever `href` the anchor carried, including `javascript:` URLs. A pasted button now has to pass the same link check as one created in the button modal, otherwise it is pasted as plain text. The `target` of a pasted button is limited to `_blank` and `_self`.

- [#1856](https://github.com/Frontify/brand-sdk/pull/1856) [`c20a8dd`](https://github.com/Frontify/brand-sdk/commit/c20a8dd6f47645fc8364d3dbdbe83041d03de5b4) Thanks [@ragi96](https://github.com/ragi96)! - fix: keep the attachments context stable between renders, and stop flyout toolbar buttons from sharing a React key
  
  `useAttachmentOperations`, `useAttachments` and the attachments providers now return the same handlers and context value until the attachments change, so components that read `useAttachmentsContext` no longer re-render on every parent render. Flyout items in the `BlockItemWrapper` toolbar are keyed by their `flyoutId`, which fixes duplicate keys when the tooltip is not a string. A failure while browsing for, uploading or replacing an attachment is now logged with `console.error` instead of becoming an unhandled promise rejection. The `Attachments` component also leaves its loading state when `onBrowse`, `onUpload`, `onReplaceWithBrowse` or `onReplaceWithUpload` rejects, or when an upload fails, instead of showing the loading indicator forever.

## 4.0.1

### Patch Changes

- [#1824](https://github.com/Frontify/brand-sdk/pull/1824) [`cfb288e`](https://github.com/Frontify/brand-sdk/commit/cfb288ec97bb922a90d1196eaee8b4d74d24bcdd) Thanks [@ragi96](https://github.com/ragi96)! - chore(deps): require the stable `@frontify/app-bridge` `^4.0.0` as peer dependency

## 4.0.0

### Major Changes

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - chore(deps): bump `@frontify/fondue` to `14.0.0-beta.2`
  
  The rich text editor props and plugins (`RichTextEditor`, `LinkPlugin`, `ButtonPlugin`, `AllTextStylePlugins`, …) are now typed against fondue 14. If your block builds a `PluginComposer` from its own `@frontify/fondue/rte`, upgrade it to `@frontify/fondue@14.0.0-beta.2` as well; on fondue 13 the plugins no longer type-check against these props.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - chore(deps): make `@frontify/fondue` a peer dependency
  
  The package no longer installs its own copy of fondue; it uses the one your block depends on. Add fondue to your block if it isn't there yet:
  
  ```sh
  pnpm add @frontify/fondue@^14.0.0-beta.2
  ```
  
  The rich text editor props and plugins (`RichTextEditor`, `LinkPlugin`, `ButtonPlugin`, `AllTextStylePlugins`, …) use fondue's editor classes. With a single fondue copy, a `PluginComposer` you build from `@frontify/fondue/rte` type-checks against them; with two copies it didn't. If your block is on another fondue version, npm stops with an `ERESOLVE` error and pnpm reports an unmet peer instead of silently installing a second copy.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove the unused `isDark` and `getReadableColor` color utilities and stop exporting `toShortRgba`
  
  None of these were used by Frontify's own blocks. If your block still uses them, call `@ctrl/tinycolor` directly with a color string from `toRgbaString`:
  
  ```ts
  import { TinyColor, readability } from '@ctrl/tinycolor';
  import { toRgbaString } from '@frontify/guideline-blocks-settings';
  
  // isDark(color)
  const dark = new TinyColor(toRgbaString(color)).isDark();
  
  // getReadableColor(textColor, backgroundColor) darkened the text color until the contrast was at least 4.5
  const contrast = readability(toRgbaString(textColor), toRgbaString(backgroundColor));
  ```
  
  `toShortRgba` mapped `{ red, green, blue, alpha }` to `{ r, g, b, a }`. The other color utilities still accept the long format.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat(RichTextEditor)!: open the in-sourced link chooser from the app bridge
  
  The rich text editor's "Internal link" button now dispatches the app bridge `openLinkChooser` command instead of rendering its own document browser, so link selection reuses the in-sourced chooser provided by the host. The hosting app must handle the `openLinkChooser`/`closeLinkChooser` commands and emit the `linkChosen` event. Applies to both the Link and Button plugins; the URL field and "Open in new tab" toggle are unchanged.
  
  BREAKING CHANGE: the `@frontify/app-bridge` peer dependency is now `^4.0.0-alpha.0` (previously `^3.0.0 || ^4.0.0-alpha.0`), since `useLinkChooser` is only available in app-bridge v4.
  
  BREAKING CHANGE: the `LinkSelector` component and the `InitiallyExpandedItems` and `DocumentSectionWithTitle` types are no longer exported. They powered the old in-package internal-link browser that the app bridge link chooser replaces. Consumers rendering `LinkSelector` directly should switch to the app bridge link chooser (`openLinkChooser`); the `LinkInput` component is unaffected.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor(RichTextEditor): remove deprecated `id` prop
  
  The `id` prop on `RichTextEditorProps` has been removed. It was deprecated and unused — the identifier is now handled automatically.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - build: publish ES modules only
  
  The package no longer ships its UMD and CommonJS builds. `require()` now resolves to the ES module build, the same file `import` uses, so bundlers resolve the same code as before.
  
  Neither old build worked with `require()` in Node: both used a `.js` extension in a `"type": "module"` package, so Node loaded them as ES modules.
  
  If Jest loads the package as CommonJS, let it transform the package, the same way it already has to for `@frontify/app-bridge`:
  
  ```js
  transformIgnorePatterns: ['/node_modules/(?!@frontify/)'],
  ```

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - chore: stop shipping fondue's deprecated CSS variables in `@frontify/guideline-blocks-settings/styles`
  
  The stylesheet no longer defines fondue's deprecated `:root` variables, such as `--text-color`, `--line-color` and `--box-neutral-color`. The components in this package don't use them. If your own block CSS still reads them, switch to the current fondue tokens:
  
  | Deprecated | Current |
  | --- | --- |
  | `--text-color` | `--color-primary-default` |
  | `--text-color-weak` | `--color-secondary-default` |
  | `--text-color-negative` | `--color-error-default` |
  | `--base-color` | `--color-surface-default` |
  | `--box-neutral-color` | `--color-container-secondary-default` |
  | `--box-selected-color` | `--color-container-highlight-default` |
  | `--line-color` | `--color-line-mid` |
  | `--line-color-strong` | `--color-line-strong` |
  
  fondue's `deprecatedBaseTokens.css` lists the mapping for every variable. Until you've migrated, you can import that file yourself:
  
  ```ts
  import '@frontify/fondue/dist/packages/tokens/legacy/deprecatedBaseTokens.css';
  ```

### Minor Changes

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat: add `useBlockPrivacySettings` and `getSecurityAssetViewerSetting` so blocks can override the global privacy settings without resolving them by hand
  
  `useBlockPrivacySettings` returns the global privacy settings, or the block's own overrides when its security is set to custom. A privacy setting the block offers no override switch for stays global.
  
  ```ts
  // settings.ts
  import {
      defineSettings,
      getSecurityAssetViewerSetting,
      getSecurityDownloadableSetting,
      getSecurityGlobalControlSetting,
  } from '@frontify/guideline-blocks-settings';
  
  export const settings = defineSettings({
      security: [...getSecurityGlobalControlSetting(), getSecurityAssetViewerSetting(), getSecurityDownloadableSetting()],
  });
  
  // Block.tsx
  import { useBlockPrivacySettings } from '@frontify/guideline-blocks-settings';
  
  const { assetViewerEnabled, assetDownloadEnabled } = useBlockPrivacySettings(appBridge, {
      assetViewerId: 'assetViewerEnabled',
      downloadableId: 'downloadable',
  });
  ```

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat: add `ColorChooser` component that renders the host color chooser in place, e.g. inside a block's flyout
  
  ```tsx
  <Flyout.Content>
      <ColorChooser appBridge={appBridge} color={color} onColorSelect={setDraftColor} />
  </Flyout.Content>
  ```
  
  Requires `@frontify/app-bridge` `4.0.0-alpha.76` or newer, which adds the `openColorChooser`/`closeColorChooser` commands.

### Patch Changes

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - chore(deps): require `@frontify/fondue` `^14.0.0-rc.3` as peer dependency
  
  Blocks on an earlier fondue 14 prerelease need to update:
  
  ```sh
  pnpm add @frontify/fondue@^14.0.0-rc.3
  ```

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - chore(deps): require `@frontify/app-bridge` `^4.0.0-alpha.83` as peer dependency

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - chore(deps): bump `@frontify/fondue` to `14.0.0-rc.0`

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - fix(Attachments): upload attachments through the host
  
  `Attachments` passes its app bridge to `useAssetUpload`, which now uploads through the host.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - fix(RichTextEditor): open the insert link modal next to the selection instead of the top left corner of the page

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - fix: stop toolbar and rich text editor buttons from submitting a surrounding form
  
  The block item toolbar buttons and the edit, remove and style buttons in the rich text editor's link and button popovers had no `type`, so inside a `<form>` they acted as submit buttons. They are now `type="button"`.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - chore(deps): bump `@frontify/fondue` to `^13.7.8`

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - chore(deps): bump `@frontify/fondue` to `^13.7.10`

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - fix(RichTextEditor): keep the link and button popovers in default colors
  
  The link and button popovers render on a fixed white surface, but inherited the guideline's body and link colors, so a light theme made the URL and icons invisible. Text and icons now use the default dark color and the URL a fixed blue, while the theme typography is kept.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - perf: let bundlers drop the parts of the package a block doesn't use
  
  Importing any export, such as `defineBlock` or a settings helper, no longer pulls the whole package into your block bundle. Blocks that don't use the `RichTextEditor` no longer ship it, along with its emoji data.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - fix(Attachments): announce the attachment name on the download button
  
  The download button carried an `aria-label` that overrode its visible label, so screen readers announced "Download attachment" without saying which attachment. The action is now conveyed by screen-reader-only text in front of the attachment title, making both the action and its target audible. (Originally fixed in 3.0.6.)

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - fix(RichTextEditor): assert `zIndex: 'auto'` on the floating link and button portals
  
  These modals are portaled to `document.body` and rely on DOM order so that a dialog
  opened from them -- notably the guideline LinkChooser -- renders on top. Guideline
  portals can carry custom CSS that sets a `z-index` on body children, which lifted the
  modal above that dialog and left the chooser unreachable behind it. Asserting the value
  inline wins over those rules.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - fix(BlockItemWrapper): replace deprecated `FOCUS_VISIBLE_STYLE` with the `tw-ring-focus` token utility in toolbar buttons

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - fix(RichTextEditor): show the section's color scheme in the button and link modals
  
  The insert/edit modals of the button and link plugins are portaled to `document.body`, so their style previews resolved the default color scheme's theme variables instead of those scoped to the editor's section. The modals now copy the theme variables that the scope around the editor declares onto their portaled wrapper.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - chore: remove unused internal testing dummy

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - fix(Link): keep root-relative urls untouched
  
  Root-relative urls entered in the link and button flyouts — such as `/hub/167` — were treated as invalid and turned into a broken absolute url like `https:///hub/167`. Any path starting with `/` is now accepted and stored as-is, so links keep working across multiple domains and sites. Previously only `/document/…` and `/r/…` were preserved. (Originally fixed in 3.0.5.)

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - fix: keep `@frontify/guideline-blocks-settings/styles` in webpack production builds
  
  The package marked all of its files as free of side effects, including the stylesheet. In production mode, webpack therefore dropped `import '@frontify/guideline-blocks-settings/styles'` and the block shipped without the package's styles. CSS files are now marked as having side effects; tree-shaking of the JavaScript exports is unchanged.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - fix: show missing borders, hover backgrounds and error colors
  
  Several components used old palette classes that the package's stylesheet doesn't generate, so those styles didn't render. They now use the current fondue tokens:
  
  - `BlockInjectButton`: the red border and text when an invalid file is dropped
  - Rich text editor link and button popovers: the hover background of the edit and remove icons, and the divider above the Cancel and Save buttons in the link dialog
  - Rich text editor button dialog: the outline around the selected button style
  - `Attachments`: the divider below the attachment list
  
  The block item toolbar now uses fondue's radius and shadow tokens as well: its corners are slightly tighter (4px instead of 6px) and its shadow matches fondue's flyouts.

## 4.0.0-alpha.18

### Major Changes

- [#1805](https://github.com/Frontify/brand-sdk/pull/1805) [`0c41af6`](https://github.com/Frontify/brand-sdk/commit/0c41af629771693c469587e2e3083cca89b571a8) Thanks [@ragi96](https://github.com/ragi96)! - chore(deps): make `@frontify/fondue` a peer dependency
  
  The package no longer installs its own copy of fondue; it uses the one your block depends on. Add fondue to your block if it isn't there yet:
  
  ```sh
  pnpm add @frontify/fondue@^14.0.0-beta.2
  ```
  
  The rich text editor props and plugins (`RichTextEditor`, `LinkPlugin`, `ButtonPlugin`, `AllTextStylePlugins`, …) use fondue's editor classes. With a single fondue copy, a `PluginComposer` you build from `@frontify/fondue/rte` type-checks against them; with two copies it didn't. If your block is on another fondue version, npm stops with an `ERESOLVE` error and pnpm reports an unmet peer instead of silently installing a second copy.

## 4.0.0-alpha.17

### Major Changes

- [#1807](https://github.com/Frontify/brand-sdk/pull/1807) [`41536a9`](https://github.com/Frontify/brand-sdk/commit/41536a987d36ca07a221bbdf0baa36092699ac09) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove the unused `isDark` and `getReadableColor` color utilities and stop exporting `toShortRgba`
  
  None of these were used by Frontify's own blocks. If your block still uses them, call `@ctrl/tinycolor` directly with a color string from `toRgbaString`:
  
  ```ts
  import { TinyColor, readability } from '@ctrl/tinycolor';
  import { toRgbaString } from '@frontify/guideline-blocks-settings';
  
  // isDark(color)
  const dark = new TinyColor(toRgbaString(color)).isDark();
  
  // getReadableColor(textColor, backgroundColor) darkened the text color until the contrast was at least 4.5
  const contrast = readability(toRgbaString(textColor), toRgbaString(backgroundColor));
  ```
  
  `toShortRgba` mapped `{ red, green, blue, alpha }` to `{ r, g, b, a }`. The other color utilities still accept the long format.

### Patch Changes

- [#1812](https://github.com/Frontify/brand-sdk/pull/1812) [`423d0f8`](https://github.com/Frontify/brand-sdk/commit/423d0f8532c4753c4826ace3fe5eb6ed19d7c274) Thanks [@ragi96](https://github.com/ragi96)! - chore(deps): bump `@frontify/fondue` to `14.0.0-rc.0`

- [#1804](https://github.com/Frontify/brand-sdk/pull/1804) [`e7865d9`](https://github.com/Frontify/brand-sdk/commit/e7865d9dad2dbc798c5b60bd5d1653063f0b1028) Thanks [@ragi96](https://github.com/ragi96)! - fix: stop toolbar and rich text editor buttons from submitting a surrounding form
  
  The block item toolbar buttons and the edit, remove and style buttons in the rich text editor's link and button popovers had no `type`, so inside a `<form>` they acted as submit buttons. They are now `type="button"`.

- [#1803](https://github.com/Frontify/brand-sdk/pull/1803) [`f2dcfbf`](https://github.com/Frontify/brand-sdk/commit/f2dcfbfd66b92c6350ec660051b8e76197fabdc5) Thanks [@ragi96](https://github.com/ragi96)! - fix: keep `@frontify/guideline-blocks-settings/styles` in webpack production builds
  
  The package marked all of its files as free of side effects, including the stylesheet. In production mode, webpack therefore dropped `import '@frontify/guideline-blocks-settings/styles'` and the block shipped without the package's styles. CSS files are now marked as having side effects; tree-shaking of the JavaScript exports is unchanged.

## 4.0.0-alpha.16

### Major Changes

- [#1800](https://github.com/Frontify/brand-sdk/pull/1800) [`92716ea`](https://github.com/Frontify/brand-sdk/commit/92716eac1dace904e50688cbdac0c18b2b05a8a0) Thanks [@ragi96](https://github.com/ragi96)! - chore(deps): bump `@frontify/fondue` to `14.0.0-beta.2`
  
  The rich text editor props and plugins (`RichTextEditor`, `LinkPlugin`, `ButtonPlugin`, `AllTextStylePlugins`, …) are now typed against fondue 14. If your block builds a `PluginComposer` from its own `@frontify/fondue/rte`, upgrade it to `@frontify/fondue@14.0.0-beta.2` as well; on fondue 13 the plugins no longer type-check against these props.

- [#1802](https://github.com/Frontify/brand-sdk/pull/1802) [`1c55b54`](https://github.com/Frontify/brand-sdk/commit/1c55b540953ec6924dd46b711201013e2b09a5e8) Thanks [@ragi96](https://github.com/ragi96)! - chore: stop shipping fondue's deprecated CSS variables in `@frontify/guideline-blocks-settings/styles`
  
  The stylesheet no longer defines fondue's deprecated `:root` variables, such as `--text-color`, `--line-color` and `--box-neutral-color`. The components in this package don't use them. If your own block CSS still reads them, switch to the current fondue tokens:
  
  | Deprecated | Current |
  | --- | --- |
  | `--text-color` | `--color-primary-default` |
  | `--text-color-weak` | `--color-secondary-default` |
  | `--text-color-negative` | `--color-error-default` |
  | `--base-color` | `--color-surface-default` |
  | `--box-neutral-color` | `--color-container-secondary-default` |
  | `--box-selected-color` | `--color-container-highlight-default` |
  | `--line-color` | `--color-line-mid` |
  | `--line-color-strong` | `--color-line-strong` |
  
  fondue's `deprecatedBaseTokens.css` lists the mapping for every variable. Until you've migrated, you can import that file yourself:
  
  ```ts
  import '@frontify/fondue/dist/packages/tokens/legacy/deprecatedBaseTokens.css';
  ```

### Patch Changes

- [#1801](https://github.com/Frontify/brand-sdk/pull/1801) [`1e7a1ac`](https://github.com/Frontify/brand-sdk/commit/1e7a1ac17e1b7b03dcad906a1c4229f432fb623c) Thanks [@ragi96](https://github.com/ragi96)! - fix: show missing borders, hover backgrounds and error colors
  
  Several components used old palette classes that the package's stylesheet doesn't generate, so those styles didn't render. They now use the current fondue tokens:
  
  - `BlockInjectButton`: the red border and text when an invalid file is dropped
  - Rich text editor link and button popovers: the hover background of the edit and remove icons, and the divider above the Cancel and Save buttons in the link dialog
  - Rich text editor button dialog: the outline around the selected button style
  - `Attachments`: the divider below the attachment list
  
  The block item toolbar now uses fondue's radius and shadow tokens as well: its corners are slightly tighter (4px instead of 6px) and its shadow matches fondue's flyouts.

## 4.0.0-alpha.15

### Patch Changes

- [#1793](https://github.com/Frontify/brand-sdk/pull/1793) [`12498ba`](https://github.com/Frontify/brand-sdk/commit/12498bad6b4f30dd92e133ff21ca629b48ee2da6) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - fix(Attachments): upload attachments through the host
  
  `Attachments` passes its app bridge to `useAssetUpload`, which now uploads through the host.

## 4.0.0-alpha.14

### Patch Changes

- [#864](https://github.com/Frontify/brand-sdk/pull/864) [`b63a74c`](https://github.com/Frontify/brand-sdk/commit/b63a74ca6b6f9cb4bc4210e0e67f76c999d934a5) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - fix(RichTextEditor): keep the link and button popovers in default colors
  
  The link and button popovers render on a fixed white surface, but inherited the guideline's body and link colors, so a light theme made the URL and icons invisible. Text and icons now use the default dark color and the URL a fixed blue, while the theme typography is kept.

## 4.0.0-alpha.13

### Minor Changes

- [#1770](https://github.com/Frontify/brand-sdk/pull/1770) [`838be06`](https://github.com/Frontify/brand-sdk/commit/838be06aeb4dd385b0d428db0aa7888b53e3042a) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - feat: add `ColorChooser` component that renders the host color chooser in place, e.g. inside a block's flyout

    ```tsx
    <Flyout.Content>
        <ColorChooser appBridge={appBridge} color={color} onColorSelect={setDraftColor} />
    </Flyout.Content>
    ```

    Requires `@frontify/app-bridge` `4.0.0-alpha.76` or newer, which adds the `openColorChooser`/`closeColorChooser` commands.

## 4.0.0-alpha.12

### Minor Changes

- [#1771](https://github.com/Frontify/brand-sdk/pull/1771) [`dbdccf7`](https://github.com/Frontify/brand-sdk/commit/dbdccf7fa74b9685536ffcbcfb1f3a51d5ad8822) Thanks [@ragi96](https://github.com/ragi96)! - feat: add `useBlockPrivacySettings` and `getSecurityAssetViewerSetting` so blocks can override the global privacy settings without resolving them by hand

    `useBlockPrivacySettings` returns the global privacy settings, or the block's own overrides when its security is set to custom. A privacy setting the block offers no override switch for stays global.

    ```ts
    // settings.ts
    import {
        defineSettings,
        getSecurityAssetViewerSetting,
        getSecurityDownloadableSetting,
        getSecurityGlobalControlSetting,
    } from "@frontify/guideline-blocks-settings";

    export const settings = defineSettings({
        security: [
            ...getSecurityGlobalControlSetting(),
            getSecurityAssetViewerSetting(),
            getSecurityDownloadableSetting(),
        ],
    });

    // Block.tsx
    import { useBlockPrivacySettings } from "@frontify/guideline-blocks-settings";

    const { assetViewerEnabled, assetDownloadEnabled } = useBlockPrivacySettings(appBridge, {
        assetViewerId: "assetViewerEnabled",
        downloadableId: "downloadable",
    });
    ```

## 4.0.0-alpha.11

### Patch Changes

- [#1749](https://github.com/Frontify/brand-sdk/pull/1749) [`5b22255`](https://github.com/Frontify/brand-sdk/commit/5b22255b07d23307470b322eec1876c399488c63) Thanks [@ragi96](https://github.com/ragi96)! - chore(deps): bump `@frontify/fondue` to `^13.11.0`

## 4.0.0-alpha.10

### Patch Changes

- [#1739](https://github.com/Frontify/brand-sdk/pull/1739) [`d986170`](https://github.com/Frontify/brand-sdk/commit/d9861704056a17a6b63957e5b14656ce24f33bf9) Thanks [@benfrontify](https://github.com/benfrontify)! - fix(LinkInput): replace deprecated `FormControl` with `Label` and `Tooltip`

    The `info` text is now shown in a tooltip behind a question-mark icon next to the label.

- [#1746](https://github.com/Frontify/brand-sdk/pull/1746) [`016180a`](https://github.com/Frontify/brand-sdk/commit/016180af5d86f06765de0a1a31c8b1f8e68cb798) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - fix(RichTextEditor): open the insert link modal next to the selection instead of the top left corner of the page

- [#1741](https://github.com/Frontify/brand-sdk/pull/1741) [`d3603ef`](https://github.com/Frontify/brand-sdk/commit/d3603ef7a7f7706548c4f2fa994c86d519f35b05) Thanks [@benfrontify](https://github.com/benfrontify)! - fix(BlockItemWrapper): replace deprecated `FOCUS_VISIBLE_STYLE` with the `tw-ring-focus` token utility in toolbar buttons

## 4.0.0-alpha.9

### Major Changes

- [#1732](https://github.com/Frontify/brand-sdk/pull/1732) [`6c105ac`](https://github.com/Frontify/brand-sdk/commit/6c105ac6d871a3182f1e041727a471f28ebf3431) Thanks [@ragi96](https://github.com/ragi96)! - build: publish ES modules only

    The package no longer ships its UMD and CommonJS builds. `require()` now resolves to the ES module build, the same file `import` uses, so bundlers resolve the same code as before.

    Neither old build worked with `require()` in Node: both used a `.js` extension in a `"type": "module"` package, so Node loaded them as ES modules.

    If Jest loads the package as CommonJS, let it transform the package, the same way it already has to for `@frontify/app-bridge`:

    ```js
    transformIgnorePatterns: ['/node_modules/(?!@frontify/)'],
    ```

## 4.0.0-alpha.8

### Patch Changes

- [#1720](https://github.com/Frontify/brand-sdk/pull/1720) [`d004e57`](https://github.com/Frontify/brand-sdk/commit/d004e577be40d4fdb9fcacfc16e588eb3095c812) Thanks [@ragi96](https://github.com/ragi96)! - perf: let bundlers drop the parts of the package a block doesn't use

    Importing any export, such as `defineBlock` or a settings helper, no longer pulls the whole package into your block bundle. Blocks that don't use the `RichTextEditor` no longer ship it, along with its emoji data.

## 4.0.0-alpha.7

### Patch Changes

- [#1712](https://github.com/Frontify/brand-sdk/pull/1712) [`b3e13a0`](https://github.com/Frontify/brand-sdk/commit/b3e13a06fd9989a126aa52ee2e177f169b5a8df6) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - fix(RichTextEditor): show the section's color scheme in the button and link modals

    The insert/edit modals of the button and link plugins are portaled to `document.body`, so their style previews resolved the default color scheme's theme variables instead of those scoped to the editor's section. The modals now copy the theme variables that the scope around the editor declares onto their portaled wrapper.

## 4.0.0-alpha.6

### Patch Changes

- [#864](https://github.com/Frontify/brand-sdk/pull/864) [`f46a784`](https://github.com/Frontify/brand-sdk/commit/f46a7848a20468b6542346db10f431a7ceec6646) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - chore(deps): bump `@frontify/fondue` to `^13.7.10`

## 4.0.0-alpha.5

### Patch Changes

- [#864](https://github.com/Frontify/brand-sdk/pull/864) [`026a976`](https://github.com/Frontify/brand-sdk/commit/026a976fd8e92f7930db1e66b0467281fe074b55) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - fix(Attachments): announce the attachment name on the download button

    The download button carried an `aria-label` that overrode its visible label, so screen readers announced "Download attachment" without saying which attachment. The action is now conveyed by screen-reader-only text in front of the attachment title, making both the action and its target audible. (Originally fixed in 3.0.6.)

## 4.0.0-alpha.4

### Patch Changes

- [#1669](https://github.com/Frontify/brand-sdk/pull/1669) [`2de7282`](https://github.com/Frontify/brand-sdk/commit/2de7282a999c0d453bcf0071c0c0d0f47ffd7bb7) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - fix(RichTextEditor): assert `zIndex: 'auto'` on the floating link and button portals

    These modals are portaled to `document.body` and rely on DOM order so that a dialog
    opened from them -- notably the guideline LinkChooser -- renders on top. Guideline
    portals can carry custom CSS that sets a `z-index` on body children, which lifted the
    modal above that dialog and left the chooser unreachable behind it. Asserting the value
    inline wins over those rules.

## 4.0.0-alpha.3

### Major Changes

- feat(RichTextEditor)!: open the in-sourced link chooser from the app bridge

    The rich text editor's "Internal link" button now dispatches the app bridge `openLinkChooser` command instead of rendering its own document browser, so link selection reuses the in-sourced chooser provided by the host. The hosting app must handle the `openLinkChooser`/`closeLinkChooser` commands and emit the `linkChosen` event. Applies to both the Link and Button plugins; the URL field and "Open in new tab" toggle are unchanged.

    BREAKING CHANGE: the `@frontify/app-bridge` peer dependency is now `^4.0.0-alpha.0` (previously `^3.0.0 || ^4.0.0-alpha.0`), since `useLinkChooser` is only available in app-bridge v4.

    BREAKING CHANGE: the `LinkSelector` component and the `InitiallyExpandedItems` and `DocumentSectionWithTitle` types are no longer exported. They powered the old in-package internal-link browser that the app bridge link chooser replaces. Consumers rendering `LinkSelector` directly should switch to the app bridge link chooser (`openLinkChooser`); the `LinkInput` component is unaffected.

- refactor(RichTextEditor): remove deprecated `id` prop

    The `id` prop on `RichTextEditorProps` has been removed. It was deprecated and unused — the identifier is now handled automatically.

### Patch Changes

- chore(deps): bump `@frontify/fondue` to `^13.7.8`

- chore: remove unused internal testing dummy

- fix(Link): keep root-relative urls untouched

    Root-relative urls entered in the link and button flyouts — such as `/hub/167` — were treated as invalid and turned into a broken absolute url like `https:///hub/167`. Any path starting with `/` is now accepted and stored as-is, so links keep working across multiple domains and sites. Previously only `/document/…` and `/r/…` were preserved. (Originally fixed in 3.0.5.)

## 4.0.0-alpha.2

### Patch Changes

- fix(Link): keep root-relative urls untouched

    Root-relative urls entered in the link and button flyouts — such as `/hub/167` — were treated as invalid and turned into a broken absolute url like `https:///hub/167`. Any path starting with `/` is now accepted and stored as-is, so links keep working across multiple domains and sites. Previously only `/document/…` and `/r/…` were preserved. (Originally fixed in 3.0.5.)

## 4.0.0-alpha.1

### Patch Changes

- chore(deps): bump `@frontify/fondue` to `^13.7.8`

## 4.0.0-alpha.0

### Major Changes

- [#1644](https://github.com/Frontify/brand-sdk/pull/1644) [`6292c9a`](https://github.com/Frontify/brand-sdk/commit/6292c9adaa3e98353956f069ae7bfe0a979c3e97) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - feat(RichTextEditor)!: open the in-sourced link chooser from the app bridge

    The rich text editor's "Internal link" button now dispatches the app bridge `openLinkChooser` command instead of rendering its own document browser, so link selection reuses the in-sourced chooser provided by the host. The hosting app must handle the `openLinkChooser`/`closeLinkChooser` commands and emit the `linkChosen` event. Applies to both the Link and Button plugins; the URL field and "Open in new tab" toggle are unchanged.

    BREAKING CHANGE: the `@frontify/app-bridge` peer dependency is now `^4.0.0-alpha.0` (previously `^3.0.0 || ^4.0.0-alpha.0`), since `useLinkChooser` is only available in app-bridge v4.

    BREAKING CHANGE: the `LinkSelector` component and the `InitiallyExpandedItems` and `DocumentSectionWithTitle` types are no longer exported. They powered the old in-package internal-link browser that the app bridge link chooser replaces. Consumers rendering `LinkSelector` directly should switch to the app bridge link chooser (`openLinkChooser`); the `LinkInput` component is unaffected.

- [#1652](https://github.com/Frontify/brand-sdk/pull/1652) [`6cb6cc6`](https://github.com/Frontify/brand-sdk/commit/6cb6cc63857fe965f5af5abaddc63d5d58b4030a) Thanks [@ragi96](https://github.com/ragi96)! - refactor(RichTextEditor): remove deprecated `id` prop

    The `id` prop on `RichTextEditorProps` has been removed. It was deprecated and unused — the identifier is now handled automatically.

### Patch Changes

- [#1650](https://github.com/Frontify/brand-sdk/pull/1650) [`c97fd33`](https://github.com/Frontify/brand-sdk/commit/c97fd33663d579d7ed2b0b4ff81e43c3d31aa2ee) Thanks [@ragi96](https://github.com/ragi96)! - chore: remove unused internal testing dummy

## 3.0.12

### Patch Changes

- [#1783](https://github.com/Frontify/brand-sdk/pull/1783) [`47928c4`](https://github.com/Frontify/brand-sdk/commit/47928c47a210f4f4744ab5dd83da4ab3747599fd) Thanks [@benfrontify](https://github.com/benfrontify)! - fix(RichTextEditor): keep the link and button popovers in default colors

    The link and button popovers render on a fixed white surface, but inherited the guideline's body and link colors, so a light theme made the URL and icons invisible. Text and icons now use the default dark color and the URL a fixed blue, while the theme typography is kept.

## 3.0.11

### Patch Changes

- [#1749](https://github.com/Frontify/brand-sdk/pull/1749) [`5b22255`](https://github.com/Frontify/brand-sdk/commit/5b22255b07d23307470b322eec1876c399488c63) Thanks [@ragi96](https://github.com/ragi96)! - chore(deps): bump `@frontify/fondue` to `^13.11.0`

## 3.0.10

### Patch Changes

- [#1746](https://github.com/Frontify/brand-sdk/pull/1746) [`016180a`](https://github.com/Frontify/brand-sdk/commit/016180af5d86f06765de0a1a31c8b1f8e68cb798) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - fix(RichTextEditor): open the insert link modal next to the selection instead of the top left corner of the page

## 3.0.9

### Patch Changes

- [#1714](https://github.com/Frontify/brand-sdk/pull/1714) [`e94ce32`](https://github.com/Frontify/brand-sdk/commit/e94ce32f34e7ad04334e915125c13699e46c1ab5) Thanks [@benfrontify](https://github.com/benfrontify)! - refactor(ButtonPlugin): use the new fondue `Label` for the button style picker in the insert button modal

    Screen readers now announce the style options as a group named "Button Style".

## 3.0.8

### Patch Changes

- [#1710](https://github.com/Frontify/brand-sdk/pull/1710) [`71fbd11`](https://github.com/Frontify/brand-sdk/commit/71fbd117e83e2ea8de2a4a37da732b054481bd04) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - fix(RichTextEditor): show the section's color scheme in the button and link modals

    The insert/edit modals of the button and link plugins are portaled to `document.body`, so their style previews resolved the default color scheme's theme variables instead of those scoped to the editor's section. The modals now copy the theme variables that the scope around the editor declares onto their portaled wrapper.

## 3.0.7

### Patch Changes

- [#1687](https://github.com/Frontify/brand-sdk/pull/1687) [`bbd5eab`](https://github.com/Frontify/brand-sdk/commit/bbd5eabe4bae89b1844563f5bd0b566f9468249b) Thanks [@ragi96](https://github.com/ragi96)! - chore(deps): bump `@frontify/fondue` to `^13.7.10`

## 3.0.6

### Patch Changes

- [#1678](https://github.com/Frontify/brand-sdk/pull/1678) [`b2c2ec4`](https://github.com/Frontify/brand-sdk/commit/b2c2ec4e234c5454c4257c90516c43ba3e29e1e9) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - fix(Attachments): announce the attachment name on the download button

    The download button carried an `aria-label` that overrode its visible label, so screen readers announced "Download attachment" without saying which attachment. The action is now conveyed by screen-reader-only text in front of the attachment title, making both the action and its target audible.

## 3.0.5

### Patch Changes

- [#1659](https://github.com/Frontify/brand-sdk/pull/1659) [`af197ce`](https://github.com/Frontify/brand-sdk/commit/af197ce5ca2677c77ca05dbefcaa032377f56dab) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - fix(Link): keep root-relative urls untouched

    Root-relative urls entered in the link and button flyouts — such as `/hub/167` — were treated as invalid and turned into a broken absolute url like `https:///hub/167`. Any path starting with `/` is now accepted and stored as-is, so links keep working across multiple domains and sites. Previously only `/document/…` and `/r/…` were preserved.

## 3.0.4

### Patch Changes

- [#1656](https://github.com/Frontify/brand-sdk/pull/1656) [`7febfd9`](https://github.com/Frontify/brand-sdk/commit/7febfd99e93a9d2547166b2ee8ab82a6069d3de7) Thanks [@ragi96](https://github.com/ragi96)! - chore(deps): bump `@frontify/fondue` to `^13.7.8`

- [#1656](https://github.com/Frontify/brand-sdk/pull/1656) [`7febfd9`](https://github.com/Frontify/brand-sdk/commit/7febfd99e93a9d2547166b2ee8ab82a6069d3de7) Thanks [@ragi96](https://github.com/ragi96)! - fix: restrict the `@frontify/app-bridge` peer dependency to exclude incompatible `4.0.0` alpha builds from `alpha.68` onward

    The peer range was previously `^3.0.0 || ^4.0.0-alpha.0`, which also matched later alpha builds that are not yet compatible. It is now `^3.0.0 || >=4.0.0-alpha.0 <4.0.0-alpha.68`.

## 3.0.3

### Patch Changes

- [#1647](https://github.com/Frontify/brand-sdk/pull/1647) [`c16110d`](https://github.com/Frontify/brand-sdk/commit/c16110d0914dc0196c80d3cdf3b3662a0fdf4d11) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - fix(Attachments): improve the accessibility of the flyout trigger

    The trigger now has an accessible name that describes the action and the number of attachments (e.g. `Open attachments, 1 attachment`) instead of only exposing the bare count, and it announces `aria-haspopup="menu"` instead of `dialog`.

## 3.0.2

### Patch Changes

- [#1633](https://github.com/Frontify/brand-sdk/pull/1633) [`10edd2b`](https://github.com/Frontify/brand-sdk/commit/10edd2b343926fe73389e227523567f6d83869c3) Thanks [@ragi96](https://github.com/ragi96)! - chore(deps): bump `@frontify/fondue` to `^13.7.5`

- [#1634](https://github.com/Frontify/brand-sdk/pull/1634) [`f064852`](https://github.com/Frontify/brand-sdk/commit/f0648528aa4d48eed43de8892f76e2591a24ac35) Thanks [@ragi96](https://github.com/ragi96)! - chore(deps): drop unused `@react-aria/focus` and `@react-stately/overlays` dependencies

    These packages are no longer installed transitively, reducing the install footprint.

## 3.0.1

### Patch Changes

- [#1626](https://github.com/Frontify/brand-sdk/pull/1626) [`9c54586`](https://github.com/Frontify/brand-sdk/commit/9c54586a92f0e286476284114f46c4972d839d10) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - feat(Attachments): several qol changes

## 3.0.0

### Major Changes

- [#1624](https://github.com/Frontify/brand-sdk/pull/1624) [`b89012c`](https://github.com/Frontify/brand-sdk/commit/b89012cd33632b0d98334c2099ca54d837076e88) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - refactor!: remove exports that moved

    - remove `DownloadButton` component
    - remove `useDndSensors` react hook
    - remove `mapColorPalettes` helper
    - remove `moveItemToArray` utility
    - address Color type deprecation from Fondue
    - use Fondue color tokens for `BlockInjectButton`
    - prevent getBorderRadiusSettings from accepting negative values

## 2.1.17

### Patch Changes

- [#1621](https://github.com/Frontify/brand-sdk/pull/1621) [`e73e0c8`](https://github.com/Frontify/brand-sdk/commit/e73e0c8ea93fb9f21771b8ddbb562415cabc9878) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - fix(BlockItemWrapper): prevent showing the tooltip when dragging by mouse

## 2.1.16

### Patch Changes

- [#1616](https://github.com/Frontify/brand-sdk/pull/1616) [`2481350`](https://github.com/Frontify/brand-sdk/commit/2481350fb9c6812f50b4da51119f1950dcf9ffa9) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - feat(BlockItemWrapper): only show drag and drop tooltip if it was activated by keyboard

- [#1614](https://github.com/Frontify/brand-sdk/pull/1614) [`ca4c2a7`](https://github.com/Frontify/brand-sdk/commit/ca4c2a74e7966a41597f9e96083cfa1204995515) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - fix(Attachments): flyout content not reachable via keyboard

## 2.1.15

### Patch Changes

- [#1611](https://github.com/Frontify/brand-sdk/pull/1611) [`26d79be`](https://github.com/Frontify/brand-sdk/commit/26d79becbfc7e4ff0685350733dbf97ac4401098) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - chore(deps): bump `@frontify/fondue` to `13.7.0`

## 2.1.14

### Patch Changes

- [#1601](https://github.com/Frontify/brand-sdk/pull/1601) [`e96f2bc`](https://github.com/Frontify/brand-sdk/commit/e96f2bcdcc5dae6e88a3a46323ffe3e59264630a) Thanks [@ragi96](https://github.com/ragi96)! - chore(deps): bump `@frontify/fondue` to `^13.6.2`

## 2.1.13

### Patch Changes

- [#1594](https://github.com/Frontify/brand-sdk/pull/1594) [`8f8b1d3`](https://github.com/Frontify/brand-sdk/commit/8f8b1d3a41aade25b320f1b5e275b7ef28afa637) Thanks [@ragi96](https://github.com/ragi96)! - chore(deps): bump `@frontify/fondue` to `^13.6.0`

## 2.1.12

### Patch Changes

- [#1591](https://github.com/Frontify/brand-sdk/pull/1591) [`4aa3e28`](https://github.com/Frontify/brand-sdk/commit/4aa3e28f8ce74aabb96e8121ce8d9059cc3efbd5) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - chore(deps): bump `@frontify/fondue` to `13.5.0`

## 2.1.11

### Patch Changes

- [#1574](https://github.com/Frontify/brand-sdk/pull/1574) [`05b9d4e`](https://github.com/Frontify/brand-sdk/commit/05b9d4e49ea79c1685778cd4377f2c85502d4e12) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove redundant `useMemoizedId` wrapping around `flyoutId` in `AttachmentsToolbarButton`, `FlyoutToolbarButton`, and `MenuToolbarButton`. Each component already supplies a default `flyoutId`, so the memoized id was a pass-through. Drops the `@frontify/fondue` `useMemoizedId` import from these files.

- [#1576](https://github.com/Frontify/brand-sdk/pull/1576) [`2f3a738`](https://github.com/Frontify/brand-sdk/commit/2f3a7389600b63cb39b014e906f967823987dfa5) Thanks [@ragi96](https://github.com/ragi96)! - chore(deps): bump `@frontify/fondue` to `^13.4.5`

## 2.1.10

### Patch Changes

- Updated dependencies [[`b21f080`](https://github.com/Frontify/brand-sdk/commit/b21f08060e8a0347c4a7c7e1aa6a0223ff178263)]:
    - @frontify/sidebar-settings@0.12.0

## 2.1.9

### Patch Changes

- [#1566](https://github.com/Frontify/brand-sdk/pull/1566) [`3889cea`](https://github.com/Frontify/brand-sdk/commit/3889cea0894955a9acdaa7315cd466eb414a119f) Thanks [@ragi96](https://github.com/ragi96)! - chore(Deps): bumping some devDependencies

- Updated dependencies [[`3889cea`](https://github.com/Frontify/brand-sdk/commit/3889cea0894955a9acdaa7315cd466eb414a119f), [`1aa19a4`](https://github.com/Frontify/brand-sdk/commit/1aa19a4c0fabddae79a1e882206a187ab466714e)]:
    - @frontify/sidebar-settings@0.11.0

## 2.1.8

### Patch Changes

- [#1537](https://github.com/Frontify/brand-sdk/pull/1537) [`03f18bd`](https://github.com/Frontify/brand-sdk/commit/03f18bd45b9ce538ef1982099dca37b30a5e7ca3) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - fix(Attachments): prevent add button to inherit typo styles from theme

## 2.1.7

### Patch Changes

- [#1519](https://github.com/Frontify/brand-sdk/pull/1519) [`e074f45`](https://github.com/Frontify/brand-sdk/commit/e074f45c4c56dcd53dbfa53e85b7b12f2a7d83dc) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - fix(BlockInjectButton): prevent the button from inheriting letter spacing from outside

- [#1521](https://github.com/Frontify/brand-sdk/pull/1521) [`bedc235`](https://github.com/Frontify/brand-sdk/commit/bedc2356ea29a58c25f675daeffacbdb17f2955e) Thanks [@ragi96](https://github.com/ragi96)! - chore(Deps): update some dependencies

- Updated dependencies [[`bedc235`](https://github.com/Frontify/brand-sdk/commit/bedc2356ea29a58c25f675daeffacbdb17f2955e)]:
    - @frontify/sidebar-settings@0.10.11

## 2.1.6

### Patch Changes

- [#1512](https://github.com/Frontify/brand-sdk/pull/1512) [`3210aab`](https://github.com/Frontify/brand-sdk/commit/3210aab12ba69789fec5bc2ce4bb6ec2528dd31e) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - feat(Buttons): remove custom styles and use fondue

## 2.1.5

### Patch Changes

- [#1509](https://github.com/Frontify/brand-sdk/pull/1509) [`95f76e6`](https://github.com/Frontify/brand-sdk/commit/95f76e664a5dfd274ba87c359094df6d51cc9343) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - fix: missing dummy util

## 2.1.4

### Patch Changes

- [#1495](https://github.com/Frontify/brand-sdk/pull/1495) [`0fcd332`](https://github.com/Frontify/brand-sdk/commit/0fcd3323a201b342c3636b9cdee0a5cf4c4d1d9a) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - chore(\*): update fondue to 13.3.2

## 2.1.3

### Patch Changes

- [#1479](https://github.com/Frontify/brand-sdk/pull/1479) [`d5fe2a5`](https://github.com/Frontify/brand-sdk/commit/d5fe2a5f08346511b0f7d62d7211a670bab8e85e) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - fix(OrderedListPlugin): css var naming is wrong

## 2.1.2

### Patch Changes

- [#1477](https://github.com/Frontify/brand-sdk/pull/1477) [`c04449c`](https://github.com/Frontify/brand-sdk/commit/c04449c9298107e3339d74f6e58ef7ec0b0b7d13) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - fix(BlockInjectButton): image dropping is flaky

## 2.1.1

### Patch Changes

- [#1476](https://github.com/Frontify/brand-sdk/pull/1476) [`1176b1b`](https://github.com/Frontify/brand-sdk/commit/1176b1b12be10d41e6d22b55675252d65115a3b7) Thanks [@ragi96](https://github.com/ragi96)! - chore(Deps): bumped to latest `@frontify/fondue`, `@react-aria/focus` and `@react-stately/overlays`

- [#1475](https://github.com/Frontify/brand-sdk/pull/1475) [`7c6ad89`](https://github.com/Frontify/brand-sdk/commit/7c6ad8965800917f983688510734997055c44168) Thanks [@ragi96](https://github.com/ragi96)! - chore(Deps): update multiple dependencies

- Updated dependencies [[`7c6ad89`](https://github.com/Frontify/brand-sdk/commit/7c6ad8965800917f983688510734997055c44168)]:
    - @frontify/sidebar-settings@0.10.10

## 2.1.0

### Minor Changes

- [#1464](https://github.com/Frontify/brand-sdk/pull/1464) [`cac3a23`](https://github.com/Frontify/brand-sdk/commit/cac3a23fd3b0e5e2426d67875b00905723a4729b) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - feat(RichTextEditor): add list plugins

## 2.0.4

### Patch Changes

- [#1427](https://github.com/Frontify/brand-sdk/pull/1427) [`e97fe7d`](https://github.com/Frontify/brand-sdk/commit/e97fe7d0310075ea3d3af02596c12a1f7eb2b541) Thanks [@ragi96](https://github.com/ragi96)! - fix(Tokens): migrate to new fondue ones"

- [#1429](https://github.com/Frontify/brand-sdk/pull/1429) [`a64198e`](https://github.com/Frontify/brand-sdk/commit/a64198e9c8b7801a372213b1305df2f74cc34b29) Thanks [@ragi96](https://github.com/ragi96)! - chore: bump `@frontify/fondue` to latest version

- [#1431](https://github.com/Frontify/brand-sdk/pull/1431) [`5921589`](https://github.com/Frontify/brand-sdk/commit/59215895b5085f391e928bdde50ce0dd4a7eead5) Thanks [@ragi96](https://github.com/ragi96)! - chore: bump deps

## 2.0.3

### Patch Changes

- [#1425](https://github.com/Frontify/brand-sdk/pull/1425) [`a31c8b3`](https://github.com/Frontify/brand-sdk/commit/a31c8b339254932e8a3599a996bf13467d4e7c8f) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - fix(LinkSelector): Remove event listeners that prevent scroll area to work properly

## 2.0.2

### Patch Changes

- [#1416](https://github.com/Frontify/brand-sdk/pull/1416) [`e4a8f2f`](https://github.com/Frontify/brand-sdk/commit/e4a8f2f53ed79ac87f1d7301ce885947724d8ad5) Thanks [@ragi96](https://github.com/ragi96)! - chore(build): adjust css filename

## 2.0.1

### Patch Changes

- [#1410](https://github.com/Frontify/brand-sdk/pull/1410) [`245e6b0`](https://github.com/Frontify/brand-sdk/commit/245e6b0aca3a654f508d87611b4f617f1e6f1f13) Thanks [@ragi96](https://github.com/ragi96)! - chore: updating dependencies

- Updated dependencies [[`245e6b0`](https://github.com/Frontify/brand-sdk/commit/245e6b0aca3a654f508d87611b4f617f1e6f1f13)]:
    - @frontify/sidebar-settings@0.10.9

## 2.0.0

### Major Changes

- [#1409](https://github.com/Frontify/brand-sdk/pull/1409) [`c06f65b`](https://github.com/Frontify/brand-sdk/commit/c06f65b205d7cf2308d380671cc038f4e274fd2f) Thanks [@ragi96](https://github.com/ragi96)! - feat: breaking change to bump the package to the latest fondue v13

## 1.0.13-alpha.11

### Patch Changes

- [#1404](https://github.com/Frontify/brand-sdk/pull/1404) [`ed81f77`](https://github.com/Frontify/brand-sdk/commit/ed81f77db57a0856a2db54b22eb30dfcfe7de488) Thanks [@ragi96](https://github.com/ragi96)! - chore: bump `@frontify/fondue` to `13.0.0-rc.16`

## 1.0.13-alpha.10

### Patch Changes

- [#1398](https://github.com/Frontify/brand-sdk/pull/1398) [`d071278`](https://github.com/Frontify/brand-sdk/commit/d071278e8a08f48eda4adc271615ccbd3b9962d5) Thanks [@ragi96](https://github.com/ragi96)! - chore: bump fondue to rc.15

## 1.0.13-alpha.9

### Patch Changes

- [#1394](https://github.com/Frontify/brand-sdk/pull/1394) [`3f4bef3`](https://github.com/Frontify/brand-sdk/commit/3f4bef3741d5a640d38f48f6248692a6bf3ed11d) Thanks [@ragi96](https://github.com/ragi96)! - chore: bump `@frontify/fondue` to `13.0.0-rc.14`, `@react-aria/focus` to `3.21.3` and `@react-stately/overlays` to `3.6.21`

## 1.0.13-alpha.8

### Patch Changes

- [#1391](https://github.com/Frontify/brand-sdk/pull/1391) [`c677f7e`](https://github.com/Frontify/brand-sdk/commit/c677f7eeddb65b084394f6b20d050ba1d98bc78e) Thanks [@ragi96](https://github.com/ragi96)! - chore: bump to v13 fondue

## 1.0.13-alpha.7

### Patch Changes

- [#1383](https://github.com/Frontify/brand-sdk/pull/1383) [`b3f4429`](https://github.com/Frontify/brand-sdk/commit/b3f4429b241dc2bf7d763fbc844f9a126f318095) Thanks [@ragi96](https://github.com/ragi96)! - chore: bump fondue to latest rc

## 1.0.13-alpha.6

### Patch Changes

- [#1381](https://github.com/Frontify/brand-sdk/pull/1381) [`86c9205`](https://github.com/Frontify/brand-sdk/commit/86c920570694a04908e408abfa8721bb3f8a2fc3) Thanks [@ragi96](https://github.com/ragi96)! - refactor(Icons): replace all legacy icons

## 1.0.13-alpha.5

### Patch Changes

- [#1377](https://github.com/Frontify/brand-sdk/pull/1377) [`1075016`](https://github.com/Frontify/brand-sdk/commit/1075016e8e18a03eaa6b68f49d1b54e036a064c3) Thanks [@ragi96](https://github.com/ragi96)! - fix(LinkSelector): fix scrollarea

## 1.0.13-alpha.4

### Patch Changes

- [#1375](https://github.com/Frontify/brand-sdk/pull/1375) [`3927db2`](https://github.com/Frontify/brand-sdk/commit/3927db2136eb75e124b90ce16d7bafbc806697ea) Thanks [@ragi96](https://github.com/ragi96)! - fix: build now also has the styles that were missed before

## 1.0.13-alpha.3

### Patch Changes

- [#864](https://github.com/Frontify/brand-sdk/pull/864) [`33c1ebc`](https://github.com/Frontify/brand-sdk/commit/33c1ebc171ba93641374ca44161a7707dffd3e39) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - fix: add plugin for external deps

## 1.0.13-alpha.2

### Patch Changes

- [#864](https://github.com/Frontify/brand-sdk/pull/864) [`0d4a546`](https://github.com/Frontify/brand-sdk/commit/0d4a546ab82da661f14a50e58b5a77afe1c3c311) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - chore: add RTE styles

## 1.0.13-alpha.1

### Patch Changes

- [#1368](https://github.com/Frontify/brand-sdk/pull/1368) [`b46e848`](https://github.com/Frontify/brand-sdk/commit/b46e848638adc6a03c94edac147ba42f1cde26ef) Thanks [@ragi96](https://github.com/ragi96)! - chore(deps): bump fondue to latest rc

## 1.0.13-alpha.0

### Patch Changes

- [#1363](https://github.com/Frontify/brand-sdk/pull/1363) [`2be13ae`](https://github.com/Frontify/brand-sdk/commit/2be13ae3eec70d2d1684ebb6f58a8b662421c7e0) Thanks [@ragi96](https://github.com/ragi96)! - chore: bump to latest rc of fondue

## 1.0.8-alpha.3

### Patch Changes

- [#1336](https://github.com/Frontify/brand-sdk/pull/1336) [`fa50848`](https://github.com/Frontify/brand-sdk/commit/fa50848a67f4fecfec61e55e7d2783b1adaa82e6) Thanks [@ragi96](https://github.com/ragi96)! - chore: bump fondue to 13.rc5

## 1.0.8-alpha.2

### Patch Changes

- [#1333](https://github.com/Frontify/brand-sdk/pull/1333) [`627704a`](https://github.com/Frontify/brand-sdk/commit/627704af5756b7fe850a9bfd4c6d152a3feebc6e) Thanks [@ragi96](https://github.com/ragi96)! - chore: bump `@frontify/fondue` to `13.0.0-rc.2`

## 1.0.8-alpha.1

### Patch Changes

- [#1330](https://github.com/Frontify/brand-sdk/pull/1330) [`b85e121`](https://github.com/Frontify/brand-sdk/commit/b85e12116af0ec3bb6488448e9fa2f3e12b29b90) Thanks [@ragi96](https://github.com/ragi96)! - chore: bump fondue to rc.1

## 1.0.8-alpha.0

### Patch Changes

- [#864](https://github.com/Frontify/brand-sdk/pull/864) [`3cb0845`](https://github.com/Frontify/brand-sdk/commit/3cb0845f9fdf445f2fb680be4428980ac14524e5) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - chore: bump `@frontify/fondue` to `13.0.0-beta.9`

- [#1307](https://github.com/Frontify/brand-sdk/pull/1307) [`9a78b2c`](https://github.com/Frontify/brand-sdk/commit/9a78b2cd2062ace4dc46bfa8d75cc54e04e34c80) Thanks [@ragi96](https://github.com/ragi96)! - chore: bump to latest fondue beta

## 1.0.5-alpha.0

### Patch Changes

- [#1286](https://github.com/Frontify/brand-sdk/pull/1286) [`8ed6d57`](https://github.com/Frontify/brand-sdk/commit/8ed6d57ad71cf81d73798e4f639103960be8dc93) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - chore: bump fondue to v13

## 1.0.13

### Patch Changes

- [#1370](https://github.com/Frontify/brand-sdk/pull/1370) [`d5f78a6`](https://github.com/Frontify/brand-sdk/commit/d5f78a6e9632bf245e8390a8dd02295b9978b0fe) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - chore: update dependencies

- Updated dependencies [[`d5f78a6`](https://github.com/Frontify/brand-sdk/commit/d5f78a6e9632bf245e8390a8dd02295b9978b0fe)]:
    - @frontify/sidebar-settings@0.10.8

## 1.0.12

### Patch Changes

- [#1344](https://github.com/Frontify/brand-sdk/pull/1344) [`24bf5f2`](https://github.com/Frontify/brand-sdk/commit/24bf5f273f17cd8f0c03f1fd9f6194f10379f751) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - refactor(LinkSelector): improve blur handling

## 1.0.11

### Patch Changes

- [#1342](https://github.com/Frontify/brand-sdk/pull/1342) [`4268d60`](https://github.com/Frontify/brand-sdk/commit/4268d6019b039a08af099107cb0f547b26223598) Thanks [@ragi96](https://github.com/ragi96)! - fix(FlyoutToolbarButton): add missing body

## 1.0.10

### Patch Changes

- [#1340](https://github.com/Frontify/brand-sdk/pull/1340) [`167faba`](https://github.com/Frontify/brand-sdk/commit/167fabaab9e340cb3027531e906373b4c4de3039) Thanks [@ragi96](https://github.com/ragi96)! - chore: bump `@frontify/fondue` to latest `12.4.3`

## 1.0.9

### Patch Changes

- [#1338](https://github.com/Frontify/brand-sdk/pull/1338) [`a1e43c2`](https://github.com/Frontify/brand-sdk/commit/a1e43c2a4d6ed998dc202a4d9518f7bc7f8a4a8b) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - fix(FlyoutToolbarButton): add missing padding option

## 1.0.8

### Patch Changes

- Updated dependencies [[`2d086dc`](https://github.com/Frontify/brand-sdk/commit/2d086dc0a457137cff90032e65408871515907a0)]:
    - @frontify/sidebar-settings@0.10.7

## 1.0.7

### Patch Changes

- Updated dependencies [[`4197764`](https://github.com/Frontify/brand-sdk/commit/419776400bc3f470546841241015f80ddc032fe8)]:
    - @frontify/sidebar-settings@0.10.6

## 1.0.6

### Patch Changes

- [#1296](https://github.com/Frontify/brand-sdk/pull/1296) [`51c21aa`](https://github.com/Frontify/brand-sdk/commit/51c21aa0f560cd952b7fc8c4f733ccb1505bc170) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - fix(LinkSelector): add scroll to dialog

## 1.0.5

### Patch Changes

- [#1290](https://github.com/Frontify/brand-sdk/pull/1290) [`0858b44`](https://github.com/Frontify/brand-sdk/commit/0858b444e76cb04d0cb12c999c83eab77de7d71d) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - chore: bump `@frontify/fondue` to `12.12.3`

- Updated dependencies [[`0858b44`](https://github.com/Frontify/brand-sdk/commit/0858b444e76cb04d0cb12c999c83eab77de7d71d)]:
    - @frontify/sidebar-settings@0.10.5

## 1.0.4

### Patch Changes

- [#1282](https://github.com/Frontify/brand-sdk/pull/1282) [`7363adb`](https://github.com/Frontify/brand-sdk/commit/7363adbb2d32b0bca189e439956609a355483382) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - chore: update dependencies

- [#1279](https://github.com/Frontify/brand-sdk/pull/1279) [`ed797bb`](https://github.com/Frontify/brand-sdk/commit/ed797bb8a78248544034a914e451375a873895d1) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - feat(LinkInput): remove TooltipPosition

- Updated dependencies [[`7363adb`](https://github.com/Frontify/brand-sdk/commit/7363adbb2d32b0bca189e439956609a355483382)]:
    - @frontify/sidebar-settings@0.10.4

## 1.0.3

### Patch Changes

- [#1275](https://github.com/Frontify/brand-sdk/pull/1275) [`8626669`](https://github.com/Frontify/brand-sdk/commit/86266696ffb21f6222ede90e5e6516fcb9d8e695) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - feat(useAttachments): create new context without asset call

## 1.0.2

### Patch Changes

- [#1272](https://github.com/Frontify/brand-sdk/pull/1272) [`a306bf6`](https://github.com/Frontify/brand-sdk/commit/a306bf62e691569439e2dc28878949edbfa58f15) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - chore: update documentation links

- [#1274](https://github.com/Frontify/brand-sdk/pull/1274) [`ccb6492`](https://github.com/Frontify/brand-sdk/commit/ccb6492fac3479a40cef9721b4b1c109d2725990) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - feat(useAttachments): create new hook without asset call

    ### Migration

    No changes required for consumers of `useAttachments`.

    - **Keep using `useAttachments(appBridge, key)`** → works exactly as before.
    - **Optional (advanced use)**: To avoid multiple asset calls, use the new hook directly:

    ```ts
    import {
      Attachments,
      useAttachmentOperations,
    } from "@frontify/guideline-blocks-settings";
    import { useBlockAssets } from "@frontify/app-bridge";

    const blockAssetsBundle = useBlockAssets(appBridge);
    const props = useAttachmentOperations(
      "MY_ATTACHMENTS_KEY",
      blockAssetsBundle
    );

    return <Attachments {...props} />;
    ```

## 1.0.1

### Patch Changes

- Updated dependencies [[`cb6bd32`](https://github.com/Frontify/brand-sdk/commit/cb6bd32e570e0c6825cd25c2b4f0baab464d5cc7)]:
    - @frontify/sidebar-settings@0.10.3

## 1.0.0

### Major Changes

- [#1267](https://github.com/Frontify/brand-sdk/pull/1267) [`3b34bfb`](https://github.com/Frontify/brand-sdk/commit/3b34bfb597cd73e82c4016913f8268d17665745b) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - refactor(\*): replace deprecated fondue components

    ### Breaking Changes
    - **`AttachmentsProps`**

        - `triggerComponent` type changed from:
            ```ts
            triggerComponent?: (props: AttachmentsTriggerProps) => ReactElement;
            ```
            to:
            ```ts
            triggerComponent?: React.ForwardRefExoticComponent<
                AttachmentsTriggerProps & React.RefAttributes<HTMLButtonElement>
            >;
            ```

    - **`AttachmentTriggerProps`**

        - Removed:
            ```ts
            triggerProps: HTMLAttributes<HTMLButtonElement>;
            triggerRef: MutableRefObject<HTMLButtonElement>;
            ```

    - **`LinkInput`**

        - Removed props:
            ```ts
            openInNewTab?: boolean;
            clearable?: boolean;
            ```
        - Changed:
            ```ts
            buttonSize?: 'small' | 'medium' | 'large'; // was: buttonSize?: ButtonSize;
            newTab?: boolean; // was: newTab?: CheckboxState;
            ```

    - **`LinkSelector`**

        - Changed:
            ```ts
            buttonSize?: 'small' | 'medium' | 'large'; // was: buttonSize?: ButtonSize;
            ```

    - **`InsertModalDispatchType` & `InsertModalStateProps`**
        - Changed:
            ```ts
            newTab?: boolean; // was: newTab?: CheckboxState;
            ```

### Patch Changes

- [#1258](https://github.com/Frontify/brand-sdk/pull/1258) [`a82646f`](https://github.com/Frontify/brand-sdk/commit/a82646f71f9cb23eb7718062c5ab35c117e18f61) Thanks [@ragi96](https://github.com/ragi96)! - chore: bump `@frontify/fondue` to `12.11.0`

- Updated dependencies [[`a82646f`](https://github.com/Frontify/brand-sdk/commit/a82646f71f9cb23eb7718062c5ab35c117e18f61)]:
    - @frontify/sidebar-settings@0.10.2

## 0.38.1

### Patch Changes

- [#1253](https://github.com/Frontify/brand-sdk/pull/1253) [`c5fc272`](https://github.com/Frontify/brand-sdk/commit/c5fc272bf297fa259d9c7c388c88a352eb14944e) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - fix(RTE): remove loading placeholder for serialized text

## 0.38.0

### Minor Changes

- [#1245](https://github.com/Frontify/brand-sdk/pull/1245) [`3f192f7`](https://github.com/Frontify/brand-sdk/commit/3f192f795f94026fd8d3d8d10c4f4367323f1635) Thanks [@ragi96](https://github.com/ragi96)! - feat(DownloadButton): Add `ariaLabel` prop to allow accessibility label customization

## 0.37.7

### Patch Changes

- [#1243](https://github.com/Frontify/brand-sdk/pull/1243) [`1e87e3b`](https://github.com/Frontify/brand-sdk/commit/1e87e3b424476f81dc641843d5d32525ac8a44fa) Thanks [@ragi96](https://github.com/ragi96)! - refactor(RTE): deprecated id prop, `useId` for unique editor ID

## 0.37.6

### Patch Changes

- [#1241](https://github.com/Frontify/brand-sdk/pull/1241) [`f32ed03`](https://github.com/Frontify/brand-sdk/commit/f32ed03a46cbb8d432b036ebff884377b3b8d22e) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - min value rule for border input

## 0.37.5

### Patch Changes

- [#1230](https://github.com/Frontify/brand-sdk/pull/1230) [`4fcde8f`](https://github.com/Frontify/brand-sdk/commit/4fcde8f964e3438bd63e1b2a908a1237b7cc544e) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - fix(FloatingLinks): populate text field with url

## 0.37.4

### Patch Changes

- [#1201](https://github.com/Frontify/brand-sdk/pull/1201) [`b5525e1`](https://github.com/Frontify/brand-sdk/commit/b5525e1e45360d1f18ede33d134ebf638af6d4e3) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - fix(RTE): break text into new lines in link modal

## 0.37.3

### Patch Changes

- Updated dependencies [[`d204da8`](https://github.com/Frontify/brand-sdk/commit/d204da8770befc87095f4e9de16c58ad0d1c697e)]:
    - @frontify/sidebar-settings@0.10.1

## 0.37.2

### Patch Changes

- [#1195](https://github.com/Frontify/brand-sdk/pull/1195) [`0105292`](https://github.com/Frontify/brand-sdk/commit/0105292939f29b8cc6c969c1c4c973250748cf06) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - fix(DownloadButton): remove nested buttons

## 0.37.1

### Patch Changes

- [`2c30afb`](https://github.com/Frontify/brand-sdk/commit/2c30afb8a9bf66e4140605cd582b6fe62c3d9461) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - chore: bump ci

## 0.37.0

### Minor Changes

- [#1188](https://github.com/Frontify/brand-sdk/pull/1188) [`e2978c3`](https://github.com/Frontify/brand-sdk/commit/e2978c33b0d732f7e95963459926914005908794) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - fix(guideline-blocks-settings): add a new property to RTE to fix contrast issues for placeholders

## 0.36.14

### Patch Changes

- [#1178](https://github.com/Frontify/brand-sdk/pull/1178) [`cfd68bd`](https://github.com/Frontify/brand-sdk/commit/cfd68bd94f2ce033d848c9877770b590eef9f24d) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - fix(BlockItemWrapper): adjust default value of the `outlineOffset` prop to `0`

## 0.36.13

### Patch Changes

- [#1173](https://github.com/Frontify/brand-sdk/pull/1173) [`9b3e98f`](https://github.com/Frontify/brand-sdk/commit/9b3e98f45fcbe920bed7e638c7422803696e2907) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - feat(RTE): prevent text overflow from button

## 0.36.12

### Patch Changes

- [#1165](https://github.com/Frontify/brand-sdk/pull/1165) [`2f39217`](https://github.com/Frontify/brand-sdk/commit/2f3921736da65404438b990702d33229f16ca2b8) Thanks [@ragi96](https://github.com/ragi96)! - fix: add tailwind base for `*`, `::before` and `::after`

- [#1168](https://github.com/Frontify/brand-sdk/pull/1168) [`2b6bd9a`](https://github.com/Frontify/brand-sdk/commit/2b6bd9a1d56a3d03533ed3b38366d843cbcd0f13) Thanks [@ragi96](https://github.com/ragi96)! - chore: bump `@dnd-kt` bump to latest

## 0.36.11

### Patch Changes

- Updated dependencies [[`6bafe6c`](https://github.com/Frontify/brand-sdk/commit/6bafe6c0aadc0dcba8a8b3c7bb283e219c47b5ef)]:
    - @frontify/sidebar-settings@0.10.0

## 0.36.10

### Patch Changes

- [#1130](https://github.com/Frontify/brand-sdk/pull/1130) [`08b7e0a`](https://github.com/Frontify/brand-sdk/commit/08b7e0a13009d59560a65dffa4c60eec6a336686) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - chore: bump `@frontify/fondue` to `12.2.13`

- Updated dependencies [[`d90e2fb`](https://github.com/Frontify/brand-sdk/commit/d90e2fb5129fb6c267c0bed3dad54ec45d387574), [`08b7e0a`](https://github.com/Frontify/brand-sdk/commit/08b7e0a13009d59560a65dffa4c60eec6a336686)]:
    - @frontify/sidebar-settings@0.9.23

## 0.36.9

### Patch Changes

- [#1126](https://github.com/Frontify/brand-sdk/pull/1126) [`8050d68`](https://github.com/Frontify/brand-sdk/commit/8050d6813202738d299f0f4cc8f9acdc4175ff4c) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - feat(\*): add fondue component style css

- [#1124](https://github.com/Frontify/brand-sdk/pull/1124) [`ec7b4c2`](https://github.com/Frontify/brand-sdk/commit/ec7b4c21c22f5f5ff663193fdce2c5a34604caef) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - fix(\*): scroll events are hijacked by dnd-kit

## 0.36.8

### Patch Changes

- Updated dependencies [[`e708d79`](https://github.com/Frontify/brand-sdk/commit/e708d79d0c89ffa59d7ce5cc7314aba2426aa833)]:
    - @frontify/sidebar-settings@0.9.22

## 0.36.7

### Patch Changes

- [#1101](https://github.com/Frontify/brand-sdk/pull/1101) [`db195d8`](https://github.com/Frontify/brand-sdk/commit/db195d840df78067d2be008b6686a22546fcbfb4) Thanks [@ragi96](https://github.com/ragi96)! - chore: bump `@frontify/fondue` to `12.2.6`

- Updated dependencies [[`db195d8`](https://github.com/Frontify/brand-sdk/commit/db195d840df78067d2be008b6686a22546fcbfb4)]:
    - @frontify/sidebar-settings@0.9.21

## 0.36.6

### Patch Changes

- [#1083](https://github.com/Frontify/brand-sdk/pull/1083) [`65f732d`](https://github.com/Frontify/brand-sdk/commit/65f732d100f1e68d10bad51982ea5d34e12f69bf) Thanks [@ragi96](https://github.com/ragi96)! - fix: tooltip not positioned correctly also replaced the legacy tooltip with the new one

## 0.36.5

### Patch Changes

- Updated dependencies [[`7ec70a5`](https://github.com/Frontify/brand-sdk/commit/7ec70a547155b3bbabdd333113168102565a0cfd)]:
    - @frontify/sidebar-settings@0.9.20

## 0.36.4

### Patch Changes

- [#1057](https://github.com/Frontify/brand-sdk/pull/1057) [`c45a175`](https://github.com/Frontify/brand-sdk/commit/c45a1752384fdd04e529b1729cc274a8a44fc6c8) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - chore: bump fondue to 12.1.14

- Updated dependencies [[`84a979b`](https://github.com/Frontify/brand-sdk/commit/84a979b282f3f37766c77718a752df5567df12df), [`c45a175`](https://github.com/Frontify/brand-sdk/commit/c45a1752384fdd04e529b1729cc274a8a44fc6c8)]:
    - @frontify/sidebar-settings@0.9.19

## 0.36.3

### Patch Changes

- [#1055](https://github.com/Frontify/brand-sdk/pull/1055) [`a9e0fef`](https://github.com/Frontify/brand-sdk/commit/a9e0fefd1dc5e4c49f39592e533acf2177854cd5) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - fix(BlockInjectButton): menu is opening in top left

## 0.36.2

### Patch Changes

- [#1045](https://github.com/Frontify/brand-sdk/pull/1045) [`304d24f`](https://github.com/Frontify/brand-sdk/commit/304d24f60a623239e72b79b028db69e73fb41968) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - feat(RTE): make link clickable in edit modal

- [#1041](https://github.com/Frontify/brand-sdk/pull/1041) [`6300d3c`](https://github.com/Frontify/brand-sdk/commit/6300d3c131efb75d787461a289631b77032453a2) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - fix(RTE): floating modals are hidden behind higher z index siblings

## 0.36.1

### Patch Changes

- [#1012](https://github.com/Frontify/brand-sdk/pull/1012) [`04a2dd0`](https://github.com/Frontify/brand-sdk/commit/04a2dd098764fee6ca38f7aee027742e237db812) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - fix(RTE): avoid column breaks when wrapping

## 0.36.0

### Minor Changes

- [#984](https://github.com/Frontify/brand-sdk/pull/984) [`81319fd`](https://github.com/Frontify/brand-sdk/commit/81319fd5cd9aaad649c1d7ce41915c1706f3c769) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - feat(RTE): add custom column break plugin
  Use simply as: `new BreakAfterPlugin({ columns, gap })`, and the plugin will take care of responsivity using container queries. Don't forget to also supply columns and gap to the `RichTextEditor` component.

### Patch Changes

- [#976](https://github.com/Frontify/brand-sdk/pull/976) [`be18559`](https://github.com/Frontify/brand-sdk/commit/be18559f7e31e2ad738fd4c875d119f8c839fa4d) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - chore: bump fondue dependency to 12.1.8

- Updated dependencies [[`be18559`](https://github.com/Frontify/brand-sdk/commit/be18559f7e31e2ad738fd4c875d119f8c839fa4d)]:
    - @frontify/sidebar-settings@0.9.18

## 0.35.1

### Patch Changes

- [#952](https://github.com/Frontify/brand-sdk/pull/952) [`a0f07c9`](https://github.com/Frontify/brand-sdk/commit/a0f07c9077f7d1c766b6b78df1e7a5ce1babca82) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - fix(\*): move `@tailwindcss/container-queries` to a public dependency

## 0.35.0

### Minor Changes

- [#949](https://github.com/Frontify/brand-sdk/pull/949) [`1d67cc1`](https://github.com/Frontify/brand-sdk/commit/1d67cc1f8e0cd5387b914d61d944e9756542a6e6) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - feat(tailwind): introduce container queries
  `@frontify/guideline-block-settings/tailwind` can now be used as a tailwind preset in your tailwind.config.ts file to enable container queries. On how to use them refer to tailwind documentation: https://github.com/tailwindlabs/tailwindcss-container-queries

### Patch Changes

- [#948](https://github.com/Frontify/brand-sdk/pull/948) [`cc7f942`](https://github.com/Frontify/brand-sdk/commit/cc7f9427df1a3d8d621850adff4c3d59f2f8e308) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - fix(RTE): on safari the first click is not recognized

- Updated dependencies [[`7baceff`](https://github.com/Frontify/brand-sdk/commit/7baceffc87773e9f6a1e169aa45151b92c614cbc)]:
    - @frontify/sidebar-settings@0.9.17

## 0.34.15

### Patch Changes

- [#907](https://github.com/Frontify/brand-sdk/pull/907) [`f824d37`](https://github.com/Frontify/brand-sdk/commit/f824d371ed6fb8f46a22ca39d2a8e211a9fb4ca8) Thanks [@SamCreasey](https://github.com/SamCreasey)! - chore: bump `@frontify/fondue` to `12.0.10`

- Updated dependencies [[`f824d37`](https://github.com/Frontify/brand-sdk/commit/f824d371ed6fb8f46a22ca39d2a8e211a9fb4ca8)]:
    - @frontify/sidebar-settings@0.9.16

## 0.34.14

### Patch Changes

- [#901](https://github.com/Frontify/brand-sdk/pull/901) [`2bfb9f6`](https://github.com/Frontify/brand-sdk/commit/2bfb9f6f8028df00e571f87b4be288b579bf53ad) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - feat(BlockItemWrapper): memoize BlockItemWrapper component

## 0.34.13

### Patch Changes

- [#892](https://github.com/Frontify/brand-sdk/pull/892) [`fe3323c`](https://github.com/Frontify/brand-sdk/commit/fe3323ccb4c6b9c18bc5eee9564b3468e645fa4d) Thanks [@ragi96](https://github.com/ragi96)! - chore: bump `vite` to `5.2.10`

- Updated dependencies [[`fe3323c`](https://github.com/Frontify/brand-sdk/commit/fe3323ccb4c6b9c18bc5eee9564b3468e645fa4d)]:
    - @frontify/sidebar-settings@0.9.15

## 0.34.12

### Patch Changes

- [#890](https://github.com/Frontify/brand-sdk/pull/890) [`c7712e8`](https://github.com/Frontify/brand-sdk/commit/c7712e84ec90b6db1b23a23c56db63ed90d812bc) Thanks [@ragi96](https://github.com/ragi96)! - chore: bump `@frontify/fondue` to `12.0.7`

- Updated dependencies [[`c7712e8`](https://github.com/Frontify/brand-sdk/commit/c7712e84ec90b6db1b23a23c56db63ed90d812bc)]:
    - @frontify/sidebar-settings@0.9.14

## 0.34.11

### Patch Changes

- [#853](https://github.com/Frontify/brand-sdk/pull/853) [`d980eb3`](https://github.com/Frontify/brand-sdk/commit/d980eb367062b4c4cd6416f852408da4f13c74ab) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - chore: update eslint and lint fix all files

- [#857](https://github.com/Frontify/brand-sdk/pull/857) [`7d818d8`](https://github.com/Frontify/brand-sdk/commit/7d818d88eb5b18da2015c3a9f823350e507be3be) Thanks [@ragi96](https://github.com/ragi96)! - chore: bump `@frontify/fondue` to `12.0.0-beta.427`

- [#855](https://github.com/Frontify/brand-sdk/pull/855) [`bcfe9ab`](https://github.com/Frontify/brand-sdk/commit/bcfe9abea8872b8341b053159827a953bdbea16c) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - chore: bump dependencies

- Updated dependencies [[`d980eb3`](https://github.com/Frontify/brand-sdk/commit/d980eb367062b4c4cd6416f852408da4f13c74ab), [`7d818d8`](https://github.com/Frontify/brand-sdk/commit/7d818d88eb5b18da2015c3a9f823350e507be3be), [`bcfe9ab`](https://github.com/Frontify/brand-sdk/commit/bcfe9abea8872b8341b053159827a953bdbea16c)]:
    - @frontify/sidebar-settings@0.9.13

## 0.34.10

### Patch Changes

- [#852](https://github.com/Frontify/brand-sdk/pull/852) [`28f5ec2`](https://github.com/Frontify/brand-sdk/commit/28f5ec282a14bd22871b84570c00630ba07dfa14) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - fix(BlockItemWrapper): hide toolbar segment if there are no items

## 0.34.9

### Patch Changes

- [#848](https://github.com/Frontify/brand-sdk/pull/848) [`68533d1`](https://github.com/Frontify/brand-sdk/commit/68533d15490c0ac313f43b68472dfa44bea8b5c6) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - fix: border settings does not add px automatically

## 0.34.8

### Patch Changes

- [#842](https://github.com/Frontify/brand-sdk/pull/842) [`0a86be7`](https://github.com/Frontify/brand-sdk/commit/0a86be761b5d3283d275d11dc8ba684821d8c17d) Thanks [@SamCreasey](https://github.com/SamCreasey)! - feat(LinkSelector): Internal section links will now not be shown if they have an unreadable title, such as an empty string.

## 0.34.7

### Patch Changes

- Updated dependencies [[`b116dec`](https://github.com/Frontify/brand-sdk/commit/b116decf09a486d5c25e8f9cf9e4213cd2c65d3c)]:
    - @frontify/sidebar-settings@0.9.12

## 0.34.6

### Patch Changes

- [#822](https://github.com/Frontify/brand-sdk/pull/822) [`b8ca543`](https://github.com/Frontify/brand-sdk/commit/b8ca54328becb5a084833bbdfdb3a7a2c9ea3d09) Thanks [@SamCreasey](https://github.com/SamCreasey)! - fix(RichTextEditor): always reset page leave when text changes. This fixes an issue introduced in v0.34.5.

- [#823](https://github.com/Frontify/brand-sdk/pull/823) [`a7a39ba`](https://github.com/Frontify/brand-sdk/commit/a7a39ba8d6de66bc56da497d043d73b860aa77b6) Thanks [@SamCreasey](https://github.com/SamCreasey)! - fix(RichTextEditor): Reset `hasEnteredViewport` state every time view mode is entered

## 0.34.5

### Patch Changes

- [#817](https://github.com/Frontify/brand-sdk/pull/817) [`7307201`](https://github.com/Frontify/brand-sdk/commit/7307201f42889938c2a68664abebbc1da21ae9e4) Thanks [@SamCreasey](https://github.com/SamCreasey)! - feat(RichTextEditor): using the new `useIsInViewport` hook the RichTextEditor will now only be initialized once the component enters the viewport.

## 0.34.4

### Patch Changes

- [#815](https://github.com/Frontify/brand-sdk/pull/815) [`17491e9`](https://github.com/Frontify/brand-sdk/commit/17491e923d9b66d158ee03003b3ac47899e6423f) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - chore: bump fondue to 12.0.0-beta.415

- Updated dependencies [[`17491e9`](https://github.com/Frontify/brand-sdk/commit/17491e923d9b66d158ee03003b3ac47899e6423f)]:
    - @frontify/sidebar-settings@0.9.11

## 0.34.3

### Patch Changes

- [#803](https://github.com/Frontify/brand-sdk/pull/803) [`b4a72a2`](https://github.com/Frontify/brand-sdk/commit/b4a72a23c7ea5aa65beb1b264fb36930c0493ba1) Thanks [@SamCreasey](https://github.com/SamCreasey)! - feat(RichTextEditor): replace outer-most modal element with `FloatingModalWrapper`.

- [#803](https://github.com/Frontify/brand-sdk/pull/803) [`b4a72a2`](https://github.com/Frontify/brand-sdk/commit/b4a72a23c7ea5aa65beb1b264fb36930c0493ba1) Thanks [@SamCreasey](https://github.com/SamCreasey)! - chore: bump @frontify/fondue to ^12.0.0-beta.411

- Updated dependencies [[`b4a72a2`](https://github.com/Frontify/brand-sdk/commit/b4a72a23c7ea5aa65beb1b264fb36930c0493ba1)]:
    - @frontify/sidebar-settings@0.9.10

## 0.34.2

### Patch Changes

- [#800](https://github.com/Frontify/brand-sdk/pull/800) [`7e83e75`](https://github.com/Frontify/brand-sdk/commit/7e83e75243fdbfc5379be3bdf15c210039c4459c) Thanks [@SamCreasey](https://github.com/SamCreasey)! - chore: bump @frontify/fondue to 12.0.0-beta.410

- [#801](https://github.com/Frontify/brand-sdk/pull/801) [`51d5537`](https://github.com/Frontify/brand-sdk/commit/51d55375a86547f1036c4c892da97f6cb64b1e88) Thanks [@SamCreasey](https://github.com/SamCreasey)! - perf(RichTextEditor): Stabilize props to avoid unneccessary rerenders.

- Updated dependencies [[`7e83e75`](https://github.com/Frontify/brand-sdk/commit/7e83e75243fdbfc5379be3bdf15c210039c4459c)]:
    - @frontify/sidebar-settings@0.9.9

## 0.34.1

### Patch Changes

- [#796](https://github.com/Frontify/brand-sdk/pull/796) [`d24dcf3`](https://github.com/Frontify/brand-sdk/commit/d24dcf3fd78a871229e64b82690084ccfbd521ce) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - chore: bump fondue

- Updated dependencies [[`d24dcf3`](https://github.com/Frontify/brand-sdk/commit/d24dcf3fd78a871229e64b82690084ccfbd521ce)]:
    - @frontify/sidebar-settings@0.9.8

## 0.34.0

### Minor Changes

- [#750](https://github.com/Frontify/brand-sdk/pull/750) [`8b4ded2`](https://github.com/Frontify/brand-sdk/commit/8b4ded214bd781c5aa3c917121bc013f4262da32) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - feat(\*): update fondue which comes with plate v30

    @udecode/plate libraries are no longer used as a direct dependency, instead all required parts are now imported from @frontify/fondue

### Patch Changes

- Updated dependencies [[`8b4ded2`](https://github.com/Frontify/brand-sdk/commit/8b4ded214bd781c5aa3c917121bc013f4262da32)]:
    - @frontify/sidebar-settings@0.9.7

## 0.33.5

### Patch Changes

- [`babce0e`](https://github.com/Frontify/brand-sdk/commit/babce0eb251fa78ef9c7b4c2c0ce740c7d66718d) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Add the dist folder to published packages

- Updated dependencies [[`babce0e`](https://github.com/Frontify/brand-sdk/commit/babce0eb251fa78ef9c7b4c2c0ce740c7d66718d)]:
    - @frontify/sidebar-settings@0.9.6

## 0.33.4

### Patch Changes

- [`de53c69`](https://github.com/Frontify/brand-sdk/commit/de53c69b43e3f0a9b245cc2b193d6edef390dc00) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Fix broken build produced in `dev` branch

- Updated dependencies [[`de53c69`](https://github.com/Frontify/brand-sdk/commit/de53c69b43e3f0a9b245cc2b193d6edef390dc00)]:
    - @frontify/sidebar-settings@0.9.5

## 0.33.3

### Patch Changes

- [`b0424c0`](https://github.com/Frontify/brand-sdk/commit/b0424c0a6dc1beef011c0d32124f53aed2e2a4b7) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update dependencies

- [#776](https://github.com/Frontify/brand-sdk/pull/776) [`29ef8e1`](https://github.com/Frontify/brand-sdk/commit/29ef8e1e64a6372d580af06a86ef39ca2052662a) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Remove CJS to embrace ESM

- Updated dependencies [[`b0424c0`](https://github.com/Frontify/brand-sdk/commit/b0424c0a6dc1beef011c0d32124f53aed2e2a4b7), [`29ef8e1`](https://github.com/Frontify/brand-sdk/commit/29ef8e1e64a6372d580af06a86ef39ca2052662a), [`b0424c0`](https://github.com/Frontify/brand-sdk/commit/b0424c0a6dc1beef011c0d32124f53aed2e2a4b7)]:
    - @frontify/sidebar-settings@0.9.4

## 0.33.2

### Patch Changes

- [#766](https://github.com/Frontify/brand-sdk/pull/766) [`3775b46`](https://github.com/Frontify/brand-sdk/commit/3775b4651b6d700e7179a360190a92e7f0fe51e6) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update dependencies

- Updated dependencies [[`3775b46`](https://github.com/Frontify/brand-sdk/commit/3775b4651b6d700e7179a360190a92e7f0fe51e6)]:
    - @frontify/sidebar-settings@0.9.3

## 0.33.1

### Patch Changes

- [#764](https://github.com/Frontify/brand-sdk/pull/764) [`ecd13ce`](https://github.com/Frontify/brand-sdk/commit/ecd13ced94615a5b9fd0d5d0ae5ff726930c556f) Thanks [@SamCreasey](https://github.com/SamCreasey)! - fix(Toolbar): export `ToolbarFlyoutMenu` component and `ToolbarFlyoutMenuItem` type

## 0.33.0

### Minor Changes

- [#756](https://github.com/Frontify/brand-sdk/pull/756) [`dc4b57d`](https://github.com/Frontify/brand-sdk/commit/dc4b57d698e037cac4d6eca75e45f2ef65e96b47) Thanks [@SamCreasey](https://github.com/SamCreasey)! - - feat(Toolbar): extend `items` to include `menu` and `flyout` type. Each `item` must now contain a `type` prop (`"dragHandle"`, `"button"`, `"flyout"`, `"menu"`). The `flyoutItems` prop has been removed as any item in the items array can now be a flyout. This change is also reflected in the `BlockItemWrapper`, where `toolbarFlyoutItems` has now been removed.

    Migration Example:

    ```jsx
    <Toolbar
        items={[
            {
                icon: <IconArrowMove16 />,
                draggableProps,
                setActivatorNodeRef,
            },
            {
                icon: <IconTrashBin16 />,
                tooltip: "Delete Item",
                onClick: onRemoveSelf,
            },
        ]}
        flyoutItems={[
            [
                {
                    title: "Delete",
                    icon: <IconTrashBin20 />,
                    onClick,
                },
            ],
        ]}
    />
    ```

    The above component should now be written as:

    ```jsx
    <Toolbar
        items={[
            {
                type: "dragHandle",
                icon: <IconArrowMove16 />,
                draggableProps,
                setActivatorNodeRef,
            },
            {
                type: "button",
                icon: <IconTrashBin16 />,
                tooltip: "Delete Item",
                onClick: onRemoveSelf,
            },
            {
                type: "menu",
                items: [
                    {
                        title: "Delete",
                        icon: <IconTrashBin20 />,
                        onClick,
                    },
                ],
                flyoutId: "special-menu",
            },
        ]}
    />
    ```

    Full "Flyout as a toolbar button" example:

    ```jsx
    const FlyoutFooterWithCloseButton = ({ flyoutId }) => {
        // The flyout footer can close the flyout by accessing the flyout context
        const { onOpenChange } = useMultiFlyoutState(flyoutId);

        return <button onClick={() => onOpenChange(false)}>Cancel</button>;
    };

    const ExampleToolbar = () => {
        const [openFlyoutIds, setOpenFlyoutIds] = useState([]);

        return (
            <MultiFlyoutContextProvider
                openFlyoutIds={openFlyoutIds}
                setOpenFlyoutIds={setOpenFlyoutIds}
            >
                <Toolbar
                    items={[
                        {
                            type: "flyout",
                            icon: <IconArrowMove16 />,
                            tooltip: "Move To",
                            content: <div>Content</div>,
                            flyoutHeader: <div>Fixed Header</div>,
                            flyoutFooter: <FlyoutFooterWithCloseButton flyoutId="move" />,
                            flyoutId: "move",
                        },
                    ]}
                />
            </MultiFlyoutContextProvider>
        );
    };
    ```

### Patch Changes

- Updated dependencies [[`7f57867`](https://github.com/Frontify/brand-sdk/commit/7f57867274c7ba21a0a1ab5ecc46852d559d968d)]:
    - @frontify/sidebar-settings@0.9.2

## 0.32.2

### Patch Changes

- [#749](https://github.com/Frontify/brand-sdk/pull/749) [`5393e3a`](https://github.com/Frontify/brand-sdk/commit/5393e3aed9822bb00521a22b1cc75a62fafb4a59) Thanks [@SamCreasey](https://github.com/SamCreasey)! - - refactor (Toolbar): split Toolbar into smaller subcomponents. `ToolbarFlyoutState` type has been removed, as well as `flyoutMenu.isOpen`, `flyoutMenu.onOpenChange`, `attachments.isOpen`, `attachments.onOpenChange` props that could be passed to the `Toolbar` component. To control the state of open `Flyouts` the `Toolbar` must instead be wrapped in a `MultiFlyoutContextProvider`.

    Migration Example:

    ```jsx
    // Inside your component
    const [flyoutIsOpen, setFlyoutIsOpen] = useState(false);
    const [attachmentsIsOpen, setAttachmentsIsOpen] = useState(false);

    return (
        <Toolbar
            flyoutMenu={{ isOpen: flyoutIsOpen, onOpenChange: setFlyoutIsOpen }}
            attachments={{
                isOpen: attachmentsIsOpen,
                onOpenChange: setAttachmentsIsOpen,
            }}
        />
    );
    ```

    The above component should now be written as:

    ```jsx
    // Inside your component
    const [openFlyoutIds, setOpenFlyoutIds] = useState([]);

    return(
        <MultiFlyoutContextProvider openFlyoutIds={openFlyoutIds} setOpenFlyoutIds={setOpenFlyoutIds}>
            <Toolbar />
        <MultiFlyoutContextProvider>)
    ```

- [#757](https://github.com/Frontify/brand-sdk/pull/757) [`07f2dd3`](https://github.com/Frontify/brand-sdk/commit/07f2dd356663f678b8912c9bf669834c515f43f7) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - feat(Attachments): allow sorting

- [#744](https://github.com/Frontify/brand-sdk/pull/744) [`7aad48f`](https://github.com/Frontify/brand-sdk/commit/7aad48f022aab38577cf0233c108b4997587c939) Thanks [@ragi96](https://github.com/ragi96)! - feat: add support for the new color type of app-bridge v4

## 0.32.1

### Patch Changes

- [#747](https://github.com/Frontify/brand-sdk/pull/747) [`447bf26`](https://github.com/Frontify/brand-sdk/commit/447bf26ad6816f354cc9de91f6451cf807458ffb) Thanks [@SamCreasey](https://github.com/SamCreasey)! - chore: bump `tailwindcss` to 3.4.1

## 0.32.0

### Minor Changes

- [#736](https://github.com/Frontify/brand-sdk/pull/736) [`2f7f30f`](https://github.com/Frontify/brand-sdk/commit/2f7f30f902f3c8ed3bacf5fa378014e148bb20aa) Thanks [@ragi96](https://github.com/ragi96)! - refactor(LinkSelector): Removed `appBridge` prop in favor of directly passing document handling functions: `getAllDocuments`, `getDocumentPagesByDocumentId`, and `getDocumentSectionsByDocumentPageId` for clearer API and enhanced modularity

    Replace this:

    ```jsx
    <LinkSelector
        url={url}
        appBridge={appBridge}
        onUrlChange={onUrlChange}
        buttonSize={buttonSize ?? ButtonSize.Medium}
    />
    ```

    with:

    ```jsx
    <LinkSelector
        url={url}
        onUrlChange={onUrlChange}
        buttonSize={buttonSize ?? ButtonSize.Medium}
        getAllDocuments={() => appBridge.getAllDocuments()}
        getDocumentPagesByDocumentId={(documentId) =>
            appBridge.getDocumentPagesByDocumentId(documentId)
        }
        getDocumentSectionsByDocumentPageId={(documentPageId) =>
            appBridge.getDocumentSectionsByDocumentPageId(documentPageId)
        }
    />
    ```

## 0.31.5

### Patch Changes

- [#728](https://github.com/Frontify/brand-sdk/pull/728) [`9de8764`](https://github.com/Frontify/brand-sdk/commit/9de87643decdbff847c2e29b9aa895773c8321b3) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - fix: Add missing path for types in the export list

## 0.31.4

### Patch Changes

- [#722](https://github.com/Frontify/brand-sdk/pull/722) [`975f9c8`](https://github.com/Frontify/brand-sdk/commit/975f9c86409db9041ebcfa02ad8f684b4e5bc24c) Thanks [@SamCreasey](https://github.com/SamCreasey)! - feat: add "label" to customizable options for getBackgroundSettings

## 0.31.3

### Patch Changes

- [#720](https://github.com/Frontify/brand-sdk/pull/720) [`7b8a520`](https://github.com/Frontify/brand-sdk/commit/7b8a5209df3b2116cf83838e6da2aae3f83fa33f) Thanks [@ragi96](https://github.com/ragi96)! - fix(Attachments): use the appropriate function for removing and adding asset

## 0.31.2

### Patch Changes

- Updated dependencies [[`68a9298`](https://github.com/Frontify/brand-sdk/commit/68a9298df9e2177e70333f47dc433a056d76625b)]:
    - @frontify/app-bridge@3.1.0

## 0.31.1

### Patch Changes

- [#708](https://github.com/Frontify/brand-sdk/pull/708) [`e2a0023`](https://github.com/Frontify/brand-sdk/commit/e2a0023256001dcc64a597f6dcd9df66a1c9f186) Thanks [@ragi96](https://github.com/ragi96)! - feat: add support for @frontify/app-bridge 4.0.0-alpha.0

- Updated dependencies [[`c98d8c4`](https://github.com/Frontify/brand-sdk/commit/c98d8c414b2cdd00d4945f0c29581370b0a7daa0)]:
    - @frontify/app-bridge@3.0.4

## 0.31.0

### Minor Changes

- [#698](https://github.com/Frontify/brand-sdk/pull/698) [`1003fea`](https://github.com/Frontify/brand-sdk/commit/1003feab2b08e4cc4db5629306e2f25cda8bae86) Thanks [@ragi96](https://github.com/ragi96)! - feat: move @frontify/app-bridge to peer dependencies

### Patch Changes

- [#697](https://github.com/Frontify/brand-sdk/pull/697) [`759188b`](https://github.com/Frontify/brand-sdk/commit/759188b28219e23ef7ce19edbc2d5e3248270ea8) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - chore: bumps @frontify/fondue to 12.0.0-beta.396

- Updated dependencies [[`759188b`](https://github.com/Frontify/brand-sdk/commit/759188b28219e23ef7ce19edbc2d5e3248270ea8)]:
    - @frontify/sidebar-settings@0.9.1

## 0.30.2

### Patch Changes

- [#687](https://github.com/Frontify/brand-sdk/pull/687) [`b044981`](https://github.com/Frontify/brand-sdk/commit/b0449814d55554e82507e1341d0f42a35f17a5e5) Thanks [@ragi96](https://github.com/ragi96)! - chore(Attachments): replace deprecated functions with hooks

- [#696](https://github.com/Frontify/brand-sdk/pull/696) [`edc00b0`](https://github.com/Frontify/brand-sdk/commit/edc00b0cb1b04753e1563231eb1e28f9e7d05670) Thanks [@SamCreasey](https://github.com/SamCreasey)! - fix(Attachments): Add line-height class to `AttachmentsButtonTrigger`.

- [#695](https://github.com/Frontify/brand-sdk/pull/695) [`d7764c1`](https://github.com/Frontify/brand-sdk/commit/d7764c129ee1d61aaed4ce519e70eb5d0984bfec) Thanks [@ragi96](https://github.com/ragi96)! - chore: bump @frontify/fondue to v12.0.0-beta.395

- [#689](https://github.com/Frontify/brand-sdk/pull/689) [`6c34c1c`](https://github.com/Frontify/brand-sdk/commit/6c34c1c8e354f95bb873a70bceef0939198574c4) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - feat(Attachments): temporarily disable sorting

- Updated dependencies [[`d79e69a`](https://github.com/Frontify/brand-sdk/commit/d79e69a1c6d8f901b7f91866a92fd0d99363f07d), [`d7764c1`](https://github.com/Frontify/brand-sdk/commit/d7764c129ee1d61aaed4ce519e70eb5d0984bfec)]:
    - @frontify/sidebar-settings@0.9.0

## 0.30.1

### Patch Changes

- [#691](https://github.com/Frontify/brand-sdk/pull/691) [`2a2f106`](https://github.com/Frontify/brand-sdk/commit/2a2f106c0f79c7d43dfddf3d0193fa9eeb7835a3) Thanks [@SamCreasey](https://github.com/SamCreasey)! - Toolbar components and types have been made available in build

- [#692](https://github.com/Frontify/brand-sdk/pull/692) [`43866c2`](https://github.com/Frontify/brand-sdk/commit/43866c28fa470d5dbf4e61a7d42796904629fead) Thanks [@SamCreasey](https://github.com/SamCreasey)! - BlockItemToolbar: Force line-height to be 1 on toolbar items to prevent wrapping element height from being miscalculated.

- Updated dependencies [[`3fa74ba`](https://github.com/Frontify/brand-sdk/commit/3fa74badfedd8c52661f23e0528dc35d8a10062d)]:
    - @frontify/app-bridge@3.0.2
    - @frontify/sidebar-settings@0.8.3

## 0.30.0

### Minor Changes

- [#672](https://github.com/Frontify/brand-sdk/pull/672) [`22eb8eb`](https://github.com/Frontify/brand-sdk/commit/22eb8eb8dce8f2d4dccf040376b3368b2962a59b) Thanks [@SamCreasey](https://github.com/SamCreasey)! - - Toolbar design updated
    - Add Attachments to the Toolbar component. `isFlyoutOpen`, `setIsFlyoutOpen` and `flyoutItems` props have been removed from the Toolbar and replaced
      with a `flyoutMenu` object (`{ items: FlyoutItem[]; isOpen: boolean; onOpenChange: (isOpen: boolean)=>void }`).
      `isFlyoutDisabled` prop has been removed.
      `attachments` prop has been added (`{ isEnabled: boolean; isOpen: boolean; onOpenChange: (isOpen: boolean)=>void }`).
      To enable block attachments in the Toolbar from the `BlockWrapper` component, set `showAttachments` to `true` and wrap the block in the `withAttachmentsProvider` HOC or alternatively, wrap the `BlockWrapper` in an `AttachmentsProvider`.
    - `onAddAttachments` has been replaced with `onAttachmentsAdd` in the object returned from `useAttachments` hook.

### Patch Changes

- [#679](https://github.com/Frontify/brand-sdk/pull/679) [`61edea9`](https://github.com/Frontify/brand-sdk/commit/61edea939fc9c2c64badafb054a5c254c8cef580) Thanks [@ragi96](https://github.com/ragi96)! - feat(Attachments): replace download function to use the appBridge

## 0.29.17

### Patch Changes

- Updated dependencies [[`a2b2ee7`](https://github.com/Frontify/brand-sdk/commit/a2b2ee78b8df136c823a3603c284aba4db08bbf7)]:
    - @frontify/app-bridge@3.0.1
    - @frontify/sidebar-settings@0.8.2

## 0.29.16

### Patch Changes

- [#652](https://github.com/Frontify/brand-sdk/pull/652) [`eef2c98`](https://github.com/Frontify/brand-sdk/commit/eef2c982e12c50d6b5bd573c2ba73266a8a78ec8) Thanks [@mikeyrayvon](https://github.com/mikeyrayvon)! - feat: export type FlyoutToolbarItem

## 0.29.15

### Patch Changes

- [#636](https://github.com/Frontify/brand-sdk/pull/636) [`1dbc48e`](https://github.com/Frontify/brand-sdk/commit/1dbc48e9b8421a893d0b2da8f17ac201abc2b113) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update dependencies

- Updated dependencies [[`728cfd9`](https://github.com/Frontify/brand-sdk/commit/728cfd9e16a5c286fda4b2ae31dd96118c811929), [`1dbc48e`](https://github.com/Frontify/brand-sdk/commit/1dbc48e9b8421a893d0b2da8f17ac201abc2b113)]:
    - @frontify/app-bridge@3.0.0
    - @frontify/sidebar-settings@0.8.1

## 0.29.14

### Patch Changes

- Updated dependencies [[`13ca57e`](https://github.com/Frontify/brand-sdk/commit/13ca57e7440e5d7175e54109b89eb8dc60eee4fd), [`d55bd9f`](https://github.com/Frontify/brand-sdk/commit/d55bd9f39fdfa6e5c45a80744c058a605d81c893)]:
    - @frontify/sidebar-settings@0.8.0

## 0.29.13

### Patch Changes

- Updated dependencies [[`dfe83ee`](https://github.com/Frontify/brand-sdk/commit/dfe83ee7417d3916d9bc52b96e600deb130bf147), [`8920ec9`](https://github.com/Frontify/brand-sdk/commit/8920ec993401caf94813974c7fad476c3decc2c6)]:
    - @frontify/sidebar-settings@0.7.0

## 0.29.12

### Patch Changes

- [#628](https://github.com/Frontify/brand-sdk/pull/628) [`44efda9`](https://github.com/Frontify/brand-sdk/commit/44efda90fd454298ea623c7f41b370f81ad1a203) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - fix(BlockItemWRapper): fix toolbar focus style

## 0.29.11

### Patch Changes

- [#622](https://github.com/Frontify/brand-sdk/pull/622) [`34aa320`](https://github.com/Frontify/brand-sdk/commit/34aa32063c306826d35a6b973c3e5f6931dabc76) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - fix(BlockItemWrapper): add focus visible style to drag btn

## 0.29.10

### Patch Changes

- [#591](https://github.com/Frontify/brand-sdk/pull/591) [`076ee92`](https://github.com/Frontify/brand-sdk/commit/076ee92016edadc2c775072db7c9df40c6968032) Thanks [@ragi96](https://github.com/ragi96)! - chore: bump fondue to v12.0.0-beta.341

- Updated dependencies [[`076ee92`](https://github.com/Frontify/brand-sdk/commit/076ee92016edadc2c775072db7c9df40c6968032)]:
    - @frontify/sidebar-settings@0.6.13

## 0.29.9

### Patch Changes

- [#583](https://github.com/Frontify/brand-sdk/pull/583) [`aed99a3`](https://github.com/Frontify/brand-sdk/commit/aed99a3a62e58c7b9436f8f031c64ac024566c2c) Thanks [@ragi96](https://github.com/ragi96)! - chore: bump fondue to v12.0.0-beta.337

- Updated dependencies [[`aed99a3`](https://github.com/Frontify/brand-sdk/commit/aed99a3a62e58c7b9436f8f031c64ac024566c2c)]:
    - @frontify/sidebar-settings@0.6.12

## 0.29.8

### Patch Changes

- [#577](https://github.com/Frontify/brand-sdk/pull/577) [`2c17f39`](https://github.com/Frontify/brand-sdk/commit/2c17f396b7f3670cf8c9c041937a414bcd22ae94) Thanks [@ragi96](https://github.com/ragi96)! - feat: add autoFormatPlugin to defaultPluginsWithLinkChooser

- [#570](https://github.com/Frontify/brand-sdk/pull/570) [`9b2e5f3`](https://github.com/Frontify/brand-sdk/commit/9b2e5f3853832dfa3cf0ec9fe0ec2ad1c5927d23) Thanks [@ragi96](https://github.com/ragi96)! - fix(RTE): list style inconsistent between view and edit mode

- [#577](https://github.com/Frontify/brand-sdk/pull/577) [`2c17f39`](https://github.com/Frontify/brand-sdk/commit/2c17f396b7f3670cf8c9c041937a414bcd22ae94) Thanks [@ragi96](https://github.com/ragi96)! - chore: bump fondue to v12.0.0-beta.334

- [#574](https://github.com/Frontify/brand-sdk/pull/574) [`a025aee`](https://github.com/Frontify/brand-sdk/commit/a025aeecfd3647a7bd75d139d9309310092d5b54) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - fix(LinkSelector): initial click triggered twice

- Updated dependencies [[`2c17f39`](https://github.com/Frontify/brand-sdk/commit/2c17f396b7f3670cf8c9c041937a414bcd22ae94)]:
    - @frontify/sidebar-settings@0.6.11

## 0.29.7

### Patch Changes

- [#566](https://github.com/Frontify/brand-sdk/pull/566) [`ece6876`](https://github.com/Frontify/brand-sdk/commit/ece68765bcd1675cf32f9fd20b77c8dd5e665ee1) Thanks [@ragi96](https://github.com/ragi96)! - chore: bump fondue to v12.0.0-beta.324

- Updated dependencies [[`ece6876`](https://github.com/Frontify/brand-sdk/commit/ece68765bcd1675cf32f9fd20b77c8dd5e665ee1)]:
    - @frontify/sidebar-settings@0.6.10

## 0.29.6

### Patch Changes

- [#560](https://github.com/Frontify/brand-sdk/pull/560) [`7460f29`](https://github.com/Frontify/brand-sdk/commit/7460f298fa346f89da7de2a0465c12c077e22f05) Thanks [@ragi96](https://github.com/ragi96)! - chore: bump fondue to v12.0.0-beta.319

- [#559](https://github.com/Frontify/brand-sdk/pull/559) [`0a75910`](https://github.com/Frontify/brand-sdk/commit/0a75910955da33d6866af1f42e82280f64118701) Thanks [@ragi96](https://github.com/ragi96)! - fix: button plugin add margins to button

- [#564](https://github.com/Frontify/brand-sdk/pull/564) [`3684397`](https://github.com/Frontify/brand-sdk/commit/368439792d855bbc5117f97931b7d52f75295677) Thanks [@ragi96](https://github.com/ragi96)! - chore: bump fondue to v12.0.0-beta.321

- [#563](https://github.com/Frontify/brand-sdk/pull/563) [`c3b2f6c`](https://github.com/Frontify/brand-sdk/commit/c3b2f6cb86844a10cc7ff2d4ef8802945d5d1e5b) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - fix(RTE): edit modal styles can be invisible

- Updated dependencies [[`7460f29`](https://github.com/Frontify/brand-sdk/commit/7460f298fa346f89da7de2a0465c12c077e22f05), [`3684397`](https://github.com/Frontify/brand-sdk/commit/368439792d855bbc5117f97931b7d52f75295677)]:
    - @frontify/sidebar-settings@0.6.9

## 0.29.5

### Patch Changes

- [#548](https://github.com/Frontify/brand-sdk/pull/548) [`792804d`](https://github.com/Frontify/brand-sdk/commit/792804d17bca975a598ff9f919ee70cb1a09e720) Thanks [@ragi96](https://github.com/ragi96)! - fix: blockItemWrapper Toolbar z-index

## 0.29.4

### Patch Changes

- [#546](https://github.com/Frontify/brand-sdk/pull/546) [`69d862e`](https://github.com/Frontify/brand-sdk/commit/69d862e966954d521bdd856280c76f6a40483be8) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - chore: bump app-bridge

- [`6c5d4f6`](https://github.com/Frontify/brand-sdk/commit/6c5d4f63ef8c5995790aa444dc29469b095d63ba) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Change App Bridge dependency selector

- Updated dependencies [[`69d862e`](https://github.com/Frontify/brand-sdk/commit/69d862e966954d521bdd856280c76f6a40483be8), [`6c5d4f6`](https://github.com/Frontify/brand-sdk/commit/6c5d4f63ef8c5995790aa444dc29469b095d63ba)]:
    - @frontify/sidebar-settings@0.6.8

## 0.29.3

### Patch Changes

- [#545](https://github.com/Frontify/brand-sdk/pull/545) [`755bcc0`](https://github.com/Frontify/brand-sdk/commit/755bcc0ec121da805a69ab6c9a48854cb97a71be) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - fix(RTE): default target is \_blank instead of \_self

- [#543](https://github.com/Frontify/brand-sdk/pull/543) [`29c8128`](https://github.com/Frontify/brand-sdk/commit/29c8128c113ce2163a22274e5440c8df05025777) Thanks [@ragi96](https://github.com/ragi96)! - chore: bump fondue to v12.0.0-beta.315

- [#545](https://github.com/Frontify/brand-sdk/pull/545) [`755bcc0`](https://github.com/Frontify/brand-sdk/commit/755bcc0ec121da805a69ab6c9a48854cb97a71be) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - chore: bump fondue

- Updated dependencies [[`29c8128`](https://github.com/Frontify/brand-sdk/commit/29c8128c113ce2163a22274e5440c8df05025777), [`755bcc0`](https://github.com/Frontify/brand-sdk/commit/755bcc0ec121da805a69ab6c9a48854cb97a71be)]:
    - @frontify/sidebar-settings@0.6.7

## 0.29.2

### Patch Changes

- [#540](https://github.com/Frontify/brand-sdk/pull/540) [`98f876a`](https://github.com/Frontify/brand-sdk/commit/98f876a05cec68c51e9a6986b38bde3cf08597e7) Thanks [@ragi96](https://github.com/ragi96)! - fix: improving the toolbar style

- [#542](https://github.com/Frontify/brand-sdk/pull/542) [`eea4b74`](https://github.com/Frontify/brand-sdk/commit/eea4b746ccd69e2a96251b7d0e909237c20ca0ae) Thanks [@ragi96](https://github.com/ragi96)! - fix: BlockItemWrapper type issue

- [#539](https://github.com/Frontify/brand-sdk/pull/539) [`5e94f00`](https://github.com/Frontify/brand-sdk/commit/5e94f00401dbe7451e2b90c157e89f808bd2fa06) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - fix(RTE): link edit looks for button instead of a tags

## 0.29.1

### Patch Changes

- [`2df4a2e`](https://github.com/Frontify/brand-sdk/commit/2df4a2ef0830c7d4a72a5b77e86d0645e33ad757) Thanks [@ragi96](https://github.com/ragi96)! - fix: export TextStyles enum correctly

- [`3c1e752`](https://github.com/Frontify/brand-sdk/commit/3c1e7520967c5055c944a0f1afe6b41e046dcdd8) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update dependencies

- [`9199d24`](https://github.com/Frontify/brand-sdk/commit/9199d24dd1221640687d6d157897eedc40ed3d43) Thanks [@ragi96](https://github.com/ragi96)! - fix: BlockItemWrapper typing issue

- Updated dependencies [[`3c1e752`](https://github.com/Frontify/brand-sdk/commit/3c1e7520967c5055c944a0f1afe6b41e046dcdd8)]:
    - @frontify/sidebar-settings@0.6.6

## 0.29.0

### Minor Changes

- [#504](https://github.com/Frontify/brand-sdk/pull/504) [`b0d2b28`](https://github.com/Frontify/brand-sdk/commit/b0d2b28838e917a4fb3332a1f043ee29d8060752) Thanks [@ragi96](https://github.com/ragi96)! - refactor: use Fondue serializer instead of internal version

### Patch Changes

- [#504](https://github.com/Frontify/brand-sdk/pull/504) [`b0d2b28`](https://github.com/Frontify/brand-sdk/commit/b0d2b28838e917a4fb3332a1f043ee29d8060752) Thanks [@ragi96](https://github.com/ragi96)! - Update dependencies

- Updated dependencies [[`b0d2b28`](https://github.com/Frontify/brand-sdk/commit/b0d2b28838e917a4fb3332a1f043ee29d8060752)]:
    - @frontify/sidebar-settings@0.6.5

## 0.28.6

### Patch Changes

- [#522](https://github.com/Frontify/brand-sdk/pull/522) [`0fdb3c7`](https://github.com/Frontify/brand-sdk/commit/0fdb3c79590964ba0e66f0c95e2a30ea8a34836b) Thanks [@ragi96](https://github.com/ragi96)! - chore: bump fondue to v12.0.0-beta.309

- [#524](https://github.com/Frontify/brand-sdk/pull/524) [`c0b8cff`](https://github.com/Frontify/brand-sdk/commit/c0b8cff9b69f4cc5f83ebd150d3640fe50da501d) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - fix(types): extend app bridge type

- Updated dependencies [[`0fdb3c7`](https://github.com/Frontify/brand-sdk/commit/0fdb3c79590964ba0e66f0c95e2a30ea8a34836b)]:
    - @frontify/sidebar-settings@0.6.4

## 0.28.5

### Patch Changes

- [#502](https://github.com/Frontify/brand-sdk/pull/502) [`d1a60e9`](https://github.com/Frontify/brand-sdk/commit/d1a60e9fabb2920d3fc716e18f58d8de1527ab26) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - feat(\*): add link selector

- Updated dependencies [[`d1a60e9`](https://github.com/Frontify/brand-sdk/commit/d1a60e9fabb2920d3fc716e18f58d8de1527ab26)]:
    - @frontify/sidebar-settings@0.6.3

## 0.28.4

### Patch Changes

- [#503](https://github.com/Frontify/brand-sdk/pull/503) [`c56e7e9`](https://github.com/Frontify/brand-sdk/commit/c56e7e9112e04ae0e9ae35e4b7a98c11665045f2) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - feat(RTE): add dir to serializer

- [`22684e3`](https://github.com/Frontify/brand-sdk/commit/22684e358fd2b073790a0959606c6a5d44e35c4e) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update dependencies

- Updated dependencies [[`22684e3`](https://github.com/Frontify/brand-sdk/commit/22684e358fd2b073790a0959606c6a5d44e35c4e)]:
    - @frontify/sidebar-settings@0.6.2

## 0.28.3

### Patch Changes

- [`07624cb`](https://github.com/Frontify/brand-sdk/commit/07624cb8fba8d9ede4e5ea5db43780658f69f0ba) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Fix react being bundled into the package

## 0.28.2

### Patch Changes

- [`fa969e9`](https://github.com/Frontify/brand-sdk/commit/fa969e90c980411273ff3c8c6f015b303fd59fe3) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update dependencies

- [`fa969e9`](https://github.com/Frontify/brand-sdk/commit/fa969e90c980411273ff3c8c6f015b303fd59fe3) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Fix issues with styles export

- Updated dependencies [[`fa969e9`](https://github.com/Frontify/brand-sdk/commit/fa969e90c980411273ff3c8c6f015b303fd59fe3)]:
    - @frontify/sidebar-settings@0.6.1

## 0.28.1

### Patch Changes

- [`382f7fb`](https://github.com/Frontify/brand-sdk/commit/382f7fbde444170f8f7b90d2ab655edbfd260692) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Fix build

## 0.28.0

### Minor Changes

- [#453](https://github.com/Frontify/brand-sdk/pull/453) [`0807349`](https://github.com/Frontify/brand-sdk/commit/0807349856fe972953493c253ac8e4ce352d3ede) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - Added components, helpers and utilities to simplify Blocks development

- [#466](https://github.com/Frontify/brand-sdk/pull/466) [`9f81a23`](https://github.com/Frontify/brand-sdk/commit/9f81a2363cd3c842d0ac5c014e0b07c46a3a1cca) Thanks [@triggertoo](https://github.com/triggertoo)! - Remove downloadAsset helper since it's unrelated to the settings

### Patch Changes

- [#482](https://github.com/Frontify/brand-sdk/pull/482) [`6b18a74`](https://github.com/Frontify/brand-sdk/commit/6b18a74794612f61bd2e34ea8fdd4572ebb5274e) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - feat(\*): update shared folder with latest changes

- Updated dependencies [[`4105251`](https://github.com/Frontify/brand-sdk/commit/4105251969f8ae639014a013a2cbc88df8e4935d), [`af49f65`](https://github.com/Frontify/brand-sdk/commit/af49f6572592522a550f970c98e3d8fd2d377cc3)]:
    - @frontify/sidebar-settings@0.6.0

## 0.27.0

### Minor Changes

- [#447](https://github.com/Frontify/brand-sdk/pull/447) [`86d8e33`](https://github.com/Frontify/brand-sdk/commit/86d8e333896642ca076aab4aeec3620f2d6d20b3) Thanks [@julianiff](https://github.com/julianiff)! - Allow function return (sync or async) for `defineSettings`

### Patch Changes

- Updated dependencies [[`3eabb89`](https://github.com/Frontify/brand-sdk/commit/3eabb8959c2b68be50ab1bcef3996100ed877864), [`33e0a8f`](https://github.com/Frontify/brand-sdk/commit/33e0a8f49de433aca8cc06bafed6e5515b755dd2)]:
    - @frontify/sidebar-settings@0.5.0

## 0.26.8

### Patch Changes

- [#426](https://github.com/Frontify/brand-sdk/pull/426) [`7729287`](https://github.com/Frontify/brand-sdk/commit/77292877e2bce6207196b5a8373711db94ab1716) Thanks [@triggertoo](https://github.com/triggertoo)! - Update @frontify/sidebar-settings to get react 18 support

- Updated dependencies [[`b78b376`](https://github.com/Frontify/brand-sdk/commit/b78b3764d1c01e1c0cc81542fdea2d813bb62e33)]:
    - @frontify/sidebar-settings@0.4.0

## 0.26.7

### Patch Changes

- [#419](https://github.com/Frontify/brand-sdk/pull/419) [`ada3b73`](https://github.com/Frontify/brand-sdk/commit/ada3b73d4af947649b6135b26b8e5a1c26f79aad) Thanks [@triggertoo](https://github.com/triggertoo)! - Update @frontify/sidebar-settings to the latest version

## 0.26.6

### Patch Changes

- [`caecf03`](https://github.com/Frontify/brand-sdk/commit/caecf03ffd52a07cd1c846f4a99f9736fef76b76) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update dependencies

- [`2179c95`](https://github.com/Frontify/brand-sdk/commit/2179c95e787d89d1e75671d394b4dde61673638d) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update App Bridge

- Updated dependencies [[`caecf03`](https://github.com/Frontify/brand-sdk/commit/caecf03ffd52a07cd1c846f4a99f9736fef76b76), [`2179c95`](https://github.com/Frontify/brand-sdk/commit/2179c95e787d89d1e75671d394b4dde61673638d)]:
    - @frontify/sidebar-settings@0.3.3

## 0.26.5

### Patch Changes

- [`f11eaef`](https://github.com/Frontify/brand-sdk/commit/f11eaef8b3a602562994460059e2c30ea307cda1) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - fix version of fondue dependency

- Updated dependencies [[`f11eaef`](https://github.com/Frontify/brand-sdk/commit/f11eaef8b3a602562994460059e2c30ea307cda1)]:
    - @frontify/sidebar-settings@0.3.2

## 0.26.4

### Patch Changes

- [`3835898`](https://github.com/Frontify/brand-sdk/commit/38358988674acc7cad728357b146558ebba3964a) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Fix Fondue dependency version issue

- Updated dependencies [[`3835898`](https://github.com/Frontify/brand-sdk/commit/38358988674acc7cad728357b146558ebba3964a)]:
    - @frontify/sidebar-settings@0.3.1

## 0.26.3

### Patch Changes

- [`57228f5`](https://github.com/Frontify/brand-sdk/commit/57228f557c20f2a2a291ecabc560a8e7c1bb0e41) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update deps

- [#396](https://github.com/Frontify/brand-sdk/pull/396) [`a213ee6`](https://github.com/Frontify/brand-sdk/commit/a213ee68b2f11377d94df578a86ec360704d727b) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Unpin dev dependencies

- Updated dependencies [[`57228f5`](https://github.com/Frontify/brand-sdk/commit/57228f557c20f2a2a291ecabc560a8e7c1bb0e41), [`a213ee6`](https://github.com/Frontify/brand-sdk/commit/a213ee68b2f11377d94df578a86ec360704d727b), [`a213ee6`](https://github.com/Frontify/brand-sdk/commit/a213ee68b2f11377d94df578a86ec360704d727b)]:
    - @frontify/sidebar-settings@0.3.0

## 0.26.2

### Patch Changes

- Updated dependencies [[`366ca28`](https://github.com/Frontify/brand-sdk/commit/366ca280e754cf875d91026ee0a3cf8e767b05ab)]:
    - @frontify/sidebar-settings@0.2.0

## 0.26.1

### Patch Changes

- [`0ed6221`](https://github.com/Frontify/brand-sdk/commit/0ed62215b22410d12b028eed0cc5c74c0f8453b2) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Fix issue with version of sidebar-settings

## 0.26.0

### Minor Changes

- [#382](https://github.com/Frontify/brand-sdk/pull/382) [`6a31872`](https://github.com/Frontify/brand-sdk/commit/6a31872fbe0cc426f1f2f384fab52e48dbaad557) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Renamed `slider` to `segmentedControls`

- [#382](https://github.com/Frontify/brand-sdk/pull/382) [`6a31872`](https://github.com/Frontify/brand-sdk/commit/6a31872fbe0cc426f1f2f384fab52e48dbaad557) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Inline enums to union types to have less Fondue breakage

### Patch Changes

- [`440e463`](https://github.com/Frontify/brand-sdk/commit/440e463326fb55dabc28dba346e1ec2e6ee03450) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update dependencies

- Updated dependencies [[`6a31872`](https://github.com/Frontify/brand-sdk/commit/6a31872fbe0cc426f1f2f384fab52e48dbaad557), [`6a31872`](https://github.com/Frontify/brand-sdk/commit/6a31872fbe0cc426f1f2f384fab52e48dbaad557), [`440e463`](https://github.com/Frontify/brand-sdk/commit/440e463326fb55dabc28dba346e1ec2e6ee03450)]:
    - @frontify/sidebar-settings@0.1.0

## 0.25.12

### Patch Changes

- [`d89d0e0`](https://github.com/Frontify/brand-sdk/commit/d89d0e06be900fd6bba897d05ad8427e5d44f1f0) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Allow beta versions of Fondue

- Updated dependencies [[`d89d0e0`](https://github.com/Frontify/brand-sdk/commit/d89d0e06be900fd6bba897d05ad8427e5d44f1f0)]:
    - @frontify/sidebar-settings@0.0.16

## 0.25.11

### Patch Changes

- [`0198626`](https://github.com/Frontify/brand-sdk/commit/0198626b9d8e49f31d861a05e15ca6e59d349b59) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update dependencies

- Updated dependencies [[`2f58027`](https://github.com/Frontify/brand-sdk/commit/2f580271ca0540729539da3dfe66286ee3f50eda), [`0198626`](https://github.com/Frontify/brand-sdk/commit/0198626b9d8e49f31d861a05e15ca6e59d349b59)]:
    - @frontify/sidebar-settings@0.0.14

## 0.25.10

### Patch Changes

- [`5fb81d6`](https://github.com/Frontify/brand-sdk/commit/5fb81d6a3f8e0bd7083b2a2c1cc95b7a2d98e395) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update dependencies

- [#329](https://github.com/Frontify/brand-sdk/pull/329) [`d2ecd25`](https://github.com/Frontify/brand-sdk/commit/d2ecd2592d129d40de72d4793c8848f2f291f896) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Add font input setting

- [`45653fa`](https://github.com/Frontify/brand-sdk/commit/45653faaf4168517ccbb3a9775bbf88871149692) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update dependencies

- Updated dependencies [[`5fb81d6`](https://github.com/Frontify/brand-sdk/commit/5fb81d6a3f8e0bd7083b2a2c1cc95b7a2d98e395), [`d2ecd25`](https://github.com/Frontify/brand-sdk/commit/d2ecd2592d129d40de72d4793c8848f2f291f896), [`45653fa`](https://github.com/Frontify/brand-sdk/commit/45653faaf4168517ccbb3a9775bbf88871149692)]:
    - @frontify/sidebar-settings@0.0.13

## 0.25.9

### Patch Changes

- [`d955377`](https://github.com/Frontify/brand-sdk/commit/d955377f1a6f115dac3cad8513627973c7bf428f) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Add clearable to color input and dropdown

- [`d955377`](https://github.com/Frontify/brand-sdk/commit/d955377f1a6f115dac3cad8513627973c7bf428f) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update dependencies

- Updated dependencies [[`d955377`](https://github.com/Frontify/brand-sdk/commit/d955377f1a6f115dac3cad8513627973c7bf428f), [`d955377`](https://github.com/Frontify/brand-sdk/commit/d955377f1a6f115dac3cad8513627973c7bf428f)]:
    - @frontify/sidebar-settings@0.0.12

## 0.25.8

### Patch Changes

- Updated dependencies [[`fa95406`](https://github.com/Frontify/brand-sdk/commit/fa9540631337193ffa0225a58f7b7b46b4f48e2a)]:
    - @frontify/sidebar-settings@0.0.11

## 0.25.7

### Patch Changes

- [#299](https://github.com/Frontify/brand-sdk/pull/299) [`187466a`](https://github.com/Frontify/brand-sdk/commit/187466ae50c08f4abf5d0b257951ccf083d6344d) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update to Vite 4 and TS 4.9

- [`e47c574`](https://github.com/Frontify/brand-sdk/commit/e47c5747ab1041a62dc880fa92436b8ab464bfef) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update dependencies

- [`3afb60d`](https://github.com/Frontify/brand-sdk/commit/3afb60d849a8ffb262aed4dc8e53d46b9b9a04ea) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Move App Bridge from peerDependencies to dependencies

- [`64a68da`](https://github.com/Frontify/brand-sdk/commit/64a68da0d60cf0e529d534ae120ee1a35c1d587d) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Export `SimpleSettingBlock` type

- Updated dependencies [[`187466a`](https://github.com/Frontify/brand-sdk/commit/187466ae50c08f4abf5d0b257951ccf083d6344d), [`e47c574`](https://github.com/Frontify/brand-sdk/commit/e47c5747ab1041a62dc880fa92436b8ab464bfef), [`3afb60d`](https://github.com/Frontify/brand-sdk/commit/3afb60d849a8ffb262aed4dc8e53d46b9b9a04ea)]:
    - @frontify/sidebar-settings@0.0.10

## 0.25.6

### Patch Changes

- Updated dependencies [[`ff4cf93`](https://github.com/Frontify/brand-sdk/commit/ff4cf935fbffa4933b31eeea6cad3a0c89b8bf88)]:
    - @frontify/sidebar-settings@0.0.9

## 0.25.5

### Patch Changes

- [`4063217`](https://github.com/Frontify/brand-sdk/commit/4063217a946f0896f7dd3aacbc0b21f4c355b21c) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update dependencies

- [`13be4e4`](https://github.com/Frontify/brand-sdk/commit/13be4e40dee7cc13c20de53d2c5c44a1ee1c3c8f) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Export more types with generic

- Updated dependencies [[`4063217`](https://github.com/Frontify/brand-sdk/commit/4063217a946f0896f7dd3aacbc0b21f4c355b21c)]:
    - @frontify/sidebar-settings@0.0.8

## 0.25.4

### Patch Changes

- [`56eecbe`](https://github.com/Frontify/brand-sdk/commit/56eecbe5c5b60080d814dc5678510af8aeb111f8) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Add more export with AppBridge passed to generic

## 0.25.3

### Patch Changes

- [`f140510`](https://github.com/Frontify/brand-sdk/commit/f14051013520f73a9e60bcbac704eb607a69468a) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Added documentation link to the types.
  Added custom section handling in types.
- Updated dependencies [[`ac89fc6`](https://github.com/Frontify/brand-sdk/commit/ac89fc60cdf58d1a7cae2aae2a057c744fc7e9b6)]:
    - @frontify/sidebar-settings@0.0.7

## 0.25.2

### Patch Changes

- Updated dependencies [[`e58c9d5`](https://github.com/Frontify/brand-sdk/commit/e58c9d5ef0b20e33d91c831f4b19c37afae4f9aa), [`b651e3d`](https://github.com/Frontify/brand-sdk/commit/b651e3d06d19cbf9de6e85ed58aae8a9f2ed2615)]:
    - @frontify/sidebar-settings@0.0.6

## 0.25.1

### Patch Changes

- [`712730e`](https://github.com/Frontify/frontify-cli/commit/712730ec8abda54a1fbc6df5447dcd10fd159ed1) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - export `SettingBlock` with generic

- Updated dependencies [[`d4bd194`](https://github.com/Frontify/frontify-cli/commit/d4bd194133470d2a212be80d14e299e63bc12783)]:
    - @frontify/sidebar-settings@0.0.5

## 0.24.3

### Patch Changes

- Updated dependencies [[`ab6318e`](https://github.com/Frontify/frontify-cli/commit/ab6318e02b460271fa4ca4d80aa2f95f70a1db2d)]:
    - @frontify/sidebar-settings@0.0.4

## 0.24.2

### Patch Changes

- [#279](https://github.com/Frontify/frontify-cli/pull/279) [`aa91a2d`](https://github.com/Frontify/frontify-cli/commit/aa91a2d7df7e8f6947b1852d2d2a4d1a12e0d5af) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Export everything from the sidebar types

- Updated dependencies [[`aa91a2d`](https://github.com/Frontify/frontify-cli/commit/aa91a2d7df7e8f6947b1852d2d2a4d1a12e0d5af)]:
    - @frontify/sidebar-settings@0.0.3

## 0.24.1

### Patch Changes

- [#277](https://github.com/Frontify/frontify-cli/pull/277) [`6e3bb0c`](https://github.com/Frontify/frontify-cli/commit/6e3bb0cf08bc616496dcb413dbde8d95094b3a9d) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Use `@frontify/sidebar-settings` type package

- Updated dependencies [[`6e3bb0c`](https://github.com/Frontify/frontify-cli/commit/6e3bb0cf08bc616496dcb413dbde8d95094b3a9d)]:
    - @frontify/sidebar-settings@0.0.2
