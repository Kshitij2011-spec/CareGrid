# CareGrid status

- **Backend (`convex/`):** Implemented and tested (schema, role-scoped grants, atomic commands, matching rules, operational lifecycle, and integration suite).
- **Field UI (`design-system/field-home.html`):** Implemented and packaged for Cloudflare Pages via `npm run build:field`.
- **Remaining UIs for parallel development:** Operator UI (Dispatch `/run` + Studio), Hospital Dashboard UI (Receive `/receive`), and Family Status UI (Connect `/status`) — ready to build against `convex/demo.ts` using `AGENTS.md` and `docs/caregrid/02_Design.md`.
