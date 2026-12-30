# Chronicler

Chronicler is a local-first viewer for exploring family relationship graphs. The current app displays synthetic sample data. Keep private family data and media outside Git and Vite's `public/` directory.

## Requirements

- Node.js 22.12 or later
- pnpm 11.10.0

## Getting started

```sh
pnpm install
pnpm dev
```

## Checks and production build

```sh
pnpm typecheck
pnpm test
pnpm build
pnpm lint
```

The build runs TypeScript checking before creating the Vite production bundle.

## Private files

Keep real family JSON and media in local-only folders such as `data/private/` and `private-media/`. These paths, private exports, and `*.family.json` / `*.family.html` files are Git-ignored. Do not put private media in `public/`: Vite can copy files from there into production output even when Git ignores them.

See [SPEC.md](./SPEC.md) for the data model and privacy requirements.
