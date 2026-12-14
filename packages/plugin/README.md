# @cutticat/payload-guide

An editor guide inside the [Payload CMS](https://payloadcms.com/) 3 admin, written as Markdown
files in the site repository.

Payload has no place for "how to work with this admin" texts. A guide stored in a collection can be
edited or wiped by the same people who read it. A guide hardcoded in React components means one
object per phrase per language, and the moment sections collapse, the browser's find stops
working. This plugin reads plain Markdown files instead, shows them on one page in the admin
language, and lets a site built from a template replace or hide template sections without touching
template files.

![Guide page](./screenshots/view.png)

| Where | What to call |
| --- | --- |
| Payload config | `guidePlugin({ dirs, access })` in `plugins` |
| `next.config.ts` with `output: "standalone"` | `outputFileTracingIncludes` for the guide files |

## Contents

- [Installation](#installation)
- [Quick start](#quick-start)
- [Content](#content)
- [Configuration](#configuration)
- [Standalone builds](#standalone-builds)
- [Other sources and formats](#other-sources-and-formats)
- [API](#api)
- [Documentation](#documentation)
- [Requirements](#requirements)

## Installation

```bash
pnpm add @cutticat/payload-guide
```

Peers: `payload`, `@payloadcms/next`, `@payloadcms/translations`, `@payloadcms/ui` (Payload
3.88–3.x), `next` (the versions your `@payloadcms/next` accepts), `react`, `react-dom`.

## Quick start

```typescript
import path from "node:path"
import { fileURLToPath } from "node:url"
import { buildConfig } from "payload"
import { guidePlugin } from "@cutticat/payload-guide"

// This file is src/payload/config.ts: the project root is two levels up
const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")

export default buildConfig({
  // ...
  plugins: [guidePlugin({ dirs: [path.join(projectRoot, "guide")] })],
})
```

Run `payload generate:importmap`, then open **Guide** in the sidebar (`/admin/guide`).

## Content

Each section is one file: `<dir>/<language>/<section>.md`. The file name is the section id: the
key in the `access.section` map and, under the `cutticat-guide-` prefix, the page anchor
(`/admin/guide#cutticat-guide-prices`). An id is lowercase Latin letters and digits in words
joined by single hyphens (`opening-hours`); a file with another name is skipped with a warning.

- `guide/`
  - `en/`
    - `start.md`
    - `prices.md`
  - `ru/`
    - `start.md`
    - `prices.md`

A language directory may be a symbolic link, say to content shared by several sites; hidden
directories (`.git`) are not languages.

A section file:

```markdown
---
title: Prices
summary: How to change the price of a service.
order: 20
---

Rows appear on the site by creation date.

1. **Open services.** In the menu choose **Content → Services**.
2. **Change the price.** For example `5 000 AMD`.
3. **Save.** The change appears on the site right away.

> [!WARNING]
> A deleted service cannot be restored.

[Open services](collections/services)
```

- **Frontmatter**: `title` and `order` are required, `summary` is optional (a blank one counts as
  none). Any other key is an error, so a typo does not go unnoticed
- **Order**: ascending `order`, ties by id. Leave gaps (10, 20, 30) so that a site can put its own
  section between two template ones
- **Body**: GitHub Flavored Markdown with lists, tables, task lists, strikethrough, autolinks,
  `code`, **bold**, inline and reference links. Section headings inside a file start at `###`:
  the page title is `h1` and the section title is `h2`. Footnotes work within a section: their ids
  are the section anchor, `--` and the footnote id, so sections on one page do not clash. Raw HTML
  is dropped: an inline tag loses its markup and keeps its text, an HTML block disappears with its
  text
- **Images** are not supported yet. A relative image path resolves against the admin URL and
  does not load
- **Notes**: [GitHub alerts](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax#alerts):
  `> [!NOTE]`, `> [!TIP]`, `> [!IMPORTANT]`, `> [!WARNING]`, `> [!CAUTION]`, in any case, with
  the text on the next line as on GitHub. As on GitHub, an alert works only at the top level of
  a section: inside a list or another quote the marker stays text. The alert gets a title in the
  admin language, so its kind does not rely on color alone
- **Links**: a relative link (`collections/services`, `globals/settings`, `account`) leads into
  the admin and resolves against `routes.admin`, so the content does not change when the admin
  moves. A path from the root (`/blog`, `/admin/…` too) is a site path and stays as it is, so
  write admin links relative. To link another section, use its anchor:
  `[Prices](#cutticat-guide-prices)`
- **Links that do not open**: a scheme other than `http:`, `https:`, `mailto:` and `tel:`
  (`javascript:`), an empty link and a URL that does not parse (`https://`) are treated like a
  link the user cannot read (below)
- **Buttons**: a paragraph that holds only links becomes a row of Payload buttons, a bare URL on
  its own line included, at the top level of a section or in an alert. A link inside a sentence
  or a list item stays a link. Links to other sites open in a new tab, buttons too
- **Read access**: a link to a collection or global that the user cannot open disappears from a
  button row and turns into plain text inside a sentence, so one file serves every role
- **Language**: the admin interface language. A section missing in it comes from the admin
  `i18n.fallbackLanguage`
- **Find in page**: every section is expanded, so `Ctrl+F` / `Cmd+F` searches the whole guide

The read check is the one Payload applies to its list and document views: read permission (a
`Where` result counts) and a collection not hidden from the admin. A deeper path
(`collections/posts/1`, `collections/posts/create`) gets the check of its collection; access to
that document, the create permission and other admin paths (`account`) are not checked.

Every guide directory is read on every page view, so an edited file shows up on reload. Whatever
cannot be shown is skipped, and the rest of the guide still shows: a file with bad frontmatter or
a name that is not an id, an unreadable directory, a template error of a
[preprocessor](#preprocessor), a section the renderer fails on. Each goes to the Payload log in
one `Guide problems` warning, together with what no single file shows: a language directory the
admin panel does not have (`eng/` instead of `en/`) and an `access.section` key that names no
section.

## Configuration

```typescript
guidePlugin({
  dirs: [guideDir, guideSiteDir],
  access: { section: { users: isAdmin, map: false } },
})
```

### `dirs`

Content directories in override order. A file in a later directory replaces the file with the
same language and name from an earlier one. A site built from a template keeps the template
sections in `guide/` and its own in `guide-site/`: it adds sections, replaces template ones by
file name and never edits template files, so template updates merge without conflicts. A
directory that does not exist counts as empty, so `guide-site/` can stay in `dirs` before the
site has sections of its own.

Pass absolute paths: a relative one resolves against the working directory of the server
process, which differs between `next dev`, a build and a standalone server. Build them from
`import.meta.url` of a file at a known place, as in Quick start. With Turbopack such a path
points into `.next/standalone` in a standalone build, where the files are copied (see
[Standalone builds](#standalone-builds)).

### `access`

Who sees the guide. Both keys are optional and default to open:

- **`guide`** — gate for the whole guide: `boolean` or `({ req }) => boolean | Promise<boolean>`.
  Only `true` opens a gate: a function that returns `1` or an object keeps it closed. Closed
  gate: no nav link, the page answers with the admin 404
- **`section`** — gates for sections on an open page: `boolean` for every section, or one of two
  shapes:
  - a map `{ [sectionId]: gate }` with the same gates as `guide`; missing keys are readable, a
    key that is not an id fails the config
  - a function `({ req, sectionId }) => boolean | Promise<boolean>` called for every section, for
    apps where the id tells the level it needs

The nav link does not read the files to learn whether any section is left, so a user with every
section closed sees the empty-guide line. Close such users out with `guide`.

A site that does not need a template section closes it for everyone with `{ [id]: false }`
instead of deleting the file: the file stays and template updates merge cleanly.

Users of other auth collections never see the guide: Payload does not let them into the admin
panel.

```typescript
import type { PayloadRequest } from "payload"

const isAdmin = ({ req }: { req: PayloadRequest }): boolean => req.user?.role === "admin"
const isStaff = ({ req }: { req: PayloadRequest }): boolean => req.user?.role != null

guidePlugin({ dirs, access: { guide: isStaff, section: { users: isAdmin, server: isAdmin } } })

// Or by id: sections named `admin-*` for admins only
guidePlugin({
  dirs,
  access: {
    section: ({ req, sectionId }) => !sectionId.startsWith("admin-") || req.user?.role === "admin",
  },
})
```

### `preprocessor`

Changes section text between reading and rendering, in the title, the summary and the body. None
by default. Two come with the plugin, both reading `process.env` on every page view by default:

- `VariablesGuidePreprocessor` fills in `{{ NAME }}`. No dependencies, nothing else to learn
- `HandlebarsGuidePreprocessor` runs the text through [Handlebars](https://handlebarsjs.com):
  nested data, conditions, your helpers and partials

Every variable of `process.env` can reach the page, secrets included, so both suit guide files
that developers write. With a `reader` whose content editors write, pass only the data they may
show.

#### Variables

```typescript
import { guidePlugin, VariablesGuidePreprocessor } from "@cutticat/payload-guide"

guidePlugin({ dirs, preprocessor: new VariablesGuidePreprocessor() })
```

```markdown
The admin panel opens at `{{ CUTTICAT_PUBLIC_URL }}/admin`.
```

- A name is Latin letters, digits and `_`; spaces inside the braces are optional
- The value goes in before the Markdown is parsed, so it may hold Markdown
- An unknown name, or a variable without a value, stays in the text and goes to the log with the
  other problems
- Pass `variables` to use other values:
  `new VariablesGuidePreprocessor({ variables: { siteName: "Pulse" } })`

#### Handlebars

The data is `process.env` by default, so `{{ SITE_URL }}` works as with
`VariablesGuidePreprocessor`. `data` replaces it: an object, or a function of the request called
once per page view, as below, where the env moves under `env`. Helpers and partials come from the
Handlebars environment you pass; create it with `Handlebars.create()`, so they stay out of the
global `Handlebars` of the app:

```typescript
import Handlebars from "handlebars"
import { guidePlugin, HandlebarsGuidePreprocessor } from "@cutticat/payload-guide"

const handlebars = Handlebars.create()

handlebars.registerHelper("bytes", (value: number, options: Handlebars.HelperOptions) =>
  formatBytes(value, options.data.section.language)
)

guidePlugin({
  dirs,
  preprocessor: new HandlebarsGuidePreprocessor({
    handlebars,
    data: ({ req }) => ({ env: process.env, media: config.media, user: req.user }),
  }),
})
```

```markdown
{{#if env.SHOP_ENABLED}}Orders are in the Orders collection.{{/if}}
A file can be up to {{bytes media.maxFileSize}}.
```

- **Defaults** (`HandlebarsGuidePreprocessor.defaultCompileOptions`): output is not HTML-escaped,
  since it is Markdown, so `&` in a URL stays `&`; strict mode makes a missing path or helper a
  problem instead of an empty string. Helper arguments may miss, so `{{#if env.SHOP_ENABLED}}`
  works without the variable
- **`compileOptions`** go to `compile` on top of the defaults: `{ preventIndent: true }` for
  partials inside lists keeps both, `{ strict: false }` gives empty strings back
- **Helpers** get `@section`, the section as the reader returned it, and `@field`: `title`,
  `summary` or `body`. A helper that formats by locale takes `options.data.section.language`
- **Errors**: a field that fails stays as it is and goes to the log with the other problems. An
  error from the `data` function is a bug in code and fails the page
- **Speed**: a template compiles once per text, so only the first view after an edit pays for it
- **Install**: `handlebars` is a dependency of the plugin; add it to yours to create the
  environment

### Languages

The nav label, the page copy ("Guide", "Contents", the empty-state line) and the alert titles ship
in every language Payload supports, under the `cutticat:guide` namespace. The browser tab title is
`Guide` in every language: Payload builds it for a custom view from static config. Override a
string through `i18n.translations` of the Payload config:

```typescript
i18n: {
  translations: {
    en: { cutticat: { guide: { navLabel: "Help" } } },
  },
},
```

## Standalone builds

Next.js `output: "standalone"` copies only the files that the build traces, and Markdown read
through `fs` at runtime is not traced. Without the fix below, `next build` succeeds, `next dev`
shows the guide, and the standalone server shows the empty-guide line. The log says nothing: a
guide directory that does not exist counts as empty, so check the standalone tree after the first
build.

Add the guide directories to `outputFileTracingIncludes` for the admin routes. The key is a route
glob: with a different `routes.admin` (say `/cms`), write `/cms/**`.

```typescript
const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingIncludes: {
    "/admin/**": ["./guide/**/*.md", "./guide-site/**/*.md"],
  },
}
```

The files land in `.next/standalone` at the same relative paths (`.next/standalone/guide/...`).
A Dockerfile that copies `.next/standalone` gets them with no extra `COPY`.

Checked with Turbopack: in the playground of this repository (Next.js 16.3, Payload 3.88) the
standalone tree has no `.md` files without the option, and with it the page renders every
section, as it does in a site template on Next.js 16.4 and Payload 3.93. Turbopack compiles
`import.meta.url` to a path relative to the project, so paths built from it (as in Quick start)
point into the standalone tree at runtime and find the copied files.
With `next build --webpack` `import.meta.url` may keep the absolute path of the build machine;
this is not checked.

## Other sources and formats

`dirs` is a shortcut for `FrontmatterFilesGuideReader.byExtensions({ dirs, extensions: [".md"] })`.
Pass `reader` instead of `dirs` to read sections from elsewhere, `preprocessor` to change their
text, and `renderer` to turn their bodies into a tree another way:

```typescript
import { FrontmatterFilesGuideReader, guidePlugin } from "@cutticat/payload-guide"

guidePlugin({
  reader: FrontmatterFilesGuideReader.byExtensions({ dirs, extensions: [".md", ".markdown"] }),
})
```

- **`GuideReader`** — `read({ signal })` returns every section of every language and the problems
  it skipped. It throws only when the signal aborts, so one broken file never takes the page down.
  The view skips a section the renderer throws on and logs it with the problems
- **`GuidePreprocessor`** — `preprocess(guide, { req })` returns a new guide for the viewer of
  `req`: processed sections, and the reader's problems followed by its own. Like a reader, it
  reports content problems instead of throwing
- **`GuideRenderer`** — `render(section, context)` returns a [hast](https://github.com/syntax-tree/hast)
  tree. Guide constructs are custom elements described by `GuideElements` (`guide-alert`,
  `guide-actions`, `guide-action`); `MarkdownGuideRenderer` is the default

The same pieces work outside the admin, say to render the guide in a test or on another page:
`readPluginOptions(config)` returns the reader, the preprocessor, the renderer and the access rules,
`selectSections` picks the sections of one language, `canReadGuide` and `canReadSection` check
access, and `GuideSectionContent` from `/components/server` renders a tree in React. Keep the
plugin in the config even then: it applies the translations that the alert titles come from.

## API

### Plugin (`.`)

| Export | Description |
| --- | --- |
| `guidePlugin(options)` | Payload plugin: view at `<routes.admin>/guide`, nav link, options in `config.custom` |
| `PluginOptions` | Options as you write them: `dirs` or `reader`, `preprocessor`, `renderer`, `access` |
| `SanitizedPluginOptions` | Options with defaults filled and `dirs` turned into a reader |
| `PluginOptionsSchema` | zod schema from `PluginOptions` to `SanitizedPluginOptions` |
| `storePluginOptions(options, config)` | Checks options and stores them in `config.custom` |
| `readPluginOptions(config)` | Reads and checks the stored options |
| `guideTranslations` | Admin strings under `cutticat:guide`, applied by the plugin |

### Access

| Export | Description |
| --- | --- |
| `PluginAccess` | `{ guide?: AccessRule, section?: SectionAccessRule }` |
| `SanitizedPluginAccess` | `PluginAccess` with both gates filled |
| `AccessRule` | `boolean` or an `AccessFunction` |
| `AccessFunction` | `({ req }) => boolean \| Promise<boolean>` |
| `SectionAccessRule` | `boolean`, a `SectionAccessMap` or a `SectionAccessFunction` |
| `SectionAccessMap` | `{ [sectionId]: AccessRule }` |
| `SectionAccessFunction` | `({ req, sectionId }) => boolean \| Promise<boolean>` |
| `canReadGuide({ rule, req })` | Whether `req` may open the guide and see its nav link |
| `canReadSection({ rule, sectionId, req })` | Whether `req` may see one section |
| `CanReadGuideOptions`, `CanReadSectionOptions` | Options of the two checks |

Each type has a zod schema next to it: `PluginAccessSchema`, `AccessRuleSchema` and so on.

### Sections

| Export | Description |
| --- | --- |
| `GuideSection` | A section in one language: id, title, order, body |
| `Guide` | What a reader returns: sections and problems |
| `GuideProblem` | Something the reader or the preprocessor skipped, with its source |
| `GuideSectionIdSchema` | Zod schema of a section id |
| `guideSectionAnchor(id)` | Page anchor of a section: `cutticat-guide-<id>` |
| `selectSections(sections, options)` | Sections of one language with fallback, in page order |
| `SelectSectionsOptions` | `language` and `fallbackLanguage` |
| `formatGuideProblem(problem)` | One line about a problem: `<source>: <message>` |
| `GuideReader`, `GuideReadOptions` | Where sections come from; `read()` options (`signal`) |
| `FrontmatterFilesGuideReader` | The files reader; options `FrontmatterFilesGuideReaderOptions` |
| `FrontmatterFilesGuideReaderByExtensionsOptions` | Options of `byExtensions`: `dirs`, `extensions` |
| `FindFilesInDir` | `find` of the files reader, from `@cutticat/fs-extras` |
| `GuidePreprocessor`, `GuidePreprocessContext` | What changes section text before rendering; its `{ req }` |
| `VariablesGuidePreprocessor` | Fills in `{{ NAME }}`; options `VariablesGuidePreprocessorOptions` |
| `HandlebarsGuidePreprocessor` | Runs text through Handlebars; options `HandlebarsGuidePreprocessorOptions` |
| `HandlebarsGuideData`, `HandlebarsGuideDataProvider` | Data of the templates; it or a function of `{ req }` |
| `GuideRenderer`, `MarkdownGuideRenderer` | How a body turns into a tree; the GFM renderer |
| `GuideElements` | Guide elements of the tree and their properties |
| `GuideRenderContext`, `guideRenderContext` | Per-request input of a renderer; built from an admin page |

### Admin components (`/components/server`)

`View` and `NavLink` (props `ViewProps`, `NavLinkProps`) for the Payload import map; the plugin
registers them, you do not import them yourself. `GuideSectionContent` (`GuideSectionContentProps`)
renders a section tree with Payload buttons and links, for a page of your own; it needs the plugin
in the config for the alert titles.

## Documentation

- [Structure](./documents/STRUCTURE.md)
- [Scripts](./documents/SCRIPTS.md)
- [Playground](../dev/README.md)
- [Contributing](../../documents/CONTRIBUTING.md)
- [Style guide](../../documents/STYLE_GUIDE.md)

## Requirements

- Node.js >= 24.14.0
- Payload 3.88–3.x, Next.js 15 or later, React 19
- ESM only
