# Screen and interaction contract
Build a working operational interface, not a marketing homepage. All sessions show “Simulation · fictional patients and facilities”. No real contact links. Source times use IST, 24-hour clock, label scenario time separately from real connection age.

## Entry and layout
/ opens a concise challenge (“A road floods after the hospital confirms. What changes?”), Start private demo, instructions for joining a role. On desktop use one main role at a time and a compact presenter bar for role preview, invite, scenario controls and reset. No role switch on a joined device. Show actual server state, never animate a fake hospital reply. Use one-tap return to active case. Keep presenter controls outside operational panels.

## Dispatch /run
At 1280px: left 280px incident and action queue, center flexible comparison/route, right 320px case history. At tablet collapse history; mobile stack urgent action, comparison, map, history. Default top block shows CG-01 · AMB-04 · Kurla area · crew assessment. At call stage unknown tags are allowed. Standard sample uses a crew-reported trauma case requesting trauma team and CT; purely a fixture, not automated clinical guidance.
Comparison rows: B 10 min · reported 2 min ago · Select & alert; C 8 min · stale · Verify by phone; A 6 min · CT unavailable · View reason. Do not hide inconvenient options. Explicit manual external-decision path separate from recommendation. Show only affected incidents on disruption. Reassignment preview displays previous destination, proposed destination, who will be notified and approval. Record operator action. Do not show a toast as the only evidence of a change.

## Crew /crew · design at 360 × 800
Top: connection and unit. Body: required service chips, optional single preset change and Show options. Journey: destination in 28px, minutes in 40px, clock ETA and route summary; persistent two-line receiving status and last update. Map below. In driving view no form, acknowledgment demand or pop-up blocking the route. Other personnel handle review. Parked/crew action drawer: update needs, arrival. Use 48px targets, 16px body, clear focus, labels plus icons and text; keyboard access and reduced motion. Never show readiness using color alone.

## Hospital /receive
Queue ordered by unresolved exceptions then arrival. Keep selected card stable when another event arrives. Large line: “AMB-04 · expected 14:10”; below: assessed category and resources, last change, Seen, Ready 14:05–14:15, Limited, Unable. Show proposed window before response. Include Cannot confirm yet. Never default Ready. If requirements change while open, reject obsolete reply and show changes. Quick exception report updates affected service only, not the entire hospital. Handover and Receiving issue actions only after arrival.
Recheck copy: “Arrival changed from 14:10 to 14:19. Earlier reply covered 14:05–14:15. Can you still receive this case?” Old confirmation remains in timeline. One new response, no re-entry.

## Family /status
One plain-language card: “On the way to B • expected around 14:19 • updated 14:00”. Only approved destination, no discussion of alternatives. On arriving hide countdown. Transfer pending: “At facility · next destination not yet confirmed”. Expired or revoked: generic link unavailable. No access to role controls.

## Visual system
Warm white background #F7F9FB, navy ink #10283D, primary #1558A5, confirmed #08634C, review #854900, unavailable #9E2336 on pale surfaces. Inter or system sans, tabular times, 8px grid. Test contrast; plain-language labels. No decorative charts, glowing maps, modal alarms or unexplained scores. Always provide route text if tiles fail. Test what users think “Seen” means before explaining it.
