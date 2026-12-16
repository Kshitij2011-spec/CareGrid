<!-- BEGIN:convex-agent-rules -->

## This is NOT the Convex you know

<!-- prettier-ignore -->
This version of Convex may differ from your training data: APIs, conventions and
recommended components may all have changed. Before writing any Convex code,
read `node_modules/convex/docs/what-to-use-when.md` first, then the relevant
guide in `node_modules/convex/docs/`. They match the installed version.

`node_modules/convex/docs/index.md` lists every page.

`npx convex dev` adds this block back if it's removed, so commit it with your
work.

<!-- To turn this off, run npx convex ai-files disable. -->
<!-- END:convex-agent-rules -->

## CareGrid Repository Guide (for contributors & AI coding agents)

CareGrid is a fictional Mumbai emergency coordination simulation. The **Convex backend** and **Field UI** are already implemented. Teammates and agents should build the **Operator UI** (Dispatch `/run` + Studio), **Hospital Dashboard UI** (Receive `/receive`), and **Family Status UI** (Connect `/status`) against the existing Convex contract without breaking Field or backend tests.

### 1. Read these files first
- `DESIGN.md` — Visual foundations, color tokens, typography, accessibility, and Apple HIG web rules.
- `docs/caregrid/01_PRD.md` — Product scope, non-goals, and acceptance contract.
- `docs/caregrid/02_Design.md` — Screen contracts for Entry `/`, Dispatch `/run`, Crew `/crew`, Hospital `/receive`, and Family `/status`.
- `docs/caregrid/03_Engineering.md` — Server contract, matching rules, recheck logic, and security rules.
- `docs/caregrid/06_Field_Functional_Contract.md` — Field UI contract and coverage status.
- `convex/demo.ts`, `convex/domain.js`, `convex/lifecycle.js`, `convex/schema.ts` — Authoritative backend implementation.

### 2. Directory map
- `convex/` — Convex schema (`schema.ts`), public mutations/queries (`demo.ts`), matching & transitions (`domain.js`), operational step machine (`lifecycle.js`), generated types (`_generated/`).
- `design-system/` — Shared CSS (`tokens.css`, `light-components.css`), design system specimen (`index.html`), and Field UI (`field-home.html`, `crew-entry.js`, `hospital-routes.js`).
- `field/` — Headless Crew entry/session validator (`entry.mjs`).
- `scripts/build-field.mjs` — Builds static `dist/` for Cloudflare Pages (injects `<meta name="caregrid-convex-url" content="...">` from `VITE_CONVEX_URL`).
- `docs/caregrid/` — Reference rules (`rules.mjs`), scenario seed (`scenario.json`), and specs.
- `tests/` — Domain tests (`domain.mjs`), Field entry tests (`field-entry.mjs`), live Convex integration tests (`server.mjs`).

### 3. Shared Convex API (`convex/demo.ts`)
Use `ConvexClient` / `ConvexReactClient` from `convex` pointing at `VITE_CONVEX_URL`. All credentials are 64-char hex secrets (`crypto.getRandomValues(new Uint8Array(32))`); send only their SHA-256 hex `digest` when creating or inviting, pass raw secrets via URL `#join=<secret>`, strip the hash immediately with `history.replaceState`, and store only in `sessionStorage` (never `localStorage`, URL query strings, or logs).

- **`demo:createRun({ digest, scenario?, operational? })`**
  Creates a 2-hour sandbox run (`expires = Date.now() + 7200000`) and grants `Presenter` to `digest`.
  - `scenario`: optional `"flood" | "peak"`
  - `operational`: optional `boolean` (`true` starts in `operation.step = "waiting"`; omitted/false starts in prefilled `CG-01` scenario with `needs: ["team", "CT"]`).
- **`demo:invite({ secret, digest, role, facility })`** (`Presenter` only, max 12 grants/run)
  - `role`: `"Hospital" | "Crew" | "Dispatch" | "Family"`
  - `facility`: `"A" | "B" | "C"` (required even for `Crew` / `Dispatch` / `Family` due to backend `ids.includes(a.facility)` check; `Hospital` scopes actions/projections to that facility).
  - `Family` grants expire in at most 30 minutes (`1800000` ms).
- **`demo:revoke({ secret, id })`** (`Presenter` only; cannot revoke `Presenter`)
- **`demo:closeRun({ secret })`** (`Presenter` only; marks closed and purges run, grants, and receipts)
- **`demo:snapshot({ secret })`** (Query)
  Returns `null` if invalid/expired/revoked, or `{ role, facility, expires, links, version, issued, publicUpdatedAt?, data }`.
  - `Presenter` receives `links` (`{ id, role, facility }[]` for active non-Presenter grants) and full `data` (`state` + `rows`).
  - `Dispatch` / `Crew` receive full `state` + `rows` (`Crew` hides incident details while `operation.step === "reported"`).
  - `Hospital` receives `{ id, operational?, reports, cancelled, now, ...(request, needs, revision, stage, unit, ref when active request belongs to this facility) }`.
  - `Family` receives `{ stage, destination, eta, now }` (+ `publicUpdatedAt`).
- **`demo:command({ secret, version, commandId, issued, kind, id?, key?, value?, reason?, uid?, eta?, revision?, pickup?, details?, unit?, needs? })`**
  Atomic, version-checked (`STALE` if `version` mismatches or `issued` >5 min old), and idempotent (`commandId` <= 64 chars deduplicated in `receipts`).
  - Allowed `reason` values: `"Operator direction" | "Staffing" | "Equipment" | "Capacity"`.
  - **`Dispatch` `kind` allowlist**: `needs`, `depart`, `select`, `depart_alert`, `arrive`, `create_incident`, `assign_unit`, `provisional`, `close_incident`, `phone`, `switch`, `transfer`.
  - **`Hospital` `kind` allowlist**: `report` (facility matches `g.facility`), `seen`, `reply`, `issue`, `handover` (active `request.id` matches `g.facility`).
  - **`Crew` `kind` allowlist**: `needs`, `depart`, `select`, `depart_alert`, `arrive`, `accept_assignment`, `navigate_pickup`, `arrive_pickup`, `assess`.
  - **`Presenter`** may execute any of the above plus scenario controls in `convex/domain.js` (`peak`, `flood`, `blocked`, `tick`).

### 4. Guardrails for UI development
- **Do not break Field or backend**: Keep `npm test`, `npm run build`, and `npm run build:field` passing. Do not remove or break `design-system/field-home.html`, `design-system/crew-entry.js`, `field/entry.mjs`, or `scripts/build-field.mjs`.
- **Keep `convex/` stable**: Only extend `convex/` if strictly necessary and coordinate schema/API changes so deployed Field clients stay compatible.
- **No fake local state across roles**: Operator, Hospital, Crew, and Family views must sync solely through `demo:snapshot` and `demo:command`.
- **Simulation disclaimer**: Always display that data is fictional/simulated (no real patient data, clinical advice, or emergency dispatch).

### 5. Commands
- `npm test` — Run rule, domain, and Field entry unit tests (Node test runner).
- `npm run build` — Typecheck `convex/` (`tsc -p convex/tsconfig.json --noEmit`).
- `npm run integration` — Run end-to-end Convex integration test (`tests/server.mjs`, requires local Convex at `http://127.0.0.1:3210`).
- `npm run build:field` — Build static `dist/` for Cloudflare Pages (`VITE_CONVEX_URL` optional for standalone preview, required for live Crew entry).
