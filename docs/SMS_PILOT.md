# Wayline SMS pilot and texting roadmap

The pilot extends the existing agent, not the personal SMS inbox. Twilio SMS is disabled by default. `tests/messaging.test.mjs` uses an explicit fixture adapter; it does not prove carrier delivery, approved nationwide inventory or live booking. App and SMS share draft and journey state; sensitive actions require authenticated web review.

The follow-up six-function journey assistance release and 14-function coverage mapping are documented in [Text Wayline](TEXT_WAYLINE.md). It adds named conversations, stable labels/pagination, connection guidance, reported-position recovery and per-trip alert controls.

## Pilot operation

Use Profile notification settings to link/reverify a phone and opt into actionable alerts. Select Continue by text in the chosen app conversation. NEW creates a new conversation; expired conversations require an explicit choice. Phone proof lasts 30 days, LINK challenges ten minutes, tracking links fifteen minutes and messaging payloads at most seven days. Proactive details default off. Account binding/consent settings remain visible after phone proof expires; expired proof grants no SMS authority. STOP remains in force until START; message contents use the seven-day retention cap. Replies have a fifteen-minute send deadline, while delivery records survive for seven days so later signed callbacks can resolve uncertain sends.

The webhook validates every form field with the Twilio SDK, persists the receipt/job together, then responds without model inference. Separate processing/delivery lanes handle SMS. Message SID deduplication, draft versions and delivered option references prevent replayed choices from selecting changed results. An uncertain outbound submission is not blindly retried; signed callbacks can resolve it. STOP fences ongoing execution, cancels pending delivery and revokes tracking. Neither the model nor a public request can grant transaction authority.

## Coverage of all 43 proposal items

Implemented here means local fixture evidence unless expressly stated otherwise. Partial and provider-blocked rows must never be shown as supported live facts.

