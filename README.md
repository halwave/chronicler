# Chronicler

Chronicler is a local-first viewer for exploring family relationship graphs. It displays synthetic sample data by default and can load family JSON and image folders from your machine in the browser.

## Requirements

- Node.js 22.12 or later
- pnpm 11.10.0

## Getting started

```sh
pnpm install
pnpm dev
```

Use **Load family JSON** to select a family file. Invalid files leave the current graph unchanged. Use **Select image folder** to load local assets; each image is matched to the exact relative path in its person's `avatar` field, with initials shown when an image is missing.

Select a person in the graph to view their details and linked parents, partners, and children. Choose a relative in the details panel to select and focus that person in the graph.

## Checks and production build

```sh
pnpm typecheck
pnpm test
pnpm build
pnpm lint
```

The build runs TypeScript checking before creating the Vite production bundle.

## Private files

Keep real family JSON and media in local-only folders such as `data/private/` and `private-media/`. These paths, private exports, and `*.family.json` / `*.family.html` files are Git-ignored. Do not put private media in `public/`: Vite can copy files from there into production output even when Git ignores them. Selected files are read locally and are not uploaded to a server.

See [SPEC.md](./SPEC.md) for the data model and privacy requirements.
