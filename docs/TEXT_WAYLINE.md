# Text Wayline: journey assistance release

This implements the six-function SMS release in the 29 September follow-up proposal, within the Boston/provider and inform/prepare boundaries agreed for the original pilot. Ordinary SMS uses Wayline's dedicated Twilio number, not access to a traveler's personal message inbox. Live carrier delivery remains unverified and SMS defaults off. The original [43-capability coverage mapping](SMS_PILOT.md) remains intact.

## Use it

Register, link your phone in Profile notifications, and choose **Continue by text** on the exact app conversation. SMS and the app use the same versioned draft, requirements and selected itinerary. SMS can search or edit a draft; saving/changing a journey and supplier transactions require authenticated web confirmation.

- `NAME Work trip` or `Save this as my San Jose trip` names the shared conversation. `RESUME Work trip` or `Show my San Jose trip` reopens that exact owned thread. `TRIPS` lists available names; `NEW` explicitly starts another trip. Naming does not extend account history retention or purchase/save a journey. Duplicate names and expired threads require clarification.
- Options use stable labels such as `A1`, `A2`, `A3`. `choose A2`, `details A2`, `compare A1 and A3` and `MORE` refer to cards actually sent to that phone. `compare A and C` and `details B` use positions in the most recently sent page. Replies include source, checked time, expiry, total or unknown-price notice, arrival and transfers. Old or changed sets clarify rather than selecting a newer offer. A bare `yes` grants no selection or transaction authority.
- `NEXT` or “What do I do next?” gives the next recorded boarding and evidence freshness. `STATUS` refreshes provider observations. “Will I make it? I am 40 minutes late” shows the connection's available time, walking/boarding buffers and margin, explicitly treating the reported delay as an unverified input. No probability, boarding completion, platform or GPS is inferred.
- `MISSED` or “I missed it, no more than $30 extra” asks where you have reached. Reply `AT South Station max $30 extra` with your actual station/address and budget, or open the one-time location link in that reply: the page asks your browser's own location permission, sends the point once (accuracy 1000 m or better, Boston/MBTA only), and waits. Nothing is searched until you text `HERE`; the link is single-use, expires with the ten-minute intake and is revoked by STOP, unlink or a changed conversation. Intake expires after ten minutes and invalidates if the draft changes. The shared recovery tool resolves the place, searches from there and filters on known extra cash. Unknown costs cannot satisfy a cash cap. Results remain suggestions without held seats; existing tickets and the saved journey remain unchanged. A matching authenticated transit recovery form opens from the SMS handoff. Flight recovery continues through the licensed supplier review form.
- “Replace the bus with a train” keeps every other service and requirement, and the reply opens with what changed (for example `Bus replaced with train; other services kept. Not selected yet.`) and each option's arrival against the selected trip (`12 min later`, `same arrival`). The earlier selection stays until you choose a replacement.
- `USUAL Work tomorrow by 9am` or “Usual trip to work tomorrow, arriving by nine” reuses a commute or route shortcut you saved in Wayline (a commute is preferred; several matches ask which). It runs in its own dated conversation such as `Work 10-01`, so the trip you were planning is untouched. With no time it uses the commute's next scheduled departure; an arrival deadline alone searches from two hours before it. Spoken hours (`nine`) are read; a missing am/pm is taken from the commute's saved clock time and stated in the reply, and a shortcut without a saved time asks for am/pm. Current conditions come from the same live search as any trip.
- `UNDO` restores an earlier draft edit and summarizes changes. It never cancels a ticket or reverses a supplier transaction. “Change it” with multiple conversations asks which trip is intended.
- In Profile notifications, separately opt into texts and choose individual saved journeys (or explicitly all journeys), optional major-disruptions-only mode, and detailed content. New phone proofs start with no monitored journeys and alerts off. SMS respects account quiet hours even for critical travel alerts; inbox and push retain their existing policies. Delivery rechecks scope, consent, evidence, preferences and expiry. Generic texts disclose no trip name; detailed opt-in includes the affected trip name and an owner-checked thread link.

Plain SMS supplies no traveler GPS. A station, address or landmark is a reported location, not a sensor observation. Maps, documents, protected forms and purchases need web data connectivity. SMS itself is not end-to-end encrypted; do not text payment, identity or account secrets. Incoming media is discarded and handed off to authenticated ticket tools.

