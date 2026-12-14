# @cutticat/payload-guide plugin structure

> File and directory organization of the published `@cutticat/payload-guide` package
> (`packages/plugin`).

## Contents

- [Overview](#overview)
- [Package directory](#package-directory)
- [Library](#library)
- [Configuration](#configuration)

## Overview

ESM TypeScript library built with [tsdown](https://tsdown.dev/). Two entries:

- **`.`** — the core (reader, renderer, section model) and the plugin (`guidePlugin`, options,
  access checks, translations). Node only: the config and `payload generate:importmap` load it
  without RSC or `@payloadcms/ui`
- **`./components/server`** — `View`, `NavLink` and `GuideSectionContent` for the Payload import
  map

Markdown is parsed and rendered on the server only (mdast → hast → React in RSC). No parser code
reaches the client bundle: the guide has no client components of its own and uses Payload's
`Button` and `Link`.

## Package directory

- `packages/plugin/`
  - `lib/` — library source
    - `index.ts` — entry `.`, re-exports `core/` and `plugin/`
    - `core/` — the guide without Payload UI: plain data, contracts and their implementations
      - `Guide.ts` — what a reader returns: sections and problems
      - `GuideProblem/`, `GuideSection/` — a model type in `type.ts`, its functions in
        `functions.ts` (`formatGuideProblem`; `guideSectionAnchor`, `selectSections`) and, for
        `GuideSection`, its schema in `schemas.ts` (`GuideSectionIdSchema`). A type becomes
        such a folder once it has functions or schemas; `Guide` is a type only, so it stays a
        file
      - `preprocessing/` — `GuidePreprocessor`, `VariablesGuidePreprocessor` and
        `HandlebarsGuidePreprocessor`
      - `reading/` — `GuideReader` and `FrontmatterFilesGuideReader`
      - `rendering/` — `GuideRenderer`, `MarkdownGuideRenderer`, `GuideElements`;
        `GuideRenderContext/` holds the context type and `guideRenderContext`, laid out as a
        model folder
    - `plugin/` — the Payload plugin
      - `plugin.ts` — `guidePlugin`
      - `constants.ts` — slug, view key and path
      - `consistency.ts` — `consistencyProblems`: unknown languages and `access.section` keys,
        logged by the view; not exported
      - `options/` — `schemas/PluginOptions.ts` (`PluginOptionsSchema` and its types) and
        `functions.ts` (`storePluginOptions`, `readPluginOptions`)
      - `access/` — `functions.ts` (`canReadGuide`, `canReadSection`) and `schemas/`:
        `PluginAccess.ts`, the rules of the whole guide in `common/` (`AccessRule`,
        `AccessFunction`) and of sections in `sections/` (`SectionAccessRule`,
        `SectionAccessMap`, `SectionAccessFunction`)
      - `i18n/` — `guideTranslations` (`@cutticat/payload-i18n`) and one JSON file per Payload
        language
    - `internal/` — helpers shared by the modules, not exported
      - `errors.ts` — `errorMessage`
      - `schemas.ts` — `functionSchema`, `implementationSchema`
    - `components/server/` — a component with its own files (styles, inner components) is a
      folder with `index.tsx`, the component itself rather than a barrel, and `index.css`; a
      component of one file is `<Name>.tsx`
      - `View/` — the page: layout, table of contents, sections
      - `NavLink.tsx` — the sidebar link
      - `GuideSectionContent/` — maps a section tree to React. Inside, not exported: the
        components of the `guide-*` elements (`GuideAlert/`, `GuideActions/`, `GuideAction.tsx`),
        the replacements of standard `a` and `table` (`GuideLink.tsx`, `GuideTable/`),
        `GuideElementProps.ts` (their props) and `links.ts` (`isAppPath`)
      - `css.d.ts` — lets TypeScript import CSS
    - `components/client/` — empty for now (`.gitkeep`); client components, such as media in
      sections, go here
  - `tests/` — Node.js test runner, native type stripping; mirrors `lib/` (`core/`, `plugin/`,
    `internal/`), and a test imports the file it tests, not its barrel. Components import
    `@payloadcms/ui`, which plain Node cannot load, so they are checked in the playground
    - `fixtures/temporary.ts` — `temporaryGuide`: a guide directory removed after the test
  - `dist/` — build artifacts (generated, not committed)
  - `documents/` — package STRUCTURE and SCRIPTS (not published; `files` is `dist/**` only)
  - `screenshots/` — guide page linked from the README (not published; `md-url-map pack` points
    the link at the GitFlic raw file in the packed README)
  - `README.md` — npm package readme
  - `.gitignore` — ignores the packed `LICENSE.txt`
  - `LICENSE.txt` — copied from the git root at `prepack` (gitignored)
  - `package.json`
  - `tsconfig.json`
  - `tsconfig.build.json`
  - `tsdown.config.ts`

## Library

- **Core and plugin.** The core knows sections, Markdown and links but not Payload UI, so it runs
  and is tested in plain Node. The plugin layer turns options into a reader and a renderer and
  stores them in `config.custom`; `View` and `NavLink` read them back with `readPluginOptions`,
  so options never travel through `serverProps`
- **Reading.** A `GuideReader` returns every section of every language and the `problems` it
  skipped; it throws only when its signal aborts. `FrontmatterFilesGuideReader` reads
  `<dir>/<language>/<file>` with a strict frontmatter schema, and a later directory replaces a
  section with the same language and id. `View` reads on every request, so an edited file shows
  up on reload, and logs the problems. `FrontmatterFilesGuideReader.ts` re-exports
  `FindFilesInDir` from `@cutticat/fs-extras` on purpose: it is the type of the `find` option,
  so a caller names it without depending on that package
- **Preprocessing.** An optional `GuidePreprocessor` changes the text of a whole guide after
  reading: `View` calls it on what the reader returned, so its problems are logged with the
  reader's. `VariablesGuidePreprocessor` fills in `{{ NAME }}` from `process.env` or given
  variables. `HandlebarsGuidePreprocessor` runs Handlebars, strict and without escaping by
  default, and caches compiled templates by text, keeping only the texts of the last call. Its
  default data is `process.env`, as with variables, so a guide moves between the two without
  edits
- **Rendering.** A `GuideRenderer` turns a section into hast: standard elements plus the custom
  `guide-*` elements of `GuideElements`. `MarkdownGuideRenderer` applies the guide rules there
  (top-level alerts, button rows, relative admin links, access, footnote ids), so they are tested
  as HTML without React. `GuideSectionContent` maps the tree to React with `toJsxRuntime` and Payload's
  `Button` and `Link`
- **Access.** `access.guide` closes the page and the nav link, `access.section` hides sections.
  The nav link builds a local request, because Payload does not pass `req` to nav components.
  Links to collections and globals follow the Payload `permissions` and `visibleEntities` of the
  page through `guideRenderContext`, not `access`
- **Styles.** Each component imports its own `index.css` in `@layer payload-default` with Payload
  CSS variables. Classes are BEM blocks `cutticat-guide`, `cutticat-guide-alert`,
  `cutticat-guide-actions`, `cutticat-guide-table`
- **i18n.** `guideTranslations` under `cutticat:guide`: `navLabel`, `contents`, `empty`, `alerts:*`

## Configuration

- **tsdown.config.ts** — one unbundled build for both entries, so `dist/` mirrors `lib/` and
  the components share the plugin's copy of the core instead of bundling their own: an
  `instanceof` across entries holds. CSS is injected as an import next to the component;
  `dynamicImportVarsPlugin` and `importGlobPlugin` turn the language `import()` into one import
  per file
- **tsconfig.json** — TypeScript 7, `module: nodenext`, React JSX, strict options, type stripping
  (`erasableSyntaxOnly`, `allowImportingTsExtensions`)
- **tsconfig.build.json** — `lib/` and the language JSON files only
