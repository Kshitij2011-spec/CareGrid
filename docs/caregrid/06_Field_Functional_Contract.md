# CareGrid Field functional audit and contract

CareGrid Field is the fictional ambulance crew application. Crews use Field throughout an assignment. Command assigns and coordinates, Receive responds and acknowledges handover, Connect reads a restricted journey projection, and Studio supplies scenario events. Real personnel authentication, real calls, location tracking, and clinical advice are outside this MVP.

## Coverage

Statuses describe the backend or headless implementation. There are no live Field routes or React components in this checkout. The sibling frontend archive has retired screens, simulated map assets, and browser tests. It is a reference for existing contracts and geography.

| Feature | Current implementation | Status | Missing functionality | Required changes |
|---|---|---|---|---|
| Demo entry and recovery | Scoped Crew grants in demo.ts and headless entry adapter | Partially implemented | Route and subscription wiring, explicit denied-vs-revoked display | Bind adapter to the future Field app. Use generic access-unavailable for a null snapshot |
| Accounts and staff directory | None | Unnecessary for the current MVP | Institutional identity and verified staff roles | Defer |
| Driver and EMT responsibilities | Single shared Crew role with server action allowlist | Partially implemented | Separate clinical authorization if roles become distinct | Keep shared simulated crew for MVP. Require scope checks before enabling a driver-only session |
| Ambulance profile and availability | One fixed unit per run | Partially implemented | Readiness, offline duty and reason, Command synchronization | Add independent availability and active-incident guard |
| Dispatch assignment | create_incident and assign_unit validate fixed pickup and unit | Dependent on another platform | Structured dispatch details, cancellation and reassignment | Extend Command actions and versioned incident association |
| Acceptance | Crew allowlist, assigned-phase guard and command receipts | Fully implemented | Assignment time and structured pickup details | Preserve command and expose richer metadata when available |
| Unable to respond | None | Missing | Reason and dispatch alert | Record decline without deleting incident |
| Pickup travel and arrival | navigate_pickup and explicit arrive_pickup | Partially implemented | Coordinates, route, ETA, pickup changes and issue reporting | Reuse archived roads and map inputs for simulation |
| Assessment | assess and needs store CT/team and revision. Empty requirements remain unknown | Partially implemented | Patient reference, assessed category, notes and additional capabilities | Extend validated metadata before expanding matching data |
| Hospital matching and evidence | Existing rules rank CT/team, freshness, simulated route, flood and peak changes | Partially implemented | Broader capability evidence, coordinates and geometry | Reuse rules and expose existing evidence before extending catalog |
| Select, alert and depart | select, depart and depart_alert with version guard and deduplication | Fully implemented | Richer optional pre-alert payload | Keep the independent transitions and manual reason |
| Readiness and review | seen and reply are independent. Request ID, revision and ETA validate replies. Stale readiness sticks until fresh reply | Dependent on another platform | Response escalation and richer event reporting | Reuse Receive state. Add deduplicated dispatch escalation |
| Journey and disruption | Fixed simulated ETA, tick, flood, blocked and peak model | Partially implemented | Progress and alternate geometry | Expose simulated route separately from readiness |
| Destination change | Dispatch switch supersedes old request atomically, rejects post-arrival and stale replies | Fully implemented | Crew assistance and proposal actions | Keep authorization with Dispatch for MVP |
| Arrival | Explicit arrive verifies active travel and destination | Fully implemented | Structured arrival timestamp | Preserve explicit action and expose event timestamp |
| Handover | Hospital handover moves Arrived to Handed over | Partially implemented | Crew-side record and separate acknowledgement status | Track both parties with legacy-run compatibility |
| Receiving issue and transfer | Hospital reports issue and Dispatch creates linked draft | Dependent on another platform | Crew request and transfer activation | Preserve the original journey and issue history |
| Closure and next assignment | Dispatch closes handed-over incident. Closed run still accepts facility reports | Partially implemented | Crew readiness and durable assignment history | Add explicit return to service before next-incident support |
| Notifications and communications | Shared history and Convex snapshots | Partially implemented | Deduplicated inbox, acknowledgement, fictional contact workflows | Derive durable event IDs before adding read state |
| Connectivity | Convex client supports reconnect. No active browser wiring | Partially implemented | Last-known snapshot, sync timestamp and stale command handling | Bind connection state without offline mutation replay |
| Projections and scopes | Server rejects wrong roles, guards facility actions, and restricts Family fields | Fully implemented | Independent ambulance membership if multiple ambulances are introduced | Preserve run-scoped invitation boundary |
| Cross-app updates | All roles read shared run and mutation state | Partially implemented | Independent live browser subscriptions | Verify from each reintroduced client |
| Fixtures | scenario.json, operationalInitial and deterministic domain tests | Fully implemented | Design-specific browser harness | Use these inputs in local tests with no production bypass |

## Demo entry