## Follow-up proposal coverage

| # | Proposed function | Release coverage / remaining work |
| --- | --- | --- |
| 1 | Entire journey search | Shared Boston transit planner, deadlines/budgets/transfers/accessibility; flight shopping remains gated. Nationwide multimodal inventory requires verified suppliers. |
| 2 | Cheapest, fastest, recommendation | Structured options and existing label policy; unknown totals cannot establish cheapest. No measured reliability claim. |
| 3 | Follow-up customization | Shared constraints, segment locks/replacement and full-chain validation; completed/booked flight changes need supplier review. |
| 4 | Cost breakdown | DETAILS itemizes available integer-cent costs, unknown charges and secure full details. Supplier baggage/fare conditions require actual offers. |
| 5 | Scenario comparison | Existing branch/restore tools preserve current selection; SMS shows concise results with a full web view. |
| 6 | Save/name/resume | Named shared conversations and exact owner-scoped resume; actual journey save/update remains authenticated. Retention policy applies. |
| 7 | Next instruction | Recorded boarding/time, operator confirmation and fresh/stale/schedule distinctions; exact gates/platforms require provider evidence. |
| 8 | Live status | Existing provider refresh and observation age; shopping offers are not operational status. |
| 9 | Will I make it? | Structured connection margins, walking/cutoff assumptions, explicit reported delay; terminal/security/bag uncertainty remains operator-dependent. |
| 10 | I missed it | Reported-position intake, cash-capped recovery preparation, unchanged tickets; exact availability and ticket reuse remain evidence-dependent. |
| 11 | Meaningful proactive alerts | Separate consent, per-trip scope, major-only filter, quiet hours, generic default, and delivery-time rechecks. Carrier delivery unverified. |
| 12 | Import booking/document | Existing authenticated wallet import handoff; direct MMS/image interpretation remains G13.4. |
| 13 | Prepare purchase/change | Existing refreshed supplier reviews and secure handoffs; approvals and actual servicing remain gated. |
| 14 | Usual commute/preferences | `USUAL` reuses saved commutes and route shortcuts by name with the day's live search (G13.3.4). Commute optimization and enhanced monitoring remain G13.3.1. |

The permission-based location page for missed connections is built (G13.3.5). RCS recipient detection, cards, actions and SMS fallback and direct MMS processing remain the staged G13.4 work. Automatic purchases or trip changes remain G13.5 and require the owner's future authority decision. These are not activated by this release.

## Approved sender setup

For a US local 10-digit sender, complete Twilio's brand and campaign registration, describing Wayline's journey assistance, actual opt-in flow, opt-out/help behavior and message samples. Supply the owner's correct business details and hosted privacy/terms/support information; registration cannot be fabricated or completed with fixture identities. See [Twilio A2P 10DLC registration](https://www.twilio.com/docs/messaging/compliance/a2p-10dlc). Other sender types require their applicable verification.

Then attach the approved number to the configured Messaging Service, enable Advanced Opt-Out, configure the two HTTPS signed callbacks, and set the documented SMS configuration on an approved host. Record actual phone linking, STOP/START, segmented replies, status callbacks and delayed-choice behavior before claiming carrier acceptance. No credentials, registration, live sender or provider gates were changed here.

## Validation

`tests/messaging.test.mjs` exercises the gateway and these extensions with signed fixture messages. `npm run check`, lint/build, OpenAPI generation and both memory validators are required. Measured checks: full `npm run check` 786 passed/one optional Redis skipped, focused messaging 34/34 passed after callback ordering, lint/build/OpenAPI passed, and desktop/mobile fixture flows passed. Both memory validators and generated pages passed; HANDOFF records the exact scope. Historical Llama reports remain stale until a current-source model evaluation is run. On 2026-09-30 the acceptance test, `USUAL` and the location link were added: full `npm test` 792 (791 passed, one optional Redis skipped), messaging 39/39 plus an HTTP route test. A fixture server run through signed webhooks and a browser location share (geolocation stubbed, desktop width) exercised LINK, USUAL, RESUME, MISSED, the share and HERE.
