# Chronicler — Specification (`SPEC.md`)

## 1. Project Overview

A React application for visualizing and exploring family relationship node graphs.

- **Public repo:** Contains only the application code, build tooling, documentation, and synthetic sample data.
- **Private data:** Family records are selected from a local JSON file and loaded client-side.
- **Browser storage:** Imported family data is held only in the active page session. The app does not save it to IndexedDB, localStorage, or another browser store; after reloading, users select the JSON file again. Standalone exports contain their own embedded family data.

## 2. Core Tech Stack

- **Framework:** React + TypeScript + Vite
- **Graph Engine:** `@xyflow/react` (pan, zoom, node selection, custom React nodes)
- **Auto-Layout:** `elkjs` (computes coordinates for multi-parent/union graphs)
- **Validation:** `zod` (runtime schema validation + TypeScript type inference)
- **Offline Packaging:** `vite-plugin-singlefile`

## 3. Data Model

To avoid circular references and support multi-parent/remarriage scenarios, represent people and partnerships separately using ID references. The canonical synthetic example is [sample-family.json](./sample-data/sample-family.json); keep sample data there rather than duplicating it in this specification.

### Rules

The top-level object contains `meta`, `people`, `unions`, and `parentGroups`. `meta.title` is required. The `people` and `unions` records are ID-keyed objects; each record's `id` must match its key.

`parentGroups` is the sole source of parent-child relationships; unions do not contain a `children` list. Each group has one `childId`, a non-empty `parents` list of `{ parentId, kind }` entries, and an optional `unionId`. A group with `unionId` must list both partners of that union exactly once; it connects the child to that union's junction. A group without `unionId` connects each listed parent directly to the child. Use separate groups when parent relationships do not come from the same union.

Every ID referenced in `unions.*.partners`, `parentGroups[].childId`, and `parentGroups[].parents[].parentId` must exist in `people`. When `parentGroups[].unionId` is present, it must reference an existing union and the group's parent IDs must match its partners.

Each person must have `id`, `name`, and `birthDate`. `birthLocation` is optional free-form text (for example, city, region, and country); `deathDate`, `bio`, and `primaryOccupation` are optional, and `deathDate` may also be `null`. `secondaryOccupations`, when present, is a list of strings. The details view omits optional fields and relationship groups that have no data. Each union must have `id`, `partners`, `status`, `startDate`, and `endDate`; it represents one pairing of exactly two distinct people. A person may appear in multiple unions over time; a remarriage is a separate union, while each union's status and dates describe that pairing. `endDate` may be `null`. A person's union date ranges must not overlap; a null `endDate` means the range is ongoing. All non-null dates use the full `YYYY-MM-DD` format.

The closed `unions.*.status` values are `married`, `widowed`, `divorced`, and `separated`. The closed `parentGroups[].parents[].kind` values are `biological`, `step`, `adopted`, and `foster`. Biological and non-biological parent relationships are displayed separately; direct parent edges are solid for biological relationships and dotted for all other kinds. A union-child edge is displayed as non-biological if any parent relationship in the group is non-biological. Relationship kinds do not record care-history dates or transitions.

Recoverable malformed individual records must produce clear warnings and be omitted without preventing other usable people and relationships from appearing in the graph. Any dangling ID reference is a fatal validation error and must reject the entire imported dataset. Parent-child cycles, a birth date after a death date, a union start date after its end date, overlapping union date ranges for one person, duplicate parent-child relationships, and union-linked parent groups that do not list both partners exactly once are also fatal. On any fatal validation error, or if an import cannot be parsed or has no usable people, leave the currently displayed graph unchanged and show a clear error.

## 4. Repository & Privacy Rules

Tracked in Git: application source, synthetic sample data, documentation, build and test configuration, and package manifests.

Private family data must stay outside Vite-served or build-output directories. Do not put private JSON in `public/`: Vite can copy files from there into production output even when Git-ignored.

Gitignored on Day 1:

- data/private/
- private-media/
- exports/private/
- \*.family.json
- \*.family.html

At runtime, the app makes no external network requests: no analytics, remote CDNs, or backend API.
