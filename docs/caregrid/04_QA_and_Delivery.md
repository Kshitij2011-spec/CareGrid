# Verification and delivery
The fixture checker is an independent example, not a substitute for testing the app. For each test log build SHA, device/browser, scenario, expected, observed, elapsed time, pass/fail and screenshot. Use fresh isolated sessions. Never publish targets as achieved.

| Test | Required result |
|---|---|
| Default A/B/C | Nearest A mismatch, B supported but unconfirmed, C verify. After phone report C becomes supported; no unsolicited reassignment. |
| Empty needs, no routes, stale 15 min, future report | No confident match from incomplete or invalid evidence. |
| Seen only, timeout, departure before reply | No Ready badge. Departure works. No-response prompts contact only. |
| B ready for 14:05–14:15 | 14:15 remains covered; 14:16 triggers review; 14:19 from closure triggers exactly one recheck. Return to 14:10 does not resurrect reply. |
| Needs change, ETA unchanged | Recheck; old revision cannot confirm. |
| Route change within window | Update route; no demand for new reply. Peak B = 15 min. All paths closed shows uncertainty. |
| Reconfirm vs cannot receive | Fresh reply restores validity. Unable does not move vehicle. Approved change cancels B and alerts C once. |
| Simultaneous old reply and switch | One stale write rejected; reload and recompute. Duplicate command ID produces no duplicate event. |
| Disconnect one browser, change other | Last-known banner, no false delivery; authoritative state after reconnect. |
| Hospital not addressed / family direct API / unrelated run | No clinical payload or write; expired token denied. Inspect response bodies, not only screen. |
| Arrive then receiving issue | Linked draft, no copied destination/commitment. Successful handover closes normal branch. |
| Two judges and reset | No cross-run changes. Reset invalidates old invite. |
| 360px phone and laptop | No clipped actions or forced typing; review text readable without color. |

## Build gates
First 2h agree DTO, role previews, fixture and state diagram; test deployed Convex query immediately. By hour 6 two browser contexts share selection and Seen. By hour 12 show Ready, disruption and recheck. By hour 18 handover and end-to-end test. These are team working targets, not estimates of solo effort. Day 2 finish privacy, failure branches, transfer draft, family and deployment. Day 3 only polish and package. If behind, keep the isolated server loop and schematic; document missing extras instead of adding dead buttons.

## Publish checklist
Use team-owned HTTPS host and database, schema and functions deployed first, env-only secrets, no real data. Provide .env.example, local Vite and Convex setup, build/test commands, seed/reset and rollback instructions. Verify incognito from a second network, refresh deep links, check wake-up delay, mobile spacing, expired run recovery, server logs for tokens, and test recording permission. Have a locally recorded backup. Freeze tag; ensure repo, demo and video URLs all open without requesting permissions. No secrets in video or screenshots. Recheck after PPT export. Do not submit automatically.

## 85-second recording
0–10: “Which hospital is still ready when we actually arrive?” Show nearest A missing CT, C stale, B supported.
10–25: Select B. Hospital receives the alert on another screen. “Seen means they read it, not that they are ready.”
25–38: Confirm for 14:05–14:15. Show journey card; no driver action.
38–55: Close low segment. Trace 14:10 → 14:19. “The answer was for a different arrival. We ask again, not automatically divert.”
55–69: Dispatch verifies C without sharing details. B reconfirms, destination stays B.
69–78: Show family view and advance to arrival; handover.
78–85: “This is a simulation with working cross-device updates.” Show measured test count only if verified. Capture at readable scale with captions. Do not cram second branch into video.
