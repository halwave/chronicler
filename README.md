# Chronicler

Chronicler is a local-only viewer for exploring family relationship graphs. Choose a family JSON file to load it in the browser.

## Requirements

- Node.js 22.12 or later
- pnpm 11.10.0

## Getting started

```sh
pnpm install
pnpm dev
```

Use **Choose family JSON** to select a valid family JSON file. Invalid imports leave the current graph unchanged.

Select a person in the graph to view their details and linked parents, partners, and children. Choose a relative in the details drawer to select and focus that person in the graph.

A [sample json](./sample-data/sample-family.json) is included in the repo.

## Checks and production build

```sh
pnpm typecheck
pnpm test
pnpm build
pnpm lint
```

## Share an offline viewer

Run `pnpm build`, open `dist/index.html`, load a family JSON file, then choose
**Export standalone HTML**. The downloaded `*.family.html` file includes the
currently loaded family. Open it directly from disk without a network connection.

Share it directly on a USB drive, or place it in a passphrase-encrypted
ZIP before sending it electronically.
