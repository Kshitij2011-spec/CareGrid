# CareGrid v2 · copy kit to docs/caregrid
## Paste into Codex
Read docs/caregrid, inspect repo and AGENTS.md, run node --test docs/caregrid/rules.test.mjs. Use 00 reuse policy, 01 scope, 02 UX, 03 server contract, 04 release gates and 05 presentation. Replace previous kit instructions. Implement in slices: isolated run → hospital invite in second browser → select B → Seen → Ready → flood → review → reconfirm. Prove this with browser contexts before polish. Use supplied reference logic, never fake cross-device changes. Continue through release gates. Preserve unrelated work. Ask for account setup when needed. No payments, public deployment or submission without approval. Deliver README, env example, build/test instructions, observed tests, gaps and authorized links only.
## Greenfield setup
1. Node 24 used for fixture checks. From kit run node --test rules.test.mjs.
2. In clean parent: npm create vite@latest caregrid -- --template react-ts
3. cd caregrid && npm install && npm install convex lucide-react
4. npx convex dev (team owner signs in, selects Free project, never commit .env.local). Second terminal npm run dev. Wrap app with ConvexProvider using VITE_CONVEX_URL. Prove one read/write across browsers immediately.
5. npm install -D @playwright/test && npx playwright install chromium. Commit lockfile. npm ci, tests, npm run build, npx playwright test against development only.
6. With approval npx convex deploy; set VITE_CONVEX_URL to production URL before Pages build, npm run build output dist. No secret deploy key in Vite. Verify logged-out phone and laptop. If account blocked >30 min use a local fixture for UI work only; not a shared demo. One deployment owner. Day 1 vertical slice, day 2 release, day 3 buffer.
