# @cutticat/payload-guide-dev

Private Payload 3 + Next.js playground for [`@cutticat/payload-guide`](../plugin). Not published.

## Run

From the git root:

```bash
pnpm install
pnpm run build
```

Then:

```bash
cd packages/dev
pnpm dev
```

Open [http://localhost:3000/admin](http://localhost:3000/admin) and sign in:

- `dev@local.test` / `devdevdev` — admin: sees every section and every button
- `editor@local.test` / `devdevdev` — editor: no **Users** section
  (`access: { section: { users: isAdmin } }`), and the links to the admin-only `settings` global
  turn into text

Open **Guide** in the sidebar. Content lives in `guides/template/` (as a template would ship it)
and `guides/site/` (as a site built from it adds and replaces sections). Edit a file and reload the
page. Switch the admin language in account settings to see the Russian sections; any other
language falls back to English. Sections are Handlebars templates: `{{ env.SITE_URL }}` in
`start.md` and the `bytes` helper in the site `media.md`, set up in
`src/payload/plugins/guide.ts`.

The app loads the plugin from `packages/plugin/dist` as an injected copy. Rebuild the plugin after
you change `lib/`, then restart Next.

## Standalone check

`next.config.ts` builds with `output: "standalone"` and lists the guide files in
`outputFileTracingIncludes`, the recipe from the plugin README. See
[Scripts](./documents/SCRIPTS.md#standalone) to run the production server.

## Documentation

- [Structure](./documents/STRUCTURE.md)
- [Scripts](./documents/SCRIPTS.md)
- [Workspace contributing](../../documents/CONTRIBUTING.md)
- [Style guide](../../documents/STYLE_GUIDE.md)
