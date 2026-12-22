# @frontify/frontify-cli

## 6.5.3

### Patch Changes

- [#1861](https://github.com/Frontify/brand-sdk/pull/1861) [`dab101a`](https://github.com/Frontify/brand-sdk/commit/dab101afc261875c5208e3c92c23b1a62b85368a) Thanks [@ragi96](https://github.com/ragi96)! - fix: keep the stored login readable by its owner only
  
  The configuration file that holds the access token is now created with owner-only permissions, and a file written by an earlier version is restricted the next time the CLI runs. `login` no longer stores the refresh token, which the CLI never used, and `logout` now says that the token is removed locally but not revoked on the instance.

- [#1860](https://github.com/Frontify/brand-sdk/pull/1860) [`2258fb8`](https://github.com/Frontify/brand-sdk/commit/2258fb84dc2dc81c4411b3b974420cf411f98dd3) Thanks [@ragi96](https://github.com/ragi96)! - fix: only send the stored login token to the instance it was issued for
  
  `deploy`, `publish` and `verify-manifest` no longer fall back to the stored access token when `--instance` names a different instance than the one you logged in to. Pass `--token` for that instance, or log in to it. The `--instance` value is now validated the same way as in `login`, and a value that contains credentials (`user@host`) is rejected.

## 6.5.2

### Patch Changes

- [#1848](https://github.com/Frontify/brand-sdk/pull/1848) [`da20364`](https://github.com/Frontify/brand-sdk/commit/da20364b013c438f3055def0b2b924e3e06496d0) Thanks [@ragi96](https://github.com/ragi96)! - fix(deps): require `vite` `^8.3.7`, which fixes [GHSA-p4f5-76q4-ffq7](https://github.com/advisories/GHSA-p4f5-76q4-ffq7) for development servers that are exposed to the network

- [#1855](https://github.com/Frontify/brand-sdk/pull/1855) [`c5b9f68`](https://github.com/Frontify/brand-sdk/commit/c5b9f68dfed78d4e3b0a9920a74db3b3bbc5297a) Thanks [@ragi96](https://github.com/ragi96)! - fix(deploy): ship `terser` with the CLI, so `frontify-cli deploy` no longer fails with `terser not found` in a project that does not install `terser` itself

## 6.5.1

### Patch Changes

- [#1845](https://github.com/Frontify/brand-sdk/pull/1845) [`bca9351`](https://github.com/Frontify/brand-sdk/commit/bca9351af6215cae34224a3cbed635be1076c82e) Thanks [@julianiff](https://github.com/julianiff)! - fix: accept all file extensions and asset types on the `logoLibrary` surface of a platform app manifest
  
  The manifest validation no longer limits `surfaces.logoLibrary` to `svg`, `jpg`, `jpeg`, `ai`, `eps`, `png`, `tif` and `tiff`, and `logoLibrary.assetAction.type` is no longer limited to `image`. The logo library now follows the same rules as the media and document libraries: every extension is valid except `exe`, `dmg`, `cmd`, `sh` and `bat`.

## 6.5.0

### Minor Changes

- [#1832](https://github.com/Frontify/brand-sdk/pull/1832) [`12d3f43`](https://github.com/Frontify/brand-sdk/commit/12d3f43422bf5175f97b28f6cd78eae01b22a76d) Thanks [@ragi96](https://github.com/ragi96)! - feat(create): remove the Tailwind and plain CSS content block templates
  
  `frontify-cli create` now always scaffolds a block with CSS Modules and no longer asks for a styling framework when you select "Block". Apps still offer Tailwind, CSS Modules and plain CSS. Existing blocks are not affected.

- [#1825](https://github.com/Frontify/brand-sdk/pull/1825) [`8f22405`](https://github.com/Frontify/brand-sdk/commit/8f22405ab4e216609e58bca2f08ab792d093233c) Thanks [@ragi96](https://github.com/ragi96)! - feat(create): scaffold content blocks on `@frontify/app-bridge` 4 and `@frontify/guideline-blocks-settings` 4
  
  `frontify-cli create` now generates content blocks that depend on the 4.x packages and on `@frontify/fondue` 14, which `@frontify/guideline-blocks-settings` 4 needs as a peer. Existing blocks are not affected.

## 6.4.4

### Patch Changes

- [#1815](https://github.com/Frontify/brand-sdk/pull/1815) [`f35ca18`](https://github.com/Frontify/brand-sdk/commit/f35ca182d15af97ffd6958e95f365329d4d3b9ca) Thanks [@julianiff](https://github.com/julianiff)! - chore: fix imports for platform apps

## 6.4.3

### Patch Changes

- [#1745](https://github.com/Frontify/brand-sdk/pull/1745) [`776d7f6`](https://github.com/Frontify/brand-sdk/commit/776d7f67f32c9eebdc35d333df92b665751c95f1) Thanks [@ragi96](https://github.com/ragi96)! - fix(deps): require patched `vite` (^8.3.5) to resolve GHSA-rq7h-c2jc-7f22, GHSA-vfpm-58rq-9qcg, GHSA-9jrq-w75r-8gcw, GHSA-587h-7wmj-h5pm, GHSA-r825-w8mm-5pxw and GHSA-698v-4r3x-3vcv
  
  The previous range still allowed vite 8.3.0–8.3.2, whose dev server, used by `frontify-cli serve`, could expose files outside `server.fs.allow`.

- [#1743](https://github.com/Frontify/brand-sdk/pull/1743) [`1c909ff`](https://github.com/Frontify/brand-sdk/commit/1c909ffb3a000aaf15b7000ac6bdbc4c4fe13f2f) Thanks [@ragi96](https://github.com/ragi96)! - fix(cli): require patched `fastify` (^5.12.7) and move to `zod` v4 (^4.6.7) to resolve GHSA-389g-gv7q-r4x8 and GHSA-mrhx-c7xc-m3w5

## 6.4.2

### Patch Changes

- [#1705](https://github.com/Frontify/brand-sdk/pull/1705) [`e17334e`](https://github.com/Frontify/brand-sdk/commit/e17334e08c80bad63494de1c3a5c1ff43f3cbb12) Thanks [@ragi96](https://github.com/ragi96)! - fix(templates): keep the rich text editor working in newly created blocks
  
  Blocks created with `frontify-cli create` crashed with `Cannot read properties of undefined (reading 'slice')` as soon as a rich text editor was switched to edit mode. The block templates now pin the Slate packages that Fondue's rich text editor expects, so new blocks render and edit rich text again. They also ship with `@frontify/app-bridge` `^3.12.10` and `@frontify/guideline-blocks-settings` `^3.0.7` (previously `3.12.9` and `2.1.11`) and current tooling. Installing with npm no longer warns about unapproved install scripts, and installing with pnpm no longer fails on them.

## 6.4.1

### Patch Changes

- [#1702](https://github.com/Frontify/brand-sdk/pull/1702) [`986b091`](https://github.com/Frontify/brand-sdk/commit/986b091200f1e7da3fb707460684e7f8827fff4a) Thanks [@julianiff](https://github.com/julianiff)! - chore(templates): update the platform app templates to current tooling
  
  Apps created with `frontify-cli create` from a platform app template now install without the peer dependency conflict and the ESLint and install-script warnings. They ship with Fondue 14 (beta), ESLint 10, TypeScript 6 and `@frontify/app-bridge-app` 0.3. The `typecheck` script, and the type check that `deploy` runs, now check the files in `src`; before this change they checked nothing.

## 6.4.0

### Minor Changes

- [#1695](https://github.com/Frontify/brand-sdk/pull/1695) [`ae99c82`](https://github.com/Frontify/brand-sdk/commit/ae99c829aa15593f1327cd7956a790bfbe237d30) Thanks [@oliverschwendener](https://github.com/oliverschwendener)! - Add support for manifest validation for themes

## 6.3.0

### Minor Changes

- [#1693](https://github.com/Frontify/brand-sdk/pull/1693) [`6833b33`](https://github.com/Frontify/brand-sdk/commit/6833b33a612255f73dd8a7737214e9461401bc81) Thanks [@SedukhinaPolina](https://github.com/SedukhinaPolina)! - feat: add the `external` surfaces category with an `assetChooser` surface to the platform app manifest schema
  
  Its `title` is now validated like other surface titles (2 to 28 characters).
  
  ```json
  {
      "surfaces": {
          "external": {
              "assetChooser": {
                  "title": "My App"
              }
          }
      }
  }
  ```

## 6.2.8

### Patch Changes

- [#1685](https://github.com/Frontify/brand-sdk/pull/1685) [`80474c6`](https://github.com/Frontify/brand-sdk/commit/80474c6af5693c9f0be398bc487a8e61c5dd2314) Thanks [@renovate](https://github.com/apps/renovate)! - chore(deps): bump `fastify` to `^5.12.5`
  
  Picks up upstream security fixes in the local server used by the `login` command.

## 6.2.7

### Patch Changes

- [#1673](https://github.com/Frontify/brand-sdk/pull/1673) [`fd9bb6d`](https://github.com/Frontify/brand-sdk/commit/fd9bb6dad2246170ff2c8c8f2c74cbbaf9e95f8a) Thanks [@ragi96](https://github.com/ragi96)! - chore(deps): bump `fastify` to `^5.12.4` and `vite` to `^8.3.0`
  
  Also updates `@fastify/cors` to `^11.3.0`, `esbuild` to `^0.28.2`, and `open` to `^11.0.3`.

- [#1674](https://github.com/Frontify/brand-sdk/pull/1674) [`4fcc83a`](https://github.com/Frontify/brand-sdk/commit/4fcc83aa0b0824f675795fe2f7f3bd2764cec28b) Thanks [@ragi96](https://github.com/ragi96)! - chore: remove unused `archiver` dependency

## 6.2.6

### Patch Changes

-   [#1628](https://github.com/Frontify/brand-sdk/pull/1628) [`9bfe0db`](https://github.com/Frontify/brand-sdk/commit/9bfe0dbb283f20e0a2e49588ba64e122fdc86259) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - fix(deploy): skip eslint checks when no eslint config is present

    The deploy command previously failed when a project had no ESLint config file. It now detects a missing config and skips the ESLint step, so projects that lint with another tool (e.g. oxlint) can deploy. Run your linter manually before deploying if you don't use ESLint.

## 6.2.5

### Patch Changes

-   [#1611](https://github.com/Frontify/brand-sdk/pull/1611) [`26d79be`](https://github.com/Frontify/brand-sdk/commit/26d79becbfc7e4ff0685350733dbf97ac4401098) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - chore(deps): bump `@frontify/fondue` to `13.7.0`

## 6.2.4

### Patch Changes

-   [#1603](https://github.com/Frontify/brand-sdk/pull/1603) [`f445f6b`](https://github.com/Frontify/brand-sdk/commit/f445f6b8a49dbc0985b55001d713556413da6a4a) Thanks [@ragi96](https://github.com/ragi96)! - chore(deps): bump build dependencies (`vite`, `esbuild`, `@vitejs/plugin-react`)

## 6.2.3

### Patch Changes

-   [#1597](https://github.com/Frontify/brand-sdk/pull/1597) [`c6905ae`](https://github.com/Frontify/brand-sdk/commit/c6905aecd6d111270df2f4b55f0f3befb42327f1) Thanks [@imoutaharik](https://github.com/imoutaharik)! - fix(cli): modernise Fondue imports in platform-app templates and unblock pnpm install

## 6.2.2

### Patch Changes

-   [#1591](https://github.com/Frontify/brand-sdk/pull/1591) [`4aa3e28`](https://github.com/Frontify/brand-sdk/commit/4aa3e28f8ce74aabb96e8121ce8d9059cc3efbd5) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - chore(deps): bump `@frontify/fondue` to `13.5.0`

## 6.2.1

### Patch Changes

-   [#1584](https://github.com/Frontify/brand-sdk/pull/1584) [`bbe3339`](https://github.com/Frontify/brand-sdk/commit/bbe33395d7d2b758759377f08134939402ee4f59) Thanks [@ragi96](https://github.com/ragi96)! - chore(deps): bump dependencies in scaffolded content-block templates

    Newly scaffolded `content-block-css`, `content-block-css-modules`, and `content-block-tailwind` projects pin updated `@frontify/app-bridge`, `@frontify/guideline-blocks-settings`, and `@frontify/frontify-cli` versions, with `@frontify/guideline-blocks-settings` now declared as a runtime dependency.

-   [#1586](https://github.com/Frontify/brand-sdk/pull/1586) [`2575dba`](https://github.com/Frontify/brand-sdk/commit/2575dba0a82501f60af8e9bfd345e551ea619fd2) Thanks [@jorgsowa](https://github.com/jorgsowa)! - chore(deps): bump template dependencies

    Updated dependencies in platform-app and content-block-tailwind scaffolded templates, including newer versions of `@frontify/app-bridge-app`, `@frontify/fondue`, `@frontify/platform-app`, `@frontify/frontify-cli`, `@types/react`, `@types/react-dom`, and other dev dependencies.

## 6.2.0

### Minor Changes

-   [#1578](https://github.com/Frontify/brand-sdk/pull/1578) [`a2b5431`](https://github.com/Frontify/brand-sdk/commit/a2b5431a31848e52782341ce9b8bfff56743700f) Thanks [@ragi96](https://github.com/ragi96)! - feat(serve): include the block manifest in the `/_entrypoint` dev-server response

    The block development server now reads `manifest.json` from the project root on each `/_entrypoint` request and returns its parsed content under a `manifest` field, so the host can pick up live manifest changes without restarting `frontify-cli serve`. If `manifest.json` is missing or unparseable, the field is omitted and a warning is logged.

    ```json
    GET http://localhost:5600/_entrypoint
    {
        "url": "http://localhost:5600/src/index.ts",
        "entryFilePath": "src/index.ts",
        "port": 5600,
        "version": "6.1.0",
        "dependencies": { "@frontify/app-bridge": "^4.0.0", "react": "^18.3.1" },
        "manifest": { "appId": "abc123…" }
    }
    ```

### Patch Changes

-   [#1583](https://github.com/Frontify/brand-sdk/pull/1583) [`866c444`](https://github.com/Frontify/brand-sdk/commit/866c444b75c7d0f076754bca5a3e068f073ab42f) Thanks [@ragi96](https://github.com/ragi96)! - chore(deps): bump `fastify` to `^5.8.5` and `vite` to `^8.0.10`

-   [#1581](https://github.com/Frontify/brand-sdk/pull/1581) [`11b6c03`](https://github.com/Frontify/brand-sdk/commit/11b6c03962b83af3789b5f23e8d7c72f5eacbe8d) Thanks [@renovate](https://github.com/apps/renovate)! - chore(deps): bump `@frontify/guideline-blocks-settings` to `2.1.10` in scaffolded content-block templates

## 6.1.0

### Minor Changes

-   [#1564](https://github.com/Frontify/brand-sdk/pull/1564) [`ca53cc3`](https://github.com/Frontify/brand-sdk/commit/ca53cc343fdba498184320547f45e6491a051649) Thanks [@ragi96](https://github.com/ragi96)! - feat(CLI): add `verify-manifest` command to validate the local `manifest.json` against the Frontify Marketplace before deploying

    Example usage:

    ```bash
    frontify-cli verify-manifest
    frontify-cli verify-manifest --app-type content-block
    frontify-cli verify-manifest --app-type content-block --instance my-instance.frontify.com --token <accessToken>
    ```

### Patch Changes

-   [#1566](https://github.com/Frontify/brand-sdk/pull/1566) [`3889cea`](https://github.com/Frontify/brand-sdk/commit/3889cea0894955a9acdaa7315cd466eb414a119f) Thanks [@ragi96](https://github.com/ragi96)! - chore(Deps): bumping some devDependencies

## 6.0.4

### Patch Changes

-   [#1560](https://github.com/Frontify/brand-sdk/pull/1560) [`112553a`](https://github.com/Frontify/brand-sdk/commit/112553a9caba60eb9a3be4165de92a37b25110dd) Thanks [@ragi96](https://github.com/ragi96)! - fix(cli): repair content-block templates

    -   Replace removed `IconEnum` import with string icon name in `settings.ts`
    -   Pin `@udecode/plate-common` to `36.5.9` via `overrides`/`resolutions` to avoid the deprecated `42.0.0` shim that breaks Rollup builds
    -   Pin `zustand` to `4.5.7` so blocks don't pick up `zustand@5` (incompatible API with `@udecode/zustood` / `zustand-x`, causing `TypeError: createState is not a function` when the block loads in the web-app)
    -   Use arbitrary-value color classes in the Tailwind template so the example renders correctly under the Frontify Tailwind preset (which replaces the default `blue`/`green`/`red` palette)

-   [#1561](https://github.com/Frontify/brand-sdk/pull/1561) [`830efe3`](https://github.com/Frontify/brand-sdk/commit/830efe31161c9642d13a570af85724636eaff719) Thanks [@ragi96](https://github.com/ragi96)! - chore(cli): bump content-block template dev toolchain

    -   `eslint` 8 → 10 (flat config); `@frontify/eslint-config-react` 0.17 → 1.0.15
    -   `typescript` 5 → 6
    -   `tailwindcss` 3.4.3 → 3.4.19, `autoprefixer` 10.4.22 → 10.5.0, explicit `postcss` dep (tailwind template)
    -   Replace deprecated `tailwindcss/tailwind.css` side-effect import with a local `src/style.css` using `@tailwind` directives
    -   Pin `@frontify/guideline-blocks-settings` to exact `2.1.8`
    -   Migrate `.eslintrc.cjs` → `eslint.config.mjs` (flat config)

## 6.0.3

### Patch Changes

-   [#1555](https://github.com/Frontify/brand-sdk/pull/1555) [`f12d05b`](https://github.com/Frontify/brand-sdk/commit/f12d05b5e106c106bdd70dc485ef1ace4c72d146) Thanks [@floriangaechter](https://github.com/floriangaechter)! - fix(cli): correct guideline-blocks-settings version in templates

## 6.0.2

### Patch Changes

-   [#1551](https://github.com/Frontify/brand-sdk/pull/1551) [`4a51843`](https://github.com/Frontify/brand-sdk/commit/4a518433f20e598ea6e3ef9a95105b0072b577b1) Thanks [@jeremyzahner](https://github.com/jeremyzahner)! - fix(cli): resolve dependency versions from node_modules instead of package.json specifiers

    The development server and platform app compiler were reading React and App Bridge versions directly from the consumer's `package.json` `dependencies` field. This broke when using pnpm workspaces with the `catalog:` or `workspace:*` protocols, since those specifiers were passed as-is to the bundler instead of actual version numbers.

    Version resolution now uses Node's built-in `findPackageJSON` (available since Node 22.14.0, matching the CLI's `>=22` engine requirement) to directly locate each package's `package.json` in `node_modules`. A fallback to the consumer's `package.json` is preserved for environments where `node_modules` is not yet populated, and checks `devDependencies` and `peerDependencies` in addition to `dependencies`.

## 6.0.1

### Patch Changes

-   [#1549](https://github.com/Frontify/brand-sdk/pull/1549) [`2317a2a`](https://github.com/Frontify/brand-sdk/commit/2317a2a91baede088328d7f9cad2e8a941df86b8) Thanks [@ragi96](https://github.com/ragi96)! - fix(cli): default `appType` to `content-block` in deploy command

    When neither the `--app-type` CLI option nor the `manifest.json` `appType` field is set, the deploy command now falls back to `'content-block'` instead of remaining `undefined`. This prevents deployment failures for projects that omit the `appType` from their manifest.

## 6.0.0

### Major Changes

-   [#1546](https://github.com/Frontify/brand-sdk/pull/1546) [`dec69a9`](https://github.com/Frontify/brand-sdk/commit/dec69a9829016cb0a0c87bfd9e7ac239cca9dfeb) Thanks [@ragi96](https://github.com/ragi96)! - feat: support React 19

    The CLI now supports React 19 to stay up-to-date with the React ecosystem and provide better performance and modern features.
    Consumers can from now on update their block / theme to React 19.

-   [#1546](https://github.com/Frontify/brand-sdk/pull/1546) [`dec69a9`](https://github.com/Frontify/brand-sdk/commit/dec69a9829016cb0a0c87bfd9e7ac239cca9dfeb) Thanks [@ragi96](https://github.com/ragi96)! - chore: update required node to 22

    The minimum required Node.js version has been bumped from 18 to 22.
    Node.js 18 is reaching its end-of-life. Node 22 is the current Active LTS release.
    Consumers must update their local development environments and CI/CD pipelines to use Node.js version 22 or higher.

-   [#1546](https://github.com/Frontify/brand-sdk/pull/1546) [`dec69a9`](https://github.com/Frontify/brand-sdk/commit/dec69a9829016cb0a0c87bfd9e7ac239cca9dfeb) Thanks [@ragi96](https://github.com/ragi96)! - feat: remove deprecated `block` and `theme` subcommands

    The following deprecated commands have been removed:

    -   `block serve` / `theme serve` → use `serve` instead
    -   `block deploy` / `theme deploy` → use `deploy` instead
    -   `block create` / `theme create` → use `create` instead

-   [#1546](https://github.com/Frontify/brand-sdk/pull/1546) [`dec69a9`](https://github.com/Frontify/brand-sdk/commit/dec69a9829016cb0a0c87bfd9e7ac239cca9dfeb) Thanks [@ragi96](https://github.com/ragi96)! - feat: build blocks / themes as ESM packages

    Custom blocks and themes are now compiled and output as ECMAScript Modules (ESM) instead of relying on global window variables.
    ESM is the modern standard for JavaScript, offering better interoperability, tree-shaking and compatibility with modern bundlers.
    Consumers don't need to do anything to migrate to ESM, but they should be aware of the changes.

### Minor Changes

-   [#1546](https://github.com/Frontify/brand-sdk/pull/1546) [`dec69a9`](https://github.com/Frontify/brand-sdk/commit/dec69a9829016cb0a0c87bfd9e7ac239cca9dfeb) Thanks [@ragi96](https://github.com/ragi96)! - feat: add `publish` command for publishing apps to the Frontify Marketplace

    Publish your app directly from the CLI using `frontify-cli publish`.

    ### Usage

    ```bash
    # Publish with release notes (required)
    frontify-cli publish --release-notes="Initial release"

    # Publish with community availability (default: PRIVATE)
    frontify-cli publish --release-notes="Bug fixes" --availability=COMMUNITY

    # Publish using explicit credentials instead of stored login
    frontify-cli publish --release-notes="New feature" --token=<access-token> --instance=<instance-url>
    ```

### Patch Changes

-   [#1546](https://github.com/Frontify/brand-sdk/pull/1546) [`dec69a9`](https://github.com/Frontify/brand-sdk/commit/dec69a9829016cb0a0c87bfd9e7ac239cca9dfeb) Thanks [@ragi96](https://github.com/ragi96)! - fix: resolve all ESLint warnings across the CLI package

    -   Add typed interfaces (`LoginOptions`, `ServeOptions`, `DeployOptions`) for CLI action callbacks to eliminate unsafe `any` access on command options
    -   Cast `prompts()` return values to proper types instead of implicit `any` destructuring
    -   Handle floating promises in `login.ts` and `platformAppDevelopmentServer.ts` with `.catch()` instead of fire-and-forget
    -   Replace `@ts-expect-error` workarounds in `promiseExec.ts` with proper `String()` coercion
    -   Refactor `reactiveJson.ts` to use typed `JSON.parse`, `Record`-based proxy handler, and `instanceof`/`in` checks instead of `as any` casts
    -   Replace `as any` casts in `vitePlugins.ts` with `Record<string, unknown>` for rolldownOptions access
    -   Add local `Archive` interface in `zip.ts` to properly type the untyped `archiver` module
    -   Use `keyof typeof` cast in `gitignoreTemplate.ts` for safe object indexing
    -   Type dynamic `import()` results and `JSON.parse` calls in test files
    -   Remove unused `eslint-disable` directives

-   [#1546](https://github.com/Frontify/brand-sdk/pull/1546) [`dec69a9`](https://github.com/Frontify/brand-sdk/commit/dec69a9829016cb0a0c87bfd9e7ac239cca9dfeb) Thanks [@ragi96](https://github.com/ragi96)! - fix: CLI bug fixes and cleanup

    -   Fix typo `sucess` → `success` in HTTP error response type
    -   Fix hardcoded port in OAuth redirect URI (now uses the configured `--port` value)
    -   Fix missing `/` separator in deploy build file ignore glob pattern
    -   Remove `node-fetch` dependency in favor of native `fetch` (Node >=22)
    -   Handle full 2xx status range in HTTP client instead of only `200`
    -   Eliminate duplicated deploy command branches in CLI entry point
    -   Reduce cognitive complexity in deploy command by extracting helper functions

-   [#1546](https://github.com/Frontify/brand-sdk/pull/1546) [`dec69a9`](https://github.com/Frontify/brand-sdk/commit/dec69a9829016cb0a0c87bfd9e7ac239cca9dfeb) Thanks [@ragi96](https://github.com/ragi96)! - chore: updated the block templates

-   [#1546](https://github.com/Frontify/brand-sdk/pull/1546) [`dec69a9`](https://github.com/Frontify/brand-sdk/commit/dec69a9829016cb0a0c87bfd9e7ac239cca9dfeb) Thanks [@ragi96](https://github.com/ragi96)! - chore: remove nock dependency, use vitest mocks instead

-   [#1546](https://github.com/Frontify/brand-sdk/pull/1546) [`dec69a9`](https://github.com/Frontify/brand-sdk/commit/dec69a9829016cb0a0c87bfd9e7ac239cca9dfeb) Thanks [@ragi96](https://github.com/ragi96)! - core(Deps): Bump `esbuild` and `vite` dependencies

-   [#1546](https://github.com/Frontify/brand-sdk/pull/1546) [`dec69a9`](https://github.com/Frontify/brand-sdk/commit/dec69a9829016cb0a0c87bfd9e7ac239cca9dfeb) Thanks [@ragi96](https://github.com/ragi96)! - fix: add missing CSS and JS minification to platform-app compiler

    -   Add `cssFileName: 'style'` to the settings lib build
    -   Add `minify: 'terser'` for JS minification
    -   Set explicit `mode: 'production'` on both builds

## 6.0.0-alpha.3

### Patch Changes

-   [#1544](https://github.com/Frontify/brand-sdk/pull/1544) [`0eb64be`](https://github.com/Frontify/brand-sdk/commit/0eb64bee22875daca3177ee80c1498550bddef86) Thanks [@ragi96](https://github.com/ragi96)! - chore: updated the block templates

## 6.0.0-alpha.2

### Patch Changes

-   [#1540](https://github.com/Frontify/brand-sdk/pull/1540) [`1c41dbf`](https://github.com/Frontify/brand-sdk/commit/1c41dbf212f1128e306358df67e2e793ce3d9daf) Thanks [@ragi96](https://github.com/ragi96)! - chore: remove nock dependency, use vitest mocks instead

## 6.0.0-alpha.1

### Major Changes

-   [#1534](https://github.com/Frontify/brand-sdk/pull/1534) [`dce1f51`](https://github.com/Frontify/brand-sdk/commit/dce1f51e9cb71c2760b8b8b4e6117ef879dd8336) Thanks [@ragi96](https://github.com/ragi96)! - feat: remove deprecated `block` and `theme` subcommands

    The following deprecated commands have been removed:

    -   `block serve` / `theme serve` → use `serve` instead
    -   `block deploy` / `theme deploy` → use `deploy` instead
    -   `block create` / `theme create` → use `create` instead

### Minor Changes

-   [#1526](https://github.com/Frontify/brand-sdk/pull/1526) [`406291f`](https://github.com/Frontify/brand-sdk/commit/406291f61a96e8c754da8d07358d8308678b48ac) Thanks [@ragi96](https://github.com/ragi96)! - feat: add `publish` command for publishing apps to the Frontify Marketplace

    Publish your app directly from the CLI using `frontify-cli publish`.

    ### Usage

    ```bash
    # Publish with release notes (required)
    frontify-cli publish --release-notes="Initial release"

    # Publish with community availability (default: PRIVATE)
    frontify-cli publish --release-notes="Bug fixes" --availability=COMMUNITY

    # Publish using explicit credentials instead of stored login
    frontify-cli publish --release-notes="New feature" --token=<access-token> --instance=<instance-url>
    ```

### Patch Changes

-   [#1527](https://github.com/Frontify/brand-sdk/pull/1527) [`d070293`](https://github.com/Frontify/brand-sdk/commit/d0702939e4f15cd0f872475f5f5694e3054783a4) Thanks [@ragi96](https://github.com/ragi96)! - fix: resolve all ESLint warnings across the CLI package

    -   Add typed interfaces (`LoginOptions`, `ServeOptions`, `DeployOptions`) for CLI action callbacks to eliminate unsafe `any` access on command options
    -   Cast `prompts()` return values to proper types instead of implicit `any` destructuring
    -   Handle floating promises in `login.ts` and `platformAppDevelopmentServer.ts` with `.catch()` instead of fire-and-forget
    -   Replace `@ts-expect-error` workarounds in `promiseExec.ts` with proper `String()` coercion
    -   Refactor `reactiveJson.ts` to use typed `JSON.parse`, `Record`-based proxy handler, and `instanceof`/`in` checks instead of `as any` casts
    -   Replace `as any` casts in `vitePlugins.ts` with `Record<string, unknown>` for rolldownOptions access
    -   Add local `Archive` interface in `zip.ts` to properly type the untyped `archiver` module
    -   Use `keyof typeof` cast in `gitignoreTemplate.ts` for safe object indexing
    -   Type dynamic `import()` results and `JSON.parse` calls in test files
    -   Remove unused `eslint-disable` directives

-   [#1529](https://github.com/Frontify/brand-sdk/pull/1529) [`6152ca5`](https://github.com/Frontify/brand-sdk/commit/6152ca58166f7128df78a14b8f6dc6f66cc71f7d) Thanks [@ragi96](https://github.com/ragi96)! - fix: CLI bug fixes and cleanup

    -   Fix typo `sucess` → `success` in HTTP error response type
    -   Fix hardcoded port in OAuth redirect URI (now uses the configured `--port` value)
    -   Fix missing `/` separator in deploy build file ignore glob pattern
    -   Remove `node-fetch` dependency in favor of native `fetch` (Node >=22)
    -   Handle full 2xx status range in HTTP client instead of only `200`
    -   Eliminate duplicated deploy command branches in CLI entry point
    -   Reduce cognitive complexity in deploy command by extracting helper functions

-   [#1535](https://github.com/Frontify/brand-sdk/pull/1535) [`2a4d33c`](https://github.com/Frontify/brand-sdk/commit/2a4d33ca2807bfa3c2c0dea30eaecb3153d181fb) Thanks [@ragi96](https://github.com/ragi96)! - core(Deps): Bump `esbuild` and `vite` dependencies

-   [#1536](https://github.com/Frontify/brand-sdk/pull/1536) [`d5d2237`](https://github.com/Frontify/brand-sdk/commit/d5d22370de2f2da44e6fd5326ddb0ccf572d4ed4) Thanks [@ragi96](https://github.com/ragi96)! - fix: add missing CSS and JS minification to platform-app compiler

    -   Add `cssFileName: 'style'` to the settings lib build
    -   Add `minify: 'terser'` for JS minification
    -   Set explicit `mode: 'production'` on both builds

## 6.0.0-alpha.0

### Major Changes

-   [#1482](https://github.com/Frontify/brand-sdk/pull/1482) [`db8c298`](https://github.com/Frontify/brand-sdk/commit/db8c298546a1b2429df799ed1ee7599efb3bf357) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - feat: support React 19

    The CLI now supports React 19 to stay up-to-date with the React ecosystem and provide better performance and modern features.
    Consumers can from now on update their block / theme to React 19.

-   [#1482](https://github.com/Frontify/brand-sdk/pull/1482) [`db8c298`](https://github.com/Frontify/brand-sdk/commit/db8c298546a1b2429df799ed1ee7599efb3bf357) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - chore: update required node to 22

    The minimum required Node.js version has been bumped from 18 to 22.
    Node.js 18 is reaching its end-of-life. Node 22 is the current Active LTS release.
    Consumers must update their local development environments and CI/CD pipelines to use Node.js version 22 or higher.

-   [#1482](https://github.com/Frontify/brand-sdk/pull/1482) [`db8c298`](https://github.com/Frontify/brand-sdk/commit/db8c298546a1b2429df799ed1ee7599efb3bf357) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - feat: build blocks / themes as ESM packages

    Custom blocks and themes are now compiled and output as ECMAScript Modules (ESM) instead of relying on global window variables.
    ESM is the modern standard for JavaScript, offering better interoperability, tree-shaking and compatibility with modern bundlers.
    Consumers don't need to do anything to migrate to ESM, but they should be aware of the changes.

## 5.10.3

### Patch Changes

-   # [#1521](https://github.com/Frontify/brand-sdk/pull/1521) [`bedc235`](https://github.com/Frontify/brand-sdk/commit/bedc2356ea29a58c25f675daeffacbdb17f2955e) Thanks [@ragi96](https://github.com/ragi96)! - chore(Deps): update some dependencies
-   [#1521](https://github.com/Frontify/brand-sdk/pull/1521) [`bedc235`](https://github.com/Frontify/brand-sdk/commit/bedc2356ea29a58c25f675daeffacbdb17f2955e) Thanks [@ragi96](https://github.com/ragi96)! - chore(Deps): update some dependencies

## 5.10.2

### Patch Changes

-   [#1475](https://github.com/Frontify/brand-sdk/pull/1475) [`7c6ad89`](https://github.com/Frontify/brand-sdk/commit/7c6ad8965800917f983688510734997055c44168) Thanks [@ragi96](https://github.com/ragi96)! - chore(Deps): update multiple dependencies

## 5.10.1

### Patch Changes

-   [#1410](https://github.com/Frontify/brand-sdk/pull/1410) [`245e6b0`](https://github.com/Frontify/brand-sdk/commit/245e6b0aca3a654f508d87611b4f617f1e6f1f13) Thanks [@ragi96](https://github.com/ragi96)! - chore: updating dependencies

## 5.10.0

### Minor Changes

-   [#1401](https://github.com/Frontify/brand-sdk/pull/1401) [`316b1f7`](https://github.com/Frontify/brand-sdk/commit/316b1f78bdb24b2061d2ead99e9dfc63414f68e8) Thanks [@michael-georgiadis](https://github.com/michael-georgiadis)! - fix: to make the OAuth login functionality to work. No action needed.

## 5.9.5

### Patch Changes

-   [#1370](https://github.com/Frontify/brand-sdk/pull/1370) [`d5f78a6`](https://github.com/Frontify/brand-sdk/commit/d5f78a6e9632bf245e8390a8dd02295b9978b0fe) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - chore: update dependencies

## 5.9.4

### Patch Changes

-   [#1312](https://github.com/Frontify/brand-sdk/pull/1312) [`1a7e48c`](https://github.com/Frontify/brand-sdk/commit/1a7e48c25435ff169cf80efe7eced4c6ce5ff6e2) Thanks [@julianiff](https://github.com/julianiff)! - feat: rename themeAction to actionToolbar surface

## 5.9.3

### Patch Changes

-   [#1301](https://github.com/Frontify/brand-sdk/pull/1301) [`89db03c`](https://github.com/Frontify/brand-sdk/commit/89db03cc96f037641fa7f430b7b03e4a5a56752b) Thanks [@julianiff](https://github.com/julianiff)! - fix: remove projectId and portalID from verifier

## 5.9.2

### Patch Changes

-   [#1290](https://github.com/Frontify/brand-sdk/pull/1290) [`0858b44`](https://github.com/Frontify/brand-sdk/commit/0858b444e76cb04d0cb12c999c83eab77de7d71d) Thanks [@peter-tudosa](https://github.com/peter-tudosa)! - chore: bump `@frontify/fondue` to `12.12.3`

## 5.9.1

### Patch Changes

-   [#1282](https://github.com/Frontify/brand-sdk/pull/1282) [`7363adb`](https://github.com/Frontify/brand-sdk/commit/7363adbb2d32b0bca189e439956609a355483382) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - chore: update dependencies

## 5.9.0

### Minor Changes

-   [#1257](https://github.com/Frontify/brand-sdk/pull/1257) [`cae6a20`](https://github.com/Frontify/brand-sdk/commit/cae6a20a75e18f6b1e1e2e0e49edeebb211557ef) Thanks [@imoutaharik](https://github.com/imoutaharik)! - Add optional experimental flag to the manifest

## 5.8.9

### Patch Changes

-   [#1255](https://github.com/Frontify/brand-sdk/pull/1255) [`75880c6`](https://github.com/Frontify/brand-sdk/commit/75880c6748cc195bda797863c20b23ddb7e1efdb) Thanks [@anxobotana](https://github.com/anxobotana)! - feat: improve error message on deployment fail

## 5.8.8

### Patch Changes

-   [#1225](https://github.com/Frontify/brand-sdk/pull/1225) [`60f5874`](https://github.com/Frontify/brand-sdk/commit/60f5874024d798951caf474695e5d197726b4200) Thanks [@julianiff](https://github.com/julianiff)! - feat: adjust parser to check for themeAction

## 5.8.7

### Patch Changes

-   [#1186](https://github.com/Frontify/brand-sdk/pull/1186) [`38d23da`](https://github.com/Frontify/brand-sdk/commit/38d23da894b2635008368351b19ffb81dc13caa5) Thanks [@julianiff](https://github.com/julianiff)! - chore: remove uuid and url params

## 5.8.6

### Patch Changes

-   [#1184](https://github.com/Frontify/brand-sdk/pull/1184) [`c04731a`](https://github.com/Frontify/brand-sdk/commit/c04731a9ca6be05773cd2c662d05d785b0ef56e0) Thanks [@julianiff](https://github.com/julianiff)! - chore: update zod

## 5.8.5

### Patch Changes

-   [#1175](https://github.com/Frontify/brand-sdk/pull/1175) [`c0d2426`](https://github.com/Frontify/brand-sdk/commit/c0d24263857b030e4b79b4222c18d5a37f727bd8) Thanks [@julianiff](https://github.com/julianiff)! - fix: add explicit cors

## 5.8.4

### Patch Changes

-   [#1161](https://github.com/Frontify/brand-sdk/pull/1161) [`aa17750`](https://github.com/Frontify/brand-sdk/commit/aa17750efa88b1e362ff05598bd761246fcb98b2) Thanks [@julianiff](https://github.com/julianiff)! - chore: update to latest app-bridge versions

## 5.8.3

### Patch Changes

-   [#1157](https://github.com/Frontify/brand-sdk/pull/1157) [`17eb433`](https://github.com/Frontify/brand-sdk/commit/17eb433a13247c217a048a05a7a0935e4fc77b1f) Thanks [@imoutaharik](https://github.com/imoutaharik)! - Small improvements generating gitignore files

## 5.8.2

### Patch Changes

-   [#1151](https://github.com/Frontify/brand-sdk/pull/1151) [`3686e43`](https://github.com/Frontify/brand-sdk/commit/3686e438acebb661846bf3637cfefcf9c14bb5f1) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - feat(templates): add zustand as peerdependency

## 5.8.1

### Patch Changes

-   [#1149](https://github.com/Frontify/brand-sdk/pull/1149) [`dab919f`](https://github.com/Frontify/brand-sdk/commit/dab919f9fb4e70255b097f69c22c8896d356c000) Thanks [@imoutaharik](https://github.com/imoutaharik)! - fix: gitignore file generated on every folder level

## 5.8.0

### Minor Changes

-   [#1139](https://github.com/Frontify/brand-sdk/pull/1139) [`17de2c8`](https://github.com/Frontify/brand-sdk/commit/17de2c8a6365ddd00c67072e336e8710a8d305d3) Thanks [@julianiff](https://github.com/julianiff)! - chore: remove experimental flag from create command

### Patch Changes

-   [#1141](https://github.com/Frontify/brand-sdk/pull/1141) [`9d3e830`](https://github.com/Frontify/brand-sdk/commit/9d3e830f9a35058c2507aa6587106ecb4ac72a5d) Thanks [@julianiff](https://github.com/julianiff)! - fix: update to be able to use strings

## 5.7.11

### Patch Changes

-   [#1137](https://github.com/Frontify/brand-sdk/pull/1137) [`8823fcb`](https://github.com/Frontify/brand-sdk/commit/8823fcb84f658bcecbba89944173e4dae1963048) Thanks [@imoutaharik](https://github.com/imoutaharik)! - Add .gitignore file while creating an extension

## 5.7.10

### Patch Changes

-   [#1134](https://github.com/Frontify/brand-sdk/pull/1134) [`d40385a`](https://github.com/Frontify/brand-sdk/commit/d40385a70168b566a4d41651b62c34b70bd16b79) Thanks [@julianiff](https://github.com/julianiff)! - feat: add assetBulkActions to manifest

## 5.7.9

### Patch Changes

-   [#1122](https://github.com/Frontify/brand-sdk/pull/1122) [`972ee33`](https://github.com/Frontify/brand-sdk/commit/972ee334da15cfe98c04d0ce8de87ea872b70408) Thanks [@julianiff](https://github.com/julianiff)! - feat: add guideline to verifier

-   [#1119](https://github.com/Frontify/brand-sdk/pull/1119) [`699aec3`](https://github.com/Frontify/brand-sdk/commit/699aec3fa7de03b5d0aa781e9ed09e61b79d7806) Thanks [@julianiff](https://github.com/julianiff)! - chore: update templates

## 5.7.8

### Patch Changes

-   [#1112](https://github.com/Frontify/brand-sdk/pull/1112) [`e8a4286`](https://github.com/Frontify/brand-sdk/commit/e8a4286f09cd054e1bdfdc43ded09fe505c77cb4) Thanks [@julianiff](https://github.com/julianiff)! - chore(platform-apps): adjust CLI templates

## 5.7.7

### Patch Changes

-   [#1108](https://github.com/Frontify/brand-sdk/pull/1108) [`40ed6e8`](https://github.com/Frontify/brand-sdk/commit/40ed6e8e89a7cce7ced862ed9c53cf5576546bf8) Thanks [@julianiff](https://github.com/julianiff)! - feat: add scopes validator

## 5.7.6

### Patch Changes

-   [#1101](https://github.com/Frontify/brand-sdk/pull/1101) [`db195d8`](https://github.com/Frontify/brand-sdk/commit/db195d840df78067d2be008b6686a22546fcbfb4) Thanks [@ragi96](https://github.com/ragi96)! - chore: bump `@frontify/fondue` to `12.2.6`

-   [#1100](https://github.com/Frontify/brand-sdk/pull/1100) [`e6a9db1`](https://github.com/Frontify/brand-sdk/commit/e6a9db1969b91f520521b83a61317515948bfa5e) Thanks [@julianiff](https://github.com/julianiff)! - chore: update templates

## 5.7.5

### Patch Changes

-   [#1088](https://github.com/Frontify/brand-sdk/pull/1088) [`220e38e`](https://github.com/Frontify/brand-sdk/commit/220e38ee70a75284ded46dda81285e00df8e68f3) Thanks [@julianiff](https://github.com/julianiff)! - feat(PlatformApp): adjust build to be a folder

## 5.7.4

### Patch Changes

-   [#1002](https://github.com/Frontify/brand-sdk/pull/1002) [`1893f2f`](https://github.com/Frontify/brand-sdk/commit/1893f2fb6123d381c273ae774cd64d5c19eefed9) Thanks [@anxobotana](https://github.com/anxobotana)! - feat: add appBridgeTheme support

## 5.7.3

### Patch Changes

-   [#1010](https://github.com/Frontify/brand-sdk/pull/1010) [`47883ea`](https://github.com/Frontify/brand-sdk/commit/47883ea7eb04599d91403ec32af58dff973942cb) Thanks [@julianiff](https://github.com/julianiff)! - chore: update platform app templates

## 5.7.2

### Patch Changes

-   [#989](https://github.com/Frontify/brand-sdk/pull/989) [`9155ed9`](https://github.com/Frontify/brand-sdk/commit/9155ed91c27c1aa6830600d8cf8003be46fddd20) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - feat(templates): add tailwind preset to template

## 5.7.1

### Patch Changes

-   [#968](https://github.com/Frontify/brand-sdk/pull/968) [`6d0c3dd`](https://github.com/Frontify/brand-sdk/commit/6d0c3dd22ffdf15d2c04b8fb6a57cef65e3f0001) Thanks [@julianiff](https://github.com/julianiff)! - chore: update templates

## 5.7.0

### Minor Changes

-   [#955](https://github.com/Frontify/brand-sdk/pull/955) [`739a7a5`](https://github.com/Frontify/brand-sdk/commit/739a7a51515b78f2732d486673c824166369fcfc) Thanks [@julianiff](https://github.com/julianiff)! - feat: add additional build step for platform Apps to also serve settings while in development mode

## 5.6.19

### Patch Changes

-   [#945](https://github.com/Frontify/brand-sdk/pull/945) [`c095277`](https://github.com/Frontify/brand-sdk/commit/c0952770c001fb1ea4dc20996ff3c90ec2499d73) Thanks [@julianiff](https://github.com/julianiff)! - feat: add new property allowedHosts to manifest

-   [#943](https://github.com/Frontify/brand-sdk/pull/943) [`0814fc2`](https://github.com/Frontify/brand-sdk/commit/0814fc2aefbb69074a119a59ae3f16c1d8f8afd0) Thanks [@julianiff](https://github.com/julianiff)! - chore: bump dependency `@frontify/frontify-cli` to `^5.6.19`, `@frontify/fondue` to `^12.1.2`and `@frontify/app-bridge` to `4.0.0-alpha.29` for the templates .

## 5.6.18

### Patch Changes

-   [#931](https://github.com/Frontify/brand-sdk/pull/931) [`a005421`](https://github.com/Frontify/brand-sdk/commit/a00542163dce5b4034af362bbc6aeb8e2ba86474) Thanks [@julianiff](https://github.com/julianiff)! - fix: change regex to be more restrictive

-   [#935](https://github.com/Frontify/brand-sdk/pull/935) [`3ca09bb`](https://github.com/Frontify/brand-sdk/commit/3ca09bb3b248a0ce27f49e8548821626ff609410) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - fix: add `@type/node` in the platform app templates

-   [#936](https://github.com/Frontify/brand-sdk/pull/936) [`b90ad75`](https://github.com/Frontify/brand-sdk/commit/b90ad75b7f196456358476f17a35e0c0959a788d) Thanks [@julianiff](https://github.com/julianiff)! - chore: Limit secret length

## 5.6.17

### Patch Changes

-   [#907](https://github.com/Frontify/brand-sdk/pull/907) [`f824d37`](https://github.com/Frontify/brand-sdk/commit/f824d371ed6fb8f46a22ca39d2a8e211a9fb4ca8) Thanks [@SamCreasey](https://github.com/SamCreasey)! - chore: bump `@frontify/fondue` to `12.0.10`

## 5.6.16

### Patch Changes

-   [#892](https://github.com/Frontify/brand-sdk/pull/892) [`fe3323c`](https://github.com/Frontify/brand-sdk/commit/fe3323ccb4c6b9c18bc5eee9564b3468e645fa4d) Thanks [@ragi96](https://github.com/ragi96)! - chore: bump `vite` to `5.2.10`

## 5.6.15

### Patch Changes

-   [#890](https://github.com/Frontify/brand-sdk/pull/890) [`c7712e8`](https://github.com/Frontify/brand-sdk/commit/c7712e84ec90b6db1b23a23c56db63ed90d812bc) Thanks [@ragi96](https://github.com/ragi96)! - chore: bump `@frontify/fondue` to `12.0.7`

## 5.6.14

### Patch Changes

-   [#862](https://github.com/Frontify/brand-sdk/pull/862) [`d6f716d`](https://github.com/Frontify/brand-sdk/commit/d6f716d759841e9fa5f0cc08526f65fb210f557e) Thanks [@julianiff](https://github.com/julianiff)! - feat: add secret and endpoint restrictions

## 5.6.13

### Patch Changes

-   [#853](https://github.com/Frontify/brand-sdk/pull/853) [`d980eb3`](https://github.com/Frontify/brand-sdk/commit/d980eb367062b4c4cd6416f852408da4f13c74ab) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - chore: update dependencies in CLI and templates

-   [#853](https://github.com/Frontify/brand-sdk/pull/853) [`d980eb3`](https://github.com/Frontify/brand-sdk/commit/d980eb367062b4c4cd6416f852408da4f13c74ab) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - chore: update eslint and lint fix all files

-   [#853](https://github.com/Frontify/brand-sdk/pull/853) [`d980eb3`](https://github.com/Frontify/brand-sdk/commit/d980eb367062b4c4cd6416f852408da4f13c74ab) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - feat: add `type: module` for ESM

-   [#857](https://github.com/Frontify/brand-sdk/pull/857) [`7d818d8`](https://github.com/Frontify/brand-sdk/commit/7d818d88eb5b18da2015c3a9f823350e507be3be) Thanks [@ragi96](https://github.com/ragi96)! - chore: bump `@frontify/fondue` to `12.0.0-beta.427`

-   [#855](https://github.com/Frontify/brand-sdk/pull/855) [`bcfe9ab`](https://github.com/Frontify/brand-sdk/commit/bcfe9abea8872b8341b053159827a953bdbea16c) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - chore: bump dependencies

## 5.6.12

### Patch Changes

-   [#846](https://github.com/Frontify/brand-sdk/pull/846) [`137605b`](https://github.com/Frontify/brand-sdk/commit/137605b4600bf2b8dbb1cc3921cef8f948936704) Thanks [@julianiff](https://github.com/julianiff)! - fix: update naming to fit network endpoints naming

## 5.6.11

### Patch Changes

-   [#827](https://github.com/Frontify/brand-sdk/pull/827) [`f3a7dc2`](https://github.com/Frontify/brand-sdk/commit/f3a7dc24090fec27ee2d5a780131bc1a2feb2d24) Thanks [@ragi96](https://github.com/ragi96)! - feat: adds validator for the proxyNetworkCall

## 5.6.10

### Patch Changes

-   [#812](https://github.com/Frontify/brand-sdk/pull/812) [`67b5ca1`](https://github.com/Frontify/brand-sdk/commit/67b5ca134b86ccddd0d2ab8a36b5b08261a4d9b3) Thanks [@julianiff](https://github.com/julianiff)! - feat: add manifest secret key validator

-   [#815](https://github.com/Frontify/brand-sdk/pull/815) [`17491e9`](https://github.com/Frontify/brand-sdk/commit/17491e923d9b66d158ee03003b3ac47899e6423f) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - chore: bump fondue to 12.0.0-beta.415

## 5.6.9

### Patch Changes

-   [#803](https://github.com/Frontify/brand-sdk/pull/803) [`b4a72a2`](https://github.com/Frontify/brand-sdk/commit/b4a72a23c7ea5aa65beb1b264fb36930c0493ba1) Thanks [@SamCreasey](https://github.com/SamCreasey)! - chore: bump @frontify/fondue to ^12.0.0-beta.411

## 5.6.8

### Patch Changes

-   [#800](https://github.com/Frontify/brand-sdk/pull/800) [`7e83e75`](https://github.com/Frontify/brand-sdk/commit/7e83e75243fdbfc5379be3bdf15c210039c4459c) Thanks [@SamCreasey](https://github.com/SamCreasey)! - chore: bump @frontify/fondue to 12.0.0-beta.410

## 5.6.7

### Patch Changes

-   [#796](https://github.com/Frontify/brand-sdk/pull/796) [`d24dcf3`](https://github.com/Frontify/brand-sdk/commit/d24dcf3fd78a871229e64b82690084ccfbd521ce) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - chore: bump fondue

## 5.6.6

### Patch Changes

-   [#750](https://github.com/Frontify/brand-sdk/pull/750) [`8b4ded2`](https://github.com/Frontify/brand-sdk/commit/8b4ded214bd781c5aa3c917121bc013f4262da32) Thanks [@fulopdaniel](https://github.com/fulopdaniel)! - chore: bump fondue

## 5.6.5

### Patch Changes

-   [`de53c69`](https://github.com/Frontify/brand-sdk/commit/de53c69b43e3f0a9b245cc2b193d6edef390dc00) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Fix broken build produced in `dev` branch

## 5.6.4

### Patch Changes

-   [`b0424c0`](https://github.com/Frontify/brand-sdk/commit/b0424c0a6dc1beef011c0d32124f53aed2e2a4b7) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update dependencies

-   [#788](https://github.com/Frontify/brand-sdk/pull/788) [`db5151e`](https://github.com/Frontify/brand-sdk/commit/db5151eccbee139fc086ad7d34b7ef832095bb2f) Thanks [@ragi96](https://github.com/ragi96)! - Fix: adjust templates

## 5.6.3

### Patch Changes

-   [#766](https://github.com/Frontify/brand-sdk/pull/766) [`3775b46`](https://github.com/Frontify/brand-sdk/commit/3775b4651b6d700e7179a360190a92e7f0fe51e6) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update dependencies

## 5.6.2

### Patch Changes

-   [#760](https://github.com/Frontify/brand-sdk/pull/760) [`6493f06`](https://github.com/Frontify/brand-sdk/commit/6493f06b934f2ea815fadda3aaf74a7ee76ec60c) Thanks [@julianiff](https://github.com/julianiff)! - chore: update sample apps

## 5.6.1

### Patch Changes

-   [#732](https://github.com/Frontify/brand-sdk/pull/732) [`8395479`](https://github.com/Frontify/brand-sdk/commit/83954793533e63a67ee02cb94f24095cd4119e36) Thanks [@julianiff](https://github.com/julianiff)! - feat: adjust serve and compile command

## 5.6.0

### Minor Changes

-   [#724](https://github.com/Frontify/brand-sdk/pull/724) [`b6c65ba`](https://github.com/Frontify/brand-sdk/commit/b6c65bafa134d8de07fbf990f27462f3005ea744) Thanks [@floriangaechter](https://github.com/floriangaechter)! - feat: add the option to deploy with token
    -   `-i, --instance <instanceUrl>`: url of the Frontify instance
    -   `-t, --token <accessToken>`: the access token to authenticate with the Frontify instance

### Patch Changes

-   [#719](https://github.com/Frontify/brand-sdk/pull/719) [`4a676dc`](https://github.com/Frontify/brand-sdk/commit/4a676dcccc90dd56ba63cc75b97eea03b534177e) Thanks [@floriangaechter](https://github.com/floriangaechter)! - fix: Path handling on windows

-   [#726](https://github.com/Frontify/brand-sdk/pull/726) [`935c591`](https://github.com/Frontify/brand-sdk/commit/935c591b83865e3a4eaa5bab472861d6a5656a4d) Thanks [@ragi96](https://github.com/ragi96)! - fix: nested template literals and also some typos

## 5.5.9

### Patch Changes

-   [#701](https://github.com/Frontify/brand-sdk/pull/701) [`a84f65c`](https://github.com/Frontify/brand-sdk/commit/a84f65c16678bf8fae07416971e0262aadd230dc) Thanks [@julianiff](https://github.com/julianiff)! - feat: add title to manifest.json of platform Apps

## 5.5.8

### Patch Changes

-   [#676](https://github.com/Frontify/brand-sdk/pull/676) [`e6e2abd`](https://github.com/Frontify/brand-sdk/commit/e6e2abd0050c81ebff79e282e23c1fcf45ee4aea) Thanks [@julianiff](https://github.com/julianiff)! - chore: update cli version of templates

## 5.5.7

### Patch Changes

-   [#674](https://github.com/Frontify/brand-sdk/pull/674) [`d7385ea`](https://github.com/Frontify/brand-sdk/commit/d7385ea6ff2c034e47b5d9727eae73600522bb2f) Thanks [@julianiff](https://github.com/julianiff)! - chore: update manifest

-   [#670](https://github.com/Frontify/brand-sdk/pull/670) [`f28dd67`](https://github.com/Frontify/brand-sdk/commit/f28dd67dd2d5058a10e8420252ba213a1d3d62cd) Thanks [@julianiff](https://github.com/julianiff)! - chore: add optional to assetAction

-   [#673](https://github.com/Frontify/brand-sdk/pull/673) [`1bd6524`](https://github.com/Frontify/brand-sdk/commit/1bd6524a9b7b9021d1173c16f984c7944a628867) Thanks [@julianiff](https://github.com/julianiff)! - chore: change naming to workspace

## 5.5.6

### Patch Changes

-   [#668](https://github.com/Frontify/brand-sdk/pull/668) [`e8bf308`](https://github.com/Frontify/brand-sdk/commit/e8bf308262124356a0d13b8bf251fb208de7f19f) Thanks [@julianiff](https://github.com/julianiff)! - chore: fix css and js filename exchanged

## 5.5.5

### Patch Changes

-   [#664](https://github.com/Frontify/brand-sdk/pull/664) [`5cf77ee`](https://github.com/Frontify/brand-sdk/commit/5cf77eefad4fceea1baed23cd5750c4d95fd91cc) Thanks [@julianiff](https://github.com/julianiff)! - fix: platform app compiler

## 5.5.4

### Patch Changes

-   [#645](https://github.com/Frontify/brand-sdk/pull/645) [`0e34987`](https://github.com/Frontify/brand-sdk/commit/0e349871c67c8c5260c6456af1af2aec58ab6e2e) Thanks [@julianiff](https://github.com/julianiff)! - feat: add manifest verification step

## 5.5.3

### Patch Changes

-   [#642](https://github.com/Frontify/brand-sdk/pull/642) [`913e697`](https://github.com/Frontify/brand-sdk/commit/913e697be0e37e734cf098cca41803ee86307cbf) Thanks [@julianiff](https://github.com/julianiff)! - chore: move into common create folder

## 5.5.2

### Patch Changes

-   [#621](https://github.com/Frontify/brand-sdk/pull/621) [`e86676e`](https://github.com/Frontify/brand-sdk/commit/e86676e98cb8e1f35205804069b2a9a8ac1f69aa) Thanks [@ragi96](https://github.com/ragi96)! - chore: templates using stable version of app-bridge

-   [#636](https://github.com/Frontify/brand-sdk/pull/636) [`1dbc48e`](https://github.com/Frontify/brand-sdk/commit/1dbc48e9b8421a893d0b2da8f17ac201abc2b113) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update dependencies

## 5.5.1

### Patch Changes

-   [#630](https://github.com/Frontify/brand-sdk/pull/630) [`d5635c2`](https://github.com/Frontify/brand-sdk/commit/d5635c2fa24a39d09e62708674888de27dade290) Thanks [@floriangaechter](https://github.com/floriangaechter)! - Show more information when login fails

## 5.5.0

### Minor Changes

-   [#623](https://github.com/Frontify/brand-sdk/pull/623) [`22b7a0b`](https://github.com/Frontify/brand-sdk/commit/22b7a0b007981fac0c1b3d838a644232acc21e85) Thanks [@ragi96](https://github.com/ragi96)! - feat: adds the appBridge version to the block bundle

## 5.4.1

### Patch Changes

-   [#607](https://github.com/Frontify/brand-sdk/pull/607) [`e3ea35d`](https://github.com/Frontify/brand-sdk/commit/e3ea35dc3c3433b5d09712463534b681eef718f9) Thanks [@julianiff](https://github.com/julianiff)! - chore: update app-bridge version

-   [#610](https://github.com/Frontify/brand-sdk/pull/610) [`49958e4`](https://github.com/Frontify/brand-sdk/commit/49958e4c1fb7caef2ea2394fef0966625f6e4804) Thanks [@ragi96](https://github.com/ragi96)! - fix: never ignore manifest.json on deploy"

-   [#608](https://github.com/Frontify/brand-sdk/pull/608) [`6659cbf`](https://github.com/Frontify/brand-sdk/commit/6659cbff1e6d84809cb6637e08b2960ad7d4d315) Thanks [@julianiff](https://github.com/julianiff)! - chore: update frontify-cli in templates

-   [#614](https://github.com/Frontify/brand-sdk/pull/614) [`b571cbf`](https://github.com/Frontify/brand-sdk/commit/b571cbf86a0d0ebc47aead17bb51edc407dd3196) Thanks [@floriangaechter](https://github.com/floriangaechter)! - Fix: move eslint ignore information to .eslintrc and fix a typo

-   [#615](https://github.com/Frontify/brand-sdk/pull/615) [`d68cabc`](https://github.com/Frontify/brand-sdk/commit/d68cabcc7a6b95ad5194ae374779d1ef10dcc130) Thanks [@julianiff](https://github.com/julianiff)! - chore: change from dev to serve

## 5.4.0

### Minor Changes

-   [#600](https://github.com/Frontify/brand-sdk/pull/600) [`4599249`](https://github.com/Frontify/brand-sdk/commit/45992493e16789688e3447fe0cf1d2feb9f3fcea) Thanks [@julianiff](https://github.com/julianiff)! - feat: add platform App cli deploy command

-   [#596](https://github.com/Frontify/brand-sdk/pull/596) [`e3a7a94`](https://github.com/Frontify/brand-sdk/commit/e3a7a942a5c77e57525c7f232156811b9115cbf4) Thanks [@julianiff](https://github.com/julianiff)! - feat: add platform app to CLI and add a sample-app

### Patch Changes

-   [#604](https://github.com/Frontify/brand-sdk/pull/604) [`bec5207`](https://github.com/Frontify/brand-sdk/commit/bec52077c52a9c03648274e5ea3caf2eac5f7c45) Thanks [@floriangaechter](https://github.com/floriangaechter)! - Fix deprecated dropdown types in templates

-   [#599](https://github.com/Frontify/brand-sdk/pull/599) [`6332d4e`](https://github.com/Frontify/brand-sdk/commit/6332d4e64cd30ac1dbb38c24cf14cebfc5e62820) Thanks [@julianiff](https://github.com/julianiff)! - feat: add flag to run serve as a platformApp

## 5.3.17

### Patch Changes

-   [`3c1e752`](https://github.com/Frontify/brand-sdk/commit/3c1e7520967c5055c944a0f1afe6b41e046dcdd8) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update dependencies

## 5.3.16

### Patch Changes

-   [`22684e3`](https://github.com/Frontify/brand-sdk/commit/22684e358fd2b073790a0959606c6a5d44e35c4e) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update dependencies

## 5.3.15

### Patch Changes

-   [`fa969e9`](https://github.com/Frontify/brand-sdk/commit/fa969e90c980411273ff3c8c6f015b303fd59fe3) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update dependencies

## 5.3.14

### Patch Changes

-   [`af7d797`](https://github.com/Frontify/brand-sdk/commit/af7d797e12d66c8af60df70c8bf9505f3459cd1f) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update dependencies

-   [#467](https://github.com/Frontify/brand-sdk/pull/467) [`7f4717f`](https://github.com/Frontify/brand-sdk/commit/7f4717f62cbb3a0904dfd91fcf809bb14e1e8b20) Thanks [@floriangaechter](https://github.com/floriangaechter)! - feat: add info message in case browser window couldn't be opened automatically

## 5.3.13

### Patch Changes

-   [`4b9ea6a`](https://github.com/Frontify/brand-sdk/commit/4b9ea6a27b787d0282eb11dc70cece1c597f8b65) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update templates dependencies

## 5.3.12

### Patch Changes

-   [`caecf03`](https://github.com/Frontify/brand-sdk/commit/caecf03ffd52a07cd1c846f4a99f9736fef76b76) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update dependencies

-   [`4c88c23`](https://github.com/Frontify/brand-sdk/commit/4c88c23a261e3cd1837cdd70d9e96062ce1a5a4b) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update dependencies in templates

-   [`2179c95`](https://github.com/Frontify/brand-sdk/commit/2179c95e787d89d1e75671d394b4dde61673638d) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update App Bridge

## 5.3.11

### Patch Changes

-   [`57228f5`](https://github.com/Frontify/brand-sdk/commit/57228f557c20f2a2a291ecabc560a8e7c1bb0e41) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update deps

## 5.3.10

### Patch Changes

-   [`c38bfa8`](https://github.com/Frontify/brand-sdk/commit/c38bfa8fa65170ea56d078abcfecbadc2167b39b) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update deps template and remove lock file

-   [`c38bfa8`](https://github.com/Frontify/brand-sdk/commit/c38bfa8fa65170ea56d078abcfecbadc2167b39b) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Fix use correct package name

-   [`440e463`](https://github.com/Frontify/brand-sdk/commit/440e463326fb55dabc28dba346e1ec2e6ee03450) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update dependencies

## 5.3.9

### Patch Changes

-   [`f6fcc6e`](https://github.com/Frontify/brand-sdk/commit/f6fcc6ec3a4bd56ae8c43718079d5d78dc755a9f) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update dependencies

-   [`bc9c16c`](https://github.com/Frontify/brand-sdk/commit/bc9c16c69ca26eb8c87edd6eeb559fc050d52a31) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Typos in errors

-   [`f0efea8`](https://github.com/Frontify/brand-sdk/commit/f0efea87d161f9e6cda668399d4bd7420303fe5a) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Error message when deploying and not logged in

## 5.3.8

### Patch Changes

-   [`b334c60`](https://github.com/Frontify/brand-sdk/commit/b334c60c33900a65739686d5c581c36fbcfe8498) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update dependencies

## 5.3.7

### Patch Changes

-   [`787f147`](https://github.com/Frontify/brand-sdk/commit/787f147fa56ad16c53da68061632936d6756276e) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update `vite-plugin-externals` because of broken exports

-   [#335](https://github.com/Frontify/brand-sdk/pull/335) [`8d692d1`](https://github.com/Frontify/brand-sdk/commit/8d692d16594f4c2fcd2c5db6dd71c2b6946eecb7) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Fix path issue on Windows when deploying the app

-   [`10b2d28`](https://github.com/Frontify/brand-sdk/commit/10b2d2875170c57c5f8bdc155a1589ef4e1a57fd) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Improve Http Client error handling

-   [`528f81b`](https://github.com/Frontify/brand-sdk/commit/528f81bc02c36157c7e77971102f68e31f27714b) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Remove extra css module file in tailwind template

-   [`c1275a6`](https://github.com/Frontify/brand-sdk/commit/c1275a6c094cb0ca3567d7fd7e3d01e258f2b09f) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update errors messages

-   [`60627d5`](https://github.com/Frontify/brand-sdk/commit/60627d51ce04645b3df72d8b0dff281675bd6508) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Use module resolution `node16`

-   [`0198626`](https://github.com/Frontify/brand-sdk/commit/0198626b9d8e49f31d861a05e15ca6e59d349b59) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update dependencies

## 5.3.6

### Patch Changes

-   [`b9a3f51`](https://github.com/Frontify/brand-sdk/commit/b9a3f513c957a0fd604d926d87fe221af2337681) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update dependencies

-   [`45653fa`](https://github.com/Frontify/brand-sdk/commit/45653faaf4168517ccbb3a9775bbf88871149692) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update dependencies

## 5.3.5

### Patch Changes

-   [`d955377`](https://github.com/Frontify/brand-sdk/commit/d955377f1a6f115dac3cad8513627973c7bf428f) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update dependencies

## 5.3.4

### Patch Changes

-   [#299](https://github.com/Frontify/brand-sdk/pull/299) [`187466a`](https://github.com/Frontify/brand-sdk/commit/187466ae50c08f4abf5d0b257951ccf083d6344d) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update to Vite 4 and TS 4.9

-   [`e47c574`](https://github.com/Frontify/brand-sdk/commit/e47c5747ab1041a62dc880fa92436b8ab464bfef) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update dependencies

## 5.3.3

### Patch Changes

-   [`4063217`](https://github.com/Frontify/brand-sdk/commit/4063217a946f0896f7dd3aacbc0b21f4c355b21c) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update dependencies

## 5.3.2

### Patch Changes

-   [`6637b3d`](https://github.com/Frontify/brand-sdk/commit/6637b3d8ca27680007d8078095c72ae3b83660ae) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Fix `block create` command

-   [`a03d515`](https://github.com/Frontify/brand-sdk/commit/a03d515bef69d2f7aff64bc56bcdc89f3e90fcd9) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update templates dependencies

## 5.3.1

### Patch Changes

-   [`b3ded3b`](https://github.com/Frontify/brand-sdk/commit/b3ded3b5c3d9ea036008fb09bca96e89fdc94598) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Aligned templates to the same example

-   [`40e4285`](https://github.com/Frontify/brand-sdk/commit/40e428512b5eecd82a6d31adf40f5f53c0025994) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Update templates package json

## 5.3.0

### Minor Changes

-
-   [#274](https://github.com/Frontify/frontify-cli/pull/274) [`c0095fc`](https://github.com/Frontify/frontify-cli/commit/c0095fc46d5dd95e7fd91779be586756f3a7dc0e) Thanks [@SamuelAlev](https://github.com/SamuelAlev)! - Add template to CLI creation
