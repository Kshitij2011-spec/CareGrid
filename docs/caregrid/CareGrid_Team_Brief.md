# CareGrid | Can the hospital still receive us?
Singularity 2.0 · PS-01 Mumbai · Round 1 · Team discussion brief

## The 30-second pitch
A map tells the driver when the ambulance will arrive. A bed board tells dispatch what was reported available. Neither alone tells the crew whether the receiving team is expecting this patient at that time. CareGrid sends a short pre-alert, records what the hospital actually confirmed, and asks for a fresh check if the journey or patient requirements change. The crew keeps moving; people make the decisions.

## The moment to show the judges
Use a fictional journey near Kurla. Times, facility names, resources and road disruption are scenario data, not actual hospital conditions.

| At 14:00 | ETA | What is known | What the team sees |
|---|---:|---|---|
| A | 6 min | Required service explicitly unavailable | Why nearest is unsuitable |
| B | 10 min | Recent report, suitable service | Suggested, not confirmed |
| C | 8 min | Service listed, old status | Verify by phone; not rejected |

Dispatch selects B and sends the alert. At B, a teammate presses Seen. The crew sees “Seen · readiness pending”. Then B confirms for arrival 14:05–14:15. A simulated flooded segment pushes arrival to 14:19. B has not said no. Its earlier answer simply no longer covers the new arrival. CareGrid highlights exactly what changed and asks B to reconfirm. Dispatch can verify C in parallel without broadcasting patient information. B reconfirms; the destination stays B. If B instead reports unable, an authorized operator can choose C and send a new alert. No software-initiated diversion.

**Why this is a network:** the hospital changes a fact once; dispatch, crew and the hospital timeline change together. The family only sees the approved destination and ETA. Dispatch handles uncertainty so the driver need not use a phone in motion.

## What we will actually ship
One link launches a private fictional run. A judge can play all roles on a laptop or join as the hospital on a second device. A mobile journey card, hospital inbox and dispatcher comparison share a case. A small family page shows only journey status. A visible scenario control injects the disruption. No real patient data, automated diagnosis, real emergency calls, live municipal integration or guaranteed bed reservations.

## Why this direction
- [BMC Citizen Health Portal](https://bmchealth.in/en/) advertises live bed availability in public hospitals. Do not pitch absence of bed data. We have not established an accessible, fresh citywide feed or permission to reuse one.
- [Suchana, BMJ Open 2020](https://bmjopen.bmj.com/content/10/6/e033236): a single-centre Indian trauma cohort found notification rose from 0% to 11% after introduction; some preparation measures improved, not discharge mortality. Not a citywide rate or proof of causation. Minimize duplicate entry; test task burden rather than claiming adoption.
- [Osaka ORION](https://mhealth.jmir.org/2017/9/e134/): other ambulances’ status was already shared in hospital selection. Real-time maps alone are not the innovation.
- [Pulsara receiving workflow](https://www.pulsara.com/hubfs/Academy/PA_Assets_Videos/INCID-WF-patients-receiving-inbound-hosp-web_PDF-PPT.pdf): acknowledgement exists. Our demo emphasizes precisely when a previous answer should be questioned.
- [Maharashtra hospital manual, vol II](https://healthmocp.maharashtra.gov.in/Hospital%20Manual%20Volume%20II%2009012025.pdf), 108 response centre: computerized dispatch already captures call information. Reuse a prefilled case; do not create a competing public call service. Integration is hypothetical.

Our hypothesis is that explicit, time-bounded confirmation with exception-only follow-up is more useful than a permanently green status. No claim of global novelty. Before a pilot, ask receiving staff whether they can responsibly confirm an arrival window, who can withdraw it and whether this reduces or adds calls. If windows are impractical, retain the original ETA and request review after material changes without promising a window.

## Four people, one outcome
1. Backend owner: authoritative state, matching, recheck rules, access tests.
2. Crew owner: responsive phone flow, route display, offline indication.
3. Hospital owner: inbox, replies, family projection and usability tests.
4. Dispatch/demo owner: scenario controls, deployment, recording and eight-slide story.
Agree on one JSON example first. At each day’s end rehearse on different devices. Success means a judge can explain why the status changed without you narrating the algorithm.
