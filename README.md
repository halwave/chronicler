# Chronicler

Chronicler is a local-only viewer for exploring family relationship graphs. Choose a family JSON file to load it in the browser; photos are not required.

## Requirements

- Node.js 22.12 or later
- pnpm 11.10.0

## Getting started

```sh
pnpm install
pnpm dev
```

Use **Choose family JSON** to select a valid family JSON file. Invalid imports leave the current graph unchanged. Person nodes use initials instead of photos.

Select a person in the graph to view their details and linked parents, partners, and children. Choose a relative in the details drawer to select and focus that person in the graph.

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

The exported file is not encrypted and contains private family details.
Share it directly on a USB drive, or place it in a passphrase-encrypted
ZIP before sending it electronically. Send the ZIP password separately.

## Private files

Keep real family JSON in local-only folders such as `data/private/`. These paths, private exports, and `*.family.json` / `*.family.html` files are Git-ignored. Selected files are read locally, are not uploaded to a server, and are not saved in browser storage. After reloading, the sample family is shown; select your JSON file again to load it.

Earlier versions may have saved family data in this site's browser storage. The current app no longer reads or updates that data; clear this site's browser data to remove any such legacy copy.

See [SPEC.md](./SPEC.md) for the data model and privacy requirements.
