# @frontify/app-bridge

## 4.0.1

### Patch Changes

- [#1851](https://github.com/Frontify/brand-sdk/pull/1851) [`501ac4b`](https://github.com/Frontify/brand-sdk/commit/501ac4bbf6fab9f2d753af6e93cd221ea24b59b2) Thanks [@ragi96](https://github.com/ragi96)! - fix: log failed chooser and viewer commands, and read block assets straight from the context
  
  `useAssetChooser`, `useTemplateChooser` and `useAssetViewer` now log a failed `dispatch` with `console.error` instead of leaving an unhandled promise rejection. `useBlockAssets` returns the assets object of `appBridge.context('assets')` itself, and the same empty object on every render when the host provides none.

- [#1854](https://github.com/Frontify/brand-sdk/pull/1854) [`353d5e3`](https://github.com/Frontify/brand-sdk/commit/353d5e361b1cb1e6736354e34cd92d10dab652da) Thanks [@ragi96](https://github.com/ragi96)! - fix(useAssetViewer): return the same `open` function on every render, so it can be used as a hook dependency without re-running the effect

## 4.0.0

### Major Changes

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor(EmitterEvents): remove the `AppBridge:BlockAssetsUpdated` and `AppBridge:ViewerOpened` events
  
  Read the block assets from `appBridge.context('assets')` instead, or use the `useBlockAssets` hook to re-render when they change.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor(useReadyForPrint): remove the `useReadyForPrint` hook
  
  It had no effect: printing a guideline didn't wait for the readiness it reported. There is no replacement, remove the hook from your block.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat(useAssetUpload): upload through the host
  
  `useAssetUpload` now uploads through `appBridge.api(createAssets(...))`. It no longer calls Frontify's upload endpoints itself, so later backend changes won't break built blocks. It takes the app bridge as its first argument, like the other hooks:
  
  ```diff
  - const [uploadFile, { results, doneAll }] = useAssetUpload({ onUploadProgress });
  + const [uploadFile, { results, doneAll }] = useAssetUpload(appBridge, { onUploadProgress });
  ```
  
  The callbacks, `results` and `doneAll` keep their shape. An upload still in progress is cancelled when the component unmounts.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: export the testing utilities only from `@frontify/app-bridge/testing`
  
  `getAppBridgeBlockStub`, `withAppBridgeBlockStubs` and the `*Dummy` fixtures are no longer exported from `@frontify/app-bridge`. Importing anything from the main entry no longer pulls `sinon` into your production bundle.
  
  ```ts
  // Before
  import { AssetDummy, getAppBridgeBlockStub } from '@frontify/app-bridge';
  
  // After
  import { AssetDummy, getAppBridgeBlockStub } from '@frontify/app-bridge/testing';
  ```

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - perf: stop enabling Immer's `MapSet` plugin on import
  
  `@frontify/app-bridge` no longer depends on `immer` and no longer calls `enableMapSet()` when it's imported. Blocks that don't use Immer themselves no longer ship it, which saves about 11 KB minified.
  
  If your code uses Immer with `Map` or `Set`, enable the plugin yourself:
  
  ```ts
  import { enableMapSet } from 'immer';
  
  enableMapSet();
  ```

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove the `downloadColorKit` method
  
  `AppBridgeBlock.downloadColorKit` and the `downloadColorKit` value returned from the `useColorPalettes` hook have been removed.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor(useAssetUpload): report the upload payloads instead of `MessageEvent`s
  
  The hook used to imitate the upload worker it replaced: it wrapped every callback payload in a `MessageEvent`, and `onUploadDone` reported a snake_case `file_id` / `file_name` / `generic_url` object instead of the asset. The callbacks now receive the payloads of the `createAssets` API method directly.
  
  | Callback | Receives |
  | --- | --- |
  | `onUploadProgress` | `CreateAssetsFileProgress` — `{ file, index, loaded, total }` |
  | `onUploadProgressAll` | `CreateAssetsProgress` — `{ loaded, total }` |
  | `onUploadDone` | `CreateAssetsFileSuccess` — `{ file, index, asset }` |
  | `onUploadAssetFail` | `CreateAssetsFileFailure` — `{ file, index, message }` |
  
  `onUploadDoneAll` and `onUploadFail` are unchanged. Read the payload directly where you used to reach for `event.data`:
  
  ```ts
  const [uploadFiles] = useAssetUpload(appBridge, {
      onUploadProgress: ({ index, loaded, total }) => setProgress(index, loaded / total),
      onUploadDone: ({ asset }) => addAsset(asset),
      onUploadAssetFail: ({ file, message }) => showError(`${file.name}: ${message}`),
  });
  ```

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor(EmitterEvents): remove the `AppBridge:OpenNavigationManager` event
  
  Nothing emits or listens to this event. Code that still references it can drop the reference, since the event never fires.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor(EmitterEvents): remove the `AppBridge:BlockSettingsUpdated` event
  
  The event, its `BlockSettingsUpdateEvent` type and the `blockSettings` declaration on `Window` are removed. Read the block settings from `appBridge.context('settings')` instead, or use the `useBlockSettings` hook to re-render when they change.
  
  `getAppBridgeBlockStub` no longer writes `window.blockSettings`, and its `getBlockSettings()` now resolves the stubbed block's settings.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor(HttpClient): remove `HttpClient` and `HttpClientError`
  
  Blocks shouldn't call Frontify endpoints themselves: use `appBridge.api(...)` instead. The `HttpUtilResponse` type and the `HttpUtilResponseDummy` test helper are removed as well.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove the color palette API
  
  `useColorPalettes`, `AppBridgeBlock.getColorPalettesWithColors`, the `Color`, `ColorAsset`, `ColorRevision` and `ColorPalette` types, and the `ColorDummy` and `ColorPaletteDummy` test dummies from `@frontify/app-bridge/testing` are gone. Let users pick colors through the host color chooser instead:
  
  ```ts
  import { openColorChooser, closeColorChooser } from "@frontify/app-bridge";
  
  await appBridge.dispatch(openColorChooser({ element, color, onColorSelect: (color) => setColor(color) }));
  // ...
  await appBridge.dispatch(closeColorChooser({ element }));
  ```
  
  In a block's settings flyout, the `ColorChooser` component from `@frontify/guideline-blocks-settings` does this for you.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor(EmitterEvents): remove the `AppBridge:PrivacySettingsChanged` event
  
  Read the privacy settings from `appBridge.context('privacySettings')` instead, or use the `usePrivacySettings` hook to re-render when they change.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat: modify `DocumentSection` and `DocumentSectionApi` type to allow `title` to be `null`.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove deprecated document methods and types from `AppBridgeBlock`
  
  Removed the `getAllDocuments`, `getDocumentPagesByDocumentId`, and `getDocumentSectionsByDocumentPageId` methods, along with the now-unused `Document`, `DocumentPage`, `DocumentSection`, and `Targets` types and their test dummies (`TargetsDummy`, `TargetsApiDummy`, `DocumentSectionDummy`, `DocumentSectionApiDummy`). There is no replacement — Link Chooser is being in-sourced and will be opened via a command instead.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove `DocumentApiDummy` and `DocumentDummy` testing utils, cleanup types in `Document.ts`, remove `getDocumentsByDocumentGroupId` from AppBridgeBlock

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - chore: require Node 22 or newer
  
  `engines.node` was still `>=18`. Node 18 and 20 have both reached end of life, so the package now declares `>=22`, matching `@frontify/frontify-cli`.
  
  The README also gains a worked block example, a testing example, and a note on what moved between 3.x and 4.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove `useDocumentTargets` and `useDocumentCategories`

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor(useFileUpload): remove the hook
  
  Use `useAssetUpload` instead. The `@frontify/app-bridge/upload-worker` export is removed as well.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor(AppBridgeBlock): remove `getProjectId` and `getTranslationLanguage`
  
  Read the project id and the translation language from the block context instead:
  
  ```ts
  const projectId = appBridge.context('projectId').get();
  const translationLanguage = appBridge.context('translationLanguage').get(); // '' when the page isn't a translation
  ```
  
  `getAppBridgeBlockStub` no longer takes a `language` option. Pass `translationLanguage` instead.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove the `window.application` type
  
  app-bridge no longer reads `window.application`, so it no longer declares it on `Window`.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat: first alpha release, removes all deprecated functions on the AppBridgeBlock

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - fix: publish complete type declarations
  
  The published types used a `Nullable` type that the package didn't ship. Fields such as `Asset.alternativeText` and `Color.revision.hex` were typed `any` in your project, or failed to compile without `skipLibCheck`. They now have their real types, such as `string | null`, so code that relied on `any` may need a `null` check.
  
  Projects with `"moduleResolution": "node16"` or `"nodenext"` can now resolve the types. Before, every named import from `@frontify/app-bridge` failed to compile there.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove `createColorPalette`, `updateColorPalette`, `deleteColorPalette` and adjust `useColorPalette` react hook

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - chore(deps): make `sinon` an optional peer dependency
  
  npm and pnpm no longer install `sinon` alongside `@frontify/app-bridge`, and Yarn no longer warns when it's missing. Only `@frontify/app-bridge/testing` needs it.
  
  If you import from `@frontify/app-bridge/testing`, add `sinon` to your own dev dependencies:
  
  ```sh
  npm install --save-dev sinon
  ```

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove the unused types, hooks and test dummies
  
  Nothing in the package, in Frontify, or in the guideline blocks referenced these, and they have no replacement:
  
  - The `useAfterInsertion` hook.
  - The `DispatchPayload` and `DispatchHandler` types, a stale copy of the command registry, and the `Subscription` and `SubscriptionCallback` types, a stale copy of the event registry.
  - The `TerrificComponent`, `AssetChooserAssetChosenCallback` and `TemplateChooserTemplateChosenCallback` types.
  - The `UseFileInputInterface` and `UseFileInputReturnTypes` types. `useFileInput` itself is unchanged.
  - The `compareObjects` helper, and `isObject`, which is now internal.
  - The `AssetChooserOptionsDummy` and `AssetChooserResultDummy` dummies from `@frontify/app-bridge/testing`.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove deprecated `updateColor`, `createColor`, and `deleteColor` methods from the AppBridge, the `useColors` hook, and related tests

### Minor Changes

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove react hooks and related events
  
  - `useCategorizedDocumentPages`
  - `useDocumentPageTargets`
  - `useUncategorizedDocumentPages`

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat(BlockContext): add `projectId` and `translationLanguage`
  
  The block context now declares the guideline's `projectId` and the `translationLanguage` the page is translated into (an empty string when it isn't a translation). `getAppBridgeBlockStub` answers both from its `projectId` and `translationLanguage` options:
  
  ```ts
  const appBridge = getAppBridgeBlockStub({ projectId: 42, translationLanguage: 'de' });
  
  appBridge.context('projectId').get(); // 42
  appBridge.context('translationLanguage').get(); // 'de'
  ```

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat(AppBridgeBlock): add the `createAssets` API method
  
  Blocks can upload files through the host and get the created assets back. Nothing calls it yet: `useAssetUpload` will switch to it in a later release.
  
  ```ts
  import { createAssets } from '@frontify/app-bridge';
  
  const { assets, failures } = await appBridge.api(
      createAssets({
          files: [file],
          onProgress: ({ loaded, total }) => setProgress(loaded / total),
          onFileFail: ({ file, message }) => showError(file.name, message),
      }),
  );
  ```
  
  `getAppBridgeBlockStub` answers `createAssets` with one `AssetDummy` per file and calls `onProgress`, `onFileProgress` and `onFileDone` for each file.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat: add the `createAssetBulkDownload` API method
  
  It prepares an archive with the given assets and resolves with its download URL once the archive is ready. It rejects when preparing the archive fails or when the signal is aborted. `getAppBridgeBlockStub` resolves it with a dummy URL.
  
  ```ts
  const controller = new AbortController();
  
  const { downloadUrl } = await appBridge.api({
      name: 'createAssetBulkDownload',
      payload: { blockAssets, signal: controller.signal },
  });
  ```

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove color related methods: `getColors`, `getColorPalettesWithColors`, `getColorPalettes`, `getColorsByColorPaletteId` and react hooks: `useColors`, `useColorPalettes`

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat: add `trackEvent` command
  
  Use the `trackEvent` command to log custom events within blocks.
  The event accepts `TrackActions` and an optional payload.
  
  If you need more actions, please reach out through the Frontify Friends Slack channel.
  
  Example usage:
  
  ```typescript
  appBridge.dispatch({
      name: "trackEvent",
      payload: {
          action: "button:clicked",
          payload: { buttonId: "path/to/button", label: "Click me" },
      },
  });
  
  // or without payload
  appBridge.dispatch({
      name: "trackEvent",
      payload: { action: "button:clicked", payload: null },
  });
  ```

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat: add `openColorChooser`/`closeColorChooser` block commands to render the host color chooser into an element
  
  ```ts
  import { openColorChooser, closeColorChooser } from "@frontify/app-bridge";
  
  await appBridge.dispatch(openColorChooser({ element, color, onColorSelect: (color) => setColor(color) }));
  // ...
  await appBridge.dispatch(closeColorChooser({ element }));
  ```

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat(BlockContext): add `privacySettings`
  
  The block context now declares the guideline's `privacySettings`, and `getAppBridgeBlockStub` answers `context('privacySettings')` from its `privacySettings` option:
  
  ```ts
  const appBridge = getAppBridgeBlockStub({
      privacySettings: { assetViewerEnabled: true, assetDownloadEnabled: false },
  });
  
  appBridge.context('privacySettings').get(); // { assetViewerEnabled: true, assetDownloadEnabled: false }
  ```

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat(BlockContext): add `templates`
  
  The block context now declares the block's `templates`. `getAppBridgeBlockStub` answers `context('templates')` from its `blockTemplates` option and updates it when `addTemplateIdsToBlockTemplateKey()` or `deleteTemplateIdsFromBlockTemplateKey()` is called:
  
  ```ts
  const appBridge = getAppBridgeBlockStub({ blockTemplates: { templates: [TemplateDummy.with(1)] } });
  
  await appBridge.addTemplateIdsToBlockTemplateKey('templates', [2]);
  
  appBridge.context('templates').get(); // { templates: [TemplateDummy.with(1), TemplateDummy.with(2)] }
  ```

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor(useBlockAssets): source state from `Context.assets`
  
  The hook now seeds and updates `blockAssets` from `appBridge.context('assets')` and no longer fetches via `getBlockAssets()` on mount. It also no longer listens to or emits `AppBridge:BlockAssetsUpdated`; mutation helpers (`addAssetIdsToKey`, `deleteAssetIdsFromKey`, `updateAssetIdsFromKey`) just call the AppBridge API, and the host is responsible for refreshing `context('assets')` after each mutation.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove already deprecated method `getDocumentCategoriesByDocumentId`

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove already deprecated `getColorsByIds`

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove `useDocumentGroups`, `useGroupedDocuments` and `useUngroupedDocuments` hook and also remove the `DocumentGroupApi` type

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat(usePrivacySettings): read the privacy settings from the host context
  
  `usePrivacySettings` now reads `appBridge.context('privacySettings')` and re-renders when the host updates it, instead of listening to the `AppBridge:PrivacySettingsChanged` event on `window.emitter`. Hosts must provide `privacySettings` in the block context.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat: add `openLinkChooser`/`closeLinkChooser` block commands to open the in-sourced link chooser
  
  Adds a `linkChosen` event and a `useLinkChooser` hook.
  
  ```ts
  import { openLinkChooser, closeLinkChooser } from "@frontify/app-bridge";
  
  await appBridge.dispatch(openLinkChooser({ selectedUrl: currentUrl }));
  // ...
  await appBridge.dispatch(closeLinkChooser());
  ```

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat: add open/close search dialog commands to AppBridgeTheme

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove already deprecated method `getDocumentGroups`

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove already deprecated method `getDocumentPagesByDocumentCategoryId`

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat: add `openPlatformAppDirect` block command to open a marketplace platform app directly
  
  ```ts
  import { openPlatformAppDirect } from '@frontify/app-bridge';
  
  await appBridge.dispatch(openPlatformAppDirect({ marketplaceAppId: 'your-app-id' }));
  ```

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat(Asset): added the property alternativeText

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat: add `openBrandChecker` command
  
  A content block can dispatch `openBrandChecker` to open the Brand Check dialog on a guideline page. The payload uses `OpenBrandCheckerPayload` (`{ tab: BrandCheckerTab }`). `tab` is required.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat(useEditorState): read the editor state from the host context
  
  `useEditorState` now reads `appBridge.context('isEditing')`, like `useIsEditing` in `@frontify/app-bridge-theme`, instead of every hook call observing `document.body` and querying the DOM on each class change. Hosts must provide `isEditing` in the block context.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat(AppBridgeBlockStub): let tests send `assetsChosen`, `templateChosen` and `linkChosen` themselves
  
  `getAppBridgeBlockStub` has a new `emitChosenEventsOnSubscribe` option. It defaults to `true`, which keeps today's behaviour: subscribing to one of these events immediately calls the callback with a dummy selection. Set it to `false` to send the events when your test needs them, with the new `emitAppBridgeBlockStubEvent(appBridge, eventName, payload)`.
  
  Events only reach callbacks that are still subscribed, because each subscription now gets its own unsubscribe function. The `unsubscribe` option is still called whenever a subscription ends.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat: add back `useColorPalettes` react hook

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat(AppBridgeBlock): add `isAuthenticated` to `BlockContext` type

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat(AppBridge): expose block assets via `BlockContext`
  
  - Adds `assets` to `BlockContext`, available synchronously via `appBridge.context('assets').get()`.
  - `useBlockAssets` now seeds its initial state from the context instead of fetching via `getBlockAssets()` on mount, so assets are available on the first render.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - chore(DocumentTargets): remove already deprecated `getDocumentTargets` and `getDocumentPageTargets`

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat(BlockContext): add `settings`
  
  The block context now declares the block's `settings`. `getAppBridgeBlockStub` answers `context('settings')` from its `blockSettings` option and merges `updateBlockSettings()` calls into it:
  
  ```ts
  const appBridge = getAppBridgeBlockStub({ blockSettings: { color: 'red' } });
  
  await appBridge.updateBlockSettings({ layout: 'grid' });
  
  appBridge.context('settings').get(); // { color: 'red', layout: 'grid' }
  ```

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat(AppBridgeBlock): adds `creationFormUri` to the type `template`

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - chore(AppBridge): remove already deprecated `getUncategorizedDocumentPagesByDocumentId`

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat(useBlockSettings): read the block settings from the host context
  
  `useBlockSettings` now reads `appBridge.context('settings')` and re-renders when the host updates it, instead of reading `window.blockSettings` and listening to the `AppBridge:BlockSettingsUpdated` event on `window.emitter`. Hosts must provide `settings` in the block context and update it after `updateBlockSettings()` saves.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat: add navigateToDocumentSection command to AppBridgeTheme

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor remove already deprecated method `getUngroupedDocuments`

### Patch Changes

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove TemplatePageApi type

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat(useBlockTemplates): read the block templates from the host context
  
  `useBlockTemplates` now reads `appBridge.context('templates')` and re-renders when the host updates it, instead of loading the templates with `getBlockTemplates()` and listening to the `AppBridge:BlockTemplatesUpdated` event on `window.emitter`. Every `useBlockTemplates` on the same app bridge re-renders when the templates change. Hosts must provide `templates` in the block context and update it after `addTemplateIdsToBlockTemplateKey()` and `deleteTemplateIdsFromBlockTemplateKey()` save.
  
  `getBlockTemplates()` is deprecated. Read the block templates from the block context instead, or use the hook to re-render when they change:
  
  ```ts
  const blockTemplates = appBridge.context('templates').get();
  ```
  
  With that, nothing in app-bridge uses `window.emitter` anymore. The `AppBridge:BlockTemplatesUpdated` event, the `EmitterEvents` type and the `emitter` declaration on `Window` are removed, `getAppBridgeBlockStub` no longer sets `window.emitter`, and app-bridge no longer depends on `mitt`.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove AppBridgeCreateAsset, please use `@frontify/app-bridge-app`

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat(Asset): added the focal point properties

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove `filterDocumentSectionsWithUnreadableTitles` helper

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor(Asset): remove `creatorName` and `projectType` on the `Asset`

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - chore: update dependencies

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove `GetBulkDownloadTokenApi` and `BulkDownloadApi` types

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - chore: remove appBridgePlatformApp

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - chore: merge main to dev

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - build: stop shipping unused CommonJS files
  
  The package is ES modules only. `require()` and `import` resolve to the same files as before, and the `.cjs` files that no entry pointed to are gone.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat(AppBridgePlatformApp): only one app bridge per iframe

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - fix: stop `useAssetChooser` and `useTemplateChooser` from leaking subscriptions
  
  If the chooser was dismissed without a selection and then opened again, choosing an asset or template ran your callback twice. Each open now replaces the previous subscription, and the hooks unsubscribe when the component unmounts. `openAssetChooser`, `closeAssetChooser`, `openTemplateChooser` and `closeTemplateChooser` now also keep the same identity across renders.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor(AppBridgeBlock): deprecate `getPrivacySettings`
  
  Read the privacy settings from the block context instead, or use the `usePrivacySettings` hook to re-render when they change:
  
  ```ts
  const { assetViewerEnabled, assetDownloadEnabled } = appBridge.context('privacySettings').get();
  ```

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove `DocumentBlockTemplate` types

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - chore: rename brand sdk name

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - fix: document page duplication return type

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - chore: deprecate the bulk download token and polling methods
  
  `appBridge.getBulkDownloadByToken()`, `appBridge.getBulkDownloadBySignature()` and the `getAssetBulkDownloadToken` API method are deprecated and will be removed in version 5.0.0. Use the `useAssetBulkDownload` hook, or the `createAssetBulkDownload` API method, which resolves once the download is ready:
  
  ```ts
  const { downloadUrl } = await appBridge.api({
      name: 'createAssetBulkDownload',
      payload: { blockAssets, signal },
  });
  ```

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - perf: stop bundling `lodash-es` and React's JSX runtime into the package
  
  Blocks that don't use `convertObjectCase` no longer ship any lodash code, which saves about 12 KB minified per block. `@frontify/app-bridge/testing` now uses your own `react/jsx-runtime` instead of a bundled copy.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: cleanup unused types in DocumentCategory

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat: merge `main` into `dev`

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat: (AppBridgeTheme) update appBridgeThemeStub with context and state

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - fix(getAppBridgeBlockStub): return the current assets from `context('assets').get()`
  
  After `addAssetIdsToBlockAssetKey` or `deleteAssetIdsFromBlockAssetKey`, `get()` still returned the assets the stub was created with, while subscribers received the updated ones. A component that mounted after such a change started with stale assets.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: clean up target api related things

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - chore: Merge main into dev

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - chore: merge main to dev

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor(Emitter): remove unused type `EmitterAction`

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - chore: merge branch `main` into dev

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove `getDatasetByElement` and `getDatasetByClassName`

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat: merge `main` into `dev`

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat: add documentId to GuidelineDocumentCategory events

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - chore: update deps

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove unused `Topic` type

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat: add context.template to AppBridgeTheme

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove `DocumentPageRequest`, `DocumentPageCreate`, `DocumentPageUpdate` and `DocumentPageDelete` types

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - Merge main into dev

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat: switch to platformAppBridge to v4

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat: add user state variable

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor(AppBridgeBlock): deprecate `getEditorState`
  
  Read the editor state from the block context instead, or use the `useEditorState` hook to re-render when it changes:
  
  ```ts
  const isEditing = appBridge.context('isEditing').get();
  ```

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - chore: merge main into dev

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - fix(useDocumentNavigation): Fixed an issue that prevented debounced callbacks not to be executed
  fix(usePortalNavigation): Fixed an issue that prevented debounced callbacks not to be executed

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove `useDocumentSection` react hooks, along with types and events

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - Merge main into dev

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat: Adjust PlatformAppContext
  refactor: rename from type to surface

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - fix: support `sinon` 22 in `@frontify/app-bridge/testing`
  
  `sinon` 22 now satisfies the peer dependency. With `@types/sinon` 22, the stubs from `getAppBridgeBlockStub` and `withAppBridgeBlockStubs` could lose their types and become `any`; they stay typed now.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - Fix: readd method

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - fix: AssetChooserResult Type as alternative text is prefixed with computed

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: rename brandsdk name from secretRequest to secureRequest

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove UserApi related things

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - Merge main into dev

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor(useAssetBulkDownload): let the host wait for the download
  
  `useAssetBulkDownload` now asks the host for the download with the `createAssetBulkDownload` API method instead of polling for it itself. `status` is `Pending` while the host prepares the download, and `generateBulkDownload`, `status` and `downloadUrl` work as before. Starting a new download or unmounting still aborts the previous one.
  
  Blocks built with this version need a Frontify version that supports `createAssetBulkDownload`.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - fix(useAssetBulkDownload): stop polling after unmount or when a new download starts
  
  `useAssetBulkDownload` no longer keeps checking whether a bulk download is ready after the component unmounts. Starting a new download now stops the checks for the previous one, which kept running forever before. Each check also waits for the previous one to finish, so slow responses no longer lead to overlapping requests.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat: adds `setAssetIdsByBlockAssetKey` to AppBridgeBlock

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat(usePageTemplateSettings): returns also templateThemeSettings

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat: adjust the color type to have a revision

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - fix: useGroupedDocuments and useUngroupedDocuments flaky tests

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove `documentCategoryApi` type

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - fix(useLinkChooser): unsubscribe from the `linkChosen` event on unmount
  
  Previously, a component that unmounted while the link chooser was still open kept its `linkChosen` listener subscribed, leaking it. `openLinkChooser` and `closeLinkChooser` are also now stable across re-renders.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - perf(useFileUpload): start the upload worker on the first upload
  
  `useFileUpload` and `useAssetUpload` no longer start a Web Worker when the component mounts. The worker starts with the first upload and is reused for later ones. Blocks that render an uploader per item, such as one per thumbnail, no longer keep an idle worker thread running for every item.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - chore: merge main to dev

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: Method to reflect feature

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - chore: merge branch `main` into dev

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - -   feat(useDocumentSection): Subscribe hook to emitter event listeners. A new emitter type, `AppBridge:GuidelineDocumentSection:Action` has been added. This emitter can be used to add and remove items from the sections saved in the hook state.
  
  -   feat(useDocumentSection): `navigationItems` is now returned from this hook. This array filters out sections with an unreadable title and should be used to create section navigation links.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - chore: merge main to dev

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - chore(deps): bump

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - Merge main into dev

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - Feat: adjust secure request response

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - perf(useBlockAssets): keep `addAssetIdsToKey`, `deleteAssetIdsFromKey` and `updateAssetIdsFromKey` stable across renders
  
  The three functions returned by `useBlockAssets` used to be recreated every time the component rendered. Effects, `useMemo` and `useCallback` that listed them as dependencies therefore ran again on every render, and memoised children receiving them re-rendered. They now keep the same identity for as long as `appBridge` does, so you can pass them down or list them as dependencies without workarounds.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - perf(useBlockTemplates): keep `addTemplateIdsToKey`, `deleteTemplateIdsFromKey` and `updateTemplateIdsFromKey` stable across renders
  
  The three functions returned by `useBlockTemplates` used to be recreated every time the component rendered. Effects, `useMemo` and `useCallback` that listed them as dependencies therefore ran again on every render, and memoised children receiving them re-rendered. They now keep the same identity for as long as `appBridge` does, so you can pass them down or list them as dependencies without workarounds.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - perf(useAssetUpload): keep the upload function stable across renders and always call the latest callbacks
  
  The upload function returned by `useAssetUpload` and `useFileUpload` used to be recreated every time the component rendered, so an effect that listed it as a dependency ran again on every render and could send the same files to the uploader again. It now keeps the same identity for the lifetime of the component, even when you pass new inline callbacks on every render.
  
  Upload events also used to call the callbacks from the render in which the first upload started, so a callback that read component state saw old values. They now always call the callbacks from the latest render.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - perf(useEditorState): subscribe to the editor state once instead of on every render
  
  `useEditorState` no longer unsubscribes from and resubscribes to the host's `isEditing` context each time the component renders. It subscribes when the component mounts and unsubscribes when it unmounts.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - perf(useBlockSettings): copy the initial settings only once
  
  `useBlockSettings` no longer deep-copies the block's settings on every render, only when the component mounts. Blocks with large settings re-render faster, for example while typing in the editor.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - perf(usePrivacySettings): read the privacy settings once and subscribe to changes once
  
  `usePrivacySettings` used to ask the host for the privacy settings on every render, although only the first value was used, and it unsubscribed from and resubscribed to privacy setting changes each time they changed. It now reads them when the component mounts and keeps a single subscription until it unmounts.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - Fix: add retry to subscription

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove cover page related things

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat: adds state listener to allow push from parent

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: Removed `appBridgeTheme` from the `@frontify/app-bridge` package. It is now provided via the `@frontify/app-bridge-theme` package.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - perf: drop the upload worker from blocks that never upload
  
  Blocks that don't use `useFileUpload` or `useAssetUpload` no longer ship the inline upload worker, which saves about 3 KB minified per block. Blocks that upload are unchanged.

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove TemplateApiLegacy type and test dummy

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - chore: merge main to dev

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove `pageTemplateAsset` type

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - Merge main into dev

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - Merge `main` into `dev`

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - feat: deprecate react hooks for platform apps

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor(AppBridgeBlock): deprecate `getBlockSettings`
  
  Read the block settings from the block context instead, or use the `useBlockSettings` hook to re-render when they change:
  
  ```ts
  const blockSettings = appBridge.context('settings').get();
  ```

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove Color and ColorPallete api related types and test dummies

- [#1819](https://github.com/Frontify/brand-sdk/pull/1819) [`e3daa30`](https://github.com/Frontify/brand-sdk/commit/e3daa305e202735c7a93228bd5eb35d04df8a4d3) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove `DocumentGroup` type and `DocumentGroupDummy`

## 4.0.0-alpha.83

### Major Changes

- [#1796](https://github.com/Frontify/brand-sdk/pull/1796) [`d0cd05b`](https://github.com/Frontify/brand-sdk/commit/d0cd05b8e5c783756f473704373f1fc3ad1f195f) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - refactor: remove the unused types, hooks and test dummies
  
  Nothing in the package, in Frontify, or in the guideline blocks referenced these, and they have no replacement:
  
  - The `useAfterInsertion` hook.
  - The `DispatchPayload` and `DispatchHandler` types, a stale copy of the command registry, and the `Subscription` and `SubscriptionCallback` types, a stale copy of the event registry.
  - The `TerrificComponent`, `AssetChooserAssetChosenCallback` and `TemplateChooserTemplateChosenCallback` types.
  - The `UseFileInputInterface` and `UseFileInputReturnTypes` types. `useFileInput` itself is unchanged.
  - The `compareObjects` helper, and `isObject`, which is now internal.
  - The `AssetChooserOptionsDummy` and `AssetChooserResultDummy` dummies from `@frontify/app-bridge/testing`.

## 4.0.0-alpha.82

### Major Changes

- [#1797](https://github.com/Frontify/brand-sdk/pull/1797) [`f2397fb`](https://github.com/Frontify/brand-sdk/commit/f2397fba1f264cc206ab1b795ac2a20511672e95) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - refactor(useAssetUpload): report the upload payloads instead of `MessageEvent`s

    The hook used to imitate the upload worker it replaced: it wrapped every callback payload in a `MessageEvent`, and `onUploadDone` reported a snake_case `file_id` / `file_name` / `generic_url` object instead of the asset. The callbacks now receive the payloads of the `createAssets` API method directly.

    | Callback              | Receives                                                      |
    | --------------------- | ------------------------------------------------------------- |
    | `onUploadProgress`    | `CreateAssetsFileProgress` — `{ file, index, loaded, total }` |
    | `onUploadProgressAll` | `CreateAssetsProgress` — `{ loaded, total }`                  |
    | `onUploadDone`        | `CreateAssetsFileSuccess` — `{ file, index, asset }`          |
    | `onUploadAssetFail`   | `CreateAssetsFileFailure` — `{ file, index, message }`        |

    `onUploadDoneAll` and `onUploadFail` are unchanged. Read the payload directly where you used to reach for `event.data`:

    ```ts
    const [uploadFiles] = useAssetUpload(appBridge, {
        onUploadProgress: ({ index, loaded, total }) => setProgress(index, loaded / total),
        onUploadDone: ({ asset }) => addAsset(asset),
        onUploadAssetFail: ({ file, message }) => showError(`${file.name}: ${message}`),
    });
    ```

- [#1798](https://github.com/Frontify/brand-sdk/pull/1798) [`86ffdb4`](https://github.com/Frontify/brand-sdk/commit/86ffdb486b11bf280104623010870ccbbbe6dc74) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - chore: require Node 22 or newer

    `engines.node` was still `>=18`. Node 18 and 20 have both reached end of life, so the package now declares `>=22`, matching `@frontify/frontify-cli`.

    The README also gains a worked block example, a testing example, and a note on what moved between 3.x and 4.

## 4.0.0-alpha.81

### Major Changes

- [#1793](https://github.com/Frontify/brand-sdk/pull/1793) [`12498ba`](https://github.com/Frontify/brand-sdk/commit/12498bad6b4f30dd92e133ff21ca629b48ee2da6) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - feat(useAssetUpload): upload through the host

    `useAssetUpload` now uploads through `appBridge.api(createAssets(...))`. It no longer calls Frontify's upload endpoints itself, so later backend changes won't break built blocks. It takes the app bridge as its first argument, like the other hooks:

    ```diff
    - const [uploadFile, { results, doneAll }] = useAssetUpload({ onUploadProgress });
    + const [uploadFile, { results, doneAll }] = useAssetUpload(appBridge, { onUploadProgress });
    ```

    The callbacks, `results` and `doneAll` keep their shape. An upload still in progress is cancelled when the component unmounts.

- [#1793](https://github.com/Frontify/brand-sdk/pull/1793) [`12498ba`](https://github.com/Frontify/brand-sdk/commit/12498bad6b4f30dd92e133ff21ca629b48ee2da6) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - refactor(HttpClient): remove `HttpClient` and `HttpClientError`

    Blocks shouldn't call Frontify endpoints themselves: use `appBridge.api(...)` instead. The `HttpUtilResponse` type and the `HttpUtilResponseDummy` test helper are removed as well.

- [#1793](https://github.com/Frontify/brand-sdk/pull/1793) [`12498ba`](https://github.com/Frontify/brand-sdk/commit/12498bad6b4f30dd92e133ff21ca629b48ee2da6) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - refactor(useFileUpload): remove the hook

    Use `useAssetUpload` instead. The `@frontify/app-bridge/upload-worker` export is removed as well.

- [#1793](https://github.com/Frontify/brand-sdk/pull/1793) [`12498ba`](https://github.com/Frontify/brand-sdk/commit/12498bad6b4f30dd92e133ff21ca629b48ee2da6) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - refactor: remove the `window.application` type

    app-bridge no longer reads `window.application`, so it no longer declares it on `Window`.

### Patch Changes

- [#1795](https://github.com/Frontify/brand-sdk/pull/1795) [`1b2ac54`](https://github.com/Frontify/brand-sdk/commit/1b2ac54706e18f77b55d8aa27b18baf6611bd174) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - chore: deprecate the bulk download token and polling methods

    `appBridge.getBulkDownloadByToken()`, `appBridge.getBulkDownloadBySignature()` and the `getAssetBulkDownloadToken` API method are deprecated and will be removed in version 5.0.0. Use the `useAssetBulkDownload` hook, or the `createAssetBulkDownload` API method, which resolves once the download is ready:

    ```ts
    const { downloadUrl } = await appBridge.api({
        name: "createAssetBulkDownload",
        payload: { blockAssets, signal },
    });
    ```

- [#1795](https://github.com/Frontify/brand-sdk/pull/1795) [`1b2ac54`](https://github.com/Frontify/brand-sdk/commit/1b2ac54706e18f77b55d8aa27b18baf6611bd174) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - refactor(useAssetBulkDownload): let the host wait for the download

    `useAssetBulkDownload` now asks the host for the download with the `createAssetBulkDownload` API method instead of polling for it itself. `status` is `Pending` while the host prepares the download, and `generateBulkDownload`, `status` and `downloadUrl` work as before. Starting a new download or unmounting still aborts the previous one.

    Blocks built with this version need a Frontify version that supports `createAssetBulkDownload`.

## 4.0.0-alpha.80

### Minor Changes

- [#1790](https://github.com/Frontify/brand-sdk/pull/1790) [`ac8e00b`](https://github.com/Frontify/brand-sdk/commit/ac8e00ba1218d5072c3f3ccc782aebbed1b0e87e) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - feat: add the `createAssetBulkDownload` API method

    It prepares an archive with the given assets and resolves with its download URL once the archive is ready. It rejects when preparing the archive fails or when the signal is aborted. `getAppBridgeBlockStub` resolves it with a dummy URL.

    ```ts
    const controller = new AbortController();

    const { downloadUrl } = await appBridge.api({
        name: "createAssetBulkDownload",
        payload: { blockAssets, signal: controller.signal },
    });
    ```

## 4.0.0-alpha.79

### Patch Changes

- [#864](https://github.com/Frontify/brand-sdk/pull/864) [`1df4572`](https://github.com/Frontify/brand-sdk/commit/1df457241a20152ac4c21f1c822f92476a0939c3) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - feat(useBlockTemplates): read the block templates from the host context

    `useBlockTemplates` now reads `appBridge.context('templates')` and re-renders when the host updates it, instead of loading the templates with `getBlockTemplates()` and listening to the `AppBridge:BlockTemplatesUpdated` event on `window.emitter`. Every `useBlockTemplates` on the same app bridge re-renders when the templates change. Hosts must provide `templates` in the block context and update it after `addTemplateIdsToBlockTemplateKey()` and `deleteTemplateIdsFromBlockTemplateKey()` save.

    `getBlockTemplates()` is deprecated. Read the block templates from the block context instead, or use the hook to re-render when they change:

    ```ts
    const blockTemplates = appBridge.context("templates").get();
    ```

    With that, nothing in app-bridge uses `window.emitter` anymore. The `AppBridge:BlockTemplatesUpdated` event, the `EmitterEvents` type and the `emitter` declaration on `Window` are removed, `getAppBridgeBlockStub` no longer sets `window.emitter`, and app-bridge no longer depends on `mitt`.

## 4.0.0-alpha.78

### Major Changes

- [#1787](https://github.com/Frontify/brand-sdk/pull/1787) [`ae15721`](https://github.com/Frontify/brand-sdk/commit/ae157213dc8b80ad3a90f35b058cd8f4cb70473b) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - refactor: remove the color palette API

    `useColorPalettes`, `AppBridgeBlock.getColorPalettesWithColors`, the `Color`, `ColorAsset`, `ColorRevision` and `ColorPalette` types, and the `ColorDummy` and `ColorPaletteDummy` test dummies from `@frontify/app-bridge/testing` are gone. Let users pick colors through the host color chooser instead:

    ```ts
    import { openColorChooser, closeColorChooser } from "@frontify/app-bridge";

    await appBridge.dispatch(
        openColorChooser({ element, color, onColorSelect: (color) => setColor(color) }),
    );
    // ...
    await appBridge.dispatch(closeColorChooser({ element }));
    ```

    In a block's settings flyout, the `ColorChooser` component from `@frontify/guideline-blocks-settings` does this for you.

- [#1782](https://github.com/Frontify/brand-sdk/pull/1782) [`2d3f346`](https://github.com/Frontify/brand-sdk/commit/2d3f346060730a77751e88967f9620ac7c710554) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - refactor(AppBridgeBlock): remove `getProjectId` and `getTranslationLanguage`

    Read the project id and the translation language from the block context instead:

    ```ts
    const projectId = appBridge.context("projectId").get();
    const translationLanguage = appBridge.context("translationLanguage").get(); // '' when the page isn't a translation
    ```

    `getAppBridgeBlockStub` no longer takes a `language` option. Pass `translationLanguage` instead.

### Minor Changes

- [#1788](https://github.com/Frontify/brand-sdk/pull/1788) [`e05d464`](https://github.com/Frontify/brand-sdk/commit/e05d464014e048014be9ae46d55873b44eaaeae0) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - feat(AppBridgeBlock): add the `createAssets` API method

    Blocks can upload files through the host and get the created assets back. Nothing calls it yet: `useAssetUpload` will switch to it in a later release.

    ```ts
    import { createAssets } from "@frontify/app-bridge";

    const { assets, failures } = await appBridge.api(
        createAssets({
            files: [file],
            onProgress: ({ loaded, total }) => setProgress(loaded / total),
            onFileFail: ({ file, message }) => showError(file.name, message),
        }),
    );
    ```

    `getAppBridgeBlockStub` answers `createAssets` with one `AssetDummy` per file and calls `onProgress`, `onFileProgress` and `onFileDone` for each file.

## 4.0.0-alpha.77

### Major Changes

- [#1777](https://github.com/Frontify/brand-sdk/pull/1777) [`b768361`](https://github.com/Frontify/brand-sdk/commit/b7683611ffa4913264c6dda201e82d07cac0999c) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - refactor(useReadyForPrint): remove the `useReadyForPrint` hook

    It had no effect: printing a guideline didn't wait for the readiness it reported. There is no replacement, remove the hook from your block.

### Minor Changes

- [#1780](https://github.com/Frontify/brand-sdk/pull/1780) [`55d3c46`](https://github.com/Frontify/brand-sdk/commit/55d3c46b5e7d77282d231028b494dffd36e0c295) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - feat(BlockContext): add `projectId` and `translationLanguage`

    The block context now declares the guideline's `projectId` and the `translationLanguage` the page is translated into (an empty string when it isn't a translation). `getAppBridgeBlockStub` answers both from its `projectId` and `translationLanguage` options:

    ```ts
    const appBridge = getAppBridgeBlockStub({ projectId: 42, translationLanguage: "de" });

    appBridge.context("projectId").get(); // 42
    appBridge.context("translationLanguage").get(); // 'de'
    ```

- [#1779](https://github.com/Frontify/brand-sdk/pull/1779) [`1ad5232`](https://github.com/Frontify/brand-sdk/commit/1ad523287b8ece92d59db7c44cb56a1419cf6f34) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - feat(BlockContext): add `templates`

    The block context now declares the block's `templates`. `getAppBridgeBlockStub` answers `context('templates')` from its `blockTemplates` option and updates it when `addTemplateIdsToBlockTemplateKey()` or `deleteTemplateIdsFromBlockTemplateKey()` is called:

    ```ts
    const appBridge = getAppBridgeBlockStub({
        blockTemplates: { templates: [TemplateDummy.with(1)] },
    });

    await appBridge.addTemplateIdsToBlockTemplateKey("templates", [2]);

    appBridge.context("templates").get(); // { templates: [TemplateDummy.with(1), TemplateDummy.with(2)] }
    ```

## 4.0.0-alpha.76

### Major Changes

- [#1764](https://github.com/Frontify/brand-sdk/pull/1764) [`d679a8c`](https://github.com/Frontify/brand-sdk/commit/d679a8cebdcf3df218517f448014bb91d48f16a4) Thanks [@ragi96](https://github.com/ragi96)! - refactor(EmitterEvents): remove the `AppBridge:BlockAssetsUpdated` and `AppBridge:ViewerOpened` events

    Read the block assets from `appBridge.context('assets')` instead, or use the `useBlockAssets` hook to re-render when they change.

- [#1761](https://github.com/Frontify/brand-sdk/pull/1761) [`d6ac9fa`](https://github.com/Frontify/brand-sdk/commit/d6ac9fa1b26a558640f801778396fef77fd8e4fb) Thanks [@ragi96](https://github.com/ragi96)! - refactor(EmitterEvents): remove the `AppBridge:BlockSettingsUpdated` event

    The event, its `BlockSettingsUpdateEvent` type and the `blockSettings` declaration on `Window` are removed. Read the block settings from `appBridge.context('settings')` instead, or use the `useBlockSettings` hook to re-render when they change.

    `getAppBridgeBlockStub` no longer writes `window.blockSettings`, and its `getBlockSettings()` now resolves the stubbed block's settings.

### Minor Changes

- [#1769](https://github.com/Frontify/brand-sdk/pull/1769) [`618618c`](https://github.com/Frontify/brand-sdk/commit/618618c413df9e5b41bbb7dd1884e08d6b5e21da) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - feat: add `openColorChooser`/`closeColorChooser` block commands to render the host color chooser into an element

    ```ts
    import { openColorChooser, closeColorChooser } from "@frontify/app-bridge";

    await appBridge.dispatch(
        openColorChooser({ element, color, onColorSelect: (color) => setColor(color) }),
    );
    // ...
    await appBridge.dispatch(closeColorChooser({ element }));
    ```

- [#1761](https://github.com/Frontify/brand-sdk/pull/1761) [`d6ac9fa`](https://github.com/Frontify/brand-sdk/commit/d6ac9fa1b26a558640f801778396fef77fd8e4fb) Thanks [@ragi96](https://github.com/ragi96)! - feat(useBlockSettings): read the block settings from the host context

    `useBlockSettings` now reads `appBridge.context('settings')` and re-renders when the host updates it, instead of reading `window.blockSettings` and listening to the `AppBridge:BlockSettingsUpdated` event on `window.emitter`. Hosts must provide `settings` in the block context and update it after `updateBlockSettings()` saves.

## 3.12.12

### Patch Changes

- [#1810](https://github.com/Frontify/brand-sdk/pull/1810) [`5e9b06d`](https://github.com/Frontify/brand-sdk/commit/5e9b06d8a863544bd391412f412d0d6be64bf084) Thanks [@ragi96](https://github.com/ragi96)! - chore: retire the project-color methods of `AppBridgeBlock`

    Frontify retired project colors in favor of Brand Essentials colors, so `createColorPalette`, `updateColorPalette`, `deleteColorPalette`, `createColor`, `updateColor`, `deleteColor`, `getColorsByColorPaletteId` and `downloadColorKit` have no effect anymore. The create and update methods reject, the delete methods resolve, `getColorsByColorPaletteId` resolves to an empty list and `downloadColorKit` returns an empty string. They will be removed in version 4.0.0 without a replacement.

    Read colors with `getColorPalettesWithColors` or the `useColorPalettes` hook. The `useColors` hook is deprecated: it now reads its colors through `getColorPalettesWithColors`, and its `createColor`, `updateColor` and `deleteColor` have no effect anymore.

    `colorHex` and `projectColorId` of `GuidelineSearchResult` are deprecated: Frontify retired color search results, so they are never set anymore.

## 3.12.11

### Patch Changes

- [#1776](https://github.com/Frontify/brand-sdk/pull/1776) [`ee3f2d7`](https://github.com/Frontify/brand-sdk/commit/ee3f2d7dbec122c3120ddddcdb069f7a272eabb8) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - chore: deprecate the `useReadyForPrint` hook

    It has no effect: printing a guideline doesn't wait for the readiness it reports. It will be removed in version 4.0.0 without a replacement, so you can drop it from your block.

## 3.12.10

### Patch Changes

- [#1761](https://github.com/Frontify/brand-sdk/pull/1761) [`d6ac9fa`](https://github.com/Frontify/brand-sdk/commit/d6ac9fa1b26a558640f801778396fef77fd8e4fb) Thanks [@ragi96](https://github.com/ragi96)! - refactor(AppBridgeBlock): deprecate `getBlockSettings`

    Read the block settings from the block context instead, or use the `useBlockSettings` hook to re-render when they change:

    ```ts
    const blockSettings = appBridge.context("settings").get();
    ```

## 4.0.0-alpha.75

### Major Changes

- [#1759](https://github.com/Frontify/brand-sdk/pull/1759) [`2f4d280`](https://github.com/Frontify/brand-sdk/commit/2f4d280e08cc5e24860f2ade56fbc5e86ce20211) Thanks [@ragi96](https://github.com/ragi96)! - refactor(EmitterEvents): remove the `AppBridge:PrivacySettingsChanged` event

    Read the privacy settings from `appBridge.context('privacySettings')` instead, or use the `usePrivacySettings` hook to re-render when they change.

### Minor Changes

- [#1759](https://github.com/Frontify/brand-sdk/pull/1759) [`2f4d280`](https://github.com/Frontify/brand-sdk/commit/2f4d280e08cc5e24860f2ade56fbc5e86ce20211) Thanks [@ragi96](https://github.com/ragi96)! - feat(usePrivacySettings): read the privacy settings from the host context

    `usePrivacySettings` now reads `appBridge.context('privacySettings')` and re-renders when the host updates it, instead of listening to the `AppBridge:PrivacySettingsChanged` event on `window.emitter`. Hosts must provide `privacySettings` in the block context.

- [#1760](https://github.com/Frontify/brand-sdk/pull/1760) [`57f7aba`](https://github.com/Frontify/brand-sdk/commit/57f7aba7e31ec317abe0b02d13a9bc2db0bd99f8) Thanks [@ragi96](https://github.com/ragi96)! - feat(BlockContext): add `settings`

    The block context now declares the block's `settings`. `getAppBridgeBlockStub` answers `context('settings')` from its `blockSettings` option and merges `updateBlockSettings()` calls into it:

    ```ts
    const appBridge = getAppBridgeBlockStub({ blockSettings: { color: "red" } });

    await appBridge.updateBlockSettings({ layout: "grid" });

    appBridge.context("settings").get(); // { color: 'red', layout: 'grid' }
    ```

### Patch Changes

- [#1759](https://github.com/Frontify/brand-sdk/pull/1759) [`2f4d280`](https://github.com/Frontify/brand-sdk/commit/2f4d280e08cc5e24860f2ade56fbc5e86ce20211) Thanks [@ragi96](https://github.com/ragi96)! - refactor(AppBridgeBlock): deprecate `getPrivacySettings`

    Read the privacy settings from the block context instead, or use the `usePrivacySettings` hook to re-render when they change:

    ```ts
    const { assetViewerEnabled, assetDownloadEnabled } = appBridge.context("privacySettings").get();
    ```

## 4.0.0-alpha.74

### Minor Changes

- [#1758](https://github.com/Frontify/brand-sdk/pull/1758) [`6c05f2e`](https://github.com/Frontify/brand-sdk/commit/6c05f2e391e8642ac5214647233990366d91565a) Thanks [@ragi96](https://github.com/ragi96)! - feat(BlockContext): add `privacySettings`

    The block context now declares the guideline's `privacySettings`, and `getAppBridgeBlockStub` answers `context('privacySettings')` from its `privacySettings` option:

    ```ts
    const appBridge = getAppBridgeBlockStub({
        privacySettings: { assetViewerEnabled: true, assetDownloadEnabled: false },
    });

    appBridge.context("privacySettings").get(); // { assetViewerEnabled: true, assetDownloadEnabled: false }
    ```

- [#1757](https://github.com/Frontify/brand-sdk/pull/1757) [`c438f2c`](https://github.com/Frontify/brand-sdk/commit/c438f2c5960f46e1b41f01a3c79f59d508697ba9) Thanks [@ragi96](https://github.com/ragi96)! - feat(AppBridgeBlockStub): let tests send `assetsChosen`, `templateChosen` and `linkChosen` themselves

    `getAppBridgeBlockStub` has a new `emitChosenEventsOnSubscribe` option. It defaults to `true`, which keeps today's behaviour: subscribing to one of these events immediately calls the callback with a dummy selection. Set it to `false` to send the events when your test needs them, with the new `emitAppBridgeBlockStubEvent(appBridge, eventName, payload)`.

    Events only reach callbacks that are still subscribed, because each subscription now gets its own unsubscribe function. The `unsubscribe` option is still called whenever a subscription ends.

### Patch Changes

- [#1752](https://github.com/Frontify/brand-sdk/pull/1752) [`4b78dcb`](https://github.com/Frontify/brand-sdk/commit/4b78dcbc822a8c1c705d0f9a06dccafa6b4f5472) Thanks [@ragi96](https://github.com/ragi96)! - perf(useBlockAssets): keep `addAssetIdsToKey`, `deleteAssetIdsFromKey` and `updateAssetIdsFromKey` stable across renders

    The three functions returned by `useBlockAssets` used to be recreated every time the component rendered. Effects, `useMemo` and `useCallback` that listed them as dependencies therefore ran again on every render, and memoised children receiving them re-rendered. They now keep the same identity for as long as `appBridge` does, so you can pass them down or list them as dependencies without workarounds.

- [#1754](https://github.com/Frontify/brand-sdk/pull/1754) [`68b0d49`](https://github.com/Frontify/brand-sdk/commit/68b0d4905ca15597427b5d4753f5a63f495c10a9) Thanks [@ragi96](https://github.com/ragi96)! - perf(useBlockTemplates): keep `addTemplateIdsToKey`, `deleteTemplateIdsFromKey` and `updateTemplateIdsFromKey` stable across renders

    The three functions returned by `useBlockTemplates` used to be recreated every time the component rendered. Effects, `useMemo` and `useCallback` that listed them as dependencies therefore ran again on every render, and memoised children receiving them re-rendered. They now keep the same identity for as long as `appBridge` does, so you can pass them down or list them as dependencies without workarounds.

- [#1755](https://github.com/Frontify/brand-sdk/pull/1755) [`d471720`](https://github.com/Frontify/brand-sdk/commit/d471720776d7e75fdc23e8583486e8f355ce6a2c) Thanks [@ragi96](https://github.com/ragi96)! - perf(useAssetUpload): keep the upload function stable across renders and always call the latest callbacks

    The upload function returned by `useAssetUpload` and `useFileUpload` used to be recreated every time the component rendered, so an effect that listed it as a dependency ran again on every render and could send the same files to the uploader again. It now keeps the same identity for the lifetime of the component, even when you pass new inline callbacks on every render.

    Upload events also used to call the callbacks from the render in which the first upload started, so a callback that read component state saw old values. They now always call the callbacks from the latest render.

- [#1756](https://github.com/Frontify/brand-sdk/pull/1756) [`c250673`](https://github.com/Frontify/brand-sdk/commit/c250673a0095bbea59b7cac47076db43ddce630f) Thanks [@ragi96](https://github.com/ragi96)! - perf(usePrivacySettings): read the privacy settings once and subscribe to changes once

    `usePrivacySettings` used to ask the host for the privacy settings on every render, although only the first value was used, and it unsubscribed from and resubscribed to privacy setting changes each time they changed. It now reads them when the component mounts and keeps a single subscription until it unmounts.

## 4.0.0-alpha.73

### Major Changes

- [#1734](https://github.com/Frontify/brand-sdk/pull/1734) [`326b8f3`](https://github.com/Frontify/brand-sdk/commit/326b8f39433077180bef802e342e35275e9dea0f) Thanks [@ragi96](https://github.com/ragi96)! - refactor(EmitterEvents): remove the `AppBridge:OpenNavigationManager` event

    Nothing emits or listens to this event. Code that still references it can drop the reference, since the event never fires.

- [#1737](https://github.com/Frontify/brand-sdk/pull/1737) [`d669d43`](https://github.com/Frontify/brand-sdk/commit/d669d43463dd0df4071102f6b6f1354c719d6c3d) Thanks [@ragi96](https://github.com/ragi96)! - fix: publish complete type declarations

    The published types used a `Nullable` type that the package didn't ship. Fields such as `Asset.alternativeText` and `Color.revision.hex` were typed `any` in your project, or failed to compile without `skipLibCheck`. They now have their real types, such as `string | null`, so code that relied on `any` may need a `null` check.

    Projects with `"moduleResolution": "node16"` or `"nodenext"` can now resolve the types. Before, every named import from `@frontify/app-bridge` failed to compile there.

### Patch Changes

- [#1732](https://github.com/Frontify/brand-sdk/pull/1732) [`6c105ac`](https://github.com/Frontify/brand-sdk/commit/6c105ac6d871a3182f1e041727a471f28ebf3431) Thanks [@ragi96](https://github.com/ragi96)! - build: stop shipping unused CommonJS files

    The package is ES modules only. `require()` and `import` resolve to the same files as before, and the `.cjs` files that no entry pointed to are gone.

- [#1736](https://github.com/Frontify/brand-sdk/pull/1736) [`7d4c648`](https://github.com/Frontify/brand-sdk/commit/7d4c6485fd2fe75bff0507bb4d74d075980cce36) Thanks [@ragi96](https://github.com/ragi96)! - fix(getAppBridgeBlockStub): return the current assets from `context('assets').get()`

    After `addAssetIdsToBlockAssetKey` or `deleteAssetIdsFromBlockAssetKey`, `get()` still returned the assets the stub was created with, while subscribers received the updated ones. A component that mounted after such a change started with stale assets.

- [#1736](https://github.com/Frontify/brand-sdk/pull/1736) [`7d4c648`](https://github.com/Frontify/brand-sdk/commit/7d4c6485fd2fe75bff0507bb4d74d075980cce36) Thanks [@ragi96](https://github.com/ragi96)! - refactor(AppBridgeBlock): deprecate `getEditorState`

    Read the editor state from the block context instead, or use the `useEditorState` hook to re-render when it changes:

    ```ts
    const isEditing = appBridge.context("isEditing").get();
    ```

## 4.0.0-alpha.72

### Major Changes

- [#1730](https://github.com/Frontify/brand-sdk/pull/1730) [`190f2dd`](https://github.com/Frontify/brand-sdk/commit/190f2dd93a478b327708814bdf15ae57ebcdbe05) Thanks [@ragi96](https://github.com/ragi96)! - chore(deps): make `sinon` an optional peer dependency

    npm and pnpm no longer install `sinon` alongside `@frontify/app-bridge`, and Yarn no longer warns when it's missing. Only `@frontify/app-bridge/testing` needs it.

    If you import from `@frontify/app-bridge/testing`, add `sinon` to your own dev dependencies:

    ```sh
    npm install --save-dev sinon
    ```

### Patch Changes

- [#1727](https://github.com/Frontify/brand-sdk/pull/1727) [`094c73b`](https://github.com/Frontify/brand-sdk/commit/094c73bbd4c5edfec80fac6757325e9fd0489edc) Thanks [@ragi96](https://github.com/ragi96)! - fix: stop `useAssetChooser` and `useTemplateChooser` from leaking subscriptions

    If the chooser was dismissed without a selection and then opened again, choosing an asset or template ran your callback twice. Each open now replaces the previous subscription, and the hooks unsubscribe when the component unmounts. `openAssetChooser`, `closeAssetChooser`, `openTemplateChooser` and `closeTemplateChooser` now also keep the same identity across renders.

- [#1730](https://github.com/Frontify/brand-sdk/pull/1730) [`190f2dd`](https://github.com/Frontify/brand-sdk/commit/190f2dd93a478b327708814bdf15ae57ebcdbe05) Thanks [@ragi96](https://github.com/ragi96)! - fix: support `sinon` 22 in `@frontify/app-bridge/testing`

    `sinon` 22 now satisfies the peer dependency. With `@types/sinon` 22, the stubs from `getAppBridgeBlockStub` and `withAppBridgeBlockStubs` could lose their types and become `any`; they stay typed now.

- [#1729](https://github.com/Frontify/brand-sdk/pull/1729) [`4be9142`](https://github.com/Frontify/brand-sdk/commit/4be9142da125c30c4aeeb5f4611d945459315882) Thanks [@ragi96](https://github.com/ragi96)! - fix(useAssetBulkDownload): stop polling after unmount or when a new download starts

    `useAssetBulkDownload` no longer keeps checking whether a bulk download is ready after the component unmounts. Starting a new download now stops the checks for the previous one, which kept running forever before. Each check also waits for the previous one to finish, so slow responses no longer lead to overlapping requests.

- [#1728](https://github.com/Frontify/brand-sdk/pull/1728) [`17d8106`](https://github.com/Frontify/brand-sdk/commit/17d8106602a4d870778daeef093a2a2ba895b4f7) Thanks [@ragi96](https://github.com/ragi96)! - perf(useEditorState): subscribe to the editor state once instead of on every render

    `useEditorState` no longer unsubscribes from and resubscribes to the host's `isEditing` context each time the component renders. It subscribes when the component mounts and unsubscribes when it unmounts.

- [#1724](https://github.com/Frontify/brand-sdk/pull/1724) [`4a15c23`](https://github.com/Frontify/brand-sdk/commit/4a15c234d111081d66bce429143087df73d5cb1d) Thanks [@ragi96](https://github.com/ragi96)! - perf(useBlockSettings): copy the initial settings only once

    `useBlockSettings` no longer deep-copies the block's settings on every render, only when the component mounts. Blocks with large settings re-render faster, for example while typing in the editor.

- [#1725](https://github.com/Frontify/brand-sdk/pull/1725) [`0af6f3a`](https://github.com/Frontify/brand-sdk/commit/0af6f3ab35832e2b02f3fa7589bf02b1ece75bb0) Thanks [@ragi96](https://github.com/ragi96)! - perf: drop the upload worker from blocks that never upload

    Blocks that don't use `useFileUpload` or `useAssetUpload` no longer ship the inline upload worker, which saves about 3 KB minified per block. Blocks that upload are unchanged.

## 4.0.0-alpha.71

### Major Changes

- [#1718](https://github.com/Frontify/brand-sdk/pull/1718) [`05c5488`](https://github.com/Frontify/brand-sdk/commit/05c5488dc65404fbe11a32a58d1eb331f0c048c5) Thanks [@ragi96](https://github.com/ragi96)! - refactor: export the testing utilities only from `@frontify/app-bridge/testing`

    `getAppBridgeBlockStub`, `withAppBridgeBlockStubs` and the `*Dummy` fixtures are no longer exported from `@frontify/app-bridge`. Importing anything from the main entry no longer pulls `sinon` into your production bundle.

    ```ts
    // Before
    import { AssetDummy, getAppBridgeBlockStub } from "@frontify/app-bridge";

    // After
    import { AssetDummy, getAppBridgeBlockStub } from "@frontify/app-bridge/testing";
    ```

- [#1721](https://github.com/Frontify/brand-sdk/pull/1721) [`feb9e29`](https://github.com/Frontify/brand-sdk/commit/feb9e29bb028f74f2a76da02394948c0f70c4294) Thanks [@ragi96](https://github.com/ragi96)! - perf: stop enabling Immer's `MapSet` plugin on import

    `@frontify/app-bridge` no longer depends on `immer` and no longer calls `enableMapSet()` when it's imported. Blocks that don't use Immer themselves no longer ship it, which saves about 11 KB minified.

    If your code uses Immer with `Map` or `Set`, enable the plugin yourself:

    ```ts
    import { enableMapSet } from "immer";

    enableMapSet();
    ```

### Patch Changes

- [#1722](https://github.com/Frontify/brand-sdk/pull/1722) [`e0c0366`](https://github.com/Frontify/brand-sdk/commit/e0c03660d80f08601dfb8d46239a96c36c91062f) Thanks [@ragi96](https://github.com/ragi96)! - perf: stop bundling `lodash-es` and React's JSX runtime into the package

    Blocks that don't use `convertObjectCase` no longer ship any lodash code, which saves about 12 KB minified per block. `@frontify/app-bridge/testing` now uses your own `react/jsx-runtime` instead of a bundled copy.

- [#1723](https://github.com/Frontify/brand-sdk/pull/1723) [`e063175`](https://github.com/Frontify/brand-sdk/commit/e0631753d71e317ef92118e57421a3add1945705) Thanks [@ragi96](https://github.com/ragi96)! - perf(useFileUpload): start the upload worker on the first upload

    `useFileUpload` and `useAssetUpload` no longer start a Web Worker when the component mounts. The worker starts with the first upload and is reused for later ones. Blocks that render an uploader per item, such as one per thumbnail, no longer keep an idle worker thread running for every item.

## 4.0.0-alpha.70

### Minor Changes

- [#1707](https://github.com/Frontify/brand-sdk/pull/1707) [`8f2d01a`](https://github.com/Frontify/brand-sdk/commit/8f2d01a4dffd8ff7292aade5e53e53cb0fe19f78) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - feat(useEditorState): read the editor state from the host context

    `useEditorState` now reads `appBridge.context('isEditing')`, like `useIsEditing` in `@frontify/app-bridge-theme`, instead of every hook call observing `document.body` and querying the DOM on each class change. Hosts must provide `isEditing` in the block context.

## 4.0.0-alpha.69

### Major Changes

- refactor: remove the `downloadColorKit` method

    `AppBridgeBlock.downloadColorKit` and the `downloadColorKit` value returned from the `useColorPalettes` hook have been removed.

- feat: modify `DocumentSection` and `DocumentSectionApi` type to allow `title` to be `null`.

- refactor: remove deprecated document methods and types from `AppBridgeBlock`

    Removed the `getAllDocuments`, `getDocumentPagesByDocumentId`, and `getDocumentSectionsByDocumentPageId` methods, along with the now-unused `Document`, `DocumentPage`, `DocumentSection`, and `Targets` types and their test dummies (`TargetsDummy`, `TargetsApiDummy`, `DocumentSectionDummy`, `DocumentSectionApiDummy`). There is no replacement — Link Chooser is being in-sourced and will be opened via a command instead.

- refactor: remove `DocumentApiDummy` and `DocumentDummy` testing utils, cleanup types in `Document.ts`, remove `getDocumentsByDocumentGroupId` from AppBridgeBlock

- refactor: remove `useDocumentTargets` and `useDocumentCategories`

- feat: first alpha release, removes all deprecated functions on the AppBridgeBlock

- refactor: remove `createColorPalette`, `updateColorPalette`, `deleteColorPalette` and adjust `useColorPalette` react hook

- refactor: remove deprecated `updateColor`, `createColor`, and `deleteColor` methods from the AppBridge, the `useColors` hook, and related tests

### Minor Changes

- refactor: remove react hooks and related events

    - `useCategorizedDocumentPages`
    - `useDocumentPageTargets`
    - `useUncategorizedDocumentPages`

- refactor: remove color related methods: `getColors`, `getColorPalettesWithColors`, `getColorPalettes`, `getColorsByColorPaletteId` and react hooks: `useColors`, `useColorPalettes`

- feat: add `trackEvent` command

    Use the `trackEvent` command to log custom events within blocks.
    The event accepts `TrackActions` and an optional payload.

    If you need more actions, please reach out through the Frontify Friends Slack channel.

    Example usage:

    ```typescript
    appBridge.dispatch({
        name: "trackEvent",
        payload: {
            action: "button:clicked",
            payload: { buttonId: "path/to/button", label: "Click me" },
        },
    });

    // or without payload
    appBridge.dispatch({
        name: "trackEvent",
        payload: { action: "button:clicked", payload: null },
    });
    ```

- refactor(useBlockAssets): source state from `Context.assets`

    The hook now seeds and updates `blockAssets` from `appBridge.context('assets')` and no longer fetches via `getBlockAssets()` on mount. It also no longer listens to or emits `AppBridge:BlockAssetsUpdated`; mutation helpers (`addAssetIdsToKey`, `deleteAssetIdsFromKey`, `updateAssetIdsFromKey`) just call the AppBridge API, and the host is responsible for refreshing `context('assets')` after each mutation.

- refactor: remove already deprecated method `getDocumentCategoriesByDocumentId`

- refactor: remove already deprecated `getColorsByIds`

- refactor: remove `useDocumentGroups`, `useGroupedDocuments` and `useUngroupedDocuments` hook and also remove the `DocumentGroupApi` type

- feat: add `openLinkChooser`/`closeLinkChooser` block commands to open the in-sourced link chooser

    Adds a `linkChosen` event and a `useLinkChooser` hook.

    ```ts
    import { openLinkChooser, closeLinkChooser } from "@frontify/app-bridge";

    await appBridge.dispatch(openLinkChooser({ selectedUrl: currentUrl }));
    // ...
    await appBridge.dispatch(closeLinkChooser());
    ```

- feat: add open/close search dialog commands to AppBridgeTheme

- refactor: remove already deprecated method `getDocumentGroups`

- refactor: remove already deprecated method `getDocumentPagesByDocumentCategoryId`

- feat: add `openPlatformAppDirect` block command to open a marketplace platform app directly

    ```ts
    import { openPlatformAppDirect } from "@frontify/app-bridge";

    await appBridge.dispatch(openPlatformAppDirect({ marketplaceAppId: "your-app-id" }));
    ```

- feat(Asset): added the property alternativeText

- [#1664](https://github.com/Frontify/brand-sdk/pull/1664) [`2a7a2d4`](https://github.com/Frontify/brand-sdk/commit/2a7a2d410e2bcebb3cf67f329a2827d14a65509c) Thanks [@mpetrone](https://github.com/mpetrone)! - feat: add `openBrandChecker` command

    A content block can dispatch `openBrandChecker` to open the Brand Check dialog on a guideline page. The payload uses `OpenBrandCheckerPayload` (`{ tab: BrandCheckerTab }`). `tab` is required.

- feat: add back `useColorPalettes` react hook

- feat(AppBridgeBlock): add `isAuthenticated` to `BlockContext` type

- feat(AppBridge): expose block assets via `BlockContext`

    - Adds `assets` to `BlockContext`, available synchronously via `appBridge.context('assets').get()`.
    - `useBlockAssets` now seeds its initial state from the context instead of fetching via `getBlockAssets()` on mount, so assets are available on the first render.

- chore(DocumentTargets): remove already deprecated `getDocumentTargets` and `getDocumentPageTargets`

- feat(AppBridgeBlock): adds `creationFormUri` to the type `template`

- chore(AppBridge): remove already deprecated `getUncategorizedDocumentPagesByDocumentId`

- feat: add navigateToDocumentSection command to AppBridgeTheme

- refactor remove already deprecated method `getUngroupedDocuments`

### Patch Changes

- refactor: remove TemplatePageApi type

- refactor: remove AppBridgeCreateAsset, please use `@frontify/app-bridge-app`

- feat(Asset): added the focal point properties

- refactor: remove `filterDocumentSectionsWithUnreadableTitles` helper

- refactor(Asset): remove `creatorName` and `projectType` on the `Asset`

- chore: update dependencies

- refactor: remove `GetBulkDownloadTokenApi` and `BulkDownloadApi` types

- chore: remove appBridgePlatformApp

- chore: merge main to dev

- feat(AppBridgePlatformApp): only one app bridge per iframe

- refactor: remove `DocumentBlockTemplate` types

- chore: rename brand sdk name

- fix: document page duplication return type

- refactor: cleanup unused types in DocumentCategory

- feat: merge `main` into `dev`

- feat: (AppBridgeTheme) update appBridgeThemeStub with context and state

- refactor: clean up target api related things

- chore: Merge main into dev

- chore: merge main to dev

- refactor(Emitter): remove unused type `EmitterAction`

- chore: merge branch `main` into dev

- refactor: remove `getDatasetByElement` and `getDatasetByClassName`

- feat: merge `main` into `dev`

- feat: add documentId to GuidelineDocumentCategory events

- chore: update deps

- refactor: remove unused `Topic` type

- feat: add context.template to AppBridgeTheme

- refactor: remove `DocumentPageRequest`, `DocumentPageCreate`, `DocumentPageUpdate` and `DocumentPageDelete` types

- Merge main into dev

- feat: switch to platformAppBridge to v4

- feat: add user state variable

- chore: merge main into dev

- fix(useDocumentNavigation): Fixed an issue that prevented debounced callbacks not to be executed
  fix(usePortalNavigation): Fixed an issue that prevented debounced callbacks not to be executed

- refactor: remove `useDocumentSection` react hooks, along with types and events

- Merge main into dev

- feat: Adjust PlatformAppContext
  refactor: rename from type to surface

- Fix: readd method

- fix: AssetChooserResult Type as alternative text is prefixed with computed

- refactor: rename brandsdk name from secretRequest to secureRequest

- refactor: remove UserApi related things

- Merge main into dev

- feat: adds `setAssetIdsByBlockAssetKey` to AppBridgeBlock

- feat(usePageTemplateSettings): returns also templateThemeSettings

- feat: adjust the color type to have a revision

- fix: useGroupedDocuments and useUngroupedDocuments flaky tests

- refactor: remove `documentCategoryApi` type

- fix(useLinkChooser): unsubscribe from the `linkChosen` event on unmount

    Previously, a component that unmounted while the link chooser was still open kept its `linkChosen` listener subscribed, leaking it. `openLinkChooser` and `closeLinkChooser` are also now stable across re-renders.

- chore: merge main to dev

- refactor: Method to reflect feature

- chore: merge branch `main` into dev

-   - feat(useDocumentSection): Subscribe hook to emitter event listeners. A new emitter type, `AppBridge:GuidelineDocumentSection:Action` has been added. This emitter can be used to add and remove items from the sections saved in the hook state.

    - feat(useDocumentSection): `navigationItems` is now returned from this hook. This array filters out sections with an unreadable title and should be used to create section navigation links.

- chore: merge main to dev

- chore(deps): bump

- Merge main into dev

- Feat: adjust secure request response

- Fix: add retry to subscription

- refactor: remove cover page related things

- feat: adds state listener to allow push from parent

- refactor: Removed `appBridgeTheme` from the `@frontify/app-bridge` package. It is now provided via the `@frontify/app-bridge-theme` package.

- refactor: remove TemplateApiLegacy type and test dummy

- chore: merge main to dev

- refactor: remove `pageTemplateAsset` type

- Merge main into dev

- Merge `main` into `dev`

- feat: deprecate react hooks for platform apps

- refactor: remove Color and ColorPallete api related types and test dummies

- refactor: remove `DocumentGroup` type and `DocumentGroupDummy`

## 4.0.0-alpha.68

### Major Changes

- [#1653](https://github.com/Frontify/brand-sdk/pull/1653) [`aa2bde9`](https://github.com/Frontify/brand-sdk/commit/aa2bde9fadca9579f3f06522cc5b12bc024c50ee) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - refactor: remove deprecated document methods and types from `AppBridgeBlock`

    Removed the `getAllDocuments`, `getDocumentPagesByDocumentId`, and `getDocumentSectionsByDocumentPageId` methods, along with the now-unused `Document`, `DocumentPage`, `DocumentSection`, and `Targets` types and their test dummies (`TargetsDummy`, `TargetsApiDummy`, `DocumentSectionDummy`, `DocumentSectionApiDummy`). There is no replacement — Link Chooser is being in-sourced and will be opened via a command instead.

### Patch Changes

- [#1651](https://github.com/Frontify/brand-sdk/pull/1651) [`5cecc41`](https://github.com/Frontify/brand-sdk/commit/5cecc41d4ccd680a0433815aea19cfe78fa6a98b) Thanks [@ragi96](https://github.com/ragi96)! - fix(useLinkChooser): unsubscribe from the `linkChosen` event on unmount

    Previously, a component that unmounted while the link chooser was still open kept its `linkChosen` listener subscribed, leaking it. `openLinkChooser` and `closeLinkChooser` are also now stable across re-renders.

## 4.0.0-alpha.67

### Minor Changes

- [#1640](https://github.com/Frontify/brand-sdk/pull/1640) [`739e88e`](https://github.com/Frontify/brand-sdk/commit/739e88e5ec565d40c101f1bcc6b1051a24de47bc) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - feat: add `openLinkChooser`/`closeLinkChooser` block commands to open the in-sourced link chooser

    Adds a `linkChosen` event and a `useLinkChooser` hook.

    ```ts
    import { openLinkChooser, closeLinkChooser } from "@frontify/app-bridge";

    await appBridge.dispatch(openLinkChooser({ selectedUrl: currentUrl }));
    // ...
    await appBridge.dispatch(closeLinkChooser());
    ```

## 4.0.0-alpha.66

### Minor Changes

- [#1613](https://github.com/Frontify/brand-sdk/pull/1613) [`6c43347`](https://github.com/Frontify/brand-sdk/commit/6c433473bb6ecd5affca17850553636eab9c2c87) Thanks [@ragi96](https://github.com/ragi96)! - feat: add `openPlatformAppDirect` block command to open a marketplace platform app directly

    ```ts
    import { openPlatformAppDirect } from "@frontify/app-bridge";

    await appBridge.dispatch(openPlatformAppDirect({ marketplaceAppId: "your-app-id" }));
    ```

## 4.0.0-alpha.65

### Major Changes

- [#1605](https://github.com/Frontify/brand-sdk/pull/1605) [`68eb676`](https://github.com/Frontify/brand-sdk/commit/68eb6765bd532f1c8d0f5b0986ae12d3bfc872a6) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove the `downloadColorKit` method

    `AppBridgeBlock.downloadColorKit` and the `downloadColorKit` value returned from the `useColorPalettes` hook have been removed.

## 4.0.0-alpha.64

### Minor Changes

- [#1570](https://github.com/Frontify/brand-sdk/pull/1570) [`ff26e12`](https://github.com/Frontify/brand-sdk/commit/ff26e126efc9cb7a73392e10c427c711bf1b3023) Thanks [@ragi96](https://github.com/ragi96)! - refactor(useBlockAssets): source state from `Context.assets`

    The hook now seeds and updates `blockAssets` from `appBridge.context('assets')` and no longer fetches via `getBlockAssets()` on mount. It also no longer listens to or emits `AppBridge:BlockAssetsUpdated`; mutation helpers (`addAssetIdsToKey`, `deleteAssetIdsFromKey`, `updateAssetIdsFromKey`) just call the AppBridge API, and the host is responsible for refreshing `context('assets')` after each mutation.

## 4.0.0-alpha.63

### Minor Changes

- [#1553](https://github.com/Frontify/brand-sdk/pull/1553) [`f7e21d1`](https://github.com/Frontify/brand-sdk/commit/f7e21d121de259650e2ae810e351260a5ae48a66) Thanks [@ragi96](https://github.com/ragi96)! - feat(AppBridge): expose block assets via `BlockContext`
    - Adds `assets` to `BlockContext`, available synchronously via `appBridge.context('assets').get()`.
    - `useBlockAssets` now seeds its initial state from the context instead of fetching via `getBlockAssets()` on mount, so assets are available on the first render.

## 4.0.0-alpha.62

### Patch Changes

- [#1523](https://github.com/Frontify/brand-sdk/pull/1523) [`18360b0`](https://github.com/Frontify/brand-sdk/commit/18360b0f04f4a3b06a08dc10842a745e66764ec3) Thanks [@ragi96](https://github.com/ragi96)! - refactor(Asset): remove `creatorName` and `projectType` on the `Asset`

## 4.0.0-alpha.61

### Minor Changes

- [#1506](https://github.com/Frontify/brand-sdk/pull/1506) [`eac1c51`](https://github.com/Frontify/brand-sdk/commit/eac1c514b74a7fa4de90f47dc7c18dd787081378) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - feat: add back `useColorPalettes` react hook

## 4.0.0-alpha.60

### Minor Changes

- [#1503](https://github.com/Frontify/brand-sdk/pull/1503) [`a183353`](https://github.com/Frontify/brand-sdk/commit/a183353c21dba983b3334963956973208136660e) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - refactor: remove already deprecated method `getDocumentPagesByDocumentCategoryId`

## 4.0.0-alpha.59

### Patch Changes

- [#1500](https://github.com/Frontify/brand-sdk/pull/1500) [`a26580a`](https://github.com/Frontify/brand-sdk/commit/a26580a354c3f30970c629c965c1c347fb236e72) Thanks [@ragi96](https://github.com/ragi96)! - refactor(Emitter): remove unused type `EmitterAction`

- [#1501](https://github.com/Frontify/brand-sdk/pull/1501) [`ec4cb08`](https://github.com/Frontify/brand-sdk/commit/ec4cb0845273b55d69061fecc06e39963da56f68) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove `DocumentGroup` type and `DocumentGroupDummy`

## 4.0.0-alpha.58

### Minor Changes

- [#1494](https://github.com/Frontify/brand-sdk/pull/1494) [`b1d4454`](https://github.com/Frontify/brand-sdk/commit/b1d44547b541cd9ace1bd3907c05f1bedf598fa8) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - refactor: remove already deprecated method `getDocumentCategoriesByDocumentId`

- [#1490](https://github.com/Frontify/brand-sdk/pull/1490) [`1c377db`](https://github.com/Frontify/brand-sdk/commit/1c377db7721254cc34feee4d284717fe9f12a1c1) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - refactor: remove already deprecated method `getDocumentGroups`

## 4.0.0-alpha.57

### Minor Changes

- [#1492](https://github.com/Frontify/brand-sdk/pull/1492) [`c137c46`](https://github.com/Frontify/brand-sdk/commit/c137c46a3ea8181e187b6562a1b7aa94be4c5b95) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - chore(AppBridge): remove already deprecated `getUncategorizedDocumentPagesByDocumentId`

## 4.0.0-alpha.56

### Minor Changes

- [#1484](https://github.com/Frontify/brand-sdk/pull/1484) [`bfb6128`](https://github.com/Frontify/brand-sdk/commit/bfb6128ef7add1752f7195259f2051ec6478dc10) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - refactor: remove color related methods: `getColors`, `getColorPalettesWithColors`, `getColorPalettes`, `getColorsByColorPaletteId` and react hooks: `useColors`, `useColorPalettes`

- [#1488](https://github.com/Frontify/brand-sdk/pull/1488) [`83366ff`](https://github.com/Frontify/brand-sdk/commit/83366ffbc1b0887bb929300be82cdb889bad38b4) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - chore(DocumentTargets): remove already deprecated `getDocumentTargets` and `getDocumentPageTargets`

## 4.0.0-alpha.55

### Minor Changes

- [#1483](https://github.com/Frontify/brand-sdk/pull/1483) [`66cff04`](https://github.com/Frontify/brand-sdk/commit/66cff04d3e369e363ca685ce3109c250eb3eb9ab) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - refactor: remove already deprecated `getColorsByIds`

- [#1487](https://github.com/Frontify/brand-sdk/pull/1487) [`5c7f2e8`](https://github.com/Frontify/brand-sdk/commit/5c7f2e87d5d216bacbee44d80fd889347b0c5f9b) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - refactor remove already deprecated method `getUngroupedDocuments`

## 4.0.0-alpha.54

### Major Changes

- [#1467](https://github.com/Frontify/brand-sdk/pull/1467) [`6a13770`](https://github.com/Frontify/brand-sdk/commit/6a137708698927af8383c9277e6f01e28f3778d7) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - refactor: remove `createColorPalette`, `updateColorPalette`, `deleteColorPalette` and adjust `useColorPalette` react hook

## 4.0.0-alpha.53

### Major Changes

- [#1469](https://github.com/Frontify/brand-sdk/pull/1469) [`721a9af`](https://github.com/Frontify/brand-sdk/commit/721a9afe624eb4801619d54f10cdf9b44588283f) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove `useDocumentTargets` and `useDocumentCategories`

## 4.0.0-alpha.52

### Major Changes

- [#1456](https://github.com/Frontify/brand-sdk/pull/1456) [`f161110`](https://github.com/Frontify/brand-sdk/commit/f16111063ae7dc0c6d2204f54c8ecc081d4ec8cf) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - refactor: remove `DocumentApiDummy` and `DocumentDummy` testing utils, cleanup types in `Document.ts`, remove `getDocumentsByDocumentGroupId` from AppBridgeBlock

## 4.0.0-alpha.51

### Minor Changes

- [#1461](https://github.com/Frontify/brand-sdk/pull/1461) [`e4483dd`](https://github.com/Frontify/brand-sdk/commit/e4483ddf24a1d11ee4f6c6359fff2a9739f0409d) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - refactor: remove react hooks and related events
    - `useCategorizedDocumentPages`
    - `useDocumentPageTargets`
    - `useUncategorizedDocumentPages`

### Patch Changes

- [#1460](https://github.com/Frontify/brand-sdk/pull/1460) [`a396af9`](https://github.com/Frontify/brand-sdk/commit/a396af977c0ef052012328d8f182cd54422a5573) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove `getDatasetByElement` and `getDatasetByClassName`

- [#1457](https://github.com/Frontify/brand-sdk/pull/1457) [`d5af57b`](https://github.com/Frontify/brand-sdk/commit/d5af57b45bd5e634506ef709e6d4a811a9728bd2) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove `documentCategoryApi` type

## 4.0.0-alpha.50

### Major Changes

- [#1449](https://github.com/Frontify/brand-sdk/pull/1449) [`b811e3f`](https://github.com/Frontify/brand-sdk/commit/b811e3ff45c88a9c28edddd0ca478423542851e9) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove deprecated `updateColor`, `createColor`, and `deleteColor` methods from the AppBridge, the `useColors` hook, and related tests

## 4.0.0-alpha.49

### Patch Changes

- [#1451](https://github.com/Frontify/brand-sdk/pull/1451) [`20fec73`](https://github.com/Frontify/brand-sdk/commit/20fec7370b99c3a2c264ea7cee8e473642a3ca95) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - refactor: cleanup unused types in DocumentCategory

- [#1450](https://github.com/Frontify/brand-sdk/pull/1450) [`a124e06`](https://github.com/Frontify/brand-sdk/commit/a124e0651cdce785473288a04144e4f54c7f04b8) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - refactor: remove `DocumentPageRequest`, `DocumentPageCreate`, `DocumentPageUpdate` and `DocumentPageDelete` types

- [#1453](https://github.com/Frontify/brand-sdk/pull/1453) [`c4a2c08`](https://github.com/Frontify/brand-sdk/commit/c4a2c08b57c392b11f38dad9dfa9ee78d6019c01) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - refactor: remove `useDocumentSection` react hooks, along with types and events

## 4.0.0-alpha.48

### Minor Changes

- [#1446](https://github.com/Frontify/brand-sdk/pull/1446) [`62812be`](https://github.com/Frontify/brand-sdk/commit/62812be62c7d8817fe16d95786732cc880f5cf40) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove `useDocumentGroups`, `useGroupedDocuments` and `useUngroupedDocuments` hook and also remove the `DocumentGroupApi` type

### Patch Changes

- [#1438](https://github.com/Frontify/brand-sdk/pull/1438) [`0cfb6bb`](https://github.com/Frontify/brand-sdk/commit/0cfb6bb0769815383541a075103d21a8204b5176) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - refactor: remove TemplatePageApi type

- [#1442](https://github.com/Frontify/brand-sdk/pull/1442) [`f7d1ede`](https://github.com/Frontify/brand-sdk/commit/f7d1ede454050013a4f890e0bcebac79833ab1ba) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove `filterDocumentSectionsWithUnreadableTitles` helper

- [#1445](https://github.com/Frontify/brand-sdk/pull/1445) [`de6047a`](https://github.com/Frontify/brand-sdk/commit/de6047a1a0d9e1cbe6b357628ebd81d50d3b4064) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove `DocumentBlockTemplate` types

- [#1443](https://github.com/Frontify/brand-sdk/pull/1443) [`a3000f3`](https://github.com/Frontify/brand-sdk/commit/a3000f38774029f81dbd0df1975ec2464d2a3af5) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - refactor: clean up target api related things

- [#1441](https://github.com/Frontify/brand-sdk/pull/1441) [`b80449d`](https://github.com/Frontify/brand-sdk/commit/b80449d852d3edadbc1887e82ecc74eacd53e138) Thanks [@ragi96](https://github.com/ragi96)! - chore(deps): bump

- [#1440](https://github.com/Frontify/brand-sdk/pull/1440) [`569840a`](https://github.com/Frontify/brand-sdk/commit/569840ab483519b70ecedccb87207be735bf6bfd) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - refactor: remove TemplateApiLegacy type and test dummy

- [#1444](https://github.com/Frontify/brand-sdk/pull/1444) [`0e28ba2`](https://github.com/Frontify/brand-sdk/commit/0e28ba2dcd55151bfa22e1a788d239fd43e3532b) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove `pageTemplateAsset` type

- [#1435](https://github.com/Frontify/brand-sdk/pull/1435) [`c3aea0d`](https://github.com/Frontify/brand-sdk/commit/c3aea0d5378d094d08c76ab3b574249cf37b5cd4) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - refactor: remove Color and ColorPallete api related types and test dummies

## 4.0.0-alpha.47

### Patch Changes

- [#1433](https://github.com/Frontify/brand-sdk/pull/1433) [`013ed9a`](https://github.com/Frontify/brand-sdk/commit/013ed9a350b43705e452505e484f58a8e15191ca) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - refactor: remove `GetBulkDownloadTokenApi` and `BulkDownloadApi` types

- [#1432](https://github.com/Frontify/brand-sdk/pull/1432) [`415a73b`](https://github.com/Frontify/brand-sdk/commit/415a73ba7319dc949c0cecab1b852c2035832895) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove unused `Topic` type

- [#1437](https://github.com/Frontify/brand-sdk/pull/1437) [`f3c2bcc`](https://github.com/Frontify/brand-sdk/commit/f3c2bccb3e3f4b5bceee940f0031e38ec547a218) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - refactor: remove UserApi related things

- [#1436](https://github.com/Frontify/brand-sdk/pull/1436) [`a2543c2`](https://github.com/Frontify/brand-sdk/commit/a2543c20c11bc7e810ee58aed97619957c4cc6d6) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - refactor: remove cover page related things

## 4.0.0-alpha.46

### Patch Changes

- [#1414](https://github.com/Frontify/brand-sdk/pull/1414) [`eacc687`](https://github.com/Frontify/brand-sdk/commit/eacc6878b72a59da83ccf7b7df2ae9c9656d6861) Thanks [@ragi96](https://github.com/ragi96)! - chore: update dependencies

## 4.0.0-alpha.45

### Minor Changes

- [#1311](https://github.com/Frontify/brand-sdk/pull/1311) [`200b840`](https://github.com/Frontify/brand-sdk/commit/200b84037a0e0866b10fb1796f840260fea65034) Thanks [@ragi96](https://github.com/ragi96)! - feat: add `trackEvent` command

    Use the `trackEvent` command to log custom events within blocks.
    The event accepts `TrackActions` and an optional payload.

    If you need more actions, please reach out through the Frontify Friends Slack channel.

    Example usage:

    ```typescript
    appBridge.dispatch({
        name: "trackEvent",
        payload: {
            action: "button:clicked",
            payload: { buttonId: "path/to/button", label: "Click me" },
        },
    });

    // or without payload
    appBridge.dispatch({
        name: "trackEvent",
        payload: { action: "button:clicked", payload: null },
    });
    ```

## 4.0.0-alpha.44

### Patch Changes

- [#1284](https://github.com/Frontify/brand-sdk/pull/1284) [`8a81ba2`](https://github.com/Frontify/brand-sdk/commit/8a81ba2445f5d13b55a106d2c3845b6316e79c4f) Thanks [@ragi96](https://github.com/ragi96)! - chore: update deps

## 4.0.0-alpha.43

### Patch Changes

- [#1268](https://github.com/Frontify/brand-sdk/pull/1268) [`010b72c`](https://github.com/Frontify/brand-sdk/commit/010b72ca227278bcb4e0eadaf70252791f037532) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - feat(Asset): added the focal point properties

## 4.0.0-alpha.42

### Patch Changes

- [#1237](https://github.com/Frontify/brand-sdk/pull/1237) [`eb6822d`](https://github.com/Frontify/brand-sdk/commit/eb6822d507e6a96a77725cb4aeb16d26846b72ee) Thanks [@anxobotana](https://github.com/anxobotana)! - refactor: Removed `appBridgeTheme` from the `@frontify/app-bridge` package. It is now provided via the `@frontify/app-bridge-theme` package.

## 4.0.0-alpha.41

### Patch Changes

- [#1235](https://github.com/Frontify/brand-sdk/pull/1235) [`02fd19d`](https://github.com/Frontify/brand-sdk/commit/02fd19d27220470f6ba523a0cae29fc36ab55758) Thanks [@ragi96](https://github.com/ragi96)! - fix: AssetChooserResult Type as alternative text is prefixed with computed

## 4.0.0-alpha.40

### Minor Changes

- [#1232](https://github.com/Frontify/brand-sdk/pull/1232) [`559f24e`](https://github.com/Frontify/brand-sdk/commit/559f24efe287c913ecfc0755ff18c56fcfe2fa56) Thanks [@ragi96](https://github.com/ragi96)! - feat(Asset): added the property alternativeText

## 4.0.0-alpha.39

### Patch Changes

- [#1206](https://github.com/Frontify/brand-sdk/pull/1206) [`7abe2d7`](https://github.com/Frontify/brand-sdk/commit/7abe2d7635dd7f319497fd4e6e422873d7075489) Thanks [@ragi96](https://github.com/ragi96)! - refactor: remove AppBridgeCreateAsset, please use `@frontify/app-bridge-app`

## 4.0.0-alpha.38

### Patch Changes

- [#864](https://github.com/Frontify/brand-sdk/pull/864) [`cd6ac0b`](https://github.com/Frontify/brand-sdk/commit/cd6ac0b022bca6a3ca663be801f0dbe62d129728) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - chore: merge main into dev

## 4.0.0-alpha.37

### Patch Changes

- chore: merge main to dev

## 3.12.9

### Patch Changes

- [#1566](https://github.com/Frontify/brand-sdk/pull/1566) [`3889cea`](https://github.com/Frontify/brand-sdk/commit/3889cea0894955a9acdaa7315cd466eb414a119f) Thanks [@ragi96](https://github.com/ragi96)! - chore(Deps): bumping some devDependencies

## 3.12.8

### Patch Changes

- [#1521](https://github.com/Frontify/brand-sdk/pull/1521) [`bedc235`](https://github.com/Frontify/brand-sdk/commit/bedc2356ea29a58c25f675daeffacbdb17f2955e) Thanks [@ragi96](https://github.com/ragi96)! - chore(Deps): update some dependencies

## 3.12.7

### Patch Changes

- [#1468](https://github.com/Frontify/brand-sdk/pull/1468) [`bfd9f79`](https://github.com/Frontify/brand-sdk/commit/bfd9f79232ea06e331f1317b230a1504b30ee150) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - refactor: deprecate `createColorPalette`, `updateColorPalette`, `deleteColorPalette` from `useColorPalette` react hook

- [#1475](https://github.com/Frontify/brand-sdk/pull/1475) [`7c6ad89`](https://github.com/Frontify/brand-sdk/commit/7c6ad8965800917f983688510734997055c44168) Thanks [@ragi96](https://github.com/ragi96)! - chore(Deps): update multiple dependencies

- [#1470](https://github.com/Frontify/brand-sdk/pull/1470) [`1fc3632`](https://github.com/Frontify/brand-sdk/commit/1fc3632f0dc00dea3731a85414016f8663a6cfe6) Thanks [@ragi96](https://github.com/ragi96)! - chore: add deprecation notice on `useDocumentCategories` and `useDocumentTargets`

## 3.12.6

### Patch Changes

- [#1462](https://github.com/Frontify/brand-sdk/pull/1462) [`2fa485a`](https://github.com/Frontify/brand-sdk/commit/2fa485ad84f48d03a3e646e8e16a7326e682189a) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - refactor: mark React hooks as deprecated
    - `useCategorizedDocumentPages`
    - `useDocumentPageTargets`
    - `useUncategorizedDocumentPages`

## 3.12.5

### Patch Changes

- [#1454](https://github.com/Frontify/brand-sdk/pull/1454) [`c05add6`](https://github.com/Frontify/brand-sdk/commit/c05add6ecfce78813a08315b0ac3365a5060726a) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - refactor: deprecate `useDocumentSection` react hook

## 3.12.4

### Patch Changes

- [#1447](https://github.com/Frontify/brand-sdk/pull/1447) [`e435f99`](https://github.com/Frontify/brand-sdk/commit/e435f99490a71c326c8553f2534aa9599164ca0b) Thanks [@ragi96](https://github.com/ragi96)! - chore: add deprecation notice on some hooks

## 3.12.3

### Patch Changes

- [#1410](https://github.com/Frontify/brand-sdk/pull/1410) [`245e6b0`](https://github.com/Frontify/brand-sdk/commit/245e6b0aca3a654f508d87611b4f617f1e6f1f13) Thanks [@ragi96](https://github.com/ragi96)! - chore: updating dependencies

## 3.12.2

### Patch Changes

- [`7c71c52`](https://github.com/Frontify/brand-sdk/commit/7c71c52c129a25c05cd7b23b96e23e37435ec3e5) Thanks [@ragi96](https://github.com/ragi96)! - chore: add deprecation notice

## 3.12.1

### Patch Changes

- [#1370](https://github.com/Frontify/brand-sdk/pull/1370) [`d5f78a6`](https://github.com/Frontify/brand-sdk/commit/d5f78a6e9632bf245e8390a8dd02295b9978b0fe) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - chore: update dependencies

## 3.12.0

### Minor Changes

- [#1346](https://github.com/Frontify/brand-sdk/pull/1346) [`47eaab2`](https://github.com/Frontify/brand-sdk/commit/47eaab210961db1eeb01cb3da2ff7d623a5b07a2) Thanks [@findmind](https://github.com/findmind)! - refactor(TemplateApiLegacy): removed unused `token`, `unit` and `sector`

## 3.11.2

### Patch Changes

- [#1282](https://github.com/Frontify/brand-sdk/pull/1282) [`7363adb`](https://github.com/Frontify/brand-sdk/commit/7363adbb2d32b0bca189e439956609a355483382) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - chore: update dependencies

## 3.11.1

### Patch Changes

- [#1154](https://github.com/Frontify/brand-sdk/pull/1154) [`a8f1726`](https://github.com/Frontify/brand-sdk/commit/a8f1726a344be12fe32fe2caee8355a6aeeea15b) Thanks [@mikeyrayvon](https://github.com/mikeyrayvon)! - fix(templates): prevent delete on update without existing template ids

- [#1158](https://github.com/Frontify/brand-sdk/pull/1158) [`8937b15`](https://github.com/Frontify/brand-sdk/commit/8937b15b6dfcf17c288f4b22643c991ae74d55a4) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - fix: do not hardcode upload chunk sizes

## 4.0.0-alpha.36

### Patch Changes

- [#1080](https://github.com/Frontify/brand-sdk/pull/1080) [`a78218b`](https://github.com/Frontify/brand-sdk/commit/a78218b302929a05616f2d157968aa007cf36115) Thanks [@julianiff](https://github.com/julianiff)! - Fix: readd method

## 4.0.0-alpha.35

### Patch Changes

- [#1078](https://github.com/Frontify/brand-sdk/pull/1078) [`78555ee`](https://github.com/Frontify/brand-sdk/commit/78555ee76fbb487cf4a7c0fe3cda419704b35f63) Thanks [@julianiff](https://github.com/julianiff)! - chore: remove appBridgePlatformApp

## 4.0.0-alpha.34

### Patch Changes

- [#1042](https://github.com/Frontify/brand-sdk/pull/1042) [`e345d27`](https://github.com/Frontify/brand-sdk/commit/e345d2747d00efeadd8130dcde7f0dd1f2c398bf) Thanks [@anxobotana](https://github.com/anxobotana)! - feat: add documentId to GuidelineDocumentCategory events

## 4.0.0-alpha.33

### Patch Changes

- chore: merge main to dev

## 4.0.0-alpha.32

### Patch Changes

- [#1007](https://github.com/Frontify/brand-sdk/pull/1007) [`2c0ebf2`](https://github.com/Frontify/brand-sdk/commit/2c0ebf209915a11dd018b7453d7932d0f0ee6f3e) Thanks [@ragi96](https://github.com/ragi96)! - chore: merge main to dev

- [#992](https://github.com/Frontify/brand-sdk/pull/992) [`f60bbf4`](https://github.com/Frontify/brand-sdk/commit/f60bbf42218880ee8042e5830152a2112eef09dc) Thanks [@julianiff](https://github.com/julianiff)! - feat: deprecate react hooks for platform apps

## 4.0.0-alpha.31

### Patch Changes

- [#956](https://github.com/Frontify/brand-sdk/pull/956) [`2491b6e`](https://github.com/Frontify/brand-sdk/commit/2491b6e88fc41ca8eafff5e41ec181247a968c46) Thanks [@julianiff](https://github.com/julianiff)! - feat: adds state listener to allow push from parent

## 4.0.0-alpha.30

### Patch Changes

- chore: merge branch `main` into dev

## 4.0.0-alpha.29

### Patch Changes

- [#941](https://github.com/Frontify/brand-sdk/pull/941) [`4e643ec`](https://github.com/Frontify/brand-sdk/commit/4e643ec9414e5671f877c556b68436a1a06569cb) Thanks [@julianiff](https://github.com/julianiff)! - Feat: adjust secure request response

## 4.0.0-alpha.28

### Patch Changes

- [#939](https://github.com/Frontify/brand-sdk/pull/939) [`7ea653c`](https://github.com/Frontify/brand-sdk/commit/7ea653ca17f2a16c72e8ee5525580eaee0d6405a) Thanks [@julianiff](https://github.com/julianiff)! - refactor: rename brandsdk name from secretRequest to secureRequest

## 4.0.0-alpha.27

### Patch Changes

- [#937](https://github.com/Frontify/brand-sdk/pull/937) [`341886e`](https://github.com/Frontify/brand-sdk/commit/341886e9d16184048f9285d692df5177bfd2d0d1) Thanks [@julianiff](https://github.com/julianiff)! - chore: rename brand sdk name

## 4.0.0-alpha.26

### Patch Changes

- [#929](https://github.com/Frontify/brand-sdk/pull/929) [`414ea40`](https://github.com/Frontify/brand-sdk/commit/414ea4092d5446815df032a87471829801604634) Thanks [@julianiff](https://github.com/julianiff)! - refactor: Method to reflect feature

## 4.0.0-alpha.25

### Patch Changes

- chore: merge main to dev

## 4.0.0-alpha.24

### Patch Changes

- chore: merge main to dev

## 4.0.0-alpha.23

### Patch Changes

- [#918](https://github.com/Frontify/brand-sdk/pull/918) [`1d48008`](https://github.com/Frontify/brand-sdk/commit/1d48008561a2dc3f4b7b4c9fcb7bc44cd7d04bc6) Thanks [@SamCreasey](https://github.com/SamCreasey)! - chore: Merge main into dev

## 4.0.0-alpha.22

### Patch Changes

- chore: merge branch `main` into dev

## 4.0.0-alpha.21

### Patch Changes

- [#910](https://github.com/Frontify/brand-sdk/pull/910) [`0723d89`](https://github.com/Frontify/brand-sdk/commit/0723d89575f47682bc146661e693651f61965c8c) Thanks [@anxobotana](https://github.com/anxobotana)! - feat: (AppBridgeTheme) update appBridgeThemeStub with context and state

## 4.0.0-alpha.20

### Patch Changes

- [#900](https://github.com/Frontify/brand-sdk/pull/900) [`9294b16`](https://github.com/Frontify/brand-sdk/commit/9294b164ad2b3fc502004e3d8d86ee29737ac822) Thanks [@julianiff](https://github.com/julianiff)! - feat(AppBridgePlatformApp): only one app bridge per iframe

- [#864](https://github.com/Frontify/brand-sdk/pull/864) [`2a5b9cf`](https://github.com/Frontify/brand-sdk/commit/2a5b9cfb1e73331a3a4d39550a3a26de8a7e0c94) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - feat: merge `main` into `dev`

- [#864](https://github.com/Frontify/brand-sdk/pull/864) [`2a5b9cf`](https://github.com/Frontify/brand-sdk/commit/2a5b9cfb1e73331a3a4d39550a3a26de8a7e0c94) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - feat(AppBridgeTheme): add isSearchDialogOpen to context

## 4.0.0-alpha.19

### Patch Changes

- [#895](https://github.com/Frontify/brand-sdk/pull/895) [`b31a73d`](https://github.com/Frontify/brand-sdk/commit/b31a73d1756f01374682552a3013173f3c8f5384) Thanks [@julianiff](https://github.com/julianiff)! - feat: add user state variable

## 4.0.0-alpha.18

### Patch Changes

- [#884](https://github.com/Frontify/brand-sdk/pull/884) [`4fe96c8`](https://github.com/Frontify/brand-sdk/commit/4fe96c8808d1b85541dd6cc5ed2711bc5a47f4eb) Thanks [@oliverschwendener](https://github.com/oliverschwendener)! - fix(useDocumentNavigation): Fixed an issue that prevented debounced callbacks not to be executed
  fix(usePortalNavigation): Fixed an issue that prevented debounced callbacks not to be executed

## 4.0.0-alpha.17

### Minor Changes

- [#1136](https://github.com/Frontify/brand-sdk/pull/1136) [`6bafe6c`](https://github.com/Frontify/brand-sdk/commit/6bafe6c0aadc0dcba8a8b3c7bb283e219c47b5ef) Thanks [@ragi96](https://github.com/ragi96)! - refactor(AssetChooserType): remove PatternLibrary as it is sunset
  refactor(DocumentMode): remove PatternLibrary as it is sunset

## 3.10.1

### Patch Changes

- [#1013](https://github.com/Frontify/brand-sdk/pull/1013) [`4f0f660`](https://github.com/Frontify/brand-sdk/commit/4f0f6603f9c3f65598ccbf5c81d3c4b02f732533) Thanks [@hochreutenerl](https://github.com/hochreutenerl)! - refactor: remove change_properties from `Document` and `DocumentPage`

## 3.10.0

### Minor Changes

- [#980](https://github.com/Frontify/brand-sdk/pull/980) [`bf9529d`](https://github.com/Frontify/brand-sdk/commit/bf9529d50ef1d31ad147b08d52009e2d2df6f289) Thanks [@bojangles-m](https://github.com/bojangles-m)! - feat: added additional prop `guideline_title` to the `GuidelineSearchResultApi`.

## 3.9.2

### Patch Changes

- [#950](https://github.com/Frontify/brand-sdk/pull/950) [`d938929`](https://github.com/Frontify/brand-sdk/commit/d9389295b856b93d73e5defdd2a347964e1b5377) Thanks [@hochreutenerl](https://github.com/hochreutenerl)! - fix: remove unused properties from `DocumentSectionApi`

## 3.9.1

### Patch Changes

- [#920](https://github.com/Frontify/brand-sdk/pull/920) [`c2477e7`](https://github.com/Frontify/brand-sdk/commit/c2477e76f7c221ae5435c783f3ef85ceb6295ca0) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - feat(assetViewer): add isDownloadable option to asset viewer

## 3.9.0

### Minor Changes

- [#921](https://github.com/Frontify/brand-sdk/pull/921) [`17af9f1`](https://github.com/Frontify/brand-sdk/commit/17af9f135a85b55f7e7757a112adf34125d03502) Thanks [@ragi96](https://github.com/ragi96)! - feat: add `ìsDownloadProtected` to the `Asset`

## 3.8.0

### Minor Changes

- [#909](https://github.com/Frontify/brand-sdk/pull/909) [`14b9fdf`](https://github.com/Frontify/brand-sdk/commit/14b9fdfb5bc58b482350109d1eee1a8c4ff942d6) Thanks [@SamCreasey](https://github.com/SamCreasey)! - feat(useAfterInsertion): A new hook to execute a callback after a block has been inserted, can be used to focus a specific element for faster editing. The callback is only executed when the third argument is true (default). This hook is only usable with instances of AppBridgeBlock.

    ```jsx
    const ExampleBlock = ({ appBridge }: BlockProps) => {
      const buttonRef = useRef < HTMLButtonElement > null;
      const [data, setData] = useState(null);
      const hasData = data !== null;

      useEffect(() => {
        getAsyncData().then((data) => setData(data));
      }, []);

      useAfterInsertion(appBridge, () => buttonRef.current?.focus(), hasData);

      return hasData ? (
        <button
          ref={buttonRef}
          onClick={() => console.log("Creating new item...")}
        >
          Create New Item
        </button>
      ) : (
        <div>Loading...</div>
      );
    };
    ```

## 3.7.0

### Minor Changes

- [#912](https://github.com/Frontify/brand-sdk/pull/912) [`fa18d35`](https://github.com/Frontify/brand-sdk/commit/fa18d35a554f32d561d7ed33d3e2e5fa3fb90a89) Thanks [@bojangles-m](https://github.com/bojangles-m)! - feat: added additional prop `project_color_id` to the `GuidelineSearchResultApi`.

### Patch Changes

- [#913](https://github.com/Frontify/brand-sdk/pull/913) [`bf41e48`](https://github.com/Frontify/brand-sdk/commit/bf41e480d93b75084deee811099cc3ea094696fb) Thanks [@ragi96](https://github.com/ragi96)! - feat: adds nullable `backgroundColor` to the `asset`

## 3.6.3

### Patch Changes

- [#903](https://github.com/Frontify/brand-sdk/pull/903) [`b8c5bb7`](https://github.com/Frontify/brand-sdk/commit/b8c5bb7156a58f6fa020dd56fa1cb6a016440666) Thanks [@Kenny806](https://github.com/Kenny806)! - feat(AppBridgeTheme): add isSearchDialogOpen to context

## 3.6.2

### Patch Changes

- [#892](https://github.com/Frontify/brand-sdk/pull/892) [`fe3323c`](https://github.com/Frontify/brand-sdk/commit/fe3323ccb4c6b9c18bc5eee9564b3468e645fa4d) Thanks [@ragi96](https://github.com/ragi96)! - chore: bump `vite` to `5.2.10`

## 3.6.1

### Patch Changes

- [#882](https://github.com/Frontify/brand-sdk/pull/882) [`f6897fb`](https://github.com/Frontify/brand-sdk/commit/f6897fb6b758c03053fcf88805f100c3c0b33d1e) Thanks [@oliverschwendener](https://github.com/oliverschwendener)! - fix(useDocumentNavigation): Fixed an issue that prevented debounced callbacks not to be executed
  fix(usePortalNavigation): Fixed an issue that prevented debounced callbacks not to be executed

## 3.6.0

### Minor Changes

- [#871](https://github.com/Frontify/brand-sdk/pull/871) [`cc7532a`](https://github.com/Frontify/brand-sdk/commit/cc7532ae5a3803f12997887e9f1ca9993e9f8e7c) Thanks [@ryancarville](https://github.com/ryancarville)! - feat(AppBridgeBlock): adds `creationFormUri` to the type `template`

## 4.0.0-alpha.16

### Patch Changes

- # [#877](https://github.com/Frontify/brand-sdk/pull/877) [`1dd80ad`](https://github.com/Frontify/brand-sdk/commit/1dd80ad39568e96e97ab73c04feee3a949764ae9) Thanks [@mike85](https://github.com/mike85)! - feat(usePageTemplateSettings): returns also templateThemeSettings

## 3.5.9

### Patch Changes

- [#875](https://github.com/Frontify/brand-sdk/pull/875) [`d74dc90`](https://github.com/Frontify/brand-sdk/commit/d74dc90501cd0aac39f67a834014fd9c261abfb0) Thanks [@anxobotana](https://github.com/anxobotana)! - feat(usePageTemplateSettings): returns also templateThemeSettings

## 4.0.0-alpha.15

### Patch Changes

- # [#864](https://github.com/Frontify/brand-sdk/pull/864) [`0f17eb8`](https://github.com/Frontify/brand-sdk/commit/0f17eb82afdc30692e02d1cf150d622f38d0913a) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - feat: merge `main` into `dev`

## 3.5.8

### Patch Changes

- [#868](https://github.com/Frontify/brand-sdk/pull/868) [`88fb3c3`](https://github.com/Frontify/brand-sdk/commit/88fb3c3b0235d9fc89c9a352273bacfaf53fdb0e) Thanks [@mike85](https://github.com/mike85)! - feat(AppBridgeTheme): add useDocumentNavigation hook

## 4.0.0-alpha.14

### Major Changes

- [#841](https://github.com/Frontify/brand-sdk/pull/841) [`d88b50d`](https://github.com/Frontify/brand-sdk/commit/d88b50dd6e2235262dbae7250db053f9052228d1) Thanks [@SamCreasey](https://github.com/SamCreasey)! - feat: modify `DocumentSection` and `DocumentSectionApi` type to allow `title` to be `null`.

### Patch Changes

- # [#841](https://github.com/Frontify/brand-sdk/pull/841) [`d88b50d`](https://github.com/Frontify/brand-sdk/commit/d88b50dd6e2235262dbae7250db053f9052228d1) Thanks [@SamCreasey](https://github.com/SamCreasey)! - - feat(useDocumentSection): Subscribe hook to emitter event listeners. A new emitter type, `AppBridge:GuidelineDocumentSection:Action` has been added. This emitter can be used to add and remove items from the sections saved in the hook state. - feat(useDocumentSection): `navigationItems` is now returned from this hook. This array filters out sections with an unreadable title and should be used to create section navigation links.

## 3.5.7

### Patch Changes

- [#856](https://github.com/Frontify/brand-sdk/pull/856) [`b2060ff`](https://github.com/Frontify/brand-sdk/commit/b2060ff02448ca127c34d0745f363ff8bd06ec77) Thanks [@anxobotana](https://github.com/anxobotana)! - feat(AppBridgeTheme): add usePortalNavigation hook

## 3.5.6

### Patch Changes

- [#853](https://github.com/Frontify/brand-sdk/pull/853) [`d980eb3`](https://github.com/Frontify/brand-sdk/commit/d980eb367062b4c4cd6416f852408da4f13c74ab) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - chore: update eslint and lint fix all files

- [#855](https://github.com/Frontify/brand-sdk/pull/855) [`bcfe9ab`](https://github.com/Frontify/brand-sdk/commit/bcfe9abea8872b8341b053159827a953bdbea16c) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - chore: bump dependencies

## 4.0.0-alpha.13

### Patch Changes

- [#843](https://github.com/Frontify/brand-sdk/pull/843) [`3109e66`](https://github.com/Frontify/brand-sdk/commit/3109e66248fb9185c312d8170055452dce796bc4) Thanks [@julianiff](https://github.com/julianiff)! - chore: move up to v4

- [`0d9d0af`](https://github.com/Frontify/brand-sdk/commit/0d9d0afe4fc55b0e0c5b1e397aeaf77e7e8c4a69) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Merge main into dev

## 4.0.0-alpha.12

### Patch Changes

- [`18c91b1`](https://github.com/Frontify/brand-sdk/commit/18c91b184651f49c490d381054b3ec543f928551) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Merge `main` into `dev`

## 4.0.0-alpha.11

### Minor Changes

- [#830](https://github.com/Frontify/brand-sdk/pull/830) [`e14ef89`](https://github.com/Frontify/brand-sdk/commit/e14ef895606e72af066e614983b61ca8778c108d) Thanks [@ragi96](https://github.com/ragi96)! - feat(AppBridgeBlock): add `isAuthenticated` to `BlockContext` type

## 4.0.0-alpha.10

### Minor Changes

- [#808](https://github.com/Frontify/brand-sdk/pull/808) [`4529beb`](https://github.com/Frontify/brand-sdk/commit/4529beb4b9f20ba94c7d6226257b422d6b560d5a) Thanks [@anxobotana](https://github.com/anxobotana)! - feat: add navigateToDocumentSection command to AppBridgeTheme

### Patch Changes

- [#810](https://github.com/Frontify/brand-sdk/pull/810) [`0ac69ea`](https://github.com/Frontify/brand-sdk/commit/0ac69eaa52ba58a5be06ce75afa63cf5838e958b) Thanks [@anxobotana](https://github.com/anxobotana)! - fix: useGroupedDocuments and useUngroupedDocuments flaky tests

## 4.0.0-alpha.9

### Patch Changes

- # Merge main into dev

## 3.5.4

### Patch Changes

- [#821](https://github.com/Frontify/brand-sdk/pull/821) [`efde7a5`](https://github.com/Frontify/brand-sdk/commit/efde7a511b3d4fbbe17af5f0e41982d003743b35) Thanks [@imoutaharik](https://github.com/imoutaharik)! - feat(AppBridgePlatformApp): add the `proxyMethodCall` method

## 3.5.3

### Patch Changes

- [#834](https://github.com/Frontify/brand-sdk/pull/834) [`1612681`](https://github.com/Frontify/brand-sdk/commit/1612681472c6eff8b732aed10c33d0ac83269b83) Thanks [@anxobotana](https://github.com/anxobotana)! - feat: useTemplateAssets hook to return themeAsset as well

## 3.5.2

### Patch Changes

- [#825](https://github.com/Frontify/brand-sdk/pull/825) [`8430626`](https://github.com/Frontify/brand-sdk/commit/8430626870f7fb139d2b10b4f1f26040be1c6bbc) Thanks [@SamCreasey](https://github.com/SamCreasey)! - feat(AppBridgeBlock): add `isAuthenticated` to `BlockContext` type

## 3.5.1

### Patch Changes

- [#818](https://github.com/Frontify/brand-sdk/pull/818) [`c25d717`](https://github.com/Frontify/brand-sdk/commit/c25d71757e44406c065c65374d1d800a6d5694de) Thanks [@SamCreasey](https://github.com/SamCreasey)! - fix(useBlockSettings): `setBlockSettings` has been wrapped in a `useCallback` so it can be safely used as a dependency in react hooks. The following code will no longer cause unexpected rerenders.

    ```jsx
    const Component = () => {
        const [blockSettings, setBlockSettings] = useBlockSettings(appBridge);

        useEffect(() => {
            setBlockSettings({ ...blockSettings });
        }, [setBlockSettings]);
    };
    ```

## 3.5.0

### Minor Changes

- [#807](https://github.com/Frontify/brand-sdk/pull/807) [`909e0f5`](https://github.com/Frontify/brand-sdk/commit/909e0f5ef98e7bd1da6b0d96e32fdcde74a87d8d) Thanks [@anxobotana](https://github.com/anxobotana)! - feat: add navigateToDocumentSection command to AppBridgeTheme

### Patch Changes

- [#806](https://github.com/Frontify/brand-sdk/pull/806) [`5115dfd`](https://github.com/Frontify/brand-sdk/commit/5115dfda65ce87e53a26831e05034534d50a05be) Thanks [@anxobotana](https://github.com/anxobotana)! - fix: useGroupedDocuments and useUngroupedDocuments flaky tests

## 3.4.2

### Patch Changes

- [`babce0e`](https://github.com/Frontify/brand-sdk/commit/babce0eb251fa78ef9c7b4c2c0ce740c7d66718d) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Add the dist folder to published packages

## 4.0.0-alpha.8

### Patch Changes

- [#777](https://github.com/Frontify/brand-sdk/pull/777) [`b5d1cb8`](https://github.com/Frontify/brand-sdk/commit/b5d1cb8a376ccada20d0234913584a6bdba0cba9) Thanks [@julianiff](https://github.com/julianiff)! - Fix: add retry to subscription

- # Merge main into dev

## 3.4.1

### Patch Changes

- [`b0424c0`](https://github.com/Frontify/brand-sdk/commit/b0424c0a6dc1beef011c0d32124f53aed2e2a4b7) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update dependencies

- [#776](https://github.com/Frontify/brand-sdk/pull/776) [`29ef8e1`](https://github.com/Frontify/brand-sdk/commit/29ef8e1e64a6372d580af06a86ef39ca2052662a) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Remove CJS to embrace ESM

## 3.4.0

### Minor Changes

- [#775](https://github.com/Frontify/brand-sdk/pull/775) [`3837782`](https://github.com/Frontify/brand-sdk/commit/383778258e862fb4fef62bf33aa71db71727aca1) Thanks [@mike85](https://github.com/mike85)! - feat: add open/close search dialog commands to AppBridgeTheme

## 4.0.0-alpha.7

### Minor Changes

- [#780](https://github.com/Frontify/brand-sdk/pull/780) [`40b18c4`](https://github.com/Frontify/brand-sdk/commit/40b18c473478750ce04eb18a7ff290e34b65b94f) Thanks [@mike85](https://github.com/mike85)! - feat: add open/close search dialog commands to AppBridgeTheme

## 4.0.0-alpha.6

### Patch Changes

- [#772](https://github.com/Frontify/brand-sdk/pull/772) [`3e44c59`](https://github.com/Frontify/brand-sdk/commit/3e44c596628abcad11414eb26a954f4cb6eea097) Thanks [@julianiff](https://github.com/julianiff)! - feat: switch to platformAppBridge to v4

- [#774](https://github.com/Frontify/brand-sdk/pull/774) [`7a80244`](https://github.com/Frontify/brand-sdk/commit/7a80244b2ebf075f93a492513970b3ee2c92dc80) Thanks [@julianiff](https://github.com/julianiff)! - feat: Adjust PlatformAppContext
  refactor: rename from type to surface

## 4.0.0-alpha.5

### Patch Changes

- [`a4822db`](https://github.com/Frontify/brand-sdk/commit/a4822db8bb86c2516241395963979369e0311a7a) Thanks [@oliverschwendener](https://github.com/oliverschwendener)! - fix: document page duplication return type

- # [`5e4178c`](https://github.com/Frontify/brand-sdk/commit/5e4178c1e1028cec2af73bd34fedf56078f8b42c) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Merge main into dev

## 3.3.2

### Patch Changes

- [#769](https://github.com/Frontify/brand-sdk/pull/769) [`dde3283`](https://github.com/Frontify/brand-sdk/commit/dde328355d240a730ba6a6d465166c0ecc773548) Thanks [@oliverschwendener](https://github.com/oliverschwendener)! - fix: document page duplication return type

## 4.0.0-alpha.4

### Patch Changes

- # Merge main into dev

## 3.3.1

### Patch Changes

- [#766](https://github.com/Frontify/brand-sdk/pull/766) [`3775b46`](https://github.com/Frontify/brand-sdk/commit/3775b4651b6d700e7179a360190a92e7f0fe51e6) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update dependencies

## 4.0.0-alpha.3

### Patch Changes

- [#734](https://github.com/Frontify/brand-sdk/pull/734) [`029dd26`](https://github.com/Frontify/brand-sdk/commit/029dd26b26734539e80af86bcaa49d2caf9a7771) Thanks [@ragi96](https://github.com/ragi96)! - feat: adjust the color type to have a revision

## 4.0.0-alpha.2

### Patch Changes

- [#753](https://github.com/Frontify/brand-sdk/pull/753) [`50937f2`](https://github.com/Frontify/brand-sdk/commit/50937f2170f5ee1eab05726e141fc0e932f71865) Thanks [@ragi96](https://github.com/ragi96)! - feat: adds `setAssetIdsByBlockAssetKey` to AppBridgeBlock

## 4.0.0-alpha.1

### Patch Changes

- # [#742](https://github.com/Frontify/brand-sdk/pull/742) [`5ea66a7`](https://github.com/Frontify/brand-sdk/commit/5ea66a79bac131f5b34f1a1bf60fbe81add6b17f) Thanks [@anxobotana](https://github.com/anxobotana)! - feat: add context.template to AppBridgeTheme

## 3.3.0

### Minor Changes

- [#730](https://github.com/Frontify/brand-sdk/pull/730) [`816751c`](https://github.com/Frontify/brand-sdk/commit/816751c66476dc85af09364344de23f8b5f68483) Thanks [@hochreutenerl](https://github.com/hochreutenerl)! - feat: adds `setAssetIdsByBlockAssetKey` to AppBridgeBlock

## 3.2.0

### Minor Changes

- [#731](https://github.com/Frontify/brand-sdk/pull/731) [`b9c4fc4`](https://github.com/Frontify/brand-sdk/commit/b9c4fc4fddacabb988ceb0cbe125c1793a697e19) Thanks [@anxobotana](https://github.com/anxobotana)! - feat: add theme template context to appBridgeThemes context

## 4.0.0-alpha.0

### Major Changes

- # [#705](https://github.com/Frontify/brand-sdk/pull/705) [`a027b87`](https://github.com/Frontify/brand-sdk/commit/a027b87593ae25d18cda62c4989920a16958d28c) Thanks [@ragi96](https://github.com/ragi96)! - feat: first alpha release, removes all deprecated functions on the AppBridgeBlock

## 3.1.0

### Minor Changes

- [#714](https://github.com/Frontify/brand-sdk/pull/714) [`68a9298`](https://github.com/Frontify/brand-sdk/commit/68a9298df9e2177e70333f47dc433a056d76625b) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Split the testing utilities out of the main bundle, so they don't end up in production builds.
  You will need to update the import paths in your tests:

    ```git
    - import { AssetDummy, withAppBridgeBlockStubs } from '@frontify/app-bridge';
    + import { AssetDummy, withAppBridgeBlockStubs } from '@frontify/app-bridge/testing';
    ```

## 3.0.4

### Patch Changes

- [#713](https://github.com/Frontify/brand-sdk/pull/713) [`c98d8c4`](https://github.com/Frontify/brand-sdk/commit/c98d8c414b2cdd00d4945f0c29581370b0a7daa0) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Add typing for package.json

## 3.0.3

### Patch Changes

- [#711](https://github.com/Frontify/brand-sdk/pull/711) [`6672186`](https://github.com/Frontify/brand-sdk/commit/6672186580907a4ef74870696bb3720da1390f30) Thanks [@julianiff](https://github.com/julianiff)! - refactor: change variable order

## 3.0.2

### Patch Changes

- [#680](https://github.com/Frontify/brand-sdk/pull/680) [`3fa74ba`](https://github.com/Frontify/brand-sdk/commit/3fa74badfedd8c52661f23e0528dc35d8a10062d) Thanks [@ragi96](https://github.com/ragi96)! - chore: replace usage of deprecated appBridgeBlock functions

## 3.0.1

### Patch Changes

- [`a2b2ee7`](https://github.com/Frontify/brand-sdk/commit/a2b2ee78b8df136c823a3603c284aba4db08bbf7) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Change Theme Settings to be Theme Template Settings

## 3.0.0

### Major Changes

- [#620](https://github.com/Frontify/brand-sdk/pull/620) [`728cfd9`](https://github.com/Frontify/brand-sdk/commit/728cfd9e16a5c286fda4b2ae31dd96118c811929) Thanks [@ragi96](https://github.com/ragi96)! - chore: stable version release

## 3.0.0-beta.32

### Patch Changes

- [`3205f68`](https://github.com/Frontify/brand-sdk/commit/3205f682dbe0080dd2a00abee5e785f87d014f0d) Thanks [@GoranRibic](https://github.com/GoranRibic)! - Added more guideline actions

## 3.0.0-beta.31

### Minor Changes

-
- Add Brandportal link