| # | Proposal capability | Pilot / future behavior | Roadmap |
| --- | --- | --- | --- |
| 1 | Natural-language trip search | Implemented for supported Boston routing; nationwide inventory blocked on providers | G13.1 |
| 2 | Conversational route refinement | Implemented with shared draft/version checks | G13.1 |
| 3 | Arrival deadlines | Implemented through shared extraction and OTP arriveBy; DST tested | G13.1 |
| 4 | Total real cost | Uses known structured totals; missing fares/fees stay unknown | G13.1 |
| 5 | Transportation questions | Partial: existing grounded status and station tools; unsupported agency facts disclosed | G13.1 |
| 6 | Active-trip context | Implemented via explicitly linked shared conversation/journey | G13.1 |
| 7 | Where is my bus/train | Implemented for available observations; freshness/provenance retained | G13.1 |
| 8 | Live tracking link | Implemented: limited revocable 15-minute capability | G13.1 |
| 9 | When should I leave | Implemented: recorded walking/boarding guidance and opted-in Guardian reminders | G13.1 |
| 10 | Exact boarding instructions | Partial: source-dependent station guidance; exact bay/vehicle evidence provider-blocked | G13.3 |
| 11 | Is this my bus / vision | Deferred exact vehicle identification and photo interpretation | G13.3 |
| 12 | Connection monitoring | Implemented: actionable Guardian risk alerts with separate SMS consent | G13.1 |
| 13 | Recovery by SMS | Implemented preparation using existing tools; applying a change requires authenticated web review | G13.1 |
| 14 | Protected-trip mode | Partial: existing Guardian and opted-in alerts; configurable automation deferred | G13.5 |
| 15 | One-word controls | Implemented listed pilot shortcuts; sensitive shortcuts open authenticated tools | G13.1 |
| 16 | Ticket retrieval | Implemented authenticated wallet handoff; MMS/QR deferred | G13.4 |
| 17 | RCS | Deferred cards, replies and capability-based fallback | G13.4 |
| 18 | Location sharing | Deferred browser permission and RCS location actions | G13.3 |
| 19 | Get me home | Deferred named saved-place resolution | G13.3 |
| 20 | Saved places | Deferred named Home/Work/etc shortcuts; existing favorites retained | G13.3 |
| 21 | Commute assistant | Deferred continuous commute optimization; existing commute planning retained | G13.3 |
| 22 | Actionable delay alerts | Implemented allowlisted alert delivery; minor tracking updates suppressed | G13.1 |
| 23 | Platform/gate changes | Provider-blocked exact current boarding evidence; delivery permits verified boarding-change events | G13.3 |
| 24 | Cancellation handling | Partial: actionable existing cancellation events; prepare backups on request | G13.1 |
| 25 | Refund assistant | Implemented secure protected-form handoff; automatic submission provider-blocked | G13.5 |
| 26 | Journey receipt | Implemented authenticated receipt handoff; estimate is not proof of payment | G13.1 |
| 27 | Trip-sharing by SMS | Implemented protected sharing handoff; confirmed recipient messaging deferred | G13.3 |
| 28 | Family pickup coordination | Deferred trusted-recipient consent and ETA updates | G13.3 |
| 29 | Accessibility | Implemented draft preferences and existing evidence-dependent alerts; persistent preferences use protected web forms | G13.1 |
| 30 | Crowding | Provider-blocked verified occupancy; no invented percentages | G13.3 |
| 31 | Carrier policy answers | Partial existing sourced knowledge; exact carrier-specific rules provider-blocked | G13.3 |
| 32 | Conversational booking | Implemented authenticated handoff; live purchase provider-blocked | G13.5 |
| 33 | Saved payment confirmation | Deferred; SMS cannot authorize payments in the selected authority mode | G13.5 |
| 34 | Permission levels | Implemented inform/prepare enforcement; bounded authority requires an explicit future owner decision | G13.5 |
| 35 | Authentication | Implemented registered-account and phone-possession binding; sensitive operations require web auth | G13.1 |
| 36 | Conversation memory | Implemented shared persisted conversation and explicit thread selection | G13.1 |
| 37 | Grounding / no LLM facts | Implemented shared tools plus deterministic SMS composer and provenance labels | G13.1 |
| 38 | Message action protocol | Implemented existing registry plus trusted per-step channel checks | G13.1 |
| 39 | One agent across channels | Implemented web/SMS shared engine; rich-channel adapters deferred | G13.4 |
| 40 | Failure fallback | Implemented durable outbox, callbacks, expiry, inbox/push alongside SMS; email fallback deferred | G13.4 |
| 41 | STOP START HELP | Implemented before model; provider OptOutType acknowledged without duplicate reply | G13.1 |
| 42 | MMS | Deferred; incoming media metadata discarded and app handoff supplied | G13.4 |
| 43 | Entire journey operating interface | Pilot implemented with selected authority boundary; complete future vision spans stages 2-4 | G13.2 |

## Activation and verification

Before carrier activation, configure an approved sender, Messaging Service with Advanced Opt-Out, HTTPS origin and signed inbound/status callback URLs. Run signed fixtures, then explicitly test real phone linking, delivery callbacks and STOP/START on the approved number. Fixture success does not authorize carrier traffic or transactions. No live sender was configured by this session.

The previous source-bound Llama acceptance, journey and browser reports cover the code before this messaging change. They remain historical measurements and are stale for the current runtime until repeated. See HANDOFF for the latest deterministic/build/browser checks and remaining verification.

## Local verification — 29 September 2026

`npm run check` passed 777 tests with zero failures and one optional Redis skip (778 total). The 25 SMS fixtures cover signatures/future parameters, replay and ownership, encrypted payloads, protected input erasure, mixed-plan authority, STOP during inference/delivery, restart/order recovery, draft conflicts, delivered/expired numbered references, uncertainty/callbacks, tracking revocation, account deletion, thirty-day reverification, fresh boarding evidence and Boston deadline/DST extraction. Existing routing/fare/outage regression tests ran in the full suite. Focused SMS/monitor/queue/OpenAPI checks passed 53/53; typecheck, lint (zero errors/15 existing warnings), build and generated OpenAPI passed.

An isolated fixture server and Chrome were checked at desktop and 390x844: phone linking, re-verification after polling, explicit shared-thread selection, SMS refinement visible in the app, authenticated wallet links restored after login, separate alert opt-in, details off, unlinking, no-login limited tracking, STOP revocation and forced capability expiry. Inspected flows had no browser runtime errors. These checks used labeled sample data and the rules fallback; no real Twilio carrier delivery or current Llama evaluation is claimed. Prior Llama reports are stale for this runtime. The full 43-item table is the scope boundary for later stages.
