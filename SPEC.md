# Chronicler — Specification (`SPEC.md`)

## 1. Project Overview

A React application for visualizing and exploring family relationship node graphs.

- **Public repo:** Contains only the application code, build tooling, documentation, and synthetic sample data.
- **Private data:** All data loading of real family records and media assets happens client-side from local files.

## 2. Core Tech Stack

- **Framework:** React + TypeScript + Vite
- **Graph Engine:** `@xyflow/react` (pan, zoom, node selection, custom React nodes)
- **Auto-Layout:** `elkjs` (computes coordinates for multi-parent/union graphs)
- **Validation:** `zod` (runtime schema validation + TypeScript type inference)
- **Offline Packaging (optional later phase):** `vite-plugin-singlefile`

## 3. Data Model

To avoid circular references and support multi-parent/remarriage scenarios, represent people and partnerships separately using ID references.

```json
{
  "meta": {
    "title": "Sample Family Tree"
  },
  "people": {
    "p1": {
      "id": "p1",
      "name": "Arthur Vance",
      "birthDate": "1945-03-12",
      "deathDate": "2018-08-29",
      "avatar": "photos/p1.webp",
      "bio": "Retired machinist and avid gardener."
    },
    "p2": {
      "id": "p2",
      "name": "Beatrice Vance",
      "birthDate": "1948-11-04",
      "deathDate": null,
      "avatar": "photos/p2.webp",
      "bio": "Former elementary school teacher."
    },
    "p3": {
      "id": "p3",
      "name": "Daniel Vance",
      "birthDate": "1972-04-18",
      "deathDate": null,
      "avatar": "photos/p3.webp",
      "bio": "Archivist and amateur woodworker."
    },
    "p4": {
      "id": "p4",
      "name": "Elena Rostova",
      "birthDate": "1974-09-21",
      "deathDate": null,
      "avatar": "photos/p4.webp",
      "bio": "Civil engineer who loves hiking."
    },
    "p5": {
      "id": "p5",
      "name": "Maya Lin",
      "birthDate": "1978-01-30",
      "deathDate": null,
      "avatar": "photos/p5.webp",
      "bio": "Botanist and photographer."
    },
    "p6": {
      "id": "p6",
      "name": "Liam O'Connor",
      "birthDate": "1971-06-15",
      "deathDate": null,
      "avatar": "photos/p6.webp",
      "bio": "Chef and guitar player."
    },
    "p7": {
      "id": "p7",
      "name": "Chloe Vance",
      "birthDate": "1998-05-09",
      "deathDate": null,
      "avatar": "photos/p7.webp",
      "bio": "Graphic designer living in Toronto."
    },
    "p8": {
      "id": "p8",
      "name": "Noah Vance",
      "birthDate": "2008-10-14",
      "deathDate": null,
      "avatar": "photos/p8.webp",
      "bio": "High school student and robotics club lead."
    },
    "p9": {
      "id": "p9",
      "name": "Sofia O'Connor",
      "birthDate": "2010-02-27",
      "deathDate": null,
      "avatar": "photos/p9.webp",
      "bio": "Competitive swimmer."
    },
    "p10": {
      "id": "p10",
      "name": "Claire Vance",
      "birthDate": "1975-07-08",
      "deathDate": null,
      "avatar": "photos/p10.webp",
      "bio": "Pediatric nurse."
    },
    "p11": {
      "id": "p11",
      "name": "Marcus Reid",
      "birthDate": "1982-12-01",
      "deathDate": null,
      "avatar": "photos/p11.webp",
      "bio": "Software developer."
    },
    "p12": {
      "id": "p12",
      "name": "Hannah Kim",
      "birthDate": "1984-03-19",
      "deathDate": null,
      "avatar": "photos/p12.webp",
      "bio": "Veterinarian."
    },
    "p13": {
      "id": "p13",
      "name": "Leo Vance",
      "birthDate": "2015-08-22",
      "deathDate": null,
      "avatar": "photos/p13.webp",
      "bio": "Loves soccer and dinosaurs."
    }
  },
  "unions": {
    "u1": {
      "id": "u1",
      "partners": ["p1", "p2"],
      "status": "widowed",
      "startDate": "1968-06-15",
      "endDate": "2018-08-29"
    },
    "u2": {
      "id": "u2",
      "partners": ["p3", "p4"],
      "status": "divorced",
      "startDate": "1995-06-10",
      "endDate": "2004-11-02"
    },
    "u3": {
      "id": "u3",
      "partners": ["p3", "p5"],
      "status": "married",
      "startDate": "2006-09-23",
      "endDate": null
    },
    "u4": {
      "id": "u4",
      "partners": ["p4", "p6"],
      "status": "married",
      "startDate": "2008-05-17",
      "endDate": null
    },
    "u6": {
      "id": "u6",
      "partners": ["p11", "p12"],
      "status": "separated",
      "startDate": "2012-04-02",
      "endDate": "2015-01-15"
    }
  },
  "parentLinks": [
    {
      "parentId": "p1",
      "childId": "p3",
      "unionId": "u1",
      "kind": "biological"
    },
    {
      "parentId": "p2",
      "childId": "p3",
      "unionId": "u1",
      "kind": "biological"
    },
    {
      "parentId": "p1",
      "childId": "p10",
      "unionId": "u1",
      "kind": "biological"
    },
    {
      "parentId": "p2",
      "childId": "p10",
      "unionId": "u1",
      "kind": "biological"
    },

    {
      "parentId": "p3",
      "childId": "p7",
      "unionId": "u2",
      "kind": "biological"
    },
    {
      "parentId": "p4",
      "childId": "p7",
      "unionId": "u2",
      "kind": "biological"
    },
    { "parentId": "p5", "childId": "p7", "unionId": "u3", "kind": "step" },
    { "parentId": "p6", "childId": "p7", "unionId": "u4", "kind": "step" },

    {
      "parentId": "p3",
      "childId": "p8",
      "unionId": "u3",
      "kind": "biological"
    },
    {
      "parentId": "p5",
      "childId": "p8",
      "unionId": "u3",
      "kind": "biological"
    },

    {
      "parentId": "p4",
      "childId": "p9",
      "unionId": "u4",
      "kind": "biological"
    },
    {
      "parentId": "p6",
      "childId": "p9",
      "unionId": "u4",
      "kind": "biological"
    },

    { "parentId": "p10", "childId": "p13", "kind": "adopted" },
    {
      "parentId": "p11",
      "childId": "p13",
      "unionId": "u6",
      "kind": "biological"
    },
    {
      "parentId": "p12",
      "childId": "p13",
      "unionId": "u6",
      "kind": "biological"
    }
  ]
}
```

