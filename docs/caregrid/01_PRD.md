# Product requirements | CareGrid v2 · Round 1
Supersedes v1 for this build. Source of scope: supplied PS-01 pp.1–2 and official PPT template. Proposed defaults, not validated clinical policy. This is a public simulation, never an operational dispatch product.

## Outcome and boundary
Answer four questions: Which destinations are plausible? What evidence supports them? Has the receiving team replied for this journey? Does its answer still apply? One Mumbai scenario, one active transport leg per run, three fictional facilities, one alternate route. Explicit human choices only. Do not delay transport to wait for software. No diagnoses, auto-triage, automated diversion, payment, patient registration, live traffic, device GPS, actual SMS, production accounts or hospital integrations.

## Release sequence
**18-hour core (template scope, not a promise of production):** seeded case, candidates with reasons, select B, pre-alert, Seen vs Ready, ETA shift, review, reconfirm and handover. Shared server state in distinct browsers. Use fixture geometry first.
**Two-day release:** add isolated judge sessions, C phone verification, family projection, no-feed and offline indicators, limited/unable branch, linked transfer initiation, tested public staging and recording. Keep slides honest if any branch remains design-only.
**Third day:** route polish, accessibility and failure testing, screenshots, edit video, rehearse. No new feature until complete dress rehearsal. Cut animation, elaborate map, analytics and account onboarding first. Do not cut stale confirmation, access boundaries, real synchronization or reset.

## Acceptance contract
| ID | User story | Observable acceptance |
|---|---|---|
| 01 | Dispatch starts a case at call time | One seeded call opens with pickup, unit and assessment source. Requirements pending shows no clinical match. Dispatcher can record an externally chosen provisional destination without claiming suitability. Crew can revise assessed tags later. |
| 02 | Crew needs quick options | Prefilled case to comparison in ≤3 actions, target ≤15 s in peer test. No free text. Show absolute arrival, minutes, evidence age, missing capability and suggested action. No controls required in motion. |
| 03 | Dispatcher selects a destination | One action sends a pre-alert to selected facility only. Travel status independent of receiving reply. No automatic choice. |
| 04 | Hospital handles interruptions | Inbox shows unit, reference, assessed category, requested resources, ETA, last change. Seen in one tap, Ready for displayed window in one more; Limited/Unable use reason chips. Staff may respond directly. |
| 05 | A reply may stop applying | Flood changes route and arrival; old confirmation becomes historical, not a refusal. One recheck per invalidated confirmation; reconfirmation covers new ETA. Never silently restore old Ready. |
| 06 | No live data | Separate unverified C from unavailable A. Dispatch logs mock telephone answer, source, time, facility and capability. This is general evidence, not a receiving commitment. No-response raises contact prompt without blocking. |
| 07 | Authorized switch | Preview old/new, ETA and reason. Explicit approval closes old request and notifies old inbox, issues new request and updates family. Late replies cannot revive it. |
| 08 | Arrival | Arrived does not equal handed over. Receiving staff confirm handover. If unable on arrival, present linked transfer draft retaining reference and requirements, new origin, no destination inherited. Authorized staff initiate only; second journey outside scope. |
| 09 | Family | Operator explicitly enables temporary link. Only destination, broad status, approximate arrival and last update; no clinical details, map or alternatives. Revocation/reset/expiry deny access. |
| 10 | Lost connection | Keep last view marked offline with timestamp. Disable remote writes, show contact fallback, no false sent/ready. Reconnect with authoritative snapshot. No cold-start offline navigation claim. |
| 11 | Judge | Launch without signup, see clear simulation label, resume role or join second device, replay without modifying another run. |

## What would invalidate our pitch?
If receiving staff cannot give a meaningful time-bound reply, test “confirmed for ETA X, review if ETA changes materially” instead. If the team cannot enter requirements without delaying work, move entry to dispatch. If staff do not reply, retain unverified visibility and voice fallback. A real pilot needs clinical governance, reviewed terminology, language/accessibility testing, data agreements, security and Indian privacy review. No DPDP compliance or clinical efficacy claim.

## Evidence plan
Time from opening prefilled case to options; action count for Seen and Ready; cross-device propagation; invalidated responses still shown as current; spurious review prompts; unauthorized disclosures. Record denominator, conditions and failures. Compare the same deterministic cases against nearest-only and a static status board; measure decision errors under fixture rules, not lives saved. SDG 3 primary; 9 infrastructure, 11 urban resilience, 17 coordination.
