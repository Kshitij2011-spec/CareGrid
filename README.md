<div align="center">

<img src="docs/assets/caregrid-logo.svg" alt="CareGrid medical network logo" width="76" height="76" />

# CareGrid

**Real-time emergency coordination simulation across 108 Command, Mobile Field Crew, Receiving Hospital, and Family Connect.**

[![Tests](https://img.shields.io/badge/tests-32%20passing-248a3d?style=flat-square)](#testing)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-007aff?style=flat-square)](tsconfig.app.json)
[![React](https://img.shields.io/badge/React-19-1d1d1f?style=flat-square)](package.json)
[![Backend](https://img.shields.io/badge/Convex-Realtime-005fc7?style=flat-square)](convex/demo.ts)
[![Hosting](https://img.shields.io/badge/Cloudflare-Pages-f38020?style=flat-square)](https://caregrid-3vl.pages.dev/)
[![Walkthrough](https://img.shields.io/badge/Film-3%3A00%20Walkthrough-10283d?style=flat-square)](#video-walkthrough)

[Live Demo](https://caregrid-3vl.pages.dev/) · [Video Walkthrough](#video-walkthrough) · [Workspaces](#workspaces) · [Architecture](#architecture) · [Quickstart](#quickstart) · [Deployment](#deployment)

</div>

> [!WARNING]
> **Simulation environment only.** All incidents, patients, travel estimates, and hospital facilities (`A`, `B`, `C` near Kurla, Mumbai) use synthetic exercise data. Do not use CareGrid for live emergency dispatch, autonomous triage, or clinical care.

CareGrid connects four role-scoped web applications to a single Convex state machine ([`convex/demo.ts`](convex/demo.ts), [`convex/lifecycle.js`](convex/lifecycle.js), [`convex/domain.js`](convex/domain.js)) over OpenFreeMap Positron and MapLibre GL maps. Availability toggles, unit assignment, 5-capability intake assessments, hospital readiness replies, route detours, handover confirmation, and incident closure propagate across every open surface in real time.

## Video walkthrough

Watch the highlight preview below, or open the full **3-minute narrated walkthrough** in [`docs/assets/caregrid-walkthrough.mp4`](docs/assets/caregrid-walkthrough.mp4) recorded directly from live multi-tab sessions on `caregrid-3vl.pages.dev`.

<div align="center">

<a href="docs/assets/caregrid-walkthrough.mp4">
  <img src="docs/assets/caregrid-demo-reel.gif" alt="CareGrid 3-minute walkthrough highlight reel across 108 Command, Field Crew, Hospital Receive, and Family Connect" width="820" />
</a>

</div>

<details>
<summary><strong>Chapter index (3:00 narrated walkthrough · 13 scenes)</strong></summary>

| Timestamp | Scene | What it demonstrates |
|---|---|---|
| `0:00 – 0:12` | Welcome & thesis | Hero workspace preview and the four connected surfaces |
| `0:12 – 0:25` | Sandbox & security | One-click 2-hour run creation, `#join=<secret>` hash stripping, and SHA-256 grants |
| `0:25 – 0:39` | Network architecture | How `/run`, `/crew`, `/receive`, and `/status` sync through `demo:snapshot` and `demo:command` |
| `0:39 – 0:54` | Site 1: 108 Command | OpenFreeMap Positron routing and `AMB-04` availability gating from Field |
| `0:54 – 1:10` | Dispatch & route erasure | `CG-01` assignment, 50% iOS sheet snap-up, and live blue route erasure behind `AMB-04` |
| `1:10 – 1:25` | Site 2: Mobile Field Crew | Full-height assessment sheet selecting all 5 capabilities (`Trauma team`, `CT`, `ICU`, `Ventilator`, `Blood`) |
| `1:25 – 1:39` | Ranking & phone check | Transparent matching across Hospitals A, B, and C with report age and **Verify by phone** logs |
| `1:39 – 1:53` | Site 3: Hospital Receive | **Choose hospital site** (`A`, `B`, `C`), all 5 capability switches on Hospital C, and **Switch site** to Hospital A |
| `1:53 – 2:06` | 3-way live sync | Synchronized `Depart & alert` -> `Mark as Seen` -> `Ready` window across Crew, Receive, and Command |
| `2:06 – 2:19` | Site 4: Family Connect | Expiring 30-minute status portal showing destination and IST ETA while shielding clinical notes |
| `2:19 – 2:32` | Disruptions & detours | Studio flood corridor routing and explicit operator reconfirmation |
| `2:32 – 2:44` | Handover & closure | Crew handover entry, Hospital C intake confirmation, and ticket resolution into `CG-02` |
| `2:44 – 3:00` | Summary lockup | All four live workspaces and deployment links |

</details>

## Live deployment

| Surface | Route | Live URL |
|---|---|---|
| Welcome & Session Entry | `/` | https://caregrid-3vl.pages.dev/ |
| 108 Command & Presenter Studio | `/run` | https://caregrid-3vl.pages.dev/run |
| Mobile Field Crew | `/crew` | https://caregrid-3vl.pages.dev/crew |
| Receiving Hospital Desk (`A`, `B`, `C`) | `/receive` | https://caregrid-3vl.pages.dev/receive |
| Family Status Connect | `/status` | https://caregrid-3vl.pages.dev/status |
| Design System Specimen | `/design-system/` | https://caregrid-3vl.pages.dev/design-system/ |
| Convex Production Deployment | — | `https://rosy-mandrill-524.convex.cloud` |

> [!NOTE]
> Opening `/crew`, `/receive`, or `/status` in new tabs on the same browser while `/run` is active connects them via `BroadcastChannel` (with explicit site choice on `/receive`). To join from another device or browser profile, generate a scoped invitation link under **Studio -> Invites** in `/run`.

## Workspaces

### 1. Welcome & Session Entry (`/`)
Starts a private 2-hour simulation run as `Presenter` or opens a scoped invitation URL (`#join=<secret>`). Secrets are stripped from the URL fragment via `history.replaceState` and stored per tab in `sessionStorage`.

### 2. 108 Command (`/run`)
Map-first desktop operator desk built with OpenFreeMap Positron and MapLibre GL:
- **Availability gating**: `AMB-04` cannot be assigned until the Field Crew taps **Go available**.
- **Transparent hospital ranking**: Scores Hospitals `A`, `B`, and `C` across all five clinical requirements (`Trauma receiving team`, `CT imaging`, `ICU bed`, `Ventilator`, `Blood availability`) alongside report age, mismatch explanations, and **Verify by phone** logs.
- **Explicit human control**: Operators confirm destination switches, inspect completed ticket history, and transition directly into the next incident (`CG-01` -> `CG-02`).
- **Presenter Studio**: Outside the operational panel, controls role invites, optional **Auto-driver** mode, and scenario toggles (`Peak`, `Flood`, `Closed`, `+1m`).

<div align="center">
  <img src="docs/assets/shot-command.png" alt="108 Command desktop workspace showing 5-capability intake synced on Incident CG-01 and live OpenFreeMap routes to Hospitals A, B, and C" width="760" />
</div>

### 3. Mobile Field Crew (`/crew`)
Mobile-first interface ([`design-system/field-home.html`](design-system/field-home.html)) using Apple iOS Light sheet detents (`30%`, `50%`, `100%`):
- Toggles duty availability, presents incoming emergency requests in a 50% snap sheet, and erases the completed blue route polyline behind the moving ambulance marker.
- Opens a full-height parked assessment sheet where crews select any combination of the **5 clinical capabilities** and submit observations directly to Convex.
- Supports route previews, flood detour comparisons, **Confirm arrival**, and structured handover notes.

<div align="center">
  <img src="docs/assets/shot-field-crew.png" alt="Mobile Field Crew full-height assessment sheet with all five clinical capability checkboxes checked above Find hospital" width="320" />
</div>

### 4. Hospital Receive (`/receive`)
Facility-scoped intake console supporting all three exercise hospitals (`Hospital A · Kurla West`, `Hospital B · Kurla North`, `Hospital C · Kurla East`):
- Prompts you on load with **Choose hospital site** and keeps a **Switch site** action in the toolbar so teams can inspect or operate any facility without leaving the workflow.
- Exposes real-time capability switches for all **5 driver-selectable resources** (`Trauma receiving team`, `CT imaging`, `ICU bed`, `Ventilator`, `Blood availability`), immediately updating matching in Command and Field.
- Separates receipt acknowledgement (**Mark as Seen**) from explicit readiness replies (`Ready ±5 min window`, `Limited`, `Unable`, `Cannot confirm yet`), **Confirm handover**, and **Receiving issue**.

<div align="center">
<table>
  <tr>
    <td width="46%" align="center">
      <img src="docs/assets/shot-hospital-picker.png" alt="Choose hospital site picker listing Hospital A, Hospital B, and Hospital C" />
      <br /><sub><b>Multi-site chooser (`/receive`)</b> · Select Hospital A, B, or C</sub>
    </td>
    <td width="54%" align="center">
      <img src="docs/assets/shot-hospital-receive.png" alt="Hospital C receiving desk showing all five service switches enabled, Mark as Seen, and Ready confirmation" />
      <br /><sub><b>Hospital C · Kurla East</b> · 5 service switches &amp; Ready reply</sub>
    </td>
  </tr>
</table>
</div>

### 5. Family Connect (`/status`)
Read-only 30-minute expiring status view presenting the approved destination, broad journey stage (`Coordinating`, `Destination set`, `En route`, `Arrived`, `Transfer pending`, or `Handed over`), and expected IST arrival window. Clinical crew observations, phone logs, and rejected hospital candidates stay projected out at the backend query layer.

<div align="center">
  <img src="docs/assets/shot-family-connect.png" alt="Family Connect status card showing En route to Hospital C, expected arrival time in IST, link expiry, and privacy notice" width="680" />
</div>

## Architecture

```mermaid
flowchart LR
  Welcome["Welcome (/)"] -->|"demo:createRun"| Convex[("Convex State Machine\nruns · grants · receipts")]
  Command["108 Command (/run)"] <-->|"demo:snapshot / command"| Convex
  Field["Field Crew (/crew)"] <-->|"demo:snapshot / command"| Convex
  Receive["Hospital Receive (/receive)"] <-->|"demo:snapshot / command"| Convex
  Status["Family Connect (/status)"] <-->|"demo:snapshot (scoped)"| Convex
  Command -.->|"BroadcastChannel handshake"| Field
  Command -.->|"BroadcastChannel handshake"| Receive
  Command -.->|"BroadcastChannel handshake"| Status
```

- **Role-scoped credentials**: Clients generate 64-character hex secrets locally, transmit only SHA-256 digests (`demo:createRun` / `demo:invite`), strip `#join=<secret>` immediately, and isolate tokens in per-tab `sessionStorage`.
- **Optimistic concurrency & idempotency**: `demo:command` enforces matching state `version`, command freshness (`<= 5 min`), role & facility allowlists (`Presenter`, `Dispatch`, `Crew`, `Hospital`), and 64-character `commandId` receipt deduplication.
- **Static Cloudflare Pages routing**: [`scripts/build-field.mjs`](scripts/build-field.mjs) emits `run.html`, `receive.html`, `status.html`, `_redirects`, and `<meta name="caregrid-convex-url">` tags into `dist/`.

## Repository structure

| Path | Purpose |
|---|---|
| [`convex/`](convex/) | Schema ([`schema.ts`](convex/schema.ts)), queries & mutations ([`demo.ts`](convex/demo.ts)), hospital matching ([`domain.js`](convex/domain.js)), lifecycle state machine ([`lifecycle.js`](convex/lifecycle.js)) |
| [`src/`](src/) | React 19 + TypeScript UI (`WelcomePage`, `CommandPage`, `CommandMap`, `ReceivePage`, `HospitalReceiveView`, `StatusPage`) |
| [`design-system/`](design-system/) | Mobile Field Crew app ([`field-home.html`](design-system/field-home.html), [`crew-entry.js`](design-system/crew-entry.js)), shared tokens ([`tokens.css`](design-system/tokens.css)), Light CSS components |
| [`field/`](field/) | Headless Crew entry validator ([`entry.mjs`](field/entry.mjs)) |
| [`scripts/`](scripts/) | Static build & Field bundle packager ([`build-field.mjs`](scripts/build-field.mjs)) |
| [`tests/`](tests/) | Domain ([`domain.mjs`](tests/domain.mjs)), Field entry ([`field-entry.mjs`](tests/field-entry.mjs)), and live integration suite ([`server.mjs`](tests/server.mjs)) |
| [`docs/caregrid/`](docs/caregrid/) | PRDs, screen specs, reference rule engine ([`rules.mjs`](docs/caregrid/rules.mjs)), and rule tests |
| [`docs/assets/`](docs/assets/) | CareGrid logo SVG, README highlight GIF, full 3-minute web walkthrough MP4, and framed UI screenshots |

## Quickstart

### Prerequisites
- **Node.js** 20+ and **npm**
- **Convex CLI** (`npx convex`) — optional when using local anonymous mode
- **Wrangler CLI** (`npx wrangler`) — only needed for Cloudflare Pages deploys

### Run locally (no cloud account required)

1. Clone and install dependencies:
   ```powershell
   git clone https://github.com/Kshitij2011-spec/CareGrid.git
   cd CareGrid
   npm ci
   ```
2. Start the local anonymous Convex backend in terminal 1:
   ```powershell
   $env:CONVEX_AGENT_MODE = "anonymous"
   npm run dev
   ```
3. Start the Vite dev server in terminal 2:
   ```powershell
   npm run dev:web
   ```

> [!NOTE]
> [`vite.config.ts`](vite.config.ts) injects `<meta name="caregrid-convex-url">` into `design-system/field-home.html` from `.env.local` (see [`.env.example`](.env.example)) or your shell `VITE_CONVEX_URL`.

## Testing

```powershell
# 1. Domain, matching rules, and Field entry tests (32 tests)
npm test

# 2. Typecheck Convex functions and React application
npm run build

# 3. End-to-end Convex integration test (requires local Convex at http://127.0.0.1:3210)
npm run integration
```

## Deployment

### 1. Deploy Convex backend
```powershell
npx convex login
npx convex dev --configure=new --once   # First-time configuration only
npx convex deploy --yes
```

### 2. Build and deploy to Cloudflare Pages
```powershell
$env:VITE_CONVEX_URL = "https://<your-deployment>.convex.cloud"
npm run build
npm run build:web
npx wrangler pages deploy dist --project-name=caregrid --branch=main
```

## Regenerate the walkthrough video

The full walkthrough film can be rebuilt locally with Remotion 4, Playwright, `edge-tts`, and FFmpeg inside an isolated `video/` workspace using the [`capture-live-ui`](https://www.ui-skills.com/collections/videos) pipeline (`1920×1080` master output at `video/out/CareGrid-3min-Product-Film.mp4`), keeping the main CareGrid app bundle untouched.
