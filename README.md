# Wayline — An AI travel companion for flights

**Find a flight you can make. Know what it costs. Have a plan if you miss it.**

Wayline's first priority is air travel. A traveler should be able to plan a flight in chat, keep the itinerary open as details change, and come back to the same conversation at the airport with one question — **“I missed my flight. What can I still do?”**

[Product objectives](#product-objectives) · [Missed flights](#missed-flights-and-connections) · [Airline policies](#airline-intelligence) · [Agent architecture](#agentic-architecture) · [Current capabilities](#implementation-status) · [Quick start](#quick-start) · [Roadmap](ROADMAP.md)

## Product objectives

These are the outcomes we are building toward. The [implementation status](#implementation-status) separates working features, supplier tests and future capabilities.

| Goal | What the traveler should be able to do |
| --- | --- |
| **Find** a flight | Compare the lowest complete price, earliest arrival and largest connection buffer for my dates, airports, party and deadline. Change one detail in chat or the itinerary, see the difference and undo it. |
| **Know** what to expect | See the full fare with taxes, bags, seats, pets and airport transfers. Check passenger requirements, boarding cutoffs and fare restrictions against dated, applicable sources. Flag unknown fees. |
| **Protect** the trip | Save a backup before departure. Ask “When should I leave?” or “Will I make my connection?” Get timely warnings about delays, cancellations, gate changes and connections at risk, with a specific next step. |
| **Complete** the journey | Recover from the airport I actually reached. Keep usable tickets, confirm changes, retrieve boarding documents offline and track receipts, credits and refunds after arrival. |

**Ground transport supports the flight.** Show how to reach the airport, change airports or finish the last mile. Offer rail, coach or a ride as a fallback when flying no longer meets the deadline or budget, or when requested. Keep the existing Boston transit pilot available. New product work prioritizes flight planning and recovery over expanding standalone public transit.

**Two different kinds of alerts.** A price watch looks for a better complete fare under agreed conditions. A trip alert protects a booked journey and opens its recovery options. Let travelers opt into each separately. Start with the trip inbox and push, then extend the same conversation to verified SMS for questions like “I missed it.” Keep sensitive details and approvals in the authenticated app.

## Missed flights and connections

**Target behavior.** The agent should answer three questions immediately. What should I do now? Which alternatives can I actually reach? What will each cost me today?

| Situation | First action |
| --- | --- |
| Running late for departure | Compare the traveler's ETA with bag drop, security, terminal transfer and boarding cutoffs. Warn early and prepare alternatives while keeping the original flight. |
| Missed the first flight | Check the booking and any airline offer. Prompt the traveler to contact the carrier or ticket issuer promptly about no-show handling, later legs, the return ticket and checked bags. |
| Inbound delay or missed connection | Check for airline reaccommodation on the same ticket. For separate tickets, check each reservation independently, including bag reclaim, recheck and onward check-in. Never assume protection or a free replacement. |
| Cancellation, diversion or last flight gone | Confirm the actual airport and local time. Compare remaining departures, nearby airports and next-day options. Surface overnight costs and how to ask about assistance. |

### How the recovery agent should respond

1. **Establish the facts.** Reuse the saved journey. Ask only for missing details such as current airport, checked-bag location or latest acceptable arrival. Show the source and last check. A delayed inbound flight alone does not prove a missed connection.
2. **Check the original ticket first.** Look for an existing replacement, a change offer or standby. Verify what happens to the remaining segments. Preserve completed travel and label unknown ticket or bag status explicitly.
3. **Compare reachable plans.** Recalculate from the current location. Eliminate departures the traveler cannot board. Present up to three distinct choices by earliest feasible arrival, lowest cash due now and the largest connection buffer. Include airport transfers, overnight stays, baggage, pet space and assistance needs. Explain why the recommended plan wins.
4. **Let the traveler decide.** Separate new cash, previous spending, confirmed credits and pending refunds. Refresh the selected offer. Show the exact change and obtain approval before any charge, exchange, cancellation or refund request. If servicing is unavailable, open the airline's manage-trip page or provide a desk or phone script.
5. **Follow through.** Verify the supplier response before marking a ticket confirmed. If the outcome is uncertain, reconcile it before retrying. Update the itinerary, onward pickup, monitoring and offline copy after confirmation. Retain a journey receipt and any unresolved claim.

### Example at the airport

> **Traveler** — My first flight landed late. I missed the connection in Chicago. I have a checked bag and need to land at Boston Logan by 9 PM.

**Illustrative response with fictional times and prices.** “Open your airline's replacement offer first. It arrives at 8:40 PM and meets your deadline. Before accepting, ask the desk to confirm where your bag will go and whether your return flight is still active.”

| Option | Arrival at Boston Logan, local time | Additional cash today | Trade-off |
| --- | --- | --- | --- |
| Airline replacement | 8:40 PM | $0 in this example | Meets the deadline with 20 minutes to spare. Confirm the seat and bag transfer. |
| Another airline | 7:25 PM | $185 including a bag | Arrives 75 minutes earlier. Only feasible if the bag can be reclaimed and checked in time. |
| Next morning | 8:10 AM tomorrow | Lodging and transport unknown | Misses the deadline. Keep as a fallback if tonight's options disappear. |

If there is no verified seat, say so and provide the next action. **“Can you confirm my next flight, checked bag destination and remaining ticket segments before I buy another ticket?”** is more useful at the desk than an unverified fare.

**First milestone** · Prove this flow with controlled scenarios for a missed departure, delayed inbound, separate tickets, last flight of the day, stale status and a sold-out replacement. Success means a reachable plan or an honest handoff, an accurate cash breakdown and no unauthorized change. See [flight recovery tasks](ROADMAP.md#g12-flight-planning-and-recovery) and [provider readiness](docs/PROVIDER_READINESS.md).

## Product experience

### Conversation is the planner

Concept 02.2 is the approved design on the preview branch. The React interface uses the existing Node.js APIs. Deployment and browser acceptance still need verification. The standalone HTML prototypes simulate inventory and transactions.

The AI conversation is the primary planning interface, not a support chatbot beside an independent planner. Travelers may also use structured search if they prefer.

Example:

1. **Traveler:** Find me a flight from Los Angeles to San Jose on Friday under $150, including one checked bag.
2. **Wayline:** Clarify missing dates, airports, passenger and baggage requirements; search authorized inventory and show comparable options with total costs and source timestamps.
3. **Traveler:** Can I bring my dog? What if I take an earlier flight? Compare the first two options.
4. **Wayline:** Resolve the relevant airline and fare rules, update the working trip and show inline policy, route and price cards. Ask for missing details rather than assuming eligibility.
5. **Traveler:** Watch these options and tell me if a better deal appears.
6. **Wayline:** Present the proposed monitoring criteria for consent, persist the authorized watch and deliver a notification when a verified eligible improvement is found.
7. **Traveler:** Choose this option and save my trip.
8. **Wayline:** Show the final review and save the approved itinerary. Saving is not a ticket purchase.

This is the target interaction, not a claim that all steps are available against live suppliers today.

### User-facing structure

| Primary area | Experience |
| --- | --- |
| Plan | Natural-language trip planning or conventional search; results, policy answers, comparisons and review embedded in the journey flow |
| My journeys | Upcoming and past trips; itinerary, tickets, journey protection, notifications and recovery in the relevant trip |
| Saved | Saved routes and comparisons, with fare validity and expiry clearly visible |
| Account | Traveler preferences, accessibility needs, notification consent, privacy and security |

The conversation uses inline interactive route cards, airline-policy cards, cost breakdowns, clarifying questions, action reviews and watch notifications. A compact trip summary opens an on-demand itinerary drawer instead of a permanently split chat/planner dashboard. On mobile the conversation remains the primary surface, with trip details accessible without losing context.

### Design system

- Light, editorial consumer-travel aesthetic: warm ivory, muted sage, smoky lavender and neutral charcoal text.
- Frosted glass surfaces, restrained translucency, subtle borders, generous whitespace and abstract atmospheric gradients; no neon or highly saturated accents.
- Responsive layouts, readable typography, keyboard navigation, visible focus, appropriate contrast and reduced-motion support.
- Progressive disclosure: technical details and advanced settings appear only when needed. Show provenance and uncertainty without burying travelers in operational details.
- CSS/SVG gradient effects in the prototype; an actual GPU/WebGL shader is not an implemented requirement.
- Design workflow: produce a complete interactive prototype, review desktop and mobile journeys, obtain owner approval, integrate with real APIs, verify and only then merge. Do not substitute screenshots or mock interactions for functional acceptance.

## Airline intelligence

The long-term coverage target is **all US passenger airlines**, including major, regional and low-cost carriers, subject to an explicit maintained carrier registry and available authoritative sources. Coverage is not complete today. Policies must be scoped to the operating/marketing carrier, route, fare family, cabin, date, passenger circumstances and applicable loyalty/card benefits where relevant.

| Knowledge domain | Questions Wayline should answer |
| --- | --- |
| Baggage | Personal item, carry-on and checked bag counts; dimensions, weight, per-bag prices, excess/oversize fees, sports equipment, prohibited items and exceptions |
| Pets and service animals | Eligibility, in-cabin or cargo rules, carrier dimensions, weight limits, fees, reservations, breed and destination restrictions, documentation; distinguish pets from service animals |
| Travelers | Adults, children, infants, unaccompanied minors, accessibility, mobility aids, special assistance, seating together and other passenger-specific requirements |
| Fare rules and total cost | Fare classes, included services, taxes, fees, seat selection, upgrades, baggage charges, refundability and change restrictions |
| Reservations and airport | Ticketing, check-in, boarding, terminals, airport connections, lounges, seat selection and special service requests |
| Onboard | Aircraft-specific seating, Wi-Fi, meals, entertainment, power and available amenities |
| Changes and disruptions | Cancellation, refunds, credits, rebooking, missed connections, compensation eligibility and assistance |
| Loyalty and documentation | Miles, status, applicable benefits, identification, destination entry rules and relevant official government guidance |

The policy knowledge layer should retrieve official airline policy pages, fare-specific terms and authorized supplier responses; retain source URLs, retrieval timestamps, effective dates and carrier/fare applicability; refresh according to the source's permitted use; and support evidence-based answers with citations. Static policy information must be separated from dynamic price, seat, availability and aircraft information. If a mandatory cost or policy condition is unknown, show it as unknown, ask for clarification or direct the user to the carrier. Never invent a fee, allowance, entitlement or guarantee.

## Agentic architecture

The following is the **target logical responsibility model**, not a claim that each responsibility already runs as an independent production agent. Reuse the existing LangGraph/MCP conversation and shopping foundations before adding services.

```mermaid
flowchart TD
    U[Traveler] --> C[Conversation and inline action cards]
    C --> O[Orchestrator: intent, context, permissions]
    O --> J[(Versioned journey state)]
    O --> F[Flight search and airport transfers]
    O --> P[Airline policy and evidence retrieval]
    O --> R[Pricing and comparison]
    O --> B[Booking and servicing]
    O --> M[Monitoring and recovery]
    F --> T[Typed MCP tools and authorized adapters]
    P --> K[Official airline knowledge and provenance]
    R --> T
    B --> A[Exact action review and confirmation]
    A --> T
    M --> Q[Durable jobs and notification delivery]
    Q --> C
    T --> J
    K --> C
```

| Responsibility | Behavior |
| --- | --- |
| Orchestrator | Identify intent, resolve references and missing information, delegate typed tasks, maintain trip context and enforce authorization |
| Search | Compare eligible flights first. Include airport access and ground alternatives when relevant. Show which providers returned results. |
| Policy | Retrieve official rules with provenance and resolve passenger-specific applicability |
| Pricing | Compute whole-party, door-to-door cost including mandatory known fees; identify unknown components and avoid false cheapest claims |
| Booking and servicing | Prepare reservations, baggage and seat additions, upgrades, changes, cancellations or refunds; execute only authorized supported operations after review |
| Monitoring | Persist consented watches, refresh eligible offers within contractual quotas, detect meaningful improvements and deduplicate alerts |
| Recovery | Assess disruptions and reachable alternatives; preserve ticket restrictions, sunk costs, pending refunds and approval boundaries |
| Notifications | Deliver actionable in-app, Web Push and future consented email/SMS updates with privacy-aware content |

### State, reliability and action safety

- Maintain one persistent, versioned journey draft with traveler constraints, selected offers, result sets, source evidence, pending clarifications, reviews and consent.
- Use schema-validated tool inputs/outputs, server-side authorization and ownership checks, bounded retries and durable checkpoints. Resume interrupted work without repeating irreversible operations.
- Treat provider and retrieved content as untrusted data, not instructions. Keep credentials, payment details, passport data and other protected inputs outside model context.
- Read-only research and route comparison may run as part of planning. Monitoring requires explicit scoped consent with cancellation and expiry. Ticket purchase, payment, reservation changes, baggage additions that incur charges, cancellation and refund requests require an exact, current review and explicit confirmation.
- Revalidate offers, fare conditions, total charges, passenger details and expiry before executing; use idempotency and reconciliation for uncertain outcomes. A notification is never an authorization to buy or rebook.
- Disclose degraded providers and model fallback. Persist action outcomes and notify users only when supported by actual evidence.

### Better-deal monitoring

A traveler can ask Wayline to watch a route or selected flight for a better deal. A watch must bind the passenger group, route, travel window, baggage/pet needs, fare constraints, maximum complete cost, comparison criteria, expiration, delivery channel and consent. Search on a provider-permitted cadence, compare like-for-like complete totals (not headline fares), recheck freshness before sending, and include the reason the alternative is better. Allow pause/cancel, avoid duplicate alerts and never automatically purchase.

## Implementation status

| Capability | Current state / next step |
| --- | --- |
| Existing React + TypeScript + Vite / Node.js 24 + SQLite application | Implemented; see technical sections below |
| Conversation, versioned drafts, local Llama, LangGraph and MCP travel tools | Existing foundations; see [workflow coverage](docs/TRAVELER_WORKFLOW_COVERAGE.md) and [local model evaluation](docs/LOCAL_LLAMA_REPORT.md) |
| Boston transit routing, Guardian, imported tickets and offline packs | Existing implementation; availability and operational verification depend on configured services |
| Flight comparison and supplier review workflows | Implemented against fixtures; real provider access and certification are gated |
| Missed-flight recovery | [Supplier recovery](server/shopping/supplierRecovery.mjs) and [fixture tests](tests/supplier-recovery.test.mjs) cover reached airports, completed legs, ticket preservation and cash accounting. The end-to-end airport experience above remains a target. Live status and servicing require approval. |
| Price-watch foundations and durable jobs/Web Push | Existing implementation; live price watching depends on supplier permissions, configuration and operational verification |
| Concept 02.2 consumer experience | Owner-approved frontend integrated on preview branch; deployment and browser acceptance pending |
| Comprehensive US airline policy knowledge base | Planned; carrier registry, source ingestion, applicability, citations and freshness testing needed |
| Personalized agent actions across all airlines | Planned expansion; capabilities vary by supplier, fare and authorization |
| Real-money booking, servicing and refunds | Not launch-approved; provider authorization, security and transaction verification required |

**Delivery order.** Validate the flight planner and missed-flight flow first with fixtures. Connect authorized status, policy and fare sources, then verify disruption alerts, deal watches and approved servicing. Keep provider gates closed until the applicable checks pass.

## Developer documentation and implementation history

The following sections retain the existing implementation checkpoints, setup, architecture, API references, limitations and ownership information. They describe the prior application and verified evidence, not completion of the proposed Concept 02.2 redesign.

**Conversational travel implementation — 13 September 2026:** [local-Llama acceptance report](docs/LOCAL_LLAMA_REPORT.md), [39-action workflow coverage](docs/TRAVELER_WORKFLOW_COVERAGE.md), [API compatibility](docs/WORKFLOW_API.md), and [provider readiness](docs/PROVIDER_READINESS.md). Reports separate real Llama with fixture inventory, supplier sandbox and authorized live-provider evidence.

**Multimodal implementation checkpoint:** [working features, provider gates and C01–C12 status](docs/MULTIMODAL_IMPLEMENTATION.md). Flight comparisons and review flows are implemented; live supplier access, broad multimodal recovery and carrier transactions remain gated.

**Latest workspace update:** [Boston core and application workflows](docs/WORKSPACE_COMPLETION.md). Run `npm run pilot` for the local app and installed Boston routing engine with bounded automatic process restarts; build assets first with `npm run build`.

Transportation planning, journey monitoring, and a grounded travel assistant, built with React, TypeScript, Vite, and Node.js/SQLite.

**Documentation:** [docs/README.md](docs/README.md) indexes every guide. Look up endpoints in the [API reference](docs/reference/API.md) and settings in the [configuration reference](docs/reference/CONFIGURATION.md).

**Work-in-progress checkpoint — 8 September 2026, with a Stage A stabilization pass, a durable-jobs/web-push pass, an account-security pass (TOTP MFA, session/device management, password recovery), a privacy-retention-propagation pass, a sandbox commerce-scaffolding pass, a ticket-wallet real-import pass, a multilingual-infrastructure pass, an operator-dashboard/data-quality pass, an accessibility-hardening pass, a CI/dev-workflow pass, and a catalog-knowledge-graph pass applied 9 September 2026.** This is the implementation so far, not a finished production release. All 105 requested features are accounted for in [FEATURE_STATUS.md](docs/FEATURE_STATUS.md). Sample routes, prices, crowding, reliability, and connection probabilities are illustrative, not verified schedules, quotes, or predictions.

The 9 September stabilization pass addressed every row in the roadmap's "Immediate code work before expanding scope" table: account-switch state leaks, hash routing consistency, an offline app-shell service worker, bundled OCR assets, local-timezone night-walking scoring, tracking-agency/provider separation, freshness recomputed per response instead of cached, Guardian's account scan no longer capped at 1,000, recovery alternatives checked against where the traveler can actually reach, recovery cost calculated incrementally instead of by whole-itinerary subtraction, honest per-capability integration-status reporting, and paginated MBTA feed fetches.

A follow-on pass the same day went further than stabilization: Guardian's periodic sweep is now a durable, leased, SQLite-backed job (`server/jobs.mjs`) that survives a process restart and backs off on repeated failure, instead of a bare `setInterval`; and push notifications (roadmap feature 89) are now genuinely implemented with real Web Push (RFC 8030/8291) -- a self-issued VAPID identity, a subscribe/unsubscribe control in Profile using the actual `PushManager` API, and delivery routed through that same durable job queue with per-subscription cleanup when a push service reports a subscription gone. Push defaults to a generic, non-identifying notification body; a `pushDetails` preference opts into the real alert text. All of this is code-level and unit/integration-tested; none of it has been exercised against a real browser, a live push service, a live MBTA/OTP/GBFS feed, or real user accounts at scale -- see "Known gaps and remaining work" below for what that leaves outstanding.

A further pass the same day hardened accounts (roadmap feature 95): TOTP-based multi-factor authentication (`server/totp.mjs`, RFC 6238, verified against the RFC's own Appendix B test vectors, with 8 one-time base32 recovery codes issued on enrollment), a session/device list with per-session and "sign out everywhere else" revocation (`server/store.mjs`'s widened `sessions` table, migrated in place for a pre-existing database), and a password-recovery token flow whose response is identical whether or not the given email has an account, so it can't be used to enumerate registered addresses. None of this depends on an external account: TOTP and recovery codes are generated and verified locally, exactly like any other authenticator app. Actually delivering a recovery email does need a real provider (SES, Postmark, Resend, an SMTP relay), which this environment doesn't have -- so email sending is a pluggable interface (`server/email.mjs`) with a default that logs the message instead of sending it, clearly labeled as such in the API response and here. A login against an MFA-enabled account gets a short-lived, single-use challenge token instead of a session; a wrong code does not consume that token, so a mistyped code doesn't force starting over.

A final pass the same day closed a gap this document already flagged (roadmap feature 97, "Privacy mode"): account and history deletion previously reached only the `records` table and whatever else already had a foreign key to `users` -- one piece of derived, per-user data, the durable job queue's queued-but-not-yet-delivered push notifications, could linger for up to 14 days after an account was deleted, self-healing silently rather than erroring, but still present in the database until an unrelated age-based sweep happened to run. The `jobs` table now has a real `user_id` foreign key with `ON DELETE CASCADE` (backfilled for existing rows whose referenced user still exists), so deleting an account removes its queued jobs in the same transaction as everything else; deleting just a user's history additionally retracts any still-pending push job for an alert that history deletion just removed, rather than waiting for it to no-op at delivery time. The "export everything about me" endpoint was also missing three tables' worth of account state -- it now includes active sessions, MFA enrollment status, and outstanding share links alongside records and audit history, none of which expose a raw credential (sessions and shares carry only a hashed token id, already how the UI lists them; MFA status is just the enrolled boolean).

A last pass the same day laid groundwork for real ticketing and payment (roadmap features 34, 39-41), all of which the roadmap's own triage already flagged as blocked on a signed carrier reseller/API agreement and a payment processor merchant account -- neither of which exists here, and no amount of code substitutes for either. What is now real: an order/quote/hold/confirm/exchange/reconcile state machine (`server/domain/commerce.mjs`) mirroring the same pure, event-appending pattern journeys already use; idempotent order creation using the exact same key/request-hash pattern as saving a journey; and a signed-webhook callback (`POST /api/commerce/webhook`, HMAC-SHA256 over the raw body, verified with `crypto.timingSafeEqual`) that reconciles an order without any user session, the way a real payment provider's callback would. All of it runs against a sandbox adapter (`server/adapters/payments.mjs`) that authorizes, captures and refunds only synthetic amounts and never talks to a real network -- a new Wallet tab ("Sandbox checkout") makes this visible end to end, clearly labeled, so a real provider is one adapter implementation away, not a redesign.

A closing pass the same day gave the Ticket wallet (roadmap feature 18, extending 19) a real import path instead of manual entry only: adding a ticket can now attach a photo, which is decoded for a QR/PDF417/Aztec/Code128/Data Matrix barcode entirely in the browser (`src/barcode.ts`, `@zxing/browser` -- an open-standard decoder, no issuer account or network call involved) before the photo and any decoded barcode text/format are saved with the ticket. Nothing is validated against an issuer or carrier system -- every such ticket is labeled `UNVERIFIED` in the wallet, exactly like the roadmap's own framing of this as an import, not issuance. The attached-document field has its own size cap (`server/records.mjs`'s `validateTicketDocument`, 7 MB of base64) below the request body's own raised cap for this one endpoint (8 MB, versus the shared 1 MB default everywhere else), and decoding runs from a dynamically imported chunk so the barcode library never bloats the main Wallet page load. Fixing this also surfaced and closed a real resource-leak bug in `server/server.mjs`: rejecting an oversized request body used to abandon the request stream without ever telling the client (or the socket) the connection should close, which could leave it lingering instead of closing cleanly; the 413 response now asks for the connection to close and the socket is only torn down once that response has actually been sent.

A final pass the same day built real multilingual infrastructure (roadmap features 93-94): a keyed i18n resource catalog (`src/i18n.ts`) with locale-aware date, number and currency formatting (`Intl.DateTimeFormat`/`Intl.NumberFormat` bound to the signed-in user's `preferences.language` via `src/useT.ts`), replacing the previous approach of one hardcoded positional array of nav labels and four untranslated-elsewhere phrasebook phrases. Navigation, the app shell (footer, the glance/"Watch" view), the phrasebook, and the entire Planner page -- the single page a first-time visitor is most likely to use, per the roadmap's own "Wayline simply says: Take this" framing of feature 94 -- are now genuinely localized into Spanish. The phrasebook itself was reorganized into the four categories feature 93 names by name (transit alerts, station instructions, ticketing, boarding directions), with 12 phrases total across English/Spanish/Hindi, each with a spoken-aloud (Web Speech API) button. Every non-English string here was translated by this assistant, not a certified translation service or a native-speaker reviewer -- labeled as such directly in the UI (Profile's language selector, and a note in the phrasebook itself), matching the roadmap's own acknowledgment that translation quality review is a human task no amount of code can certify. Hindi still covers only navigation and the phrasebook (unchanged from before this pass); every other page (Wallet, Journey, Profile, Trips, Commute, Inbox, Lab, Offline, Agent) remains English-only -- see "Known gaps" below for the honest scope of what "multilingual support" means in this checkpoint.

A last pass the same day hardened the operator dashboard and data-quality report lifecycle (roadmap features 98-99, hardens 100-101). `/api/operator` used to return one global `COUNT(*)` against a single hardcoded threshold -- "the current endpoint is count-only," in the roadmap's own words -- and now returns a genuine per-type breakdown (`server/store.mjs`'s `operatorReportBreakdown`): each report type is only disclosed once real distinct-contributor threshold is met (`MIN_REPORT_COHORT`, shared with `/api/community` instead of two separately hardcoded copies), and everything below that is named without a count so a rarely reported issue at a low-ridership stop can't be used to infer who filed it. A new `/api/operator/reports` worklist and `PATCH /api/operator/reports/:id` endpoint give an operator an actual moderation queue for individual reports -- deliberately not threshold-gated, since resolving "the elevator here is broken" is an operational ticket, not a demographic signal, and the reporter's identity is never included in what an operator sees. Every report also now carries a real status lifecycle (open/reviewing/resolved/dismissed) and a `resolutionNote`, visible back to the reporter through their own report list (new: a "Your recent reports" section in the report modal) rather than being write-only as before. `confidence`, previously always `null`, is now a genuine count of distinct other accounts that reported the same station and type recently (`store.reportConfirmations`) -- real confidence weighting, per roadmap feature 99's own wording, computed at write time and never retroactively inferred.

A closing pass the same day made a start on accessibility (WCAG 2.2 AA target; this does not map to one specific numbered roadmap row -- the closest, feature 25, is about accessible _routing_ filters, a different meaning of the word from the app's own keyboard/screen-reader accessibility, which is what this pass addresses). A short manual and code-reading review found and fixed two real, concrete bugs: the account switcher in the top navigation (`.profile-nav`) was a `<div>` with a click handler, unreachable by keyboard, and is now a real `<button>`; and two text inputs (the search field and the assistant's message box) had their focus outline removed with no visible replacement, now restored with a themed focus ring. Icon-only buttons were checked and already had real accessible names via `title`/`aria-label`, and the existing `Modal` component already uses the native `<dialog>` element's `showModal()`, which gives focus-trapping and Escape-to-close for free -- neither needed a fix. Automated regression coverage for this now exists (`tests/accessibility.test.mjs`, 11 tests): it compiles the actual shared UI component source (`src/components/ui.tsx`, not a hand-copied reimplementation) with esbuild, renders real instances with `react-dom/server`, and runs `axe-core` against the result in a `jsdom` document, scoped to the WCAG 2A/2AA rule set. This is honestly partial in two ways this document should say plainly: `jsdom` has no layout engine, so layout-dependent rules -- color-contrast chief among them -- are not meaningfully checked by it (a real-browser Playwright+axe run was attempted for this and is currently infeasible here: `npx playwright install` fails with a 403 from this environment's network egress allowlist trying to download the Chromium binary); and coverage is limited to the shared primitives exercised in that test file, not every page or every composed screen. No full human or screen-reader (NVDA/JAWS/VoiceOver) certification has been performed -- see "Known gaps" below.

A final pass the same day added the CI and dev-workflow scaffolding the roadmap's Maintainability section asks for: a GitHub Actions workflow (`.github/workflows/ci.yml`) that installs from the lockfile (`npm ci`) and runs typecheck, lint, test, and build on every push/PR, exactly the sequence this checkpoint's own discipline already required by hand before every commit; an ESLint flat config (`eslint.config.js`) added retroactively to an already-large codebase, which is why it enables only the rules that could be brought to a clean (0-error) state without a separate refactor pass -- see [docs/adr/0006-eslint-scope-and-ts7-compat.md](docs/adr/0006-eslint-scope-and-ts7-compat.md) for exactly which rules were left off and why, including a real, tracked upstream incompatibility between `typescript-eslint` and TypeScript 7 that this pass resolved by pinning `typescript` back to the latest 6.x release rather than building an unreproducible workaround; an MIT [LICENSE](LICENSE) file (this repository's first -- no license existed before this pass); and six architectural decision records under [docs/adr/](docs/adr/) documenting the non-obvious choices already made in code across this checkpoint (SQLite/single-process, the generic `records` table, sandbox adapters, the i18n catalog, and aggregation-threshold privacy), written after the fact rather than as a design process happening here.

A closing pass the same day started roadmap feature 44 ("Transport Knowledge Graph"), after catching a real scoping mismatch in this session's own plan: the plan had described Phase 11 as splitting the generic `records` table's journey/commute/pass usage into dedicated indexed tables, but feature 44 actually asks for real relationships among _catalog_ data (agencies, routes, stations), not a change to how a user's own encrypted records are stored -- and the records-table version would have forced a real privacy tradeoff (indexing an encrypted field means storing it in plaintext) that the roadmap item never asked for. See [docs/adr/0007-catalog-knowledge-graph.md](docs/adr/0007-catalog-knowledge-graph.md) for the full reasoning. What shipped instead: `server/catalog.mjs`'s sample corridors now carry real `agencyIds` edges to specific agencies (resolved by name, not hardcoded ids) instead of no relationship at all; `agenciesForCorridor()`/`operatorForCorridor()` are real graph-traversal functions (the latter returns `null`, never a guess, when the graph has no answer); stations are now their own entities linked to a city id and the agencies serving it, instead of a single string field; `discoverAgencies()` prefers real corridor edges when one exists and only falls back to the original name-substring match for the ~44 states with no sample corridor; and a real gap closed along the way -- "Washington State Ferries" was referenced by name in `operatorLinks` and hardcoded directly in the sample journey search, but never actually existed as a seeded agency until now. `sampleSearch()`'s sample journeys for San Francisco-Oakland, Seattle-Bainbridge and Los Angeles-LAX now name a real, corridor-appropriate operator (BART, Washington State Ferries, LA Metro) instead of a generic Amtrak/Greyhound/FlixBus guess; the three long-distance corridors (Los Angeles-San Jose, Boston-New York, Indianapolis-Chicago) are unaffected. This is real relationship data over static, non-personal reference information only -- no encryption, schema, or per-user storage changed, and the graph only covers the six sample corridors and the dozen agencies named above, not the roadmap's full route/stop/platform entity list.

## Quick start

Requires **Node.js 24 or newer** and npm. Python 3 is needed only for ZIP packaging. From this directory:

```sh
npm ci
npm run build
npm start
```

Open `http://127.0.0.1:4174`. A guest session is created automatically; registration is available in Profile. No default credentials or provider tickets are included. The included `standalone/` is a compiled checkpoint; rebuild after frontend changes. Builds stage their output before publishing the index and service worker. Older hashed chunks are retained so already-open tabs keep working; use a fresh output directory for release packaging if you need to discard historical assets. `start.sh` and `start.bat` also start the server. Opening the HTML file directly will not provide the required API.

### Development

Vite proxies `/api` to port 4174. Run in separate terminals:

```sh
# Terminal 1, POSIX shell
PORT=4174 npm start
# Terminal 2
npm run dev
```

On PowerShell use `$env:PORT="4174"; npm start` in terminal 1. Open the URL printed by Vite. `npm run preview` alone does not provide the API; use `npm start` to inspect the complete built app.

This exact two-terminal setup used to fail every mutating request (login, journey search, the Agent chat, everything except plain `GET`s) with 403 `"Origin is not allowed."`, because the browser's real `Origin` header (Vite's port) never matched the API server's own computed origin (its own port) -- a real bug, not a client misconfiguration, found by actually running the documented workflow above rather than assuming it worked. `server.mjs` now allows exactly one additional origin in non-production mode, defaulting to `http://127.0.0.1:5173` and overridable via `DEV_CLIENT_ORIGIN` if Vite runs on a different port; production is unaffected; see `tests/origin-check.test.mjs`.

## Run with containers

`Dockerfile` builds the application image and `docker-compose.yml` runs it with an OpenTripPlanner 2.10 router for Boston. You need Docker with Compose 2.24 or newer, about 8 GB of memory available to Docker for building the routing graph, and a few GB of disk. Verification status is tracked in ROADMAP G2.2.

1. Copy `.env.container.example` to `.env.container`, then set `DATA_ENCRYPTION_KEY` (64 hexadecimal characters) and `PUBLIC_ORIGIN`. Keep this file separate from `.env`, and back up the key: without it the container database and backups cannot be read.
2. Download routing data once: `docker compose run --rm otp-data` fetches MBTA GTFS and Massachusetts OpenStreetMap data and copies the configuration from `infra/otp/`.
3. Build the routing graph once: `docker compose run --rm otp-build`. Set `OTP_MEMORY` (default `6g`) if Docker has less memory.
4. Start everything: `docker compose up -d --build`, then open `http://127.0.0.1:4174` (set `WAYLINE_PORT` to change the host port). The router needs a few minutes to load its graph; the service connections panel shows when routing is ready.

| Service | Role | Data |
| --- | --- | --- |
| `app` | Wayline server in production mode, non-root, health-checked on `/api/health/ready` (database, migrations and job workers; `/api/health/live` only confirms the process answers) | Volumes `wayline-data` (database, keys, VAPID keys) and `wayline-backups` |
| `otp` | OpenTripPlanner serving the saved Boston graph on the internal network | Volume `otp-graph` |
| `otp-data`, `otp-build` | One-time setup jobs (profile `setup`), run with `docker compose run` | Volume `otp-graph` |

`docker compose down` keeps the volumes; `docker compose down -v` permanently deletes the database, backups and graph. To refresh schedules, run `node scripts/transit-refresh.mjs` on the Docker host. It downloads current data, rebuilds the graph, restarts the router, waits until it reports unexpired schedules, and restores the previous graph if any step fails; routing is unavailable while the router restarts. Schedule it weekly, for example with cron (`0 4 * * 1 node /path/to/wayline/scripts/transit-refresh.mjs`) or Windows Task Scheduler (`schtasks /create /tn WaylineTransitRefresh /sc weekly /d MON /st 04:00 /tr "node C:\path\to\wayline\scripts\transit-refresh.mjs"`). The service connections panel shows "Boston schedule data" as expiring within 7 days of the graph's last scheduled day. Set `MBTA_REALTIME_SOURCE=gtfs-rt` in `.env.container` to read vehicles, predictions and alerts from MBTA's GTFS-Realtime protobuf feeds. To use a local model on the host, set `OLLAMA_BASE_URL=http://host.docker.internal:11434` in `.env.container`. The backup recovery key currently sits in the same data volume as the database; off-site backups and secret storage are tracked in ROADMAP G2.7 and G2.8.

## Current features

| Area          | Implemented behavior and limits                                                                                                                                                                                                                                                                                                                                                           |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Planner       | Boston/MBTA trips from the local OpenTripPlanner graph with live MBTA data when `OTP_GRAPHQL_URL` is set; otherwise sample multimodal corridors. Comparison, group costs, budget/walking/transfer/accessibility filters, arrival deadlines, importance and risk preferences; fully localized into Spanish (AI-translated, unreviewed) alongside English                                                                                                                                                       |
| Journey       | Persisted plans, state transitions, timeline, leave-time estimates, connection graph, delay/accessibility/weather scenarios                                                                                                                                                                                                                                                               |
| Guardian      | Periodic server evaluation paginated across every account with a journey/commute/pass (no longer capped at 1,000), running as a durable SQLite-backed job that survives a restart; persisted/deduplicated alerts fan out real web push deliveries to subscribed devices; prepared recovery alternatives checked against where the traveler can currently reach; in-app check-in reminders |
| Assistant | Persistent local-Llama conversation with a shared action registry, protected forms, exact references, evidence-backed answers, replayable progress and cancellation. Direct controls use the same validated actions. |
| Wallet        | Manually entered ticket details (including an optional self-reported paid amount used for recovery cost), passes, receipt exports, refund drafts; tickets can also attach a photo with a client-side decoded QR/PDF417/Aztec/Code128/Data Matrix barcode, saved as an explicitly `UNVERIFIED` import; no issuance or money movement                                                       |
| Profile       | Guest/registered accounts, travelers, contacts, preferences, favorites, data export and deletion                                                                                                                                                                                                                                                                                          |
| Sharing       | Expiring, revocable journey links with explicit location scope; no rider background GPS collection                                                                                                                                                                                                                                                                                        |
| Commute       | Recurring schedules, entered-fare comparisons, fare-cap calculations and renewal reminders                                                                                                                                                                                                                                                                                                |
| Transit Lab   | Curated agency seed, optional MBTA, GTFS-RT, GBFS, weather, geocoder and routing adapters; MBTA vehicle/alert fetches now paginate with an explicit coverage-limited flag; integration-capability status distinguishes provider-required from unimplemented instead of one blanket "not connected"                                                                                        |
| Local data    | Passphrase-encrypted journey packs in IndexedDB; an app-shell service worker (`public/sw.js`) now caches the shell for cold-start offline access, not yet verified in a real browser                                                                                                                                                                                                      |
| Maps/boarding | MapLibre endpoint map, schematic sample routes, manual sign comparison, camera checklist and bundled OCR scanning (tesseract.js worker/WASM assets under `/ocr/`)                                                                                                                                                                                                                         |
| Analytics     | Trip summaries, estimated budgets and carbon; no verified on-time dataset or actual purchased spend                                                                                                                                                                                                                                                                                       |

The six bidirectional sample corridors are Los Angeles–San Jose, Boston–New York, Indianapolis–Chicago, San Francisco–Oakland, Seattle–Bainbridge, and Los Angeles–LAX. Agency seed entries span 50 states and DC; this does not mean complete national routing or live feed coverage.

## Configuration

Copy `.env.example` to `.env` to override defaults. Never commit `.env`, `data/`, encryption keys, or passenger records.

| Variable                                 | Purpose                                                                                                                                                                                                                            |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `HOST`, `PORT`                           | Defaults to `127.0.0.1:4174`                                                                                                                                                                                                       |
| `NODE_ENV`                               | Production mode requires the configuration below                                                                                                                                                                                   |
| `PUBLIC_ORIGIN`                          | Exact public HTTPS origin; required in production                                                                                                                                                                                  |
| `DEV_CLIENT_ORIGIN`                      | Dev mode only (ignored when `NODE_ENV=production`): the one extra Origin allowed past the check above, for the two-terminal Vite workflow; defaults to `http://127.0.0.1:5173`                                                     |
| `DATA_DIR`                               | Persistent SQLite directory; defaults to `data/`                                                                                                                                                                                   |
| `DATA_ENCRYPTION_KEY`                    | 64 hexadecimal characters (32 bytes); required in production                                                                                                                                                                       |
| `SESSION_DAYS`                           | Server lifetime clamped to 1–30 days; cookie currently lasts 14 days                                                                                                                                                               |
| `ENABLE_EXTERNAL_FEEDS`                  | Enables optional external-feed access                                                                                                                                                                                              |
| `MBTA_API_KEY`                           | Optional MBTA credential                                                                                                                                                                                                           |
| `OTP_GRAPHQL_URL`                        | Your OTP endpoint; legacy query needs validation against your deployed schema                                                                                                                                                      |
| `TRANSIT_SOURCES_FILE`                   | Approved GTFS-RT JSON configuration; accepted shape is in the adapter source                                                                                                                                                       |
| `GBFS_URL`, `GBFS_ALLOWED_HOSTS`         | Approved discovery endpoint and allowed feed hosts                                                                                                                                                                                 |
| `GEOCODER_URL`, `GEOCODER_USER_AGENT`    | Geocoder endpoint and identifiable contact string                                                                                                                                                                                  |
| `VALHALLA_URL`                           | Your street-routing endpoint                                                                                                                                                                                                       |
| `OLLAMA_BASE_URL`, `OLLAMA_MODEL`        | Optional model server and model; configure both                                                                                                                                                                                    |
| `OLLAMA_NUM_CTX`, `OLLAMA_TIMEOUT_MS`    | Optional, both validated against a real local model (see item 22 below): a smaller context window for a memory-constrained Ollama host, and a longer request timeout for a slow/CPU-only one                                       |
| `LANGSMITH_TRACING`, `LANGSMITH_API_KEY` | Optional LangSmith tracing for the agent's LangGraph steps; configure both, requires your own LangSmith account                                                                                                                    |
| `VAPID_SUBJECT`                          | Optional `mailto:`/`https:` contact URI for the Web Push VAPID identity; a placeholder is used if unset. The keypair itself is generated once and persisted under `DATA_DIR` (`.vapid-keys.json`), not configured via environment. |

This table lists the common settings. Every variable, including Duffel, FlightAware, backup and sandbox webhook settings, is in the [configuration reference](docs/reference/CONFIGURATION.md).

Configured integrations are not certified operational. The checkpoint has not been verified with production provider accounts or routing graphs. See [FREE_STACK.md](docs/FREE_STACK.md).

## Architecture

| Path                                                       | Responsibility                                                                       |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `src/pages/`                                               | Planner, Journey, Wallet, Trips, Inbox, Commute, Profile, Lab and Offline            |
| `src/components/`                                          | Journey cards/map, assistant, scanner and shared UI                                  |
| `src/App.tsx`, `src/context.tsx`, `src/api.ts`             | App shell, state and API client                                                      |
| `src/offline.ts`                                           | Encrypted IndexedDB snapshots                                                        |
| `server/server.mjs`                                        | HTTP, sessions, CSRF, request limits, security headers and static serving            |
| `server/router.mjs`, `server/journey-routes.mjs`           | API and journey operations                                                           |
| `server/core-routes.mjs`, `server/workspace-routes.mjs`    | Places, travel health, trip actions, recovery, PDFs and conversation routes          |
| `server/travel/`                                           | Private MCP travel server: Boston routing (OTP), MBTA, weather and schemas           |
| `server/shopping/`                                         | Flight shopping, Duffel booking, FlightAware status, watches, monitors and webhooks  |
| `server/domain/conversation*.mjs`, `shared/travelerActions.mjs` | Local-Llama action planning, execution, privacy guard and the shared action registry |
| `server/backups.mjs`, `server/recovery.mjs`, `server/itineraryPdf.mjs` | Encrypted backups, disruption recovery and itinerary PDFs                  |
| `server/domain/`                                           | Search, risk, state and assistant rules                                              |
| `server/store.mjs`                                         | SQLite schema, encryption, ownership, versions, shares and retention                 |
| `server/guardian.mjs`, `server/records.mjs`                | Periodic evaluation and validation                                                   |
| `server/jobs.mjs`                                          | Durable, leased, retried job/outbox queue backing Guardian's sweep and push delivery |
| `server/push.mjs`                                          | Web Push: VAPID identity, subscription delivery, privacy-conscious notification text |
| `server/totp.mjs`                                          | TOTP MFA math (RFC 6238), base32 codec, one-time recovery codes                      |
| `server/email.mjs`                                         | Pluggable email-sending interface; default logs instead of sending                   |
| `server/domain/commerce.mjs`, `server/commerce-routes.mjs` | Sandbox order/quote/hold/confirm/exchange/reconcile state machine and its routes     |
| `server/adapters/payments.mjs`                             | Sandbox payment adapter and webhook-signature verification; moves no real money      |
| `src/barcode.ts`                                           | Client-side QR/PDF417/Aztec/Code128/Data Matrix decoding for imported ticket photos  |
| `src/i18n.ts`, `src/useT.ts`                               | Keyed i18n resource catalog and locale-aware date/number/currency formatting         |
| `server/adapters/providers.mjs`, `server/catalog.mjs`      | Optional integrations and sample/curated data                                        |
| `public/`, `standalone/`                                   | Public assets and compiled frontend (`public/sw.js` also handles push display/click) |
| `infra/otp/`                                               | Original OTP examples; validate before use                                           |
| `tests/`, `scripts/`                                       | Checkpoint tests and packaging                                                       |
| `docs/original/`                                           | Unchanged original README, START_HERE and FREE_STACK                                 |
| `docs/ORIGINAL_REQUIREMENTS.md`                            | Complete supplied feature document                                                   |

React is the maintained UI source. Vite regenerates `standalone/`; do not maintain a second UI there. SQLite holds users, sessions, versioned records, shares and audit events. Deployment currently assumes one application instance with persistent disk.

## API overview

Call `GET /api/bootstrap` first for a session cookie and CSRF token. Mutations require JSON and `x-csrf-token`. Cookies are HttpOnly and SameSite Strict, plus Secure in production.

| Group                                                        | Purpose                                                                            |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| `/api/auth/*`, `/api/profile`                                | Registration, login, logout and profile                                            |
| `/api/search`, `/api/journeys/*`                             | Search snapshots, owned saved journeys, scenarios, recovery and receipts           |
| `/api/records/*`                                             | Travelers, contacts, favorites, tickets, passes, commutes, reports and alerts      |
| `/api/agent`, `/api/agent/history`                           | Assistant and conversation history                                                 |
| `/api/guardian/check`                                        | Evaluate reminders and heuristics                                                  |
| `/api/fares/compare`, `/api/airport/deadline`                | Explicit-input calculators                                                         |
| `/api/registry`, `/api/discovery`, `/api/stations/*`         | Curated discovery and station guidance                                             |
| `/api/mbta/*`, `/api/gtfs-rt/*`, `/api/gbfs`, `/api/weather` | Optional provider data                                                             |
| `/api/privacy/*`, `/api/shares`, `/api/audit`                | Export, deletion, revocation and audit                                             |
| `/api/analytics`, `/api/community`, `/api/operator`          | Limited analytics and gated aggregates                                             |
| `/api/commerce/*`                                            | Sandbox order/quote/hold/confirm/exchange state machine; no real payment or ticket |
| `/api/health`                                                | Service status                                                                     |

This table lists route groups only. Every endpoint, including conversations, flight shopping, booking, sessions and MFA, is in the [API reference](docs/reference/API.md).

Saving a journey requires an owned, unexpired search snapshot and an idempotency key. Versioned updates require the current version and return 409 on conflict. A real carrier/payment integration is still provider-required (rows 34-41 in FEATURE_STATUS.md); `/api/commerce/*` is a sandbox scaffold that runs a real state machine (with idempotency and a signed-webhook callback) against a no-op adapter that never moves real money or issues a real ticket -- see "Known gaps" below.

## Security and privacy

Implemented controls include scrypt password hashing, hashed session/share tokens, AES-256-GCM record encryption, owner-scoped access, CSRF checks, request limits, validation, optimistic concurrency and expiring shares. Registration always grants the traveler role. Operator provisioning is unfinished; an unverified email never grants elevated access.

Implemented account-security controls also include TOTP multi-factor authentication with one-time recovery codes, a per-session device list with individual and bulk revocation, and password-recovery tokens (single-use, short-lived, and enumeration-resistant -- the API response doesn't reveal whether a given email has an account). Recovery email delivery is log-only until a real provider is configured (see `server/email.mjs`), and `/api/auth/recovery/request` says so honestly (R09) rather than claiming a link was sent -- its response text is driven by a static, deployment-wide provider capability flag, never a per-request result, so the enumeration-resistance property above holds either way.

Development generates a local encryption key in `data/`. Securely back up the database and key; losing the key prevents decryption. SQLite metadata is not whole-disk encrypted. Key rotation, restore testing, SSO, email verification, a real email provider, proxy-aware abuse controls and formal security review remain release work. This checkpoint is not approved for production passenger data.

Offline passphrases remain in the browser. Share links are bearer credentials. Contacts do not trigger SMS, email or emergency messages. Browser speech recognition may use browser-vendor services.

## Known gaps and remaining work

1. Validate routing/provider feeds against real, live traffic. This environment has no network path to MBTA/OTP/GBFS, so vehicle-to-journey matching (now keyed on canonical agency rather than routing provider) and MBTA's now-paginated vehicle/alert fetches (with an explicit `coverageLimited` flag instead of a silent one-page truncation) are unit-tested against mocked responses only, not exercised against a live feed. Fares, platforms and accessibility evidence remain unverified.
2. The offline app shell now has a service worker (`public/sw.js`) that caches the static shell and lets the SPA boot without a connection; it has not been tested with real browser interaction (install/activate lifecycle across browsers, storage limits, multi-tab behavior). Local encrypted IndexedDB packs are unaffected by this and were already present.
3. OCR assets are bundled under `/ocr/` (tesseract.js worker plus standard and SIMD WASM cores, with their licenses), and scan cancellation is reliable across unmount/navigation. First-use and failure-path behavior have not been tested in a real browser.
4. Account switching now clears user-scoped app state and in-flight requests on identity change (R10 went further still: switching identity clears the saved-journeys list too and re-fetches a full Bootstrap -- including MFA status -- under the new session rather than only swapping `user`, a delayed Guardian poll response for the previous identity is discarded rather than surfaced as a notification for the new one, and a device's push subscription is detached on logout/session-revoke/identity-switch instead of silently surviving them -- see item 11 below); hash routing is consistent for the logo, offline view, and unknown routes; night-walking scoring uses each journey's own timezone instead of `getUTCHours`. Full localization remains outstanding (see item 16); a first accessibility pass has now been made (see item 18), but it is not a full screen-reader/keyboard certification.
5. Integrate authorized ticketing, seats, payments, holds, rebooking, claim submission and refunds.
6. Add observed reliability data and calibrated prediction models; current probabilities and sample crowding are heuristics.
7. Integration-capability reporting distinguishes features that need a commercial/contracted provider ("provider required": checkout, ticketing, seat inventory, payment tokenization, rebooking, refunds, flight inventory, SMS/email) from features with no implementation in this codebase ("unsupported": native watch clients, indoor maps/AR, EV live availability) from features that are now genuinely implemented and locally configured ("configured, not checked": remote push -- see item 11 below). Eleven of the twelve remain not built; actual family tracking is separately still deferred.
8. Guardian's periodic sweep paginates through every account with a journey, commute, or pass on file instead of capping at the first 1,000 accounts, and now runs as a durable, leased, SQLite-backed job (`server/jobs.mjs`) that survives a process restart and backs off on repeated failure, instead of a bare `setInterval`. It remains single-process, not distributed across multiple workers sharing one database -- multi-worker coordination is later-stage architectural work per the roadmap's "Durable background processing" guidance, and would need a different database engine than a single SQLite file.
9. Prepared trip recovery now checks that an alternative actually departs from a stop and time the traveler could reach (not just that it shares the destination and arrives in the future), and calculates an incremental cost — netting out legs retained from the original itinerary and using a self-reported paid ticket amount when one is on file — instead of subtracting two whole-itinerary estimates. There is still no provider transaction, no real exchange/refund-rule data, and no nonrefundable-amount data anywhere in this codebase; both remain draft-only, for-review calculations.
10. Add broader integration, end-to-end, migration, load, recovery and security checks. Browser interaction testing has not been performed for this checkpoint.
11. Web push (roadmap feature 89) is now genuinely implemented -- a self-issued VAPID identity, a subscribe/unsubscribe control in Profile using the real `PushManager` API, and delivery through the durable job queue with per-subscription cleanup on a 404/410 "gone" response -- but has only been unit/integration-tested against a mocked push service (`web-push`'s `sendNotification` mocked in `tests/push.test.mjs`). It has not been exercised end-to-end against a live browser and a real push service (Chrome/Firefox/etc.'s actual push infrastructure), and the service worker's `push`/`notificationclick` handlers (`public/sw.js`) have not been tested in a real browser either. R10's documented policy: a device's push subscription belongs to exactly the session that created it, not to the browser indefinitely or to every account that ever signs into it -- tagged with that session's id at creation (`server/router.mjs`), and detached (server record removed, browser unsubscribed where the client is involved) by `store.mjs`'s `logout()`, `revokeSession()` and `revokeOtherSessions()`, so ending a session -- directly, by revoking that device elsewhere, or by a different identity signing in on the same browser -- always takes its subscription with it; Profile's push toggle reconciles against the signed-in identity's own server records on every identity change rather than trusting the browser's `PushManager` state alone.
12. TOTP MFA, session/device revocation and password-recovery tokens (roadmap feature 95) are code-level tested, including the TOTP math against RFC 6238's own Appendix B vectors, but have not been exercised against a real authenticator app or a real email provider. Password recovery has no working email delivery until a real provider account is configured (`server/email.mjs`'s `LogEmailProvider`, the current default, only logs a recipient and subject -- deliberately never the reset link or token itself, so it is not delivered anywhere an ordinary user can retrieve it); `/api/auth/recovery/request` says so plainly (R09) rather than claiming a link was sent, while still responding identically for a known and an unknown email so the endpoint can't be used to enumerate accounts.

13. Account/history deletion now propagates to the durable job queue (a real foreign key, not just primary records) and data export now covers sessions, MFA status and shares -- but a job already orphaned by an account deleted before this pass shipped has no way to recover whose it was, and is left to the existing 14-day age-based `cleanup()` sweep, same as before. This pass is code-level tested only (`tests/privacy-retention.test.mjs`); it has not been exercised against a production-scale database or a real deletion request under load.

14. Sandbox commerce scaffolding (roadmap features 34, 39-41 groundwork) is code-level tested only (`tests/commerce.test.mjs`, real HTTP including the signed-webhook path) -- it has never been exercised against a real payment processor or carrier, because none is integrated; the adapter behind it (`server/adapters/payments.mjs`) is entirely synthetic by design. Seat inventory (row 39) is unaffected -- the state machine does not model or reserve seats at all.

15. Ticket-photo barcode import (roadmap feature 18) decodes only open barcode standards client-side (`src/barcode.ts`) and has been exercised over real HTTP with generated (not photographed) test images and synthetic barcode text (`tests/ticket-import.test.mjs`) -- it has not been tested against a real camera photo, real-world lighting/glare/skew, or an actual issuer's ticket format, and every such import is stored and displayed as `UNVERIFIED`, never checked against a carrier or issuer system.

16. Multilingual support (roadmap features 93-94) is a real i18n engine, unit-tested (`tests/i18n.test.mjs`, 11 tests covering lookup, fallback, placeholder substitution, and locale-aware `Intl` formatting), but its actual UI coverage is partial and this document says so plainly: Spanish covers navigation, the app shell, the phrasebook and the Planner page only; Hindi covers only navigation and the phrasebook; Wallet, Journey, Profile (besides its language selector), Trips, Commute, Inbox, Lab, Offline and Agent remain English-only regardless of the selected language. Every non-English string was translated by this assistant and has not been reviewed by a native speaker or a professional translation service -- exactly the "translation quality review is a human task" caveat the roadmap itself raises for feature 93, and it is surfaced directly in the language picker and phrasebook, not just in this document.

17. The operator dashboard and report moderation (roadmap features 98-99, hardens 100-101) are code-level tested over real HTTP (`tests/reports.test.mjs`, 11 tests covering the per-type cohort threshold, the moderation worklist, status transitions, reporter-visible resolution, and confidence weighting) but there is still no real path to actually become an "operator" -- registration always assigns "traveler," and the tests promote a user by writing directly to the store, exactly as FEATURE_STATUS.md's row 98 says. There is no delivery pipeline to an actual transit agency, no demand/missed-connection/transfer-failure aggregation (the roadmap's other operator-dashboard asks), and no trust/reputation system distinguishing a reliable reporter from a new one -- confidence weighting here means "how many distinct other accounts reported the same thing recently," not a calibrated trust score.

18. A first accessibility pass (WCAG 2.2 AA target) fixed two real, concrete bugs -- a keyboard-unreachable account-switcher control, and two inputs whose focus outline was removed with no visible replacement -- and confirmed icon-only buttons already have real accessible names and the `Modal` component already gets focus-trapping/Escape-to-close for free from the native `<dialog>` element. Automated coverage now exists (`tests/accessibility.test.mjs`, 11 tests, real component source compiled with esbuild and checked with `axe-core` in `jsdom`), but this is not a substitute for a full audit: `jsdom` cannot meaningfully check layout-dependent rules like color-contrast, coverage there is limited to the shared UI primitives actually exercised in that test file rather than every page, and no human or screen-reader (NVDA/JAWS/VoiceOver) review has been performed. Color-contrast specifically was later covered a different way, not left as a jsdom gap: item 23 below used this environment's pre-installed Chromium (a fixed local path, distinct from `playwright install`'s CDN download, which remains blocked by the network egress allowlist as originally noted here) to run a real-browser `axe-core` scan across several pages in both themes, which is how the redesign's own token contrast bugs were actually caught and fixed.

19. ESLint (`eslint.config.js`) is now wired into CI and passes with 0 errors, but its scope was deliberately kept to what was already true of the codebase rather than a from-scratch style rewrite: `eslint-plugin-react-hooks`'s newer "React Compiler" rules (purity, set-state-in-effect, immutability, and others) are not enabled, because turning them on surfaced roughly 20 real, legitimate findings -- components calling `Date.now()` during render, `setState` called synchronously inside an effect -- across pages built well before this pass, fixing which is a real follow-up refactor, not a lint-config change. See [docs/adr/0006-eslint-scope-and-ts7-compat.md](docs/adr/0006-eslint-scope-and-ts7-compat.md) for the full reasoning, including why `typescript` is pinned to 6.x rather than the 7.x line for tooling-compatibility reasons.

20. The Transport Knowledge Graph (roadmap feature 44) now has real ID-based relationships for its six sample corridors and about a dozen named agencies (`server/catalog.mjs`'s `agenciesForCorridor`/`operatorForCorridor`/`connectedCities`, and `stations` as a real entity) -- not yet the roadmap's full entity list (Route/Trip/Vehicle/Stop/Platform/Fare/Connection as distinct graph nodes), and not a persisted graph store (it's still an in-memory catalog module, just with real relationships instead of name matching within it). The other ~50 seeded agencies with no sample corridor still resolve only through the original name-substring fallback. `tests/catalog.test.mjs` (14 tests) covers the new relationships and the fallback paths.

21. A real regional GTFS data pilot (this session's own plan's stretch goal, contingent on network reachability) was attempted and found genuinely blocked in this environment, not merely inconvenient: `curl` to MBTA's own GTFS static feed CDN and its live API host both returned a `403` from this environment's network egress proxy (`Received HTTP code 403 from proxy after CONNECT`), the same allowlist behavior already documented elsewhere in this checkpoint for the Chromium binary download attempted for accessibility testing (item 18). `registry.npmjs.org` and `github.com` remain reachable -- the allowlist is real and scoped, not a general outage -- but no public transit data host tried was on it. This means even the reduced "static-schedule ingestion only" fallback the stretch goal allowed for isn't reachable here; a real GTFS pilot needs either a broader network allowlist for this environment or a different execution environment entirely, on top of the hosting/ownership decisions already flagged as the user's to make (see the "What's blocked" triage this session's plan opened with).

22. The conversation executor uses the configured local Ollama model to select bounded actions, with application code validating references, amounts, dates and constraints. Ollama 0.34.0 receives the actual JSON schema, temperature zero and an 8K context. The tested 8B model is configured locally after the installed 3B model failed acceptance. Fallback is visibly identified and never counts as a passing model evaluation. Sensitive traveler and card inputs use protected forms; factual prices, conditions, statuses and citations come from structured provider evidence.

    Run `node scripts/evaluate-local-llama.mjs` for the two-pass intent/argument corpus and `node scripts/evaluate-local-journeys.mjs` for complete fixture journeys through the real local model. Results, model digests, latency, memory and current limitations are documented in [workflow coverage](docs/TRAVELER_WORKFLOW_COVERAGE.md). Supplier fixtures do not establish sandbox or live certification. Historical experiments with earlier Ollama versions are superseded by these reports.

23. The app's visual design was rebuilt end to end: a single theme-aware token system (`src/styles.css`'s `:root`/`[data-theme]` custom properties -- surface, border, text, accent, shadow, radius and motion tokens, no more one-off hex colors scattered through component rules) drives a real light/dark theme pair with a working toggle (`src/theme.ts`, a `ThemeToggle` control in `src/components/ui.tsx`, wired into the topbar in `App.tsx`), applied consistently across the shared primitives and every page rather than page-by-page. The toggle persists to `localStorage` and falls back to the OS/browser preference when no explicit choice has been made; the theme is applied before first paint by a same-origin `public/theme-init.js` (added to the service worker's precached shell list) rather than an inline `<script>`, because the app's own CSP (`script-src 'self'`, no `unsafe-inline`) silently refused an inline version outright during verification -- a real bug this redesign both introduced and caught before it shipped. All pre-existing layout structure (grid templates, breakpoints, the mobile off-canvas sidebar, the native-`<dialog>` modal pattern) was deliberately preserved; only color, shadow, radius and motion changed. Verified with a real browser, not just the jsdom-based test in item 18 below: this environment ships a pre-installed Chromium for Playwright at a fixed path (separate from `playwright install`'s CDN download, which remains blocked here), which was used to screenshot the light and dark themes at desktop and mobile widths across the Planner, Wallet, Profile, Inbox and Commute pages, and to run a real-browser `axe-core` scan (not jsdom's, which cannot check color contrast) against `wcag2a`/`wcag2aa` rules on those same pages in both themes. That scan initially found real `color-contrast` violations -- three token values (`--faint` in both themes, and light theme's `--mint`/`--amber`, the latter two doing double duty as both text-on-tint and solid-button-fill colors) fell short of the required 4.5:1 against the surfaces they actually render on -- which were fixed by darkening/lightening those specific tokens (verified by recomputing the ratios and re-running the same scan clean) rather than left as a caveat. What this verification pass does not cover: other browsers/engines (only Chromium was exercised), real screen-reader/keyboard walkthroughs, and every page in the app (the Journey detail, Guardian, Lab and Agent-chat surfaces were not individually screenshotted or axe-scanned, though they share the same primitives and tokens already checked elsewhere). No user research or design-preference testing was performed; "premium" here means a deliberate style direction (dense information, restrained color, real shadows/motion, a Linear/Stripe/Arc-influenced aesthetic) chosen from an explicit user request, not a measured outcome.

See [FEATURE_STATUS.md](docs/FEATURE_STATUS.md) for all 105 items. No organization-specific engineering or release standards were attached; these must be supplied before production approval.

## Checks and packaging

```sh
npm run lint
npm run check
npm run build
npm run package
```

`lint` runs ESLint (0 errors as of this checkpoint; see [docs/adr/0006-eslint-scope-and-ts7-compat.md](docs/adr/0006-eslint-scope-and-ts7-compat.md) for what its scope deliberately does and doesn't cover). `check` runs TypeScript and focused regression tests. `build` compiles the frontend. `package` creates `artifacts/wayline-ai-complete.zip`. [CHECKPOINT.md](docs/CHECKPOINT.md) records the actual results. `.github/workflows/ci.yml` runs lint, check, and build on every push/PR to `main`.

The Node test suite (`npm test`; 699 tests on 13 September 2026) covers, among other things, stale signal labeling, integer-cent pricing, guarded state changes, record ownership, optimistic concurrency, share revocation, history deletion, CSRF, session rotation, traveler-only registration, local-timezone night-walking scoring, tracking-agency/provider matching, freshness recomputation, account-switch/navigation state, the offline service worker's caching logic (including that its push/notificationclick handlers are registered at the top level, not nested inside another listener), bundled OCR assets, the durable job queue's claim/lease/reclaim/backoff/dead-letter semantics, Guardian's paginated account scan running through that queue, real web push delivery with a mocked push service (subscription upsert, generic-vs-detailed notification text, 404/410 subscription cleanup), recovery-alternative reachability, recovery incremental cost, honest integration-capability statuses, mocked MBTA feed pagination, TOTP against the RFC 6238 Appendix B test vectors, the sessions-table migration against a simulated pre-existing 4-column database, the full MFA login-challenge flow over real HTTP (including that a wrong code never burns the single-use pending-login token), session listing/revocation, password-recovery request/reset with an enumeration-resistance assertion, the jobs-table user_id migration/backfill against a simulated pre-existing database, account deletion cascading to the job queue/sessions/MFA/pending-logins/shares, history deletion retracting an orphaned pending push job while leaving another user's job and any already-delivered job untouched, data export including sessions/MFA status/shares without leaking a raw credential, the sandbox commerce state machine end to end over real HTTP (quote validation, idempotent order creation and its replay/conflict cases, confirm/cancel/exchange transitions and their guards, cross-account isolation, and the signed-webhook reconciliation path including a rejected bad signature and a rejected malformed event), and ticket-photo barcode import (validation of the attached-document field directly, a real ~2 MB document round-tripped over HTTP, a document over the endpoint's own raised 8 MB body cap correctly rejected with the connection closed cleanly rather than left lingering, an unrelated endpoint's shared 1 MB cap left untouched, history deletion removing a ticket that carries both a document and a decoded barcode, and the i18n engine's key lookup/fallback-to-English/fallback-to-key-itself behavior, placeholder substitution, locale-aware date/number/currency formatting via real `Intl` output for en/es/hi, the operator dashboard's per-type cohort threshold, its moderation worklist/status transitions, reporter-visible resolution, and confidence weighting from distinct recent corroborating reports, automated axe-core accessibility checks (structural/ARIA rules only, not color-contrast or full-page layout) against the real, compiled source of the shared UI components, and the catalog knowledge graph's real corridor-to-agency/station-to-agency relationships, its fallback behavior for corridors and states the graph doesn't cover, and the sample journey search now naming a real corridor-appropriate operator), and the LangGraph agent orchestration (intent classification and reply-tone rephrasing through an injected mock model, the regex-classifier fallback when no model is configured or the model errors or returns an intent outside the fixed list, and -- the key safety property -- that a model rewrite dropping a number from the original grounded reply is always rejected in favor of the original text, that structured-output calls send the actual JSON schema on the current Ollama runtime, and that `OLLAMA_NUM_CTX`/`OLLAMA_TIMEOUT_MS` are correctly threaded from the environment into the provider, and that the classify step's tuned system prompt includes every fixed intent's natural-language hint plus its few-shot examples and correctly extracts a valid intent from a model answer wrapped in markdown fences or extra prose), and the dev-mode Origin allowance (`tests/origin-check.test.mjs`: the documented two-terminal Vite workflow's default origin is accepted, `DEV_CLIENT_ORIGIN` overrides it, an arbitrary third-party origin is still rejected, and production mode accepts only `PUBLIC_ORIGIN`, never the dev origin). They do not verify every feature or live integration -- see "Known gaps and remaining work" above.

The ZIP includes all source, lockfile, compiled frontend, public assets, tests, scripts, infrastructure examples, configuration template and current/original documentation. Dependencies, databases, secrets, Git metadata and caches are excluded. Restore dependencies with `npm ci`.

## Original materials and ownership

Original documents are unchanged under `docs/original/`. Their historical claims may not describe this checkpoint; this README and current status documents describe the new work. No application open-source license has been selected. Dependencies retain their own licenses; select a project license before public redistribution.
