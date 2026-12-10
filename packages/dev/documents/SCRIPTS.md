# Playground scripts

> Scripts on [`packages/dev/package.json`](../package.json). Run them from `packages/dev` after
> `pnpm install` at the git root.

## Contents

- [Overview](#overview)
- [Dev server](#dev-server)
- [Standalone](#standalone)
- [Payload CLI](#payload-cli)

## Overview

Build the plugin first (`cd ../../packages/plugin && pnpm run build`, or `pnpm run build` from the
git root). The playground imports `@cutticat/payload-guide` from `dist`.

Workspace lint/format: [root SCRIPTS](../../../documents/SCRIPTS.md).

## Dev server

### `dev`

```bash
pnpm run dev
```

**Description**: Starts Next.js on port 3000 or on `PORT`  
**Command**: `next dev`

Open [http://localhost:3000/admin](http://localhost:3000/admin). Every boot makes sure two users exist:

- `dev@local.test` / `devdevdev` — admin, sees every guide section
- `editor@local.test` / `devdevdev` — editor, the `users` section is closed to them

Then open **Guide** in the sidebar (`/admin/guide`). Switch admin language in account settings —
the playground registers every Payload language pack.

SQLite lives in `data/` (gitignored except `.gitkeep`). Delete that folder to reset the database
and recreate the users.

Rebuild the plugin after source changes and restart Next. Guide files are read on every request:
edit them and reload.

### `clean`

```bash
pnpm run clean
```

**Description**: Removes the Next cache  
**Command**: `rm -rf ./.next`

### `typecheck`

```bash
pnpm run typecheck
```

**Description**: Type-checks the Next app without emitting files  
**Command**: `tsc --noEmit`  
The playground stays on TypeScript 6: Next.js reads `tsconfig.json` through the TypeScript JS API
(`readConfigFile`, `parseJsonConfigFileContent`), which TypeScript 7.0 does not ship. Needs a
built plugin (`packages/plugin/dist`). `next-env.d.ts` is excluded so this works without `.next`.

## Standalone

Production build with the guide recipe from the plugin README. Production does not push the
schema, so start `pnpm dev` once first to create `data/payload.db`.

```bash
npx next build
cp -r .next/static .next/standalone/packages/dev/.next/static
mkdir -p .next/standalone/packages/dev/data
cp data/payload.db .next/standalone/packages/dev/data/
cd .next/standalone/packages/dev && PORT=3100 node server.js
```

`find .next/standalone -name "*.md"` lists the guide files. Remove `outputFileTracingIncludes`
from `next.config.ts` and the list is empty: `/admin/guide` then shows the empty-guide line and
the log warns `Guide problems` with `Directory cannot be read`.

## Payload CLI

### `generate:importmap`

```bash
pnpm run generate:importmap
```

**Description**: Regenerates `src/app/(payload)/admin/importMap.js` from the Payload config  
**Command**: `payload generate:importmap` (via `PAYLOAD_CONFIG_PATH=src/payload/config.ts`)

Run this after the plugin registers a new admin component specifier. The playground config
imports `guidePlugin` from the package root, which does not load RSC, so the CLI can run in
Node.

### `generate:types`

```bash
pnpm run generate:types
```

**Description**: Writes `src/payload/types.ts` (committed)  
**Command**: `payload generate:types` (via `PAYLOAD_CONFIG_PATH=src/payload/config.ts`)

### `payload`

```bash
pnpm run payload
```

**Description**: Payload CLI against `src/payload/config.ts`  
**Command**: `PAYLOAD_CONFIG_PATH=src/payload/config.ts payload`