The future Field route accepts an existing Studio-created Crew invitation via the URL fragment join parameter, or restores the tab's Crew secret. Strip the join parameter from the URL immediately. Use fieldEntry, subscribe to demo.snapshot with the candidate secret, and call resolveFieldEntry only for the currently active subscription. The server validates the grant. Save the secret only after confirming the Crew role. A valid snapshot restores the existing workflow stage. The Crew grant identifies a fictional shared crew in one run. It does not verify a person or authorize real care.

The adapter distinguishes initializing, unauthenticated, authenticating, authenticated, restored, malformed invitation, incorrect role and expiry detected from a known expiration timestamp. Existing snapshot returns null for invalid, expired, or revoked grants. Display access unavailable for null and direct the crew to obtain a fresh invitation through Studio. Handle transport failures separately and provide retry. On sign-out, unsubscribe and clear the current snapshot, location watchers and tab credential with clearFieldEntry. Sign-out makes no incident mutation. A legitimate crew can resume the active run.

## Operational state and shared screen rules

Track access and connectivity separately from availability, pickup phase, transport phase, route and receiving request. Pending selection and receiving readiness must never gate necessary departure. Require a fresh acknowledged snapshot before issuing a consequential action, and re-evaluate on stale write errors. Use the snapshot version, issued timestamp and a stable commandId for a retry of the same logical action. Reconnect by subscribing to the current authoritative state. Keep an in-memory last-known snapshot during transient loss only, mark it stale, and clear it on denied access or sign-out. No automatic replay of obsolete offline decisions. Cancellation/reassignment and return to service are proposed transitions until server support lands.

All operational screens require an active Crew grant and get live data from demo.snapshot. All command names below go through demo.command unless marked proposed. During the first load wait for a valid projection, on empty state wait for the relevant incident or request, and on errors retain the last confirmed state where permitted. Show validation failures as actionable feedback and use the next snapshot as the success condition. On update, re-evaluate permitted actions and replace stale data. Buttons for proposed commands remain unavailable until implemented.

## Screen contracts

### Field preview coverage against the 14-frame plan

All fourteen planned frames are playable. Crew entry reads a validated dispatch snapshot from local Convex. The standalone operational preview uses fictional data and can still have deferred actions or backend wiring.

| Plan frame | Preview status | Remaining work |
|---|---|---|
| 01 Login | Playable against local Convex | Join, restore an active assignment summary, recover with another invitation and sign out. Live operational controls remain a separate integration from the standalone walkthrough. |
| 02 Availability | Playable | Live dispatch and unit status, operating area and eligible inbox count. |
| 03 Incoming emergency | Playable | Distance, assignment age, and dispatch-connected inability to respond. The preview shows a pickup marker, ETA, report, incident reference and reported patient count. |
| 04 Emergency details | Playable | The Light sheet shows dispatch instructions, distance and pickup ETA, route preview, and a local callback request. Connect the callback action to dispatch when a shared communications workflow is available. |
| 05 Pickup navigation | Playable | Remaining distance, expected clock arrival, and issue reporting. The demo drives the existing path without requiring interaction while moving. |
| 06 Pickup arrival | Playable | Add the assistance and unable-to-locate actions if required. Explicit crew confirmation opens the assessment directly. |
| 07 Patient assessment | Playable | Link the note and selected capabilities to the workflow backend. ICU, ventilator and blood availability are preview-only until the workflow backend supports those keys. |
| 08 Hospital recommendations | Playable | Replace the simulated resource reports, distances and ETAs with shared data. The preview displays named, ranked map markers, compact results at 30%, and capability evidence at 50%. |
| 09 Hospital details and selection | Playable locally | Connect the existing destination and pre-alert mutations. The preview highlights the selected route and demonstrates separate selection and departure actions. |
| 10 Active hospital transport | Playable locally | Moving ambulance, shrinking route, ETA, distance and pending readiness are visible. Connect the receiving response and transport progress to shared state. |
| 11 Disruption | Playable locally | The route and ETA update in place. Hospital B demonstrates a prior receiving window that requires reconfirmation after the delay. Other facilities demonstrate a pending response. Connect the scenario event, routing and readiness to shared state. |
| 12 Alternative hospitals | Playable locally | Compare ETA and readiness while paused at the disruption. Confirm a new destination to replace the route and create a new pending pre-alert. Connect destination changes and replies to shared state. |
| 13 Hospital arrival and handover | Playable locally | Confirm arrival, review the patient and transport summary, and record the receiving team and handover note. Connect the crew record and receiving acknowledgement to shared state. |
| 14 Completion | Playable locally | Wait for the preview acknowledgement, close the incident, then return the unit to availability. Connect acknowledgement, closure and unit readiness to shared state. |

Return to the existing frames as their missing data and actions become relevant. Keep deliberate arrival confirmation, local simulation labels, and separate caller-reported and crew-entered information.