### Rules

The top-level object contains `meta`, `people`, `unions`, and `parentLinks`. `meta.title` is required. The `people` and `unions` records are ID-keyed objects; each record's `id` must match its key.

`parentLinks` is the sole source of parent-child relationships; unions do not contain a `children` list.

Every ID referenced in `unions.*.partners`, `parentLinks[].parentId`, and `parentLinks[].childId` must exist in `people`. When `parentLinks[].unionId` is present, it must reference an existing union.

Each person must have `id`, `name`, and `birthDate`. `deathDate`, `avatar`, and `bio` are optional; `deathDate` may also be `null`. Each union must have `id`, `partners`, `status`, `startDate`, and `endDate`; it represents one pairing of exactly two distinct people. A person may appear in multiple unions over time; a remarriage is a separate union, while each union's status and dates describe that pairing. `endDate` may be `null`. A person's union date ranges must not overlap; a null `endDate` means the range is ongoing. Each parent link must have `parentId`, `childId`, and `kind`; `unionId` is optional. All non-null dates use the full `YYYY-MM-DD` format.

The closed `unions.*.status` values are `married`, `widowed`, `divorced`, and `separated`. The closed `parentLinks[].kind` values are `biological`, `step`, and `adopted`.

Recoverable malformed individual records must produce clear warnings and be omitted without preventing other usable people and relationships from appearing in the graph. Any dangling ID reference is a fatal validation error and must reject the entire imported dataset. Parent-child cycles, a birth date after a death date, a union start date after its end date, overlapping union date ranges for one person, duplicate parent links, and parent links whose union does not include that parent are also fatal. On any fatal validation error, or if an import cannot be parsed or has no usable people, leave the currently displayed graph unchanged and show a clear error.

`avatar` stores a relative asset path (e.g., `photos/p1.webp`) relative to the folder containing the family JSON file. Match assets by exact relative path, including subfolders. If multiple files match, use the first one. Handle missing images gracefully with a fallback placeholder.

## 4. Repository & Privacy Rules

Tracked in Git: src/, sample-data/, SPEC.md, SCHEMA.md, config files.

Private data and media must stay outside Vite-served or build-output directories. In particular, files under `public/` may be copied into production output even when Git-ignored; do not use `public/photos/private/` for private assets.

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

Transform people and unions into @xyflow/react nodes and edges (use junction/union nodes for partnerships).

Integrate elkjs for automatic hierarchical/layered positioning.

Build a clean custom Person node card (name, birth/death years, avatar fallback).

Enable:

- Pan (drag canvas)
- Zoom (scroll wheel + basic zoom controls)
- Node selection (highlight selected node)

#### Manual Checkpoint:

- Multi-generational sample data renders with readable spacing and no overlapping nodes.
- Pan, zoom, and click-to-select all work smoothly.
- Remarriages / multi-child unions connect cleanly without ambiguous edges.

### Phase 3 — Local Data & Asset Loading (Offline-First)

Goal: Load real private family data from the user's machine without a backend.

Add a UI control to select the folder containing the family JSON and its related assets; use FileReader to load the single family JSON file in that folder.

Use the selected folder's files (webkitdirectory / object URLs) to map exact relative avatar paths from the JSON file's directory (e.g., photos/p1.webp) in memory.

Keep sample-data as the default fallback when no local file is loaded.

#### Manual Checkpoint:

- Selecting a family folder loads its JSON and resolves relative images onto matching nodes; missing images show a clean fallback.
- Browser DevTools Network tab confirms zero outbound data requests.

### Phase 4 — Person Details View (v2)

Goal: Inspect richer information for a selected person.

Add a side drawer or modal that opens when a node is selected.

Display full name, birth/death dates, short bio, larger avatar, and linked relatives (parents, partners, children).

Allow clicking a linked relative in the drawer to select/focus that node on the graph.

#### Manual Checkpoint:

- Selecting a node opens the drawer with accurate details and closes cleanly.
- Clicking a linked relative shifts focus/selection to that person.

### Phase 5 — Offline Sharing & Polish (Optional)

Goal: Make it easy to share the read-only viewer with non-technical family members offline.

Add a build/export option using vite-plugin-singlefile to output a standalone HTML file (for small/compressed media sets) that includes the selected family JSON and its media assets.

Provide this as a UI export action for the currently loaded family data and selected media.

Document simple offline distribution instructions (standalone HTML, USB folder, or passphrase-encrypted ZIP) in README.md.

#### Manual Checkpoint:

- Opening the built standalone file directly from disk works offline with pan, zoom, and selection intact.
