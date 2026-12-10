# @cutticat/payload-guide

pnpm workspace for the Payload CMS editor guide plugin and a local admin playground.

## Packages

- [`packages/plugin`](./packages/plugin) — `@cutticat/payload-guide`, published to npm
- [`packages/dev`](./packages/dev) — `@cutticat/payload-guide-dev`, Payload 3 + Next playground
  (not published)

The workspace root is `@cutticat/payload-guide-root` (`private`).

## Development

```bash
pnpm install
```

Then work inside a package:

```bash
cd packages/plugin
pnpm run build
pnpm run test
```

```bash
cd packages/plugin
pnpm run build
cd ../dev
pnpm dev
```

See [CONTRIBUTING.md](./documents/CONTRIBUTING.md).

## Documentation

- [Plugin README (npm)](./packages/plugin/README.md)
- [Playground README](./packages/dev/README.md)
- [Workspace structure](./documents/STRUCTURE.md)
- [Workspace scripts](./documents/SCRIPTS.md)
- [Style guide](./documents/STYLE_GUIDE.md)
- [Contributing](./documents/CONTRIBUTING.md)

## Requirements

- Node.js >= 24.14.0
- pnpm >= 12.21.0
