# Eight-slide editorial plan | preserve official template fields
Use five original content layouts in relative order. Insert three explanatory slides. Remove instruction-only note. No invented names, measurements or URLs.

## 1 · Team details (official)
Enter team name, full college and city, four member names and self-reported genders.

## 2 · Problem & proposed solution (official)
Title: CareGrid: Is the Hospital Still Ready When We Arrive?
- Problem: A nearby hospital may lack required resources. Even a hospital that confirms readiness can face a different arrival time or changed requirements before the ambulance reaches it.
- Who: Mumbai ambulance crews, public and private dispatchers, receiving teams and families coordinate across changing travel conditions and uneven access to status updates.
- Shortfall: Bed counts describe facilities. Route estimates describe journeys. Neither alone confirms that a team expects this patient at the revised arrival time.
- What: CareGrid connects dispatch, crews and hospitals through a shared case. It compares suitable destinations, sends a pre-alert and records the arrival window the receiving team confirmed.
- How: When travel or care requirements change, CareGrid identifies affected confirmations, requests review and presents alternatives without automatically changing the destination.
- Distinction: A hospital reply belongs to one case, one set of requirements and one arrival window. An outdated reply stays visible as history, not current readiness.

## 3 · Which hospital? (extra)
Draw the three rows from the team brief with the evidence age next to each. Show 6 / 8 / 10 minutes; distinguish unknown from unavailable. Label synthetic. Explain why C remains worth checking. No medical scoring.

## 4 · What changes after a flood? (extra)
One horizontal clock line: confirmed interval 14:05–14:15; initial 14:10 inside; revised 14:19 outside. Show B rechecking while dispatch verifies C. Caption: “Recheck does not mean refusal.” Human approval required to switch.

## 5 · Technology stack (official)
Frontend React + TypeScript; backend Convex TypeScript functions; database Convex. AI/ML: not required; deterministic rules. Tools: Node test runner, Playwright, route fixtures; list Leaflet/OSRM only if used. Hosting: actual host after deployment.
Workflow: Role-specific clients send actions to Convex mutations. The server checks permissions, recalculates readiness and records changes in one transaction. Each device refreshes only its authorized view.

## 6 · Does it work when information fails? (extra)
Three paired tests: stale report → verify; delayed arrival → review; disconnect → timestamped last-known view. Add one measured cross-device result with sample size, environment and limitations after testing. Show onward-transfer draft as fallback, not automatic transport.

## 7 · Impact, feasibility & viability (official)
- Beneficiaries: Crews see explained options, hospitals get advance notice, dispatchers can resolve exceptions and authorized families receive destination updates.
- Impact: Aim to reduce avoidable coordination delays and improve preparation. SDG 3 primary; SDGs 9, 11 and 17 support resilient citywide coordination.
- Outcome: Report observed stale-confirmation errors across scripted cases and measured alert propagation time. No clinical outcome claims.
- 18 hours: Build a seeded transport case, evidence-based comparison, hospital pre-alert, acknowledgement, arrival-window recheck and handover across two browser sessions.
- Risks: Stale feeds require verification. Network failure exposes last-known status. Staff retain destination decisions. Simulation uses fictional cases and restricted views.
- Resources: Synthetic resource reports, Mumbai route scenarios, test devices and a hosted database.
- Who pays: Pilot with an ambulance operator and partner emergency departments. Institutional subscription is a hypothesis to validate, not contracted revenue.
- Scale: Replace local directories, routing inputs and approved workflow settings without rewriting confirmation rules.
- Sustainability: Test network-level licensing against hosting, onboarding, integration and support costs. No per-referral incentive.

## 8 · UI visuals, links & references (official)
Three actual screenshots: dispatcher comparison, hospital recheck, crew journey. Required by team: tested repository, hosted demo, video. Three references: BMC, Suchana, ORION (linked in brief). Attribute map data on map. If field limits are tight, reduce wording, not font. State simulation prominently.

## Rubric check
Six equal five-mark categories: relevance (2–3), design (3–4), technical credibility (5), feasibility (6–7), impact/SDGs (7), communication (entire 8-slide narrative). An optional prototype supports the PPT; it cannot rescue an unclear slide 2.
