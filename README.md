# CareGrid backend

## Field preview and contributor handoff

- Read [AGENTS.md](AGENTS.md), [DESIGN.md](DESIGN.md), and [the Field functional contract](docs/caregrid/06_Field_Functional_Contract.md).
- The Field UI lives in `design-system/field-home.html`. Serve the repository over localhost for development. Use **Open standalone preview** for the fictional end-to-end walkthrough.
- The operator and hospital UIs can reuse the shared Convex API in `convex/demo.ts`. Studio grants the operator the Dispatch role and each hospital its own Hospital scope. See [engineering notes](docs/caregrid/03_Engineering.md) before building integrations.
- For Pages, run `npm ci` and `npm run build:field`, and publish `dist`. Set the public build variable `VITE_CONVEX_URL` to the deployed Convex origin to enable Crew entry. Keep deployment keys in the hosting provider's secret settings.

CareGrid currently contains the Convex backend, matching rules, fictional emergency scenarios, and backend tests.

## Run locally

Use two PowerShell terminals. Install dependencies and start local Convex in the first terminal:

```powershell
npm.cmd ci
$env:CONVEX_AGENT_MODE='anonymous'
npm.cmd run dev
```

In the second terminal run:

```powershell
npm.cmd test
npm.cmd run build
npm.cmd run integration
```

The integration test requires local Convex at http://127.0.0.1:3210. The build command type-checks the Convex project. Keep .env.local and the .convex folder private.

## Source

- convex/ holds the schema, authorized operations, incident lifecycle and generated API.
- docs/caregrid/ holds the reference rules and fixtures that the backend imports.
- tests/ holds the backend domain and integration checks.

The previous frontend sources, manifests and browser tests are stored in the sibling directory CareGrid-frontend-archive-2026-12-15. The Figma design is separate from this repository.
