# Chronicler

Chronicler is a local-first viewer for exploring family relationship graphs. It displays synthetic sample data by default and can load family JSON and image folders from your machine in the browser. Mantine provides the app's controls and details drawer.

## Requirements

- Node.js 22.12 or later
- pnpm 11.10.0

## Getting started

```sh
pnpm install
pnpm dev
```

Use **Choose family folder** to select the folder containing one family JSON file and its images. Each `avatar` path is resolved relative to that JSON file, including subfolders. Invalid imports leave the current graph unchanged; missing images use initials as a fallback.

Select a person in the graph to view their details and linked parents, partners, and children. Choose a relative in the details drawer to select and focus that person in the graph.

## Checks and production build

```sh
pnpm typecheck
pnpm test
pnpm build
pnpm lint
```

The build runs TypeScript checking before creating the Vite production bundle.

## Share an offline viewer

Run `pnpm build`, open `dist/index.html`, load the family folder, then choose
**Export standalone HTML**. The downloaded `*.family.html` file includes the
currently loaded family and matched photos. Open it directly from disk; it
starts with a full-page graph and keeps pan, zoom, selection, and person details.
The standalone viewer works without a network connection.

When using `pnpm dev`, export builds the standalone viewer on demand and may
take a few seconds.

The exported file is not encrypted and contains private family details and
photos. Share it directly on a USB drive, or place it in a passphrase-encrypted
ZIP before sending it electronically. Send the ZIP password separately.
Standalone HTML is best for small, compressed photo sets; for larger media,
share the original family folder instead.

## Private files

Keep real family JSON and media in local-only folders such as `data/private/`. These paths, private exports, and `*.family.json` / `*.family.html` files are Git-ignored. Do not put private media in `public/`: Vite can copy files from there into production output even when Git ignores them. Selected files are read locally and are not uploaded to a server.
Use **Forget saved copy** to remove the automatically restored family and images
from this browser while leaving the current graph open until you leave or reload.

See [SPEC.md](./SPEC.md) for the data model and privacy requirements.