| ID and purpose | Entry and data | Primary / secondary action, permissions and validation | Success and transitions |
|---|---|---|---|
| F01 Demo entry | No session, optional fragment invitation | Continue or join with validated Crew grant. Use entry adapter and snapshot | Valid Crew snapshot opens F03 or resumes active state. Errors open F02 |
| F02 Recovery | Missing, rejected or interrupted session | Retry snapshot. Sign out locally or obtain fresh Studio invite | Restore existing state or return to F01 |
| F03 Home and availability | Valid Crew, no active incident, unit and phase | View profile. Proposed availability guarded by no active assignment | Live assignment opens F04 |
| F04 Incoming assignment | Assigned. Dispatch pickup, report and unit | Crew accept_assignment. Proposed decline requires reason | Accepted opens F05 or F06. Obsolete version refreshes state |
| F05 Assignment details | Assigned or active. Dispatch report separate from clinical assessment | View pickup, proceed when accepted. Proposed fictional dispatch contact | Navigate to F06 or return to current journey |
| F06 Pickup travel | Accepted or traveling. Pickup location and simulated route where available | navigate_pickup when accepted, then review arrival. Proposed pickup issues | Traveling opens F07 when crew chooses to confirm |
| F07 Confirm pickup arrival | Traveling to pickup | arrive_pickup, confirm deliberately | Pickup phase opens F08 |
| F08 Assessment | At pickup or reassessing. Existing revision and requirements | Shared Crew assess with unique CT/team keys or unknown. needs updates supported keys in valid stages | New revision refreshes F09 and may invalidate readiness |
| F09 Recommendations | Pickup or reassessment. Rows, route ETA, evidence and revision | Inspect ranked options. Update requirements or request dispatch assistance when enabled | Facility details open F10 |
| F10 Facility evidence | Selected comparison facility. Matching evidence and route | Compare evidence, preview available route. Advancing selects candidate only | F11 or F15 |
| F11 Destination and alert | Pickup or assessed, no active request | select, depart or depart_alert. Manual exception requires Operator direction | New receiving request opens F13. Departure opens F12 |
| F12 Transport | En route. Destination, request, ETA and route | View readiness or disruption, review explicit arrival | Opens F13, F14 or F17 based on current state |
| F13 Receiving response | Current request or explicit empty state | Review status, window and revision. Proposed verification request | Receive updates same snapshot. Review needed opens F14 |
| F14 Reassess route or readiness | Changed route, ETA or requirements | Review updated evidence and request Dispatch support when available | Remain on route, await fresh reply or open F15 |
| F15 Alternatives | Human reconsideration. Compare current and proposed ETA and evidence | Retain destination or send proposed dispatch request | F16 or return to F12 |
| F16 Authorized change | Before arrival with active request | Crew reviews. Dispatch performs switch with reason against latest version | Old request superseded, new pre-alert and route appear in F12/F13 |
| F17 Hospital arrival | En route with current destination | Crew arrive, verify destination before confirmation | Arrival opens F18 |
| F18 Handover | Arrived. Assessment, destination and relevant events | Review summary. Hospital handover. Proposed crew completion record | Completed opens F20. Receiving issue opens F19 |
| F19 Issue and transfer | Receiving issue or linked transfer draft | Dispatch transfer after Receive records issue. Proposed Crew coordination request | Linked draft preserves original incident, with no inherited readiness |
| F20 Completion and readiness | Handed over or closed. Timeline and issues | Dispatch close_incident. Proposed separate Crew return-to-service | Retain closed record, return to F03 only after explicit readiness support |
| F21 History | Valid Crew. Current-run events and eventual prior assignments | View bounded history. Client must stay within granted run | Return to active workflow or home |
| F22 Profile and settings | Valid Crew. Unit ID and current status | View profile and connection. Proposed duty status and reasons. Local sign-out | Accepted duty change syncs to Command. Sign-out opens F01 |

## Implementation order

1. Demo entry and session contract. Reuse existing credential validation, scoped projections and simulation seed. Add integration coverage for Crew.
2. Ambulance availability and assignment exceptions. Add readiness and decline, cancellation and reassignment rules with stale-action coverage.
3. Pickup travel and assessment. Reuse simulated route assets and preserve caller report. Extend metadata only when required.
4. Transport, receiving, and disruption. Preserve request versioning and compare evidence. Add connectivity and cross-client tests.
5. Handover, completion and transfer. Record crew and hospital events independently and require explicit readiness. Add P1 history, operational issues and communications after the core path passes.

## Reuse and verification

- Entry helpers live in field/entry.mjs. Queries and mutations remain in convex/demo.ts. Domain transitions are in convex/lifecycle.js and convex/domain.js. React hooks remain pending routing and UI wiring.
- Baseline observed 31 passing rules/domain tests, passing Convex type check and passing local Convex integration. The entry adapter is covered by tests/field-entry.mjs. Browser refresh and disconnection behavior await a runtime client.
- Risks to resolve before readiness work include the single closed run model, one unit identity per run, and separating crew participation from distinct driver and clinical roles. Unrestricted access would break cross-role isolation. Retain scoped invitations without adding real accounts.
