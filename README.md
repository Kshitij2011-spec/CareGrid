# CareGrid

CareGrid is a real-time emergency coordination simulation built on **Convex** and **Cloudflare Pages**. It models how ambulance crews (**Field**), dispatch operators (**Command / Studio**), hospital receiving teams (**Receive**), and families (**Connect**) share live readiness and route-disruption state.

> **Simulation notice:** All scenarios, facilities (`A`, `B`, `C` near Kurla, Mumbai), and patient needs are fictional exercise data. Not for real emergency dispatch or clinical use.

## Repository & Deployment Status

- **GitHub Repository:** https://github.com/Kshitij2011-spec/CareGrid
- **Live Field UI (Cloudflare Pages):** https://caregrid-3vl.pages.dev (Design System specimen: https://caregrid-3vl.pages.dev/design-system/)
- **Live Convex Backend (Production):** `https://rosy-mandrill-524.convex.cloud`
- **Operator UI (`/run` Dispatch + Studio), Hospital Dashboard UI (`/receive`), and Family Status UI (`/status`):** Ready to be built by teammates/agents against `https://rosy-mandrill-524.convex.cloud` (or a local anonymous Convex instance) using the shared `convex/demo.ts` API.

## Architecture Overview

| Area | Location | Purpose |
|---|---|---|
| Convex Backend | `convex/schema.ts`, `convex/demo.ts`, `convex/domain.js`, `convex/lifecycle.js` | Sandbox runs, SHA-256 scoped grants, atomic `command` mutations, role-projected `snapshot` queries |
| Field UI | `design-system/field-home.html`, `design-system/crew-entry.js`, `field/entry.mjs` | Mobile ambulance crew experience + Crew `#join=<secret>` entry + standalone walkthrough |
| Design System | `DESIGN.md`, `design-system/tokens.css`, `design-system/light-components.css`, `design-system/index.html` | Shared colors, spacing, typography, and Light UI components |
| Product & API Specs | `docs/caregrid/01_PRD.md`, `02_Design.md`, `03_Engineering.md`, `04_QA_and_Delivery.md`, `06_Field_Functional_Contract.md` | Screen contracts, matching rules, acceptance criteria, and verification gates |
| Pages Build | `scripts/build-field.mjs` | Packages `dist/` for Cloudflare Pages and injects `VITE_CONVEX_URL` |
| Tests | `tests/domain.mjs`, `tests/field-entry.mjs`, `tests/server.mjs`, `docs/caregrid/rules.test.mjs` | Unit tests + live Convex integration tests |

## Local Development

### Option A: Local anonymous Convex (no account needed)
Use two PowerShell terminals:

```powershell
# Terminal 1: install dependencies and start local Convex
npm.cmd ci
$env:CONVEX_AGENT_MODE='anonymous'
npm.cmd run dev
```

```powershell
# Terminal 2: run unit tests, typecheck, and live integration tests
npm.cmd test
npm.cmd run build
npm.cmd run integration
```

To preview the Field UI locally, serve the repo root over HTTP (for example `npx http-server -p 4173`) and open `http://127.0.0.1:4173/design-system/field-home.html` (or `/design-system/index.html` for the design system specimen).

### Option B: Connect to a deployed Convex backend
Set `VITE_CONVEX_URL` in your frontend environment (or `.env.local`, which is gitignored) to your `https://<deployment>.convex.cloud` URL. Never commit `.env.local` or `.convex/`.

## Developing the Operator UI & Hospital Dashboard UI with AI Agents

Anyone cloning this repository can point an AI coding agent (Codex, Claude Code, Antigravity, Cursor, etc.) at `AGENTS.md` and `docs/caregrid/` to build the remaining UIs against the existing Convex backend.

**Recommended agent prompt (copy & paste):**
> Read `AGENTS.md`, `DESIGN.md`, `docs/caregrid/02_Design.md`, `docs/caregrid/03_Engineering.md`, and `convex/demo.ts`. Build the Operator UI (Dispatch `/run` + Studio presenter/invite/scenario controls) and Hospital Dashboard UI (`/receive` inbox, Seen/Ready/Limited/Unable replies, resource toggles, handover/issue) plus Family Status (`/status`) connected to the existing `convex/demo.ts` API (`createRun`, `invite`, `revoke`, `closeRun`, `snapshot`, `command`). Follow the tokens in `design-system/tokens.css` and `design-system/light-components.css`, keep all existing Field UI (`design-system/field-home.html`) and `scripts/build-field.mjs` working, and verify with `npm test` and `npm run build`.

## Deploy

### 1. Deploy Convex Backend
1. Authenticate Convex once: `npx convex login`
2. Configure a cloud project (first time): `npx convex dev --configure=new --once`
3. Deploy to production: `npx convex deploy`
4. Copy the production `.convex.cloud` URL for `VITE_CONVEX_URL`.

### 2. Build & Deploy Field UI to Cloudflare Pages
```powershell
$env:VITE_CONVEX_URL='https://<your-deployment>.convex.cloud'
npm.cmd ci
npm.cmd run build:field
```
Publish the generated `dist/` directory to Cloudflare Pages (`_redirects` routes `/` to `/design-system/field-home.html`). Keep `CONVEX_DEPLOY_KEY` in hosting/CI secrets only — never expose deploy keys in frontend builds.
