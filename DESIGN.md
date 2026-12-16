# CareGrid DESIGN.md

## Scope and authority

CareGrid is a web-based emergency coordination simulation. Command handles the call and dispatch, Field follows the ambulance journey, Receive handles the hospital handoff, Connect shares limited progress, and Studio runs the exercise. The design should help each person understand **what happened, what is known, and what they can do next**.

This document translates [Apple’s Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/) into working rules for CareGrid. It covers the English HIG root and all **173 pages in its topic tree**, across Getting started, Foundations, Patterns, Components, Inputs, and Technologies. The source text was retrieved successfully for every indexed page. The linked inventory below preserves the full set. This is a synthesis of the published text. Linked videos, downloads, API manuals, translated copies, and resources outside the HIG tree are outside this review.

Apple’s guidance informs interaction design. The [CareGrid screen contract](docs/caregrid/02_Design.md), [product requirements](docs/caregrid/01_PRD.md), and existing server rules govern simulation behavior, permissions, and state. The design direction below is a starting point for the web UI. Apple-only controls, SDKs, icon assets, platform measurements, and feature eligibility apply when we actually design for those platforms.

## 1. Design principles

| Principle | CareGrid decision |
| --- | --- |
| Purpose | Each view leads with the current task. Keep the active assignment, pending receiving request, or shared ETA easy to find. |
| Agency | Make outcomes visible before commitment. Let people cancel drafting and revise a reversible choice. Route reassignment, sending and revocation get explicit labels and a visible result. |
| Responsibility | State the limits of the simulation. Show missing, stale and disputed data explicitly. Preserve the operator’s decision and protect what every role can see. |
| Familiarity | Use recognizable controls and predictable navigation. Lean on native web semantics for input, focus and activation. |
| Flexibility | Adapt to screen and input constraints. Preserve the selected incident or case when scope stays the same and the viewport changes. |
| Simplicity | Keep the most common action close. Disclose optional details without hiding the information needed to decide. |
| Craft | Resolve alignment, states, focus, motion, error recovery and edge cases together. Verify the full journey under representative conditions. |
| Delight | Prefer thoughtful details such as preserved input, a clear acknowledgement, and a map that keeps the route visible above the sheet. |

