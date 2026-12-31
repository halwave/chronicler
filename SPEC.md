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

The viewer currently does not load person photos; person nodes display initials.

## 4. Repository & Privacy Rules

Tracked in Git: src/, sample-data/, SPEC.md, SCHEMA.md, config files.

Private family data must stay outside Vite-served or build-output directories. Do not put private JSON in `public/`: Vite can copy files from there into production output even when Git-ignored.

Gitignored on Day 1:

- data/private/
- private-media/
- exports/private/
- \*.family.json
- \*.family.html

At runtime, the app makes no external network requests: no analytics, remote CDNs, or backend API.

## 5. Phased Implementation Plan

Agent Instruction: Implement one phase at a time. Do not proceed to the next phase until the manual checkpoint is verified by the user.

### Phase 0 — Boilerplate & Proof of Compilation

Goal: Establish the minimal project skeleton and prove TypeScript compilation, Vite dev server, and production build.

Initialize React + TypeScript + Vite project.

Add .gitignore rules for private family data and local media.

Install core dependencies (@xyflow/react, elkjs, zod).

Render a minimal placeholder screen confirming app boot and @xyflow/react import.

#### Manual Checkpoint:

- `pnpm run dev` starts cleanly with no console errors.
- The build runs a TypeScript check (for example, `tsc -b`) as well as the Vite production build; both succeed without errors.
- .gitignore contains rules for private family data.

### Phase 1 — Schema, Validation & Sample Data

Goal: Define the normalized data contract and load synthetic data safely.

Create sample-data/sample-family.json with a small multi-generational family (include at least one remarriage or multi-child union).

Define Zod schemas and inferred TypeScript types in src/family/schema.ts.

Implement separate schema and data validation:

Schema validation checks JSON shape via Zod, with malformed individual records reported as warnings when they can be omitted safely.

Data validation checks referential integrity for union partners and parent links, including optional union references.

Use src/family/schemaValidator.ts for file-schema validation, src/family/validator.ts for data integrity rules, and src/data/loader.ts to parse and orchestrate them.

Surface clear, readable errors for unusable input and warnings for recoverable invalid records or relationships.

#### Manual Checkpoint:

- Valid sample-family.json parses cleanly in app state.
- Intentionally breaking an ID or field in a test copy produces a readable warning/error without crashing.

### Phase 2 — Graph Rendering, Auto-Layout & Interactions

Goal: Render the interactive family graph from validated data.

Transform people and unions into @xyflow/react nodes and edges. Use a junction node when a union has children; render childless unions as a direct line between partners.

Integrate elkjs for automatic hierarchical/layered positioning.

Build a clean custom Person node card (name, birth/death years, initials fallback).

Enable:

- Pan (drag canvas)
- Zoom (scroll wheel + basic zoom controls)
- Node selection (highlight selected node)

#### Manual Checkpoint:

- Multi-generational sample data renders with readable spacing and no overlapping nodes.
- Pan, zoom, and click-to-select all work smoothly.
- Remarriages / multi-child unions connect cleanly without ambiguous edges.

### Phase 3 — Local JSON Loading (Offline-First)

Goal: Load real private family data from the user's machine without a backend.

Add a UI control to select one family JSON file and validate its contents.

Keep sample-data as the default fallback when no local file is loaded.

Keep imported data only in the active page session; do not persist it in browser storage.

#### Manual Checkpoint:

- Selecting a valid family JSON file loads its data; invalid files leave the current graph unchanged.
- Reloading clears the imported family; selecting the JSON file again loads it.
- Browser DevTools Network tab confirms zero outbound data requests.

### Phase 4 — Person Details View (v2)

Goal: Inspect richer information for a selected person.

Add a side drawer or modal that opens when a node is selected.

Display full name, birth date/location, death date, occupations, short bio, and linked relatives (parents, partners, children). Omit optional details and empty relationship groups.

Allow clicking a linked relative in the drawer to select/focus that node on the graph.

#### Manual Checkpoint:

- Selecting a node opens the drawer with accurate details and closes cleanly.
- Clicking a linked relative shifts focus/selection to that person.

### Phase 5 — Offline Sharing & Polish (Optional)

Goal: Make it easy to share the read-only viewer with non-technical family members offline.

Add a build/export option using vite-plugin-singlefile to output a standalone HTML file that includes the selected family JSON.

Provide this as a UI export action for the currently loaded family data. The exported file opens directly from disk to a full-page graph, without file-selection controls.

Document simple offline distribution instructions (standalone HTML, USB folder, or passphrase-encrypted ZIP) in README.md.

#### Manual Checkpoint:

- The production build is a single HTML file that opens directly from disk without external resource requests.
- Exporting the currently loaded family creates a standalone HTML file containing its family data; opening it directly from disk shows a full-page graph with pan, zoom, selection, and person details intact.
