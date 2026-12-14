# Playground structure

> File and directory organization of `@cutticat/payload-guide-dev` (`packages/dev`).

## Contents

- [Overview](#overview)
- [Package directory](#package-directory)
- [Configuration](#configuration)

## Overview

Private Next.js + Payload 3 app. Layout matches other CuttiCat Payload sites (`src/app`,
`src/payload`, `src/lib`) without their product code. It depends on `@cutticat/payload-guide` via
`workspace:*` as an injected copy of `packages/plugin` (see [Configuration](#configuration)).

## Package directory

- `packages/dev/`
  - `guides/` — guide content, one directory per source in override order
    - `template/` — template sections (`en/`, `ru/`)
    - `site/` — site sections: `media.md` replaces the template one, `settings.md` is new
  - `src/`
    - `app/(payload)/` — admin UI and REST (`/api/[...slug]`)
      - `admin/importMap.js` — Payload import map (generated)
      - `admin/[[...segments]]/` — admin catch-all
    - `app/(frontend)/` — redirects `/` to `/admin`
    - `payload/`
      - `config.ts` — SQLite, collections, globals, guide plugin, all Payload admin languages
      - `access/` — `isAdmin`
      - `collections/` — `Users` (auth, `role`: `admin` or `editor`), `Media` (uploads)
      - `globals/` — `Settings`, readable by admins only
      - `plugins/` — `guide` wrapper
      - `types.ts` — generated Payload types (committed)
    - `lib/paths.ts` — `src/`, `data/`, guide directories
  - `data/` — SQLite and uploads (gitignored except `.gitkeep`)
  - `next.config.ts` — `withPayload`, standalone output, guide files in the trace
  - `tsconfig.json` — `@/*` → `./src/*`, `@payload-config` → `src/payload/config.ts`
  - `.next/` — Next cache and builds (gitignored)
  - `documents/` — this file and SCRIPTS
  - `README.md`
  - `package.json`

## Configuration

- **src/payload/config.ts** — seeds an admin and an editor on boot; plugin via
  `src/payload/plugins/guide.ts` with `dirs: [guides/template, guides/site]`,
  `access: { section: { users: isAdmin } }` and a `HandlebarsGuidePreprocessor` with a `bytes`
  helper
- **package.json** — `dependenciesMeta` injects `@cutticat/payload-guide`: with a plain workspace
  link the plugin and the playground resolve different copies of `@payloadcms/ui` (the plugin
  builds with TypeScript 7, the playground stays on TypeScript 6), the admin context is empty in
  the plugin components, and the page fails with
  `Cannot destructure property 'l' of 'd' as it is undefined`. `syncInjectedDepsAfterScripts` in
  the root `pnpm-workspace.yaml` refreshes the copy after `build`
- **next.config.ts** — `output: "standalone"` and
  `outputFileTracingIncludes: { "/admin/**": ["./guides/**/*.md"] }`