[Design principles](https://developer.apple.com/design/human-interface-guidelines/design-principles)

## 2. Visual foundations

- **Atmosphere.** Calm, precise and operational. Use restrained surfaces, strong reading order, and a compact status language. Use surface separation where it clarifies foreground controls. Keep decorative effects away from time, readiness and route information.
- **Palette.** Start from the existing project’s snow surface `#F7F9FB`, navy ink `#10283D`, action blue `#1558A5`, confirmed green `#08634C`, review amber `#854900` and unavailable red `#9E2336`. These are CareGrid tokens, open to review. Pair every status with text and another cue where useful. Test actual foreground/background pairs. Give light and dark variants equivalent hierarchy and legibility.
- **Type.** Start with Inter or the system sans-serif stack. Use tabular numerals for times, ETAs and comparable units. Use weight and spacing to show hierarchy. Let labels wrap, support text enlargement, and let timestamp or metadata rows stack. Avoid thin text for critical information.
- **Geometry.** Use the project’s 8px spacing grid with 4px increments where needed. Align related elements, group actions with their target, and reserve pill shapes for short statuses or filters. Use modest corner radii for work surfaces and a clearer edge for overlays. Keep control density appropriate to the input device.
- **Depth.** Use opaque card and overlay surfaces when the underlying content changes, as with maps. Use a soft shadow only when it explains an overlap. Apple’s material guidance favors distinguishing controls from content and treating native effects as adaptive. On the web, verify contrast without depending on blur or mimicking Liquid Glass.
- **Icons and imagery.** Give icons clear, familiar meanings and labels when the action could be ambiguous. Keep weight, optical size and alignment consistent. Give informative images accessible descriptions, omit redundant narration for decorative images, and keep asset variants readable in each theme. Treat app icons as branding assets with appearance variants, separate from action icons. Review Apple asset terms before using SF Symbols, Apple logos or system artwork.
- **Language and inclusion.** Use plain words, neutral labels and realistic examples. Localize text and format time and units by context. Leave room for expansion. Use logical alignment and direction-aware symbols. Preserve the inherent direction of maps, numbers and media when appropriate. Test mixed-direction content.
- **Accessible by default.** Design for vision, hearing, mobility, speech and cognitive access. Use meaningful landmarks, headings, labels and accessible names. Focus must be visible, order logical, dialogs escapable where appropriate, and status changes announced without stealing focus or repeatedly narrating map ticks. Provide a keyboard or button alternative for gestures, dragging and custom pointer input. Support reduced motion and redundant visual cues for sounds. Design against 4.5:1 contrast for normal text and 3:1 for large text and essential non-text UI. As a CareGrid web target, aim for at least 44 × 44 CSS px for primary touch actions and 48px targets in Field per the screen contract. Apple’s platform points are a separate unit.

[Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility) · [Layout](https://developer.apple.com/design/human-interface-guidelines/layout) · [Materials](https://developer.apple.com/design/human-interface-guidelines/materials) · [Typography](https://developer.apple.com/design/human-interface-guidelines/typography) · [Writing](https://developer.apple.com/design/human-interface-guidelines/writing) · [Right to left](https://developer.apple.com/design/human-interface-guidelines/right-to-left)

## 3. Interaction and component rules

Use the [Apple iOS UI Kit in Sketch](https://www.sketch.com/s/04c24d8b-38fb-4afb-8836-36617e022f02/components) as the visual reference for new CareGrid controls. Start with the Light variants for buttons, symbol controls, toolbars, tab bars, and sheets. Use the large Bordered Prominent pattern for primary actions and the light Bordered pattern for secondary or destructive actions. Preserve CareGrid's Google Sans hierarchy and workflow behavior when adapting kit components to the web. The Field preview's shared light control styles live in `design-system/light-components.css`.

The [Sketch gap audit](docs/caregrid/08_Field_Sketch_Gap_Audit.md) records the measured components and web adaptations. Use the 34 px Light sheet radius at inset detents, 38 px top radii at full height, and a 60 × 4 px grabber with a 44 px touch target. Use 50 px large buttons, 52 px list rows and text fields, and 54 px tab controls. Use a 0.5 px separator where separation is needed. Keep work surfaces readable over the map. Snap sheets using the shared critically damped response, and disable nonessential motion when reduced motion is enabled.

### Field component inventory

| Component | Reuse in Field |
|---|---|
| Light sheet and grabber | Use the sheet for duty, incoming request, and pickup journey states. Keep the map visible at the compact and half-height stops. Support drag, tap, and keyboard resizing. Keep primary actions in the footer. |
| Light tab bar and tabs | Reuse the translucent capsule and selected state for Map and Requests. Keep an icon and text label on each tab. |
| Light symbol buttons and toolbar | Use the shared circular symbol treatment for Driver profile, Close, and Recenter. Group Zoom in and Zoom out in the light toolbar. Keep accessible names on icon-only controls. |
| Light profile sheet and unit badge | Reuse the person symbol in the map toolbar and crew row. Keep the ambulance identifier beside the profile action. |
| Light prominent button | Use for Go available, Accept, Arrived at pickup, and Done. Show Arrived at pickup once the simulated marker reaches the pickup pin. Crew confirmation is a separate action. |
| Light bordered and destructive buttons | Use the light secondary style for Go off duty and Reset preview, and its destructive variant for Reject. |
| Field pickup card, status, and ETA | Reuse the pin, pickup name, landmark, green ETA capsule, and muted dispatch report through the incoming request and pickup journey. Use short text labels to distinguish En route, Confirm arrival, and Confirmed. |
| Field map markers and route | Use a blue dot for the ambulance, a named pin for the pickup, and a visible route between them. The preview animates the dot along the existing route and labels the countdown as simulated. |
| Field assessment controls | At confirmed pickup, use the full-height Light sheet. Carry dispatch context into a read-only card. Pair the crew note with a visible label, group capability checkboxes in Light rows, and keep Find hospital in the prominent footer. Leaving capabilities blank represents unknown needs. |
| Field hospital results | Put the rank on the left to match numbered map markers. Align ETA and distance on the right in blue. The compact stop shows rank and headline status. The half-height stop uses separate, labeled markers for reported availability in green, verification needed in amber, and reported unavailability in red. Keep Edit assessment available at both heights and preserve the draft on return. |
| Field map and sheet accessibility | Use the Sketch Light sheet and a 44 px grabber for progressive disclosure. When the hospital list overflows, show part of the next card at the bottom of the scroll area. Keep the footer in place while scrolling. Reserve map space at larger text sizes and fit every named pin inside the available map, with padding for labels and controls. Keep the list and map usable by keyboard. |
| Field emergency details | Expand dispatch instructions within the Light sheet. Keep the caller report distinct from the crew assessment. Show distance, estimated pickup time, and the pickup route. Keep Accept and Reject in the footer. Use a cancellable Light dialog for a dispatch callback request and show its outcome inline. |
| Field hospital route preview | Name every map pin and let either a pin or a list row open the half-height facility detail. Highlight only the inspected route and keep its ETA and resource evidence visible. Back to hospitals clears the highlighted route. Select & pre-alert records selection without starting transport. Depart & alert combines both actions. |
| Field active transport | Keep the named destination and moving unit on the map. Trim the completed route behind the ambulance. Lead the Light sheet with ETA and remaining distance. Keep the pre-alert record separate from hospital readiness, and distinguish reaching the facility from a crew-confirmed arrival. |
| Field transport disruption | Keep the same destination and highlight the detour. Show the earlier ETA alongside the delay and revised countdown. Use an inline Light status surface. A confirmed window that no longer covers the ETA requires reconfirmation. A pending reply stays pending. |
| Field alternative hospitals | Compare alternate destinations from the paused ambulance position. Show ETA, distance and readiness. Keep the current destination until the crew confirms a different one. On confirmation, replace the route and start a separate pre-alert status for the new destination. Show route unavailable when a genuine bypass is unavailable. |
| Field arrival and handover | Enable Confirm arrival once the ambulance reaches the selected hospital. Open the full-height Light sheet for the incident, transport timeline, receiving readiness and patient assessment. Preserve the handover draft when returning to the map. Record the receiving clinician or team and keep crew-side recording separate from receiving-team acknowledgement. |
| Field incident completion | Show hospital acknowledgement with its source and time in the handover receipt. Enable Complete incident only after acknowledgement. Keep Return to availability as a separate action once the unit is ready. During the local exercise, identify the acknowledgement as a preview event. |
| Field Crew entry | Use a Light entry form for a Studio Crew invitation. Remove the invitation from the URL after reading it and store it in the current tab only after the server validates its role. Restore the assigned unit and incident from the current dispatch snapshot. Use a retry action for connection failure, a new-invitation message for unavailable access, and explicit sign-out. Keep the standalone walkthrough clearly labeled. |

| Pattern | Design rule |
| --- | --- |
| Navigation | Keep destinations stable. Use sidebars for desktop sections, split views for list and detail, and sequential navigation on narrow screens. Tabs represent peer destinations. Segments change the selection or view of one context. Keep the current location legible and make Back predictable. Keep hidden sections discoverable. |
| Queues, tables and cards | Use lists or tables when comparing the same attributes across cases. Use a grid for items people browse visually. Keep selected items stable as live data arrives. Give hierarchy a clear indentation and preserve expansion when useful. Reserve a card for a cohesive decision or summary. |
| Actions and menus | Lead with a specific verb. Give primary and destructive actions distinct weight and labels. Menus gather optional commands or reveal constrained choices. Context menus supplement discoverable controls. Group related toolbar commands and keep the toolbar focused. |
| Inputs | Label fields visibly, use appropriate keyboard and autocomplete behavior, accept useful defaults without silently committing them, and keep typed input when validation fails. Use checkboxes for multiple resources, a radio group for one destination, and a toggle for an immediate binary preference. Use a stepper for discrete increments and a slider for a meaningful range. Treat formatting hints as secondary to labels. |
| Search | State the scope. Show relevant results first, keep the query visible, offer a clear way to remove it, and distinguish empty scope from no results. Filters and tokens remain editable. Restore scope and selection when returning to results. |
| Presentation | Use an anchored popover for concise contextual options, a sheet for a bounded task, and a modal alert for an interruption that needs immediate attention or a serious decision. Keep dismiss and cancel reachable. Keep modal depth shallow and restore focus and context on return. Use full screen when it helps focus and allow a clear exit. |
| Feedback and progress | Put feedback near the changed item. A spinner means elapsed completion is unknown. Show a progress bar only when there is meaningful progress to measure. Give loading, no results, stale, offline, rejected, success and revoked states distinct treatments. Keep useful content visible while refreshing it. Provide recovery when a request fails. |
| Time-sensitive status | Separate local selection, sent, seen, acknowledged, and completed. Preserve timestamps, source labels, and the actual consequences of actions. Avoid animation that changes position unexpectedly, repeated alerts, or bubbles that disappear before someone can act. |
| Maps, charts and media | Keep location and route information available as text. Provide map attribution, meaningful marker labels, and explicit zoom and recenter actions. Charts need units, scales, labels or a legend, and a summary or data alternative. Preserve playback context after interruptions, provide captions or other equivalents when relevant, and avoid background sounds that users cannot control. |
| Permissions and sharing | Ask for a permission when its purpose is apparent, explain what it enables, and keep a usable path after denial when possible. Preview scope before sharing, grant the least access necessary, and make expiry and revocation understandable. Give notifications privacy-safe previews and meaningful actions. Keep settings discoverable and separate notification preferences from workflow state. |
| Onboarding and help | Introduce the first useful task promptly, show examples where they help, and allow skilled users to move on. Offer contextual help at the point of uncertainty. Launch into a recognizable state and preserve appropriate context on return. |
| Edits, files and windows | Preserve drafts and provide undo where the actual action is reversible. Provide a clear destination and scope for a drop, with equivalent commands. Make export, print and save behavior predictable when supported. Adapt to resized windows, browser overlays, keyboards and multitasking without losing intent or state. |

[Patterns](https://developer.apple.com/design/human-interface-guidelines/patterns) · [Components](https://developer.apple.com/design/human-interface-guidelines/components) · [Inputs](https://developer.apple.com/design/human-interface-guidelines/inputs) · [Maps](https://developer.apple.com/design/human-interface-guidelines/maps) · [Privacy](https://developer.apple.com/design/human-interface-guidelines/privacy)

### Decisions that matter in the first designs

- **Buttons, menu items and confirmations.** Name the actual operation, such as **Send pre-alert** or **Revoke family link**. Name alert actions after their consequence. Keep the safe exit available when someone is deciding, and avoid destructive default focus. A sheet returns people to the previous task and preserves unsaved input when that is appropriate. Give row and toolbar actions meaningful names, even when only the icon fits visually.
- **Disclosures, sidebars and tab controls.** Use a disclosure for secondary details with its expanded state exposed. A sidebar identifies location and scope. A tab bar stays predictable within the selected role. Use a breadcrumb for real hierarchy, and use current-selection styling on tabs and segments. Keep permanent navigation and one-shot commands distinct.
- **Comparisons and resource evidence.** Use the same column order, units and status names across hospitals. Include status reason and source age in the reading order. Keep critical fields out of tooltips and hover-only content. Use a progress indicator for ongoing work and a gauge only for a meaningful bounded quantity.
- **Input recovery and undo.** Show errors at the field or operation that caused them. Keep valid input, state why validation failed, and provide a clear next step. Let people undo a local edit when the prior state can actually be restored. Once an alert was sent or a link was revoked, show the authoritative result and offer only corrections the server supports.
- **Interruptions, appearance and immersion.** Keep the primary task available during background refresh. Restore scroll, selection and useful context after changing window sizes or returning from another app. Respect reduced motion, avoid unnecessary auto-play and keep out-of-focus surfaces and maps quiet. Treat a changing route as information to communicate, with a stable status and only as much motion as helps explain it.
- **Shared system surfaces.** A live progress view answers one immediate question and ends or changes state at completion. A notification exposes only brief, safe information. A compact surface should offer fewer actions than the full work view. Apply the same privacy scope whenever a notification, live view or share opens the app.

[Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons) · [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts) · [Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets) · [Segmentation](https://developer.apple.com/design/human-interface-guidelines/segmented-controls) · [Feedback](https://developer.apple.com/design/human-interface-guidelines/feedback) · [Notifications](https://developer.apple.com/design/human-interface-guidelines/notifications) · [Live Activities](https://developer.apple.com/design/human-interface-guidelines/live-activities)

## 4. Apply the rules by role

| App | Primary task and information hierarchy | Required states and behavior |
| --- | --- | --- |
| **Command** | Intake and assignment first. On an active case, show incident, unit, assessment, candidate reasons, route and timeline. Use desktop list/detail structure and a compact single-task layout on mobile. | New call, unassigned, assigned, on scene, planning, alerted, route exception and closure. Show time and source next to facility evidence. Keep options with stale or unavailable data visible with their reason. Reassignment previews the old destination, new destination, recipients and confirmation. |
| **Field** | Show unit, connection and assignment first. During a journey, keep destination, ETA, route and receiving status glanceable. Put resource entry, options and other interaction in an explicit parked workflow. | Waiting, assignment, pickup travel and arrival, assessment, hospital decision, pre-alert, hospital travel, disruption, arrival and handover. Preserve the active route when a sheet opens. Support a text route if map tiles fail. Keep receipt and readiness separate, and avoid a pop-up or acknowledgement demand over a moving view. |
| **Receive** | Queue on the left or before detail. Order unresolved exceptions before arrival time. Keep case, unit, requirements, ETA, proposed window and last change visible together. | Seen, ready for a specific window, limited, unable, cannot confirm yet, revised ETA, arrival and handover. Keep selection stable on unrelated updates. Show prior and revised estimates on recheck. Never preselect Ready. Show the server’s rejection and the current case if a reply has become stale. |
| **Connect** | One plain-language journey summary at a time. Show the approved destination, broad status, approximate ETA and last update within the permissions of the link. | Moving, arrived, destination pending and link unavailable. Hide countdown when arrived. Show expiry and revocation as a neutral unavailable state. Keep operator details, unapproved alternatives and assessments private. |
| **Studio** | Start or resume a private run, give role links and explain the next action. Keep scenario controls separate from operational panels. | Setup, active journey, simulated disruption, closure and reset. Distinguish scenario time from connection or update age. Label fictional facilities and patients and reflect actual server replies. Keep role switching within the authorized presenter experience. |

[CareGrid screen contract](docs/caregrid/02_Design.md) · [Lifecycle and role behavior](docs/caregrid/01_PRD.md)

## 5. Platform and technology guidance

- **iOS and adaptive phone layouts.** Keep controls close to the thumb when practical and the main task visible. Respect safe areas, keyboard height, orientation and system overlays. Preserve function and state across layouts and device poses. Use extra space for supporting context.
- **iPadOS and macOS.** Adapt via panes, sidebars and window resizing. Respect pointer, touch and keyboard conventions. Use contextual menus, multitasking, keyboard commands and editable selection when they genuinely help. Keep expected system-level controls available on the native platform.
- **tvOS, watchOS, visionOS and games.** tvOS assumes distance, a focus engine and remote navigation. Watch uses short tasks and privacy-aware glanceable updates. Spatial design considers field of view, comfort, depth and alternative input. Games consider input remapping, clear feedback and accessible media. Treat those constraints as conditional guidance and do not add those platforms to CareGrid’s current scope.
- **Specialized input.** Action button, Pencil and Scribble, Camera Control, Digital Crown, eyes, game controllers, remotes, motion and nearby device APIs use familiar platform conventions. Keep a discoverable alternative path, respect permissions, and preserve focus and status across input modes.
- **Surfaces beyond the app.** Widgets, App Shortcuts, Live Activities, snippets, controls, watch faces and notification surfaces are brief, scope-limited complements to a task. Avoid sensitive data on shared or locked surfaces. Stop ongoing updates when the activity ends and expose only genuine, relevant actions. Top Shelf and live-viewing patterns apply to media browsing if it enters scope.
- **Media and collaboration.** AirPlay, SharePlay, iCloud, HomeKit, Photo editing, Live Photos, iMessage and ShazamKit have their own consent, handoff, synchronization and interruption rules. Keep people informed of the affected device or sharing audience, preserve state, and explain failures and unsupported actions.
- **Native services and trust.** Apple Pay, In-App Purchase, Tap to Pay on iPhone, Wallet, ID Verifier, NFC, Sign in with Apple and App Clips require feature-specific availability, permissions and system presentation. CareGrid makes no claim of supporting them. Preserve context on return from a system surface and explain failures and cancellation.
- **Health and AI.** CareKit, HealthKit and ResearchKit give conditional guidance for precise consent, minimal data, safe sharing and a clear purpose. CareGrid’s current workflow is fictional, with explicit operator authority. For machine learning or generative features, show limitations, provenance and correction paths, and keep suggestions visibly distinct from confirmed facts. Do not infer eligibility, acceptance or a clinical recommendation from an unverified output.
- **Driving and immersion.** CarPlay and AR guidance reinforces maintaining attention and avoiding distracting interactions. CareGrid’s Field view must leave interaction for the parked workflow. This does not imply CarPlay integration or approval.

[Getting started](https://developer.apple.com/design/human-interface-guidelines/getting-started) · [Technologies](https://developer.apple.com/design/human-interface-guidelines/technologies) · [Generative AI](https://developer.apple.com/design/human-interface-guidelines/generative-ai) · [CarPlay](https://developer.apple.com/design/human-interface-guidelines/carplay)

## 6. Review checklist before UI approval

- Can each role name its current task, primary action and next expected result?
- Can every action be reached with keyboard and touch, with visible focus, no unexpected traps, and useful status announcements?
- Do larger text, wide and narrow views, translations, dark appearance and reduced motion preserve meaning and all actions?
- Are failure, offline, empty, unknown, stale, loading, rejected, duplicate, expired and revoked states represented distinctly?
- Can a reviewer follow alert → seen → ready → revised ETA → recheck → reconfirmation → handover without crossing incorrect permission boundaries?
- Do screenshots and live walkthroughs show the underlying server state rather than simulated successful replies? Do maps remain useful when imagery fails?
- Are privacy, destructive changes and disclosure scope visible at the point of decision?

See the [QA and delivery contract](docs/caregrid/04_QA_and_Delivery.md) for the required scenario and failure coverage.

## 7. Complete Apple HIG source inventory

The inventory follows Apple’s hierarchy. Expand a branch to reach every reviewed source, including guidance that is conditional or outside the web scope.

### [Getting started](https://developer.apple.com/design/human-interface-guidelines/getting-started)

- [Design principles](https://developer.apple.com/design/human-interface-guidelines/design-principles)
- [Designing for iOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-ios)
- [Designing for iPadOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-ipados)
- [Designing for macOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-macos)
- [Designing for tvOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-tvos)
- [Designing for visionOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-visionos)
- [Designing for watchOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-watchos)
- [Designing for games](https://developer.apple.com/design/human-interface-guidelines/designing-for-games)
- [Designing for iPhone Duo](https://developer.apple.com/design/human-interface-guidelines/designing-for-iphone-duo)

### [Foundations](https://developer.apple.com/design/human-interface-guidelines/foundations)

- [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- [App icons](https://developer.apple.com/design/human-interface-guidelines/app-icons)
- [Branding](https://developer.apple.com/design/human-interface-guidelines/branding)
- [Color](https://developer.apple.com/design/human-interface-guidelines/color)
- [Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode)
- [Icons](https://developer.apple.com/design/human-interface-guidelines/icons)
- [Images](https://developer.apple.com/design/human-interface-guidelines/images)
- [Immersive experiences](https://developer.apple.com/design/human-interface-guidelines/immersive-experiences)
- [Inclusion](https://developer.apple.com/design/human-interface-guidelines/inclusion)
- [Layout](https://developer.apple.com/design/human-interface-guidelines/layout)
- [Materials](https://developer.apple.com/design/human-interface-guidelines/materials)
- [Motion](https://developer.apple.com/design/human-interface-guidelines/motion)
- [Privacy](https://developer.apple.com/design/human-interface-guidelines/privacy)
- [Right to left](https://developer.apple.com/design/human-interface-guidelines/right-to-left)
- [SF Symbols](https://developer.apple.com/design/human-interface-guidelines/sf-symbols)
- [Spatial layout](https://developer.apple.com/design/human-interface-guidelines/spatial-layout)
- [Typography](https://developer.apple.com/design/human-interface-guidelines/typography)
- [Writing](https://developer.apple.com/design/human-interface-guidelines/writing)

### [Patterns](https://developer.apple.com/design/human-interface-guidelines/patterns)

- [Charting data](https://developer.apple.com/design/human-interface-guidelines/charting-data)
- [Collaboration and sharing](https://developer.apple.com/design/human-interface-guidelines/collaboration-and-sharing)
- [Drag and drop](https://developer.apple.com/design/human-interface-guidelines/drag-and-drop)
- [Entering data](https://developer.apple.com/design/human-interface-guidelines/entering-data)
- [Feedback](https://developer.apple.com/design/human-interface-guidelines/feedback)
- [File management](https://developer.apple.com/design/human-interface-guidelines/file-management)
- [Going full screen](https://developer.apple.com/design/human-interface-guidelines/going-full-screen)
- [Launching](https://developer.apple.com/design/human-interface-guidelines/launching)
- [Live-viewing apps](https://developer.apple.com/design/human-interface-guidelines/live-viewing-apps)
- [Loading](https://developer.apple.com/design/human-interface-guidelines/loading)
- [Managing accounts](https://developer.apple.com/design/human-interface-guidelines/managing-accounts)
- [Managing notifications](https://developer.apple.com/design/human-interface-guidelines/managing-notifications)
- [Modality](https://developer.apple.com/design/human-interface-guidelines/modality)
- [Multitasking](https://developer.apple.com/design/human-interface-guidelines/multitasking)
- [Offering help](https://developer.apple.com/design/human-interface-guidelines/offering-help)
- [Onboarding](https://developer.apple.com/design/human-interface-guidelines/onboarding)
- [Playing audio](https://developer.apple.com/design/human-interface-guidelines/playing-audio)
- [Playing haptics](https://developer.apple.com/design/human-interface-guidelines/playing-haptics)
- [Playing video](https://developer.apple.com/design/human-interface-guidelines/playing-video)
- [Printing](https://developer.apple.com/design/human-interface-guidelines/printing)
- [Ratings and reviews](https://developer.apple.com/design/human-interface-guidelines/ratings-and-reviews)
- [Searching](https://developer.apple.com/design/human-interface-guidelines/searching)
- [Settings](https://developer.apple.com/design/human-interface-guidelines/settings)
- [Undo and redo](https://developer.apple.com/design/human-interface-guidelines/undo-and-redo)
- [Workouts](https://developer.apple.com/design/human-interface-guidelines/workouts)

### [Components](https://developer.apple.com/design/human-interface-guidelines/components)

- [Content](https://developer.apple.com/design/human-interface-guidelines/content)
  - [Charts](https://developer.apple.com/design/human-interface-guidelines/charts)
  - [Image views](https://developer.apple.com/design/human-interface-guidelines/image-views)
  - [Text views](https://developer.apple.com/design/human-interface-guidelines/text-views)
  - [Web views](https://developer.apple.com/design/human-interface-guidelines/web-views)
- [Layout and organization](https://developer.apple.com/design/human-interface-guidelines/layout-and-organization)
  - [Boxes](https://developer.apple.com/design/human-interface-guidelines/boxes)
  - [Collections](https://developer.apple.com/design/human-interface-guidelines/collections)
  - [Column views](https://developer.apple.com/design/human-interface-guidelines/column-views)
  - [Disclosure controls](https://developer.apple.com/design/human-interface-guidelines/disclosure-controls)
  - [Labels](https://developer.apple.com/design/human-interface-guidelines/labels)
  - [Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables)
  - [Lockups](https://developer.apple.com/design/human-interface-guidelines/lockups)
  - [Outline views](https://developer.apple.com/design/human-interface-guidelines/outline-views)
  - [Split views](https://developer.apple.com/design/human-interface-guidelines/split-views)
  - [Tab views](https://developer.apple.com/design/human-interface-guidelines/tab-views)
- [Menus and actions](https://developer.apple.com/design/human-interface-guidelines/menus-and-actions)
  - [Activity views](https://developer.apple.com/design/human-interface-guidelines/activity-views)
  - [Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)
  - [Context menus](https://developer.apple.com/design/human-interface-guidelines/context-menus)
  - [Dock menus](https://developer.apple.com/design/human-interface-guidelines/dock-menus)
  - [Edit menus](https://developer.apple.com/design/human-interface-guidelines/edit-menus)
  - [Home Screen quick actions](https://developer.apple.com/design/human-interface-guidelines/home-screen-quick-actions)
  - [Menus](https://developer.apple.com/design/human-interface-guidelines/menus)
  - [Ornaments](https://developer.apple.com/design/human-interface-guidelines/ornaments)
  - [Pop-up buttons](https://developer.apple.com/design/human-interface-guidelines/pop-up-buttons)
  - [Pull-down buttons](https://developer.apple.com/design/human-interface-guidelines/pull-down-buttons)
  - [The menu bar](https://developer.apple.com/design/human-interface-guidelines/the-menu-bar)
  - [Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)
- [Navigation and search](https://developer.apple.com/design/human-interface-guidelines/navigation-and-search)
  - [Path controls](https://developer.apple.com/design/human-interface-guidelines/path-controls)
  - [Search fields](https://developer.apple.com/design/human-interface-guidelines/search-fields)
  - [Sidebars](https://developer.apple.com/design/human-interface-guidelines/sidebars)
  - [Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars)
  - [Token fields](https://developer.apple.com/design/human-interface-guidelines/token-fields)
- [Presentation](https://developer.apple.com/design/human-interface-guidelines/presentation)
  - [Action sheets](https://developer.apple.com/design/human-interface-guidelines/action-sheets)
  - [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)
  - [Page controls](https://developer.apple.com/design/human-interface-guidelines/page-controls)
  - [Panels](https://developer.apple.com/design/human-interface-guidelines/panels)
  - [Popovers](https://developer.apple.com/design/human-interface-guidelines/popovers)
  - [Scroll views](https://developer.apple.com/design/human-interface-guidelines/scroll-views)
  - [Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)
  - [Windows](https://developer.apple.com/design/human-interface-guidelines/windows)
- [Selection and input](https://developer.apple.com/design/human-interface-guidelines/selection-and-input)
  - [Color wells](https://developer.apple.com/design/human-interface-guidelines/color-wells)
  - [Combo boxes](https://developer.apple.com/design/human-interface-guidelines/combo-boxes)
  - [Digit entry views](https://developer.apple.com/design/human-interface-guidelines/digit-entry-views)
  - [Image wells](https://developer.apple.com/design/human-interface-guidelines/image-wells)
  - [Pickers](https://developer.apple.com/design/human-interface-guidelines/pickers)
  - [Segmented controls](https://developer.apple.com/design/human-interface-guidelines/segmented-controls)
  - [Sliders](https://developer.apple.com/design/human-interface-guidelines/sliders)
  - [Steppers](https://developer.apple.com/design/human-interface-guidelines/steppers)
  - [Text fields](https://developer.apple.com/design/human-interface-guidelines/text-fields)
  - [Toggles](https://developer.apple.com/design/human-interface-guidelines/toggles)
  - [Virtual keyboards](https://developer.apple.com/design/human-interface-guidelines/virtual-keyboards)
- [Status](https://developer.apple.com/design/human-interface-guidelines/status)
  - [Activity rings](https://developer.apple.com/design/human-interface-guidelines/activity-rings)
  - [Gauges](https://developer.apple.com/design/human-interface-guidelines/gauges)
  - [Progress indicators](https://developer.apple.com/design/human-interface-guidelines/progress-indicators)
  - [Rating indicators](https://developer.apple.com/design/human-interface-guidelines/rating-indicators)
- [System experiences](https://developer.apple.com/design/human-interface-guidelines/system-experiences)
  - [App Shortcuts](https://developer.apple.com/design/human-interface-guidelines/app-shortcuts)
  - [Complications](https://developer.apple.com/design/human-interface-guidelines/complications)
  - [Controls](https://developer.apple.com/design/human-interface-guidelines/controls)
  - [Live Activities](https://developer.apple.com/design/human-interface-guidelines/live-activities)
  - [Notifications](https://developer.apple.com/design/human-interface-guidelines/notifications)
  - [Snippets](https://developer.apple.com/design/human-interface-guidelines/snippets)
  - [Status bars](https://developer.apple.com/design/human-interface-guidelines/status-bars)
  - [Top Shelf](https://developer.apple.com/design/human-interface-guidelines/top-shelf)
  - [Watch faces](https://developer.apple.com/design/human-interface-guidelines/watch-faces)
  - [Widgets](https://developer.apple.com/design/human-interface-guidelines/widgets)

### [Inputs](https://developer.apple.com/design/human-interface-guidelines/inputs)

- [Action button](https://developer.apple.com/design/human-interface-guidelines/action-button)
- [Apple Pencil and Scribble](https://developer.apple.com/design/human-interface-guidelines/apple-pencil-and-scribble)
- [Camera Control](https://developer.apple.com/design/human-interface-guidelines/camera-control)
- [Digital Crown](https://developer.apple.com/design/human-interface-guidelines/digital-crown)
- [Eyes](https://developer.apple.com/design/human-interface-guidelines/eyes)
- [Focus and selection](https://developer.apple.com/design/human-interface-guidelines/focus-and-selection)
- [Game controls](https://developer.apple.com/design/human-interface-guidelines/game-controls)
- [Gestures](https://developer.apple.com/design/human-interface-guidelines/gestures)
- [Gyroscope and accelerometer](https://developer.apple.com/design/human-interface-guidelines/gyro-and-accelerometer)
- [Keyboards](https://developer.apple.com/design/human-interface-guidelines/keyboards)
- [Nearby interactions](https://developer.apple.com/design/human-interface-guidelines/nearby-interactions)
- [Pointing devices](https://developer.apple.com/design/human-interface-guidelines/pointing-devices)
- [Remotes](https://developer.apple.com/design/human-interface-guidelines/remotes)

### [Technologies](https://developer.apple.com/design/human-interface-guidelines/technologies)

- [AirPlay](https://developer.apple.com/design/human-interface-guidelines/airplay)
- [Always On](https://developer.apple.com/design/human-interface-guidelines/always-on)
- [App Clips](https://developer.apple.com/design/human-interface-guidelines/app-clips)
- [Apple In-App Purchase](https://developer.apple.com/design/human-interface-guidelines/apple-in-app-purchase)
- [Apple Pay](https://developer.apple.com/design/human-interface-guidelines/apple-pay)
- [Augmented reality](https://developer.apple.com/design/human-interface-guidelines/augmented-reality)
- [CareKit](https://developer.apple.com/design/human-interface-guidelines/carekit)
- [CarPlay](https://developer.apple.com/design/human-interface-guidelines/carplay)
- [Game Center](https://developer.apple.com/design/human-interface-guidelines/game-center)
- [Generative AI](https://developer.apple.com/design/human-interface-guidelines/generative-ai)
- [HealthKit](https://developer.apple.com/design/human-interface-guidelines/healthkit)
- [HomeKit](https://developer.apple.com/design/human-interface-guidelines/homekit)
- [iCloud](https://developer.apple.com/design/human-interface-guidelines/icloud)
- [ID Verifier](https://developer.apple.com/design/human-interface-guidelines/id-verifier)
- [iMessage apps and stickers](https://developer.apple.com/design/human-interface-guidelines/imessage-apps-and-stickers)
- [Live Photos](https://developer.apple.com/design/human-interface-guidelines/live-photos)
- [Mac Catalyst](https://developer.apple.com/design/human-interface-guidelines/mac-catalyst)
- [Machine learning](https://developer.apple.com/design/human-interface-guidelines/machine-learning)
- [Maps](https://developer.apple.com/design/human-interface-guidelines/maps)
- [NFC](https://developer.apple.com/design/human-interface-guidelines/nfc)
- [Photo editing](https://developer.apple.com/design/human-interface-guidelines/photo-editing)
- [ResearchKit](https://developer.apple.com/design/human-interface-guidelines/researchkit)
- [SharePlay](https://developer.apple.com/design/human-interface-guidelines/shareplay)
- [ShazamKit](https://developer.apple.com/design/human-interface-guidelines/shazamkit)
- [Sign in with Apple](https://developer.apple.com/design/human-interface-guidelines/sign-in-with-apple)
- [Siri](https://developer.apple.com/design/human-interface-guidelines/siri)
- [Tap to Pay on iPhone](https://developer.apple.com/design/human-interface-guidelines/tap-to-pay-on-iphone)
- [VoiceOver](https://developer.apple.com/design/human-interface-guidelines/voiceover)
- [Wallet](https://developer.apple.com/design/human-interface-guidelines/wallet)
