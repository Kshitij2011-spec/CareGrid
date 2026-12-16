<div align="center">

# CareGrid

**Real-time emergency coordination simulation across 108 Command, Field Crew, Receiving Hospital, and Family Status.**

[![Tests](https://img.shields.io/badge/tests-32%20passing-248a3d?style=flat-square)](#testing)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-007aff?style=flat-square)](tsconfig.app.json)
[![React](https://img.shields.io/badge/React-19-1d1d1f?style=flat-square)](package.json)
[![Backend](https://img.shields.io/badge/Convex-Realtime-005fc7?style=flat-square)](convex/demo.ts)
[![Hosting](https://img.shields.io/badge/Cloudflare-Pages-f38020?style=flat-square)](https://caregrid-3vl.pages.dev/)

[Live Demo](https://caregrid-3vl.pages.dev/) · [Workspaces](#workspaces) · [Architecture](#architecture) · [Quickstart](#quickstart) · [Deployment](#deployment)

</div>

> [!WARNING]
> **Simulation environment only.** All incidents, patients, travel estimates, and hospital facilities (`A`, `B`, `C` near Kurla, Mumbai) use synthetic exercise data. CareGrid must not be used for real emergency dispatch, autonomous triage, or clinical care.

CareGrid models live coordination between four role-scoped workspaces synced atomically through a Convex state machine (`convex/demo.ts`, `convex/lifecycle.js`, `convex/domain.js`) and OpenFreeMap Positron / MapLibre GL maps. Every state change—unit availability, dispatch assignment, pickup assessment, hospital readiness verification, detour rerouting, handover confirmation, and incident closure—propagates across active views in real time.

## Live Deployment

| Surface | Path | URL |
|---|---|---|
| Welcome & Session Entry | `/` | https://caregrid-3vl.pages.dev/ |
| 108 Command & Presenter Studio | `/run` | https://caregrid-3vl.pages.dev/run |
| Mobile Field Crew | `/crew` | https://caregrid-3vl.pages.dev/crew |
| Receiving Hospital Desk | `/receive` | https://caregrid-3vl.pages.dev/receive |
| Family Status Connect | `/status` | https://caregrid-3vl.pages.dev/status |
| Design System Specimen | `/design-system/` | https://caregrid-3vl.pages.dev/design-system/ |
| Convex Production Deployment | — | `https://rosy-mandrill-524.convex.cloud` |

> [!NOTE]
> Opening `/crew`, `/receive`, or `/status` in separate tabs on the same browser while `/run` is active automatically connects them via `BroadcastChannel`. To join from another device or browser profile, generate a scoped link under **Studio → Invites** in `/run`.

## Workspaces

- **Welcome (`/`):** Starts a private 2-hour sandbox run as `Presenter` or opens an invitation link (`#join=<secret>`) routed to the corresponding role.
- **108 Command (`/run`):** Map-first operator workspace with live OpenFreeMap Positron routing, unit availability gating (`AMB-04` becomes assignable once Field taps **Go available**), hospital ranking and phone-verification logging, explicit human-approved destination switching, handover resolution, completed ticket history, and automatic next-emergency sequencing (`CG-01`, `CG-02`, ...). Includes presenter **Studio** controls for role invites, optional **Auto-driver** mode, and `Peak` / `Flood` / `Closed` / `+1m` scenario toggles.
- **Mobile Field Crew (`/crew`):** Mobile-first viewport (`design-system/field-home.html`) with a snap-enabled bottom sheet (`30%`, `50%`, `100%`), availability toggle, accept/reject handling, live route progress erasure behind the moving ambulance, patient needs assessment, hospital selection, detour comparison, and handover recording.
- **Hospital Receive (`/receive`):** Scoped receiving facility inbox showing active pre-alerts, crew observations, facility service toggles (`Team`, `CT`), receipt acknowledgement (**Mark as Seen**), readiness replies (`Ready`, `Limited`, `Unable`, `Cannot confirm yet`), and **Confirm handover** / **Receiving issue** controls.
- **Family Connect (`/status`):** Read-only, 30-minute expiring status page projecting only the approved destination, broad journey stage, and expected arrival window while keeping clinical details private.

## Architecture

```mermaid
flowchart LR
  Welcome["Welcome (/)"] -->|"demo:createRun"| Convex[("Convex State Machine\nruns · grants · receipts")]
  Command["108 Command (/run)"] <-->|"demo:snapshot / command"| Convex
  Field["Field Crew (/crew)"] <-->|"demo:snapshot / command"| Convex
  Receive["Hospital Receive (/receive)"] <-->|"demo:snapshot / command"| Convex
  Status["Family Connect (/status)"] <-->|"demo:snapshot (scoped)"| Convex
  Command -.->|"BroadcastChannel auto-join"| Field
  Command -.->|"BroadcastChannel auto-join"| Receive
  Command -.->|"BroadcastChannel auto-join"| Status
```

### Key Features

- **Role-scoped security:** Access links pass 64-character hex secrets in the URL fragment (`#join=<secret>`), strip the hash via `history.replaceState`, persist secrets in per-tab `sessionStorage`, and verify SHA-256 digests in the `grants` table.
- **Optimistic concurrency & idempotency:** All `demo:command` mutations validate state `version`, command age (`<= 5 min`), role allowlists (`Presenter`, `Dispatch`, `Crew`, `Hospital`), and `commandId` receipts.
- **Zero-mismatch static routing:** `scripts/build-field.mjs` emits `run.html`, `receive.html`, `status.html`, and `_redirects` alongside injected `<meta name="caregrid-convex-url">` configuration for direct URL loads on Cloudflare Pages.

## Repository Structure

| Path | Description |
|---|---|
| [`convex/`](convex/) | Schema (`schema.ts`), public queries/mutations (`demo.ts`), matching rules (`domain.js`), operational step machine (`lifecycle.js`) |
| [`src/`](src/) | React + TypeScript application (`WelcomePage`, `CommandPage`, `CommandMap`, `ReceivePage`, `HospitalReceiveView`, `StatusPage`) |
| [`design-system/`](design-system/) | Mobile Field Crew UI (`field-home.html`, `crew-entry.js`), design tokens (`tokens.css`), Light components (`light-components.css`), specimen (`index.html`) |
| [`field/`](field/) | Standalone Crew session validation module (`entry.mjs`) |
| [`scripts/`](scripts/) | Cloudflare Pages & Field asset packager (`build-field.mjs`) |
| [`tests/`](tests/) | Domain (`domain.mjs`), Field entry (`field-entry.mjs`), and live Convex integration tests (`server.mjs`) |
| [`docs/caregrid/`](docs/caregrid/) | Product, design, engineering specs, reference rule engine (`rules.mjs`), and rule tests (`rules.test.mjs`) |

## Quickstart

### Prerequisites

- **Node.js** 20+ and **npm**
- **Convex CLI** (`npx convex`) — optional if running in local anonymous mode
- **Wrangler CLI** (`npx wrangler`) — only needed for Cloudflare Pages deployment

### Installation

```powershell
git clone https://github.com/Kshitij2011-spec/CareGrid.git
cd CareGrid
npm ci
```

### Run Locally (Anonymous Convex, No Cloud Account Required)

Start the local Convex backend in terminal 1:

```powershell
$env:CONVEX_AGENT_MODE = "anonymous"
npm run dev
```

Start the Vite dev server (serves `/`, `/run`, `/crew`, `/receive`, `/status`, and `/design-system/field-home.html`) in terminal 2:

```powershell
npm run dev:web
```

> [!NOTE]
> `vite.config.ts` automatically reads `VITE_CONVEX_URL` (from `.env.local` or your shell environment) and injects `<meta name="caregrid-convex-url">` into `design-system/field-home.html` during `npm run dev:web`.

### Connect to a Cloud Convex Deployment

Configure `.env.local` (gitignored; see [`.env.example`](.env.example)):

```env
VITE_CONVEX_URL=https://<your-deployment>.convex.cloud
```

> [!IMPORTANT]
> Never commit `.env.local`, `.convex/`, or deploy keys. Keep `CONVEX_DEPLOY_KEY` strictly in CI or hosting provider secrets.

## Testing

Run the unit test suite, TypeScript checks, and live integration tests:

```powershell
# 1. Domain, rule engine, and Field entry unit tests (32 tests)
npm test

# 2. Typecheck Convex functions and React application
npm run build

# 3. Live Convex integration test (requires local Convex at http://127.0.0.1:3210)
npm run integration
```

## Deployment

### 1. Deploy Convex Backend

```powershell
npx convex login
npx convex dev --configure=new --once   # First-time setup only
npx convex deploy --yes
```

Copy the resulting production `https://<deployment>.convex.cloud` URL.

### 2. Build & Deploy UI to Cloudflare Pages

```powershell
$env:VITE_CONVEX_URL = "https://<your-deployment>.convex.cloud"
npm run build
npm run build:web
npx wrangler pages deploy dist --project-name=caregrid --branch=main
```

`npm run build:web` runs Vite bundling followed by `node scripts/build-field.mjs`, producing `dist/` with root-level `run.html`, `receive.html`, `status.html`, `_redirects` (`/crew → /design-system/field-home.html`), and bundled Field assets pointing to your production `VITE_CONVEX_URL`.
