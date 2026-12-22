# Project handoff

> Shared working memory for everyone (human or AI) who works on this repository.
> The protocol for using this file is in [AGENTS.md](AGENTS.md).
> Validate your edits with `python scripts/check_handoff.py --strict`.
>
> Sections 1 to 7 describe the **current** truth and are rewritten in place.
> Section 8 is an **append-only** log, newest entry first.

## 1. Last step (read this first)

- **When:** 2026-12-22
- **Who:** Codex
- **What happened:** Pushed all pending work (`c0d9615`) and the two test fixture fixes (`90c99e9`) to `main`. GitHub Actions run 51140356585 failed during `npm ci` because the new Swagger parser's peer `openapi-types@13.1.1` was missing from the lockfile. Added that one development peer in a follow-up (G7.1.5).
- **State left behind:** The first push was verified with `git ls-remote`. The lockfile follow-up changes no existing dependency versions or application code. Its local install dry run and OpenAPI tests passed. SMS and provider gates remain off.
- **Resume by:**
  1. Run `git status --short --branch` and `git log -3 --oneline`. Compare `git rev-parse HEAD` with `git ls-remote origin refs/heads/main` and check GitHub Actions on the lockfile commit.
  2. Read sections 4 and 6 and run `python scripts/roadmap.py next`. G3.5 is the highest-priority unblocked task.
  3. For G13.2, read `docs/TEXT_WAYLINE.md` and `docs/SMS_PILOT.md`. Live tests require an approved Twilio sender and hosted HTTPS callbacks.

## 2. Repository state

| Item | Current value |
| --- | --- |
| Branch | `main` tracking `origin/main`, starting from `76ba448` for this session. |
| Last commit | Lockfile correction (G7.1.5), following `90c99e9` (two test fixtures) and `c0d9615` (all previously pending work). Use `git log -3 --oneline` for the IDs. |
| Uncommitted | No outstanding source or generated files intentionally excluded. Four generated assets matched the base after line-ending normalization. |
| Toolchain verified here | Windows PowerShell, Node v24.19.0, npm 11.17.0, Python 3.12.10 (`python`), Git 2.55.0.windows.3 |
| Last full test run | 2026-12-22 `npm run check` passed TypeScript. Of 792 tests, 791 passed, 0 failed and 1 skipped (`TEST_REDIS_URL` unset). `npm run lint` had 0 errors and 15 warnings. `npm run build` passed with a chunk size warning. |
| CI | Run 51140356585 on `90c99e9` stopped at `npm ci` with a missing peer dependency. The corrected lockfile passed an isolated local dry run. Check the follow-up push workflow for the Linux result. |

## 3. Done (capability ledger)

Working and covered by tests unless noted. Git history and `docs/FEATURE_STATUS.md` hold the details.

- **Boston transit planning:** OTP 2.10 graph from MBTA GTFS and Massachusetts OSM, live MBTA predictions, vehicles and alerts, NWS weather, and MapLibre maps with route geometry. Live checks are recorded in `docs/CORE_LAUNCH.md` and `docs/FEATURE_STATUS.md`.
- **SMS pilot (G13.1):** fixture-tested Twilio gateway, phone proof and consent, shared conversations, protected web handoffs, limited tracking and actionable alerts. Sending expires after fifteen minutes; delivery records remain for seven days for late callbacks. All 43 original capabilities are mapped in `docs/SMS_PILOT.md`; G13.6 adds named/stable-choice/travel/recovery/per-trip features and the 14-function follow-up mapping in `docs/TEXT_WAYLINE.md`; G13.3.4/G13.3.5 add `USUAL` saved-route search and a one-time location page for missed connections. Live carrier activation remains G13.2.
- **AI trip assistant (G8.1, G8.3, G8.4):** 39-action registry planned by local llama3.1:8b with validated actions, protected forms, clarification and cancellation. Historical `docs/LOCAL_LLAMA_REPORT.md`: 518/518 real-Llama corpus attempts and 12/12 critical journeys on the earlier runtime. These model results are stale after the SMS/shared-parser changes; this session ran rules/fixture checks, not a new model evaluation.
- **Trip safety and recovery:** versioned owner-scoped trips, durable 60-second recovery scheduling with revalidation, deduplicated inbox, Web Push outbox (push not verified on a real browser, G7.3) and opted-in SMS outbox. SMS carrier delivery remains unverified.
- **Exports and offline:** branded itinerary PDF, calendar export, and encrypted offline packs verified in a cold-started Chrome.
- **Encrypted local backups:** hourly and daily retention, separate recovery key, tamper checks and restore tests (off-site copy missing, G2.7).
- **Account security (G3.1):** scrypt passwords, hashed sessions, CSRF, AES-256-GCM records, TOTP MFA, device revocation, enumeration-resistant recovery, and export and deletion that propagate to jobs.
- **Booking foundations (G5.7):** Duffel adapter with review binding, signed webhooks and reconciliation, fixture-tested only; every provider gate is off.
- **CI (G7.1):** typecheck, lint, tests, build, both memory validators and a branch handoff check on pushes and pull requests to main; first full pass with the branch check in run 34909759816.
- **Schema migrations, cache, contract and app state (G12.1, parts of G12.2 to G12.4):**
  - **Migrations:** `server/migrations.mjs` applies numbered migrations at startup and refuses unknown or edited ones; `npm run db:status` and `npm run db:migrate` show and apply them.
  - **Cache:** `server/cache.mjs` keeps rate limits and provider responses in memory, or shares them through Redis with `REDIS_URL`.
  - **Contract:** `/api/openapi.json` and `docs/reference/openapi.json` describe all 136 operations; 21 request body schemas are enforced, with response schemas for health and messaging.
  - **Web app state:** `src/state/` holds it in Zustand, with the page and search form persisted per account in IndexedDB.
- **Health probes (G2.4):** `/api/health/live` answers while the process runs; `/api/health/ready` returns 503 with per-check details when SQLite, the schema migrations or a background job lane is unhealthy. The container health check uses readiness.
- **Containers (G2.2):** `Dockerfile` and `docker-compose.yml` build a 191 MB non-root app image and run it with OpenTripPlanner 2.10 and a saved Boston graph. Verified end to end on 2026-09-14 on Docker Desktop: health checks, a South Station to Harvard search, session persistence across `docker compose restart app`, and restart after SIGKILL. See README "Run with containers".
- **Transit data, routing and maps (G11.1 to G11.4, G11.6):** GTFS-Realtime VehiclePositions, TripUpdates and ServiceAlerts decode into the app's vehicle, prediction and alert shapes (`server/adapters/gtfsRealtime.mjs`, opt-in with `MBTA_REALTIME_SOURCE=gtfs-rt`, verified in the container stack). OpenTripPlanner runs trip update, vehicle position and alert updaters. The connection panel reports the routing graph's schedule end date. The map clusters vehicles, and OpenTripPlanner routes walking plus transit.
- **Technical references (G10.3, G10.4, G10.11):** `docs/README.md` indexes every document; `docs/reference/API.md` and `docs/reference/CONFIGURATION.md` cover every API path and environment variable, enforced by `tests/docs-reference.test.mjs`. Request and response bodies are not yet specified (G10.3.3).
- **Shared agent memory (G1.1):** this file, `ROADMAP.md`, `AGENTS.md`, both validators inside `npm test` and CI, the stored kit in `docs/agent-memory-kit/`, and browsable pages regenerated by `npm run docs:memory`.

## 4. Next (current focus)

The complete goal tree lives in [ROADMAP.md](ROADMAP.md): goals, sub-goals and tasks with horizon, priority, status and dependencies. Run `python scripts/roadmap.py next` for actionable work and pending decisions. Every roadmap ID below must exist and still be open; `scripts/check_handoff.py` enforces this.

Current focus, with live SMS work blocked on sender approval:

1. `G13.2` Configure an approved Twilio sender and measure live delivery.
2. `G3.5` Fix proxy-aware IP rate limiting before a hosted pilot.
3. `G12.3` Verify account-switch and logout persistence behavior in a real browser.
4. `G12.4` Complete request and response schema coverage.
5. `G12.2` Share the travel-service cache and run Redis integration in CI.
6. `G2.7` Set up off-site encrypted backups after hosting is chosen.

## 5. Improvement areas (ideas, not commitments)

Record new ideas in the "Ideas not yet goals" section of `ROADMAP.md`.

## 6. Known limits and risks (do not re-discover)

- Current messaging changes invalidate the earlier source-bound 518/518 Llama, 12/12 critical-journey and browser reports as acceptance of this runtime. They remain historical measurements; no new Llama run or live SMS delivery has been claimed.
- The SMS location page was verified with stubbed browser geolocation at desktop width only; a real device permission prompt and phone-width layout are unverified. `USUAL` am/pm inference uses the saved commute's clock time and cannot tell an early-morning shift from a late one.
- SMS is disabled by default. Sender approval, Twilio credentials and an HTTPS hosted callback origin are required for G13.2; rich channels, recipient sharing and transaction automation remain future G13 work.

- The 2026-09-29 acceptance used local Llama with labeled fixture/sample inventory. No supplier sandbox or authorized live-provider validation occurred; provider gates remain off. The isolated app on port 4185 was inspected in the browser and may still be running; verify its process before relying on it.
- On 2026-09-29, `npm run check` passed 786 of 787 tests with zero failures; the one skipped case needs `TEST_REDIS_URL`. Integration tests needed filesystem access outside the restrictive command sandbox. SMS browser coverage used disposable fixtures on port 4196 at desktop and 390x844; it is not carrier delivery or assistive-technology certification.
- Not approved for production passenger data, according to README; no independent security review has been done (G3.7).
- Every supplier integration is fixture-tested only: Duffel sandbox, FlightAware licence and Distribusion access have not happened (G5.1, G5.3, G5.4). Keep every provider gate off.
- The selected 8B model runs CPU-only on this laptop. The current corpus p95 was 9215 ms and maximum 92001 ms; warm benchmark median was 3860 ms and p95 17880 ms. Its warm median was 28% slower than the earlier optimized run. `OLLAMA_TIMEOUT_MS` has no enforced default, and the production target awaits G2.10/G8.2.
- Backups are local only and do not survive disk loss (G2.7). The data key has no rotation path (G2.8).
- Password recovery email is log-only and addresses are never verified (G3.2, G3.3).
- IP rate limits use the socket address, so they are wrong behind a proxy. Inferred from `server/server.mjs:191`, not reproduced (G3.5).
- The container stack has only run on this laptop's Docker Desktop, with a locally generated key in the git-ignored `.env.container`. The backup recovery key sits in the same data volume as the database (G2.7, G2.8). After each app start, the service connections panel shows sources as "not checked" until the first periodic or manual connection check runs, even while searches already work. No deployment pipeline, request logging or error tracking exists (G2.3, G2.5, G2.6). Readiness reports a job lane stale after three poll intervals (at least 30s) without a drain, or when one job runs longer than 10 minutes, so a slow backup or model call can briefly mark the container unhealthy.
- The map uses the public OSM tile server, which is not for heavy production traffic (G2.11).
- The database is still SQLite on one disk. Redis shares rate limits and app-process provider lookups, but the job queue, sessions and records still need a single app instance. The MCP travel service keeps its own per-process cache (G12.2.3, G12.5).
- CI has no Redis service, so the Redis case in `tests/cache.test.mjs` is skipped there. It ran only locally against redis:7.4-alpine on 2026-09-15 (G12.2.4).
- The Zustand store and IndexedDB persistence were used in the current browser: the saved conversation and selected option survived reload, and `standalone/` was rebuilt. Account-switch and logout persistence remain unverified in a real browser (G12.3.2).
- Request validation checks 21 bodies. The rest are validated only inside their handlers; health/messaging declare response schemas while broader coverage remains open (G12.4.3). A body that breaks a schema now returns `400 INVALID_INPUT` with `details` instead of the handler's own message.
- The first seed of `server/api/operations.mjs` came from the API.md tables. Its `2XX` responses are generic, and statuses such as `201`, `202` and `303` appear only in API.md.
- Many roadmap features display Sample or heuristic values (G6.2).
- Web Push, cross-browser offline, OCR and barcode import are unverified on real devices (G7.3). There are no browser end-to-end tests in CI (G7.2).
- In Git Bash on Windows, 4 backup tests fail because `whoami.exe` resolves to the GNU binary. Run tests in PowerShell or cmd until G7.7 is fixed.
- The 2026-12-22 checkpoint includes the rebuilt `standalone/` bundle. The build keeps old hashed chunks for open browser tabs. The long-term tracking policy remains undecided (G1.4).
- Since 2026-09-14 this repository authenticates to GitHub with a repository-scoped credential the owner supplied, stored in Windows Credential Manager for `https://github.com/imvenkat178/wayline.git`. `.git/config` resets `credential.helper` to `manager` and sets `credential.useHttpPath=true`; global git settings and other repositories are unchanged. An authenticated `git ls-remote` succeeded with it; pushing workflow changes with it is untested until the next push that touches `.github/workflows/`. Never write the credential into files, logs or chat.
- Docker Desktop 4.88.1 on this machine quits with "Windows Subsystem for Linux (WSL) is not installed" when it starts before WSL is running: its backend runs `c:\windows\system32\wsl.exe --version`, which failed at 2026-09-14T23:39Z. After any `wsl.exe` command had started WSL, a restart brought the engine up in about one minute. The "Windows Subsystem for Linux" optional feature is disabled (WSL 2.7.14 comes from the Store); enabling it, which needs admin rights and a reboot, may remove the race.
- MBTA real-time data still comes from the V3 JSON API by default. The GTFS-Realtime path was verified once in the container stack on 2026-09-14 and has not run for a longer period. A cancelled trip whose TripUpdate lists no stops is not reported as a cancelled prediction (G11.1).
- The local pilot's `.runtime/boston/router-config.json` keeps only the trip update updater until `npm run transit:setup` copies the new `infra/otp` configuration; the container stack already runs all three updaters.
- The clustered vehicle map and the vector style settings have not been checked visually in a browser, and no vector style provider has been chosen (G11.4, G11.5, G2.11).
- On this machine `python3` is the Microsoft Store alias; use `python`. `tests/agent-memory.test.mjs` tries `python3`, then `python`.

## 7. Decisions (do not re-litigate without a reason)

| Date | Decision | Why |
| --- | --- | --- |
| 2026-12-22 | Include all pending work and the generated bundle on `main` (G1.2.2) | The owner requested a direct commit and push. This applies to this checkpoint only. G1.4 remains open. |
| 2026-09-29 | Use Twilio SMS with inform/prepare authority, explicit Continue by text, registered phone proof, no-login temporary tracking and authenticated tickets/account/transaction controls | The owner explicitly approved these choices in the SMS implementation plan. Rich messaging and automation remain staged G13 work; provider approval flags stay closed. |
| 2026-09-29 | Use approved in-app booking where contracted; use an approved provider checkout for other travel | The owner's implementation plan explicitly chose this path. No non-Duffel checkout transport or US rail/bus inventory is approved yet; G5.5 remains blocked on provider access rather than a strategy decision. |
| 2026-09-13 | Session memory lives in `HANDOFF.md` and the goal tree in `ROADMAP.md`, both checked by scripts | One source of truth for every person and agent |
| 2026-09-13 | The kit's pytest files are replaced by `tests/agent-memory.test.mjs`; the Python scripts stay unmodified | This repository tests with `node --test`, so validators must run where agents already run tests |
| 2026-09-13 | Horizons map to releases: short-term is Launch 1 (hosted Boston pilot, no booking), mid-term is Launch 2 (contracted booking and operational maturity), long-term is growth | Matches the two-release plan from the 2026-09-13 gap review; still subject to the owner's G6.1 answer |
| 2026-09-13 | `docs/`, `standalone/` and `output/` do not count as code for `--strict` (`.agent-memory.json`) | They are documentation or generated output, so they should not force a handoff entry on their own |
| 2026-09-13 | The kit's `agent-memory.yml` workflow is stored in `docs/agent-memory-kit/templates/` but not installed; `ci.yml` runs the validators instead | Avoids duplicate CI jobs, and adding a workflow file needs a GitHub token with the `workflow` scope |
| 2026-09-13 | The roadmap and kit pages are generated from `ROADMAP.md` and the kit README, never edited by hand | A hand-edited snapshot would drift from the validated source |
| 2026-09-15 | Adopt Redis as an optional shared cache and Zustand for web-app state, and plan managed PostgreSQL as decision G12.5, reversing the 2026-09-13 "not adopted" entries for PostgreSQL/Redis and Zustand | The owner asked to close these production architecture gaps. Redis stays optional so one instance runs without it; PostgreSQL waits for the hosting choice because it needs an asynchronous rewrite of the store |
| 2026-09-15 | Keep sessions and short-lived login tokens in SQLite, not Redis | Sessions are revocable per device, listed to the traveler and deleted with the account in one transaction; a cached copy could keep a revoked session working |
| 2026-09-15 | When a configured Redis is unreachable, serve rate limits and lookups from memory and fail readiness | Travelers keep working during a cache outage, while a load balancer stops routing to an instance whose limits are no longer shared |
| 2026-09-15 | Persist only the page and trip search form, per account, in IndexedDB | Journeys and results are personal trip data whose designed local copy is the passphrase-encrypted offline pack; another account's state is deleted, not shown |
| 2026-09-15 | Build the OpenAPI contract from `server/api/operations.mjs` with ajv, not from zod | Most route bodies are checked by hand-written code, not zod schemas; one operations list tested against API.md and the handlers keeps all three in step |
| 2026-09-15 | Use an in-repo migration runner instead of Prisma, Drizzle or Alembic | The store uses `node:sqlite` with hand-written SQL and no ORM; the runner records checksums and refuses unknown migrations without adding a toolchain |
| 2026-09-14 | Keep the MBTA V3 JSON API as the default real-time source; GTFS-Realtime is opt-in with `MBTA_REALTIME_SOURCE=gtfs-rt` | The V3 path has been validated over time; the GTFS-Realtime path makes other agencies possible and so far was verified once |
| 2026-09-14 | Keep OpenTripPlanner as the routing engine and Valhalla only for street routes, instead of adding OSRM or GraphHopper | OpenTripPlanner already routes walking plus scheduled GTFS transit with transfers; those engines do not route scheduled transit |
| 2026-09-14 | The container stack reads `.env.container`, not `.env` | Setting `DATA_ENCRYPTION_KEY` in `.env` would also change the key `npm start` uses and make the existing local database unreadable |
| 2026-09-14 | `infra/otp` holds the only copy of the OTP configuration | `scripts/setup-transit.mjs` and `scripts/otp-data.mjs` both copy it, so the local pilot and the containers build the same graph; its values match what the pilot already used |
| 2026-09-14 | Commit the roadmap "Working on now" panel and the artifact republish step directly on `main` | The owner asked to commit and push on `main` instead of using a pull request |
| 2026-09-14 | Merge PR #2 into `main` with a merge commit, delete `chore/agent-memory-kit`, and record the merge through a short pull request | The owner asked to merge after CI passed and approved recording it; a merge commit keeps the five reviewed commits, the branch was fully contained in `main`, and the default branch is not committed to directly |
| 2026-09-14 | Close PR 1 without merging and keep its three planning documents in `docs/history/` (G1.3) | Its plan was largely implemented on `chore/agent-memory-kit`; merging it would conflict in `README.md` and `docs/FEATURE_STATUS.md` and reintroduce out-of-date status statements. Its README restructure feeds G10.2.3; its branch is kept |
| 2026-09-14 | Commit all remaining work (G1.2) as one commit on `chore/agent-memory-kit`, without pushing | The owner asked to commit all the work; the product release and the documentation edits overlap in `README.md`, `.env.example` and `package.json`, so separate commits would not be clean |

## 8. Session log (append newest first)

<!--
Template. Copy it and keep the heading format exactly: date | agent | one-line title.

### YYYY-MM-DD | <agent or person> | <short title>
- **Goal:** what was asked.
- **Changed:** files or areas touched, in one or two lines each.
- **Verified:** commands run and their real results. Say "not run" when not run.
- **Not done / left broken:** anything incomplete, failing, or skipped, and why.
- **Next agent should:** the first concrete thing to do.
-->

### 2026-12-22 | Codex | Restore clean npm installation for the OpenAPI tests
- **Goal:** Correct the installation failure reported by GitHub Actions on the requested push.
- **Changed:** Added the npm-generated `openapi-types@13.1.1` development peer for `@apidevtools/swagger-parser` to `package-lock.json`. Kept all existing dependency entries intact and recorded G7.1.5.
- **Verified:** GitHub `main` matched `90c99e9` after the first push. Run 51140356585 failed at installation. The corrected manifest pair passed `npm ci --dry-run --ignore-scripts --no-fund --no-audit` in an isolated directory. `node --experimental-strip-types --test tests/openapi.test.mjs` passed 7/7 with the existing local installation.
- **Not done / left broken:** The full local test run preceded the lockfile correction. The claude.ai roadmap artifact was not refreshed because no publishing tool was available.
- **Next agent should:** Check the workflow on the lockfile commit, then run `python scripts/roadmap.py next`.

### 2026-12-22 | Codex | Stabilize the two date-sensitive tests for main
- **Goal:** Address the two local test failures found while preparing the requested push.
- **Changed:** In `tests/flight-conversation-scope.test.mjs`, tied Date.now to the existing fixture date for the clarification test. In `tests/shopping.test.mjs`, kept the local bus departure at 04:00 and the flight arrival at 10:00 in Boston. The duration assertion remains 360 minutes. Closed G7.8.
- **Verified:** Both files passed 141/141. Checked the interval on five dates including both 2026 daylight saving transitions. `npm run check` passed TypeScript and 791 of 792 tests with zero failures. Lint had 0 errors and 15 warnings. The production build passed before these test-only edits.
- **Not done / left broken:** The optional Redis integration skipped because `TEST_REDIS_URL` was unset. The claude.ai roadmap artifact was not refreshed because no publishing tool was available.
- **Next agent should:** Compare local and remote `main`, check the push workflow and run `python scripts/roadmap.py next`.

### 2026-12-22 | Codex | Collect the outstanding Wayline changes on main
- **Goal:** Commit and push all pending work to `main` as requested by the owner.
- **Changed:** Collected G12, the evaluation changes, G13, docs, tests, config examples and generated assets. The starting branch and pending work matched section 2. Updated the shared memory and recorded G7.8.
- **Verified:** `git ls-remote` confirmed the starting commit `76ba448`. Reviewed all 176 paths for sensitive files and credential patterns. `git diff --cached --check` passed for 172 content changes. TypeScript, lint (15 warnings) and the production build passed. `npm run check` had 789 passes, 2 failures and 1 Redis skip.
- **Not done / left broken:** The date and daylight saving assumptions in G7.8 failed. No new Llama, browser or carrier evaluation was run. The claude.ai roadmap artifact was not refreshed because no publishing tool was available.
- **Next agent should:** Check G7.8, run the two affected test files and verify the GitHub `main` tip against `git rev-parse HEAD`.

### 2026-09-30 | Claude Code | Add SMS USUAL commutes and a missed-connection location link
- **Goal:** Implement the remaining Text Wayline pieces, test them and run the application.
- **Changed:** `server/messaging/service.mjs` (USUAL parsing/saved-route matching/timing, MISSED location link, HERE, `shareLocation`, capability revocation, HELP text); `server/messaging/composer.mjs` (reply prefix); `server/domain/tripWorkspace.mjs` (coordinate reached places, Boston bounds); `server/domain/conversationExecution.mjs` (model plans cannot supply coordinates; trusted patch commands skip text re-localization); `server/server.mjs` public token route; `src/pages/TextLocation.tsx`, `src/App.tsx`, `src/routes.ts`; contract (`server/api/operations.mjs`, `server/api/schemas.mjs`, `docs/reference/openapi.json`), `docs/reference/API.md`, `docs/TEXT_WAYLINE.md`; five new tests in `tests/messaging.test.mjs`. G13.3.4 and G13.3.5 were added as done tasks; G13.3 is `doing`.
- **Verified:** final `npm test` 792: 791 passed, 0 failed, 1 Redis skipped; `tsc -b`, lint 0 errors, `npm run docs:openapi`, `npm run build`. The regression assertion was confirmed to fail without the execution fix. Fixture server run via signed webhooks: USUAL returned options with the stated assumption, and MISSED → browser share → HERE returned recovery alternatives. `npm start` on 4174 failed because the Docker stack holds the port; this tree was started on 4188 (ready; main page and location page checked in Chrome).
- **Not done / left broken:** commute optimization (G13.3.1), boarding/policy facts, recipient sharing, RCS/MMS (G13.4), carrier delivery (G13.2) and automation (G13.5, owner decision) remain. Real-device geolocation and phone-width layout not checked. No commit or push.
- **Next agent should:** follow G13.2 once an approved sender exists, or G13.3.1.

### 2026-09-30 | Claude Code | Verify Text Wayline and test its acceptance scenario
- **Goal:** Check whether the pasted Text Wayline proposal was implemented; continue and test where it was not.
- **Changed:** Compared the proposal with `docs/TEXT_WAYLINE.md` and G13.6. Everything in the six-function release was present. Added an end-to-end web-to-SMS acceptance test in `tests/messaging.test.mjs`. `server/domain/tripWorkspace.mjs` records `response.replacement`, and `server/messaging/composer.mjs` states what a segment replacement changed. Updated `docs/TEXT_WAYLINE.md` and added G13.6.5.
- **Verified:** `npm run check` 788 tests: 787 passed, 0 failed, 1 Redis skipped. Messaging, trip-workspace and workspace-flights 68/68. Lint 0 errors/15 existing warnings. Build and browser checks not run (server-only change).
- **Not done / left broken:** Proposal items outside the first release are still staged: RCS, MMS import, location-share links (G13.3/G13.4) and automated purchases (G13.5). Carrier delivery (G13.2) is unverified. No commit or push.
- **Next agent should:** Follow G13.2 once an approved sender exists, or take the owner's next request.

### 2026-09-29 | Codex | Extend Text Wayline journey assistance
- **Goal:** Implement the follow-up Text Wayline proposal, within the previously approved SMS authority and provider boundaries.
- **Changed:** Shared server-only deterministic execution; named owned conversations and NEW fix; stable delivered labels/MORE/DETAILS/COMPARE and draft undo/confirmation guidance; recorded next boarding and connection margins; reported-position recovery and transit web controls; per-trip/major-only/quiet-hour preferences with delivery rechecks. Added `docs/TEXT_WAYLINE.md` 14-function mapping and G13.6 without renumbering existing entries. Previous dirty work preserved.
- **Verified:** Final full `npm run check` 786 passed, zero failed, one optional Redis skipped (787 total), and focused SMS 34/34 passed after callback-ordering verification. Shared SMS/workspace/recovery checks passed 51/51 before the added privacy assertion. Lint zero errors/15 existing warnings; final production build and OpenAPI generation passed. Desktop fixture login/scoped monitoring opt-in and major-only persisted; mobile 390x844 named-thread recovery handoff, confirmed position/cash-cap form produced sample alternatives, and SMS choose A2 appeared in the correct app thread with selected itinerary. Rebuilt notification rows are blocks with no horizontal overflow; no runtime errors. Both memory validators and generated memory pages passed. Browser and fixture server stopped.
- **Not done / left broken:** Carrier approval/delivery and current Llama evaluations remain unverified. Supplier gates stay off. The claude.ai roadmap artifact was not refreshed because no publishing tool is available. No commit or push.
- **Next agent should:** Read section 1, then run the messaging fixtures and follow G13.2 approved-sender setup or the owner’s next request.

### 2026-09-29 | Codex | Implement the Twilio SMS journey pilot
- **Goal:** Implement the approved Boston SMS pilot and record all 43 proposal capabilities in a staged roadmap.
- **Changed:** Migration 6 and encrypted messaging storage; Twilio SDK signature/account/number checks; transactional receipts/jobs, stable receipt ordering and independent delivery; hashed LINK proof, versioned/idempotent binding/consent/export/deletion; per-step SMS authority and shared conversation attribution; deadline/terse extraction; shortcuts/options/segment limits; hashed tracking capabilities; Guardian and verified boarding SMS; Profile/mobile controls and login-preserved protected deep links. Added G13 and `docs/SMS_PILOT.md`, API/configuration and capability documentation. Restored the existing barcode reader's explicit peer dependency after the Twilio install exposed it.
- **Verified:** Final `npm run check` 777 passed, zero failed, one optional Redis skipped (778 total), including receipt ordering and late-callback retention. Focused SMS/monitor/queue/OpenAPI checks 53/53, final SMS fixtures 25/25 and documentation/memory/contract checks 12/12. Lint zero errors/15 existing warnings; staged production build and OpenAPI generation passed. Isolated fixture browser: desktop phone linking and explicit thread selection, SMS No buses attribution, protected wallet panel; mobile login returns to the exact thread/panel, re-verification survives polling, proactive opt-in/details-off, unlink, public tracking, STOP revocation and forced fixture expiry; no page runtime errors. The fixture server and isolated browser were stopped after verification. Both memory validators and regenerated pages passed.
- **Not done / left broken:** G13.2 live carrier delivery and approved sender setup remain unverified; SMS and supplier gates stay disabled. Prior source-bound Llama evidence is stale and was not re-measured. Earlier uncommitted changes preserved; no commit/push. The private claude.ai roadmap artifact was not refreshed because no publishing tool is available.
- **Next agent should:** Read section 1, run the messaging fixtures, then use G13.2 for approved sender setup/live delivery. Preserve the inform/prepare authority boundary in later stages.

### 2026-09-29 | Codex | Complete current-source conversational acceptance
- **Goal:** Finish the owner's local-Llama conversational travel plan validation, including end-to-end journeys, browser behavior, and latency/inference-cost measurements.
- **Changed:** Recorded a current browser pass and runner-memory snapshot; made `scripts/report-workflow-coverage.mjs` require the current UI hash and current benchmark, and generated `docs/evaluations/feature-matrix.json`, `docs/TRAVELER_WORKFLOW_COVERAGE.md` and `docs/LOCAL_LLAMA_REPORT.md`. Marked G8.3 and G8.4 done in `ROADMAP.md`; regenerated the roadmap memory page.
- **Verified:** Real local llama3.1:8b corpus 518/518 across two repeats, 100% in all nine families and zero execution failures; six critical journeys twice, 12/12; `npm run check` 752 passed, 0 failed, 1 optional Redis skipped; `npm run lint` zero errors/15 warnings; `npm run build` passed; representative desktop/mobile, keyboard, reload, protected traveler form and browser console checks passed. Warm benchmark 16/16, median 3860 ms and p95 17880 ms on repeat two, 18 model calls and 31,454 prompt tokens; earlier optimized warm median 3007 ms and p95 18549 ms. Memory snapshot: 5.01 GB working set, 6.28 GB process-lifetime peak. `python scripts/roadmap.py write`, `npm run docs:memory` and `python scripts/check_handoff.py --strict` passed; focused documentation, evidence and memory tests passed 8/8. The final full `npm run check` rerun passed on the reporting edits.
- **Not done / left broken:** Redis integration skipped locally. No supplier sandbox or authorized live-provider transaction was tested; all provider gates remain off. The warm median did not beat the earlier optimized run; no production SLA or per-call monetary saving is claimed. Account-switch/logout browser behavior and a default model timeout remain open under G12.3 and G8.2. No commit or push was requested. The private claude.ai roadmap artifact was not refreshed because no publishing tool was available.
- **Next agent should:** Start with section 1, then take G3.5 or the owner's next specific request. Treat any new runtime change as invalidating the source-bound acceptance reports.

### 2026-09-29 | Codex | Current-source Llama routing and evaluation hardening
- **Goal:** Implement the conversational travel plan on the current worktree, test the app end to end with local Llama, and improve response latency and inference cost without weakening transaction review.
- **Changed:**
  - Added conditional Llama verification for booking versus option selection and for combined PDF/calendar requests in `server/domain/conversationPlanner.mjs` and `server/domain/intentVerifier.mjs`; no confirmation or supplier gate changed.
  - Made flight corpus expectations respect Boston daylight saving and added regression tests in `tests/traveler-workflows.test.mjs`; `scripts/evaluationSources.mjs` and `scripts/evaluationResults.mjs` bind reports to all server/registry sources, exact repeated cases, Llama provenance and action coverage.
  - Updated the workflow report to distinguish skipped Redis, current source hashes, build/lint evidence, stale memory metrics and incomplete browser checks. Recorded the owner's provider checkout choice in G5.5 and added G8.4 for this current-worktree acceptance pass.
- **Verified:** Focused real-Llama diagnostic 8/8 across two repeats; traveler workflow tests 65/65; evaluation evidence tests 3/3; an earlier full `npm run check` 745 passed, 0 failed, 1 optional Redis skipped (before the latest test edits); `npm run lint` 0 errors and 15 warnings; staged `npm run build` succeeded. The current desktop browser showed three labeled sample options, real-Llama comparison and exact third-option selection, keyboard send and reload continuity. The new combined 259-case corpus was still running at the last observation (178/518, zero failures so far); no final acceptance result is claimed. No supplier sandbox or authorized live-provider test was run.
- **Not done / left broken:** Complete the corpus and critical journeys; re-run the full suite on final code; run a final warm latency benchmark; verify current mobile layout, protected forms and console after browser control stopped for uncertain URL identity. The isolated app on 4185 has local Llama; the existing app on 4174 reported Rules assistant. Optional Redis integration was skipped. No commit or push was requested. The private claude.ai roadmap artifact was not refreshed because no publishing tool was available.
- **Next agent should:** Verify the recorded model PID and report before restarting anything, then complete the steps in section 1. Preserve partial reports and keep provider gates closed.

### 2026-09-15 | Claude Code (Claude Opus 5) | Schema migrations, shared cache, API contract and app state store
- **Goal:** Close the owner's "core architecture and persistence" gaps: a managed relational database with migrations, a Redis cache, a central persisted state store, and an OpenAPI contract with automated validation.
- **Changed:**
  - **Migrations (G12.1):** added `server/migrations.mjs`; `server/store.mjs` runs it (with `migrate: false` for status) and closes the database if a migration is refused. Added `scripts/db-migrate.mjs` and the `db:status` and `db:migrate` scripts. Readiness now reports `current`, `latest` and `pending` migrations.
  - **Cache (G12.2):** added `server/cache.mjs` (memory and Redis via `redis` 6.2.1). Every `rateLimit` call now awaits a per-application limiter, and `server/adapters/providers.mjs` shares responses except decoded GTFS-Realtime. Readiness gained `checks.cache`, and `docker-compose.yml` gained a `redis` service.
  - **App state (G12.3):** added `src/state/appStore.ts` and `src/state/appState.ts` (Zustand 5, idb-keyval). `src/App.tsx` reads shared state from the store, restores the page and form for the same account, and clears it when the identity switches.
  - **Contract (G12.4):** added `server/api/operations.mjs` (129 operations seeded from API.md), `server/api/schemas.mjs` (18 bodies), `server/openapi.mjs` (document, and ajv validation run in `server/server.mjs` before `handleApi`) and `scripts/write-openapi.mjs`. Generated `docs/reference/openapi.json`; errors may now carry `details`.
  - **PostgreSQL groundwork (G12.5):** `jobLeaseHeld` and `recentReports` replace SQL in `server/server.mjs` and `server/router.mjs`.
  - **Tests:** added `tests/migrations.test.mjs`, `tests/cache.test.mjs`, `tests/openapi.test.mjs` and `tests/app-store.test.mjs`, and updated `tests/health-probes.test.mjs`.
  - **Docs:** updated API.md, CONFIGURATION.md (`REDIS_URL`, `REDIS_KEY_PREFIX`), README, AGENTS.md, `docs/README.md` and both env examples. Added G12 to the roadmap and annotated the two reversed "not adopted" entries.
- **Verified:**
  - **Targeted tests:** migrations 6/6, cache 6/6 (with `TEST_REDIS_URL` against redis:7.4-alpine), OpenAPI 7/7, app store 7/7 and health probes 6/6. The OpenAPI test first failed on a wrong assumption (a handler's login error also uses `INVALID_INPUT`); it now checks for the absence of `details`. The migration tests first failed on Windows because a refused migration left the SQLite file open, which was fixed in the Store constructor.
  - **Full suite:** `npm test` passed 746/746 with Redis.
  - **Static checks:** `npx tsc -b` passed. `npm run lint` reported 0 errors and 15 warnings, the same count as before. A Vite build into `tmp/vite-g12-check` succeeded.
  - **Migration CLI:** on an empty data directory, status reported 0 of 5 (exit 1), migrate applied 1 to 5, and status then reported 5 of 5 (exit 0).
  - **Container stack:** `docker compose up -d --build` started `redis` (healthy) before `app` (healthy). `/api/health/ready` returned 200 with migrations 5 of 5 on the 2026-09-14 database and `cache` ok on redis. `/api/openapi.json` served 3.1.0 with 119 paths. `GET /api/mbta/vehicles` returned 565 vehicles and stored `wayline:provider:MBTA vehicles` (TTL about 15 seconds), and Redis held 3 `wayline:rate:*` keys. A login with a numeric email returned 400 `INVALID_INPUT` with `details`, and the app log showed no errors.
- **Not done / left broken:**
  - **Not committed.**
  - **Browser:** the state store was not checked in a browser, and `standalone/` was not rebuilt (G12.3.2).
  - **PostgreSQL:** not started beyond two Store methods; it waits for decision G12.5.
  - **Travel service cache:** it does not use Redis yet (G12.2.3), and CI does not run Redis (G12.2.4).
  - **Schemas:** response schemas and the remaining request schemas are missing (G12.4.3).
- **Next agent should:** Ask the owner whether to commit, then check the Zustand store in a browser (G12.3.2) and ask the G12.5 database decision.

### 2026-09-14 | Claude Code (Claude Opus 5) | CI passed on the health probe commit
- **Goal:** Record the CI result for the G2.4 commit, and commit and push it as the owner asked.
- **Changed:** Updated sections 1 and 2 of this file and regenerated `docs/roadmap/index.html`. No code changed.
- **Verified:** `gh run view 34917182505` reported status completed, conclusion success, with checkout, `npm ci`, `npx tsc -b`, `npm run lint`, `npm test`, `npm run build`, `roadmap.py check`, `check_handoff.py --strict` and "Commits that change code also update HANDOFF.md" all successful. The run log showed 719 tests, 719 passed, 0 failed.
- **Not done / left broken:** The CI run for the commit carrying this entry is not recorded here.
- **Next agent should:** Take G3.5 (proxy-aware rate limiting), and ask the owner the pending P0 decisions G6.1, G2.1 and G2.10.

### 2026-09-14 | Claude Code (Claude Opus 5) | Separate liveness and readiness probes
- **Goal:** Implement G2.4, as the owner asked: separate liveness and readiness probes, with readiness failing when SQLite or the job workers are unavailable.
- **Changed:**
  - **Workers:** `server/jobWorkers.mjs` records when each lane last drained and whether it is busy, and exposes `status(now)`.
  - **Probes:** `server/server.mjs` adds `/api/health/live` and `/api/health/ready`, which checks `SELECT 1`, `schema_version` and migrated columns, and the job worker heartbeat; `/api/health` is unchanged.
  - **Container and docs:** the `Dockerfile` health check calls readiness; `docs/reference/API.md` and `README.md` describe both probes.
  - **Tests:** added `tests/health-probes.test.mjs` (5 tests).
- **Verified:**
  - **Tests:** `node --test tests/health-probes.test.mjs tests/docs-reference.test.mjs` 7/7 passed. `npm test` under PowerShell ran 719 tests with 717 passing, the 2 failures being the memory validators while the roadmap summary was stale. After `roadmap.py write`, `roadmap.py check` and `check_handoff.py --strict` passed, and a second `npm test` passed 719/719.
  - **Lint:** `npm run lint` 0 errors, 15 warnings (all pre-existing).
  - **Container:** `docker compose up -d --build app` exited 0. The recreated container reported Docker health `healthy` with the health check calling `/api/health/ready`. `/api/health/live` returned 200, and `/api/health/ready` returned 200 with database ok, migrations version 1 with nothing missing, and all four job lanes ok.
- **Not done / left broken:** At the owner's request this work was committed directly on `main` and pushed; the CI run for that push is not recorded here. `npx tsc -b` was not run because no TypeScript changed.
- **Next agent should:** Record the CI result for the G2.4 commit, then take G3.5 (proxy-aware rate limiting) and ask the pending P0 decisions.

### 2026-09-14 | Claude Code (Claude Opus 5) | GTFS-Realtime ingestion, schedule freshness, map clustering and graph refresh
- **Goal:** Implement the transit data, map and routing requirements the owner listed: GTFS and GTFS-Realtime ingestion, real-time updaters, schedule freshness, scheduled refresh, map clustering and vector tiles, and multimodal routing.
- **Changed:**
  - **GTFS-Realtime:** added `server/adapters/gtfsRealtime.mjs`. `server/adapters/providers.mjs` and `server/travel/providers.mjs` switch vehicles, alerts and predictions on `MBTA_REALTIME_SOURCE`, and the existing `/api/gtfs-rt` decoder now uses the shared module.
  - **Schedule freshness:** added a `schedule` travel tool (`otpServiceWindow` in `server/travel/routing.mjs`) and a "Boston schedule data" connection status, included in the connection check.
  - **OpenTripPlanner:** added vehicle-position and alert updaters to `infra/otp/router-config.json`.
  - **Maps:** `src/components/JourneyMap.tsx` now clusters vehicles and accepts `MAP_STYLE_URL`, which `server/securityPolicy.mjs` and bootstrap support along with `MAP_TILE_ORIGINS`.
  - **Refresh:** added `scripts/transit-refresh.mjs`.
  - **Tests:** added `tests/gtfs-realtime.test.mjs`, and updated the probe call count in `tests/travel-connection.test.mjs`.
  - **Docs and roadmap:** updated the configuration and API references, README and both env examples. Added goal G11 and advanced G2.9.
- **Verified:**
  - **Live feeds:** MBTA VehiclePositions.pb, TripUpdates.pb and Alerts.pb decoded with 527, 1169 and 122 entities.
  - **Static checks:** `node --check`, `npx eslint` and `npx tsc -b` passed, and a Vite build into `tmp/` transformed 323 modules.
  - **Tests:** `npm test` under PowerShell ran 714 tests with 712 passing. The 2 failures were the memory validators, failing because the roadmap summary was stale.
  - **Real-time updaters:** after copying the config into the container volume, OTP logged "OTP UPDATERS INITIALIZED (3 updaters)".
  - **GTFS-Realtime in the container:** with `MBTA_REALTIME_SOURCE=gtfs-rt` temporarily in `.env.container`, the rebuilt app served 500 GTFS-realtime vehicles and 121 alerts. After a connection check all 8 sources reported connected, including "Boston schedule data" valid until 2026-11-15T05:00:00Z with 61 days remaining. A search returned 5 walk-metro-walk journeys. The setting was then removed and the app restarted on the default source.
  - **Refresh script:** `node scripts/transit-refresh.mjs` exited 0 in 182s, kept `graph.obj.previous`, and reported schedules to 2026-11-16T05:00Z. OTP then initialized 3 updaters, and a search returned 5 journeys.
- **Not done / left broken:**
  - **Committed after this entry:** at the owner's request the changes were committed directly on `main` and pushed; the CI run for that push is not recorded here.
  - **Unexercised paths:** the refresh script's restore branch and the GTFS-Realtime path over a longer period.
  - **Browser checks:** the clustered map and vector style settings were not checked in a browser, and no vector style provider is chosen (G2.11).
  - **Hosted scheduling:** the hosted refresh schedule waits on G2.1.
  - **Cancelled trips:** a cancelled trip that lists no stops is not reported as a cancelled prediction.
- **Next agent should:** Record the CI result for the G11 commit, then take G2.4 (readiness probe) or G3.5 (proxy-aware rate limiting), and ask the owner the pending P0 decisions.

### 2026-09-14 | Claude Code (Claude Opus 5) | CI branch check and container stack verified
- **Goal:** Finish G7.1.3 and G2.2: confirm the branch check on GitHub, and build and run the container stack end to end.
- **Changed:** Checked G7.1.3 and closed G7.1; checked G2.2.4, strengthened the G2.2.5 evidence and closed G2.2. Updated sections 1 to 4 and 6 of this file, including a known limit about Docker Desktop starting before WSL. Created a git-ignored `.env.container` with a generated key. Left the stack running.
- **Verified:** CI run 34909759816 on `b4ac28e` succeeded, including the step "Commits that change code also update HANDOFF.md", which compared with `e2b086f`. Docker Desktop's first start logged "wsl is not installed" and quit; after WSL was running, a restart brought engine 29.7.2 up in about one minute. `docker compose build app` took 66s (191 MB image, user `node`, health check present). An image-only smoke test on port 4175 returned `/api/health` 200 and Docker health `healthy`, kept the session user after `docker restart`, and restarted after `docker kill --signal KILL` left `.server-pid` holding 1. The test container and volume were then removed. `docker compose run --rm otp-data` took 179s (mbta.gtfs.zip 25 MB, massachusetts.osm.pbf 310 MB). `docker compose run --rm otp-build` took 242s (OTP 2.10.0, graph.obj 360.6 MB). `docker compose up -d` reported app and otp healthy. The check script got `/api/health` 200, a bootstrap session with pilot true, and `POST /api/search` South Station to Harvard HTTP 200 with 5 walk-metro-walk journeys. After `docker compose restart app`, the saved session resolved to the same user. The travel panel showed "Boston routing" unavailable in the first process and "not checked" after the restart; after `POST /api/travel/check`, all seven sources reported connected. On the Windows host, the check script's own Node process hit a libuv assertion while exiting after printing its passing result.
- **Not done / left broken:** Not run from a separate fresh clone: the build used the committed working tree plus `.env.container`. The pull-request branch of the CI branch check has not run yet. The stack is still running and holds several GB of memory.
- **Next agent should:** Take G2.4 (readiness probe) or G3.5 (proxy-aware rate limiting), and ask the owner the pending P0 decisions.

### 2026-09-14 | Claude Code (Claude Opus 5) | Branch handoff check in CI and a container stack
- **Goal:** Work on G7.1.3 (branch handoff check in CI) and G2.2 (container image and compose stack), as the owner asked.
- **Changed:** `.github/workflows/ci.yml` checks out full history and, as its last step, runs `check_handoff.py --base` against `origin/<base branch>` on pull requests and against the previous commit on pushes. Added `Dockerfile`, `.dockerignore`, `docker-compose.yml`, `.env.container.example` and `scripts/otp-data.mjs`. `infra/otp` now holds the validated OTP configuration and `scripts/setup-transit.mjs` copies it. `server/server.mjs` ignores a stale `.server-pid` holding its own PID. Documented the stack in README.md and the new variables in `docs/reference/CONFIGURATION.md`, added the container files to `.agent-memory.json`, and ignored `.env.container`.
- **Verified:** `docker compose config` exited 0 using a temporary `.env.container` that was then removed; it lists `app` and `otp`, plus `otp-data` and `otp-build` under the `setup` profile. PyYAML parsed `ci.yml` (10 steps, `fetch-depth: 0`, branch check last) and `docker-compose.yml`. `node --check` and `npx eslint` passed on `scripts/otp-data.mjs`, `scripts/setup-transit.mjs` and `server/server.mjs`. Under PowerShell, `tests/docs-reference.test.mjs` and `tests/core-launch.test.mjs` passed; the two memory validator tests failed only because the roadmap summary was stale at that moment and are re-run below. `infra/otp` configs were JSON-identical to `.runtime/boston`, and `OTP_DATA_DIR=.runtime/boston node scripts/otp-data.mjs` reused both downloads and exited 0. Docker Hub showed `opentripplanner/opentripplanner:2.10.0` for amd64 and arm64 (entrypoint `/docker-entrypoint.sh`, volume `/var/opentripplanner`) and `node:24-bookworm-slim`. `docker info` could not reach the engine. After this entry, `roadmap.py write`, `roadmap.py check`, `check_handoff.py --strict` and the memory tests run, and the roadmap artifact is republished.
- **Not done / left broken:** The image had never been built and the stack had never run when this entry was written (G2.2.4). The CI branch check had not run on GitHub, so G7.1.3 stays open until a run is recorded. At the owner's request this work was committed directly on `main` and pushed.
- **Next agent should:** With the owner's approval, commit and push so CI exercises the branch check, then start Docker Desktop and complete G2.2.4.

### 2026-09-14 | Claude Code (Claude Opus 5) | Roadmap page shows current work and is republished every session
- **Goal:** Keep the owner's roadmap artifact current with the shared memory, and show which goals are being worked on.
- **Changed:** Added a "Working on now" panel to `docs/roadmap/index.html` (section 4 focus in order with titles and statuses, the newest session-log entry, and every `doing` sub-goal) plus an "In progress" status filter. `scripts/render-memory-pages.mjs` now parses HANDOFF.md sections 1, 4 and 8 into the page. Added step 8 to the `AGENTS.md` finish checklist: regenerate the page and republish it to https://claude.ai/code/artifact/6a5c3e70-d282-43b0-ab8e-00df1697dfc6. Corrected stale statements in sections 1 and 2 after PR #3 merged as `c542dff`.
- **Verified:** `npm run docs:memory` regenerated both pages; `python scripts/roadmap.py check` and `python scripts/check_handoff.py --strict` passed; `npx eslint scripts/render-memory-pages.mjs` passed. The injected data parsed from the page listed focus G7.1, G6.1, G2.2, G3.5, G2.7, the newest session entry, and doing sub-goals G7.1, G10.2 and G10.3; the page's inline script parsed without syntax errors. The page is regenerated again after this entry and republished to the artifact URL as the final step.
- **Not done / left broken:** At the owner's request these changes were committed directly on `main` and pushed; the CI run for that push is not recorded here. The page was not visually checked in a browser before publishing.
- **Next agent should:** Follow `AGENTS.md` step 8 at the end of every session, then take G7.1.3 or the next item from `python scripts/roadmap.py next`.

### 2026-09-14 | Claude Code (Claude Opus 5) | Merged PR 2 and deleted its branch
- **Goal:** Merge PR #2 as the owner asked, then record the merge and remove the merged branch.
- **Changed:** Merged PR #2 with a merge commit; fast-forwarded local `main`; deleted `chore/agent-memory-kit` locally and on GitHub; created `chore/record-pr2-merge` from `origin/main` for this update to sections 1, 2, 4, 7 and 8.
- **Verified:** Before merging, `gh pr view 2` showed OPEN, MERGEABLE, head `70e68a0`, and the latest branch CI run 34880174148 on `70e68a0` was a success. `gh pr merge 2 --merge` succeeded; `gh pr view 2` then showed MERGED at 2026-09-14T18:23:34Z with merge commit `2484230`, and `git merge-base --is-ancestor 70e68a0 origin/main` succeeded. CI run 34880513668 (push to `main`, head `2484230`) concluded success with 704 tests, 704 passed. Before deletion, both the local and remote branch tips (`70e68a0`) were confirmed ancestors of `origin/main`; `git branch -d` and `git push origin --delete` succeeded and `git ls-remote` then returned no `chore/agent-memory-kit` ref.
- **Not done / left broken:** This record's own pull request and its CI run are not described here. G7.1.3 is still open.
- **Next agent should:** Take G7.1.3 or the next item from `python scripts/roadmap.py next`, and ask the owner the pending P0 decisions.

### 2026-09-14 | Claude Code (Claude Opus 5) | CI passed on PR 2
- **Goal:** Confirm CI on PR #2 after the portability fix and record the result.
- **Changed:** Checked G7.1.2 and updated G7.1's evidence in `ROADMAP.md`; updated sections 1, 2, 4 and 6 of this file; regenerated `docs/roadmap/index.html`.
- **Verified:** `gh run watch 34879908288` exited 0; `gh run view` reported conclusion success for job build-and-test, with checkout, `npm ci`, `npx tsc -b`, `npm run lint`, `npm test`, `npm run build`, `python3 scripts/roadmap.py check` and `python3 scripts/check_handoff.py --strict` all successful. The run log showed 704 tests, 704 passed, 0 failed, "roadmap: ROADMAP.md OK" and "check_handoff: HANDOFF.md OK with ROADMAP.md (strict)".
- **Not done / left broken:** PR #2 is not merged; merging is the owner's decision. G7.1.3 (branch check on pull requests) is open. The CI run for the commit carrying this entry is not recorded here.
- **Next agent should:** Ask the owner whether to merge PR #2, then take G7.1.3 or the next item from `python scripts/roadmap.py next`.

### 2026-09-14 | Claude Code (Claude Opus 5) | Opened PR 2, closed PR 1 and fixed a Linux-only test failure
- **Goal:** Open the pull request into `main`, close PR 1 as agreed, and get CI passing.
- **Changed:** Opened PR #2 (`chore/agent-memory-kit` into `main`) and closed PR 1 with a comment linking PR #2 and `docs/history/`. Fixed `tests/workspace-flights.test.mjs` to use `path.sep` instead of a hard-coded Windows separator. Marked G1.3 done, added G7.1.4, recorded the PR 1 decision in section 7, and updated sections 1, 2 and 4.
- **Verified:** `gh pr create` returned https://github.com/imvenkat178/wayline/pull/2; `gh pr view 1` showed CLOSED at 2026-09-14T18:13:06Z. CI run 34879457353 on head `917cb7d` failed: checkout, `npm ci`, `tsc -b` and lint passed; `npm test` reported 704 tests, 689 passed, 15 failed, all at `tests/workspace-flights.test.mjs:24`; build and memory validators were skipped. Before the fix that file passed 15/15 locally in Eastern and UTC time zones, which ruled out time zones. After the fix it passed 15/15 locally and `npx eslint` passed.
- **Not done / left broken:** The CI run for the fix commit had not finished when this was written; G7.1.2 stays open until a passing run is confirmed. `npm run build` has still not run anywhere for these commits.
- **Next agent should:** Check PR #2's latest CI run and record the result under G7.1.

### 2026-09-14 | Claude Code (Claude Opus 5) | Preserved pull request 1's plans as history
- **Goal:** Apply the owner's choice for PR 1 (close it and keep its planning documents), and commit and push the pending memory updates.
- **Changed:** Added `docs/history/CONVERSATIONAL_TRIP_WORKSPACE.md`, `docs/history/CHEAPEST_MULTIMODAL_TRAVEL_PLAN.md` and `docs/history/REVIEW_2026-09-12.md`, copied from PR 1 commit `083ea53` with a historical note under each title and relative links adjusted for the new folder. Added a History section to `docs/README.md` and linked the preserved C01–C12 plan from `docs/MULTIMODAL_IMPLEMENTATION.md`.
- **Verified:** All 41 relative links in the three copies resolve to existing files (checked 2026-09-14). The commit command compares each copy with PR 1's original and stops unless the only differences are the added note and adjusted links.
- **Not done / left broken:** PR 1 is closed and the pull request into `main` is opened after this commit is pushed; G1.3 is marked done in a follow-up commit once those actions have real results.
- **Next agent should:** Confirm the follow-up commit recorded the pull request numbers and the CI result.

### 2026-09-14 | Claude Code (Claude Opus 5) | Configured a repository-scoped GitHub credential
- **Goal:** Store the owner's GitHub credential for this repository only, not globally.
- **Changed:** In `.git/config`, replaced the `!gh auth git-credential` helper with an empty reset followed by `manager`, and set `credential.useHttpPath=true`. Saved the credential in Windows Credential Manager for `https://github.com/imvenkat178/wayline.git` with `git credential approve`. Updated section 6 of this file. No commit made.
- **Verified:** `git config --global --get-regexp ^credential` returned nothing before and after. `git credential fill` for this repository's path returned username `imvenkat178` with a password (value not printed). `git ls-remote origin refs/heads/chore/agent-memory-kit` succeeded non-interactively and returned `6529424`. In a scratch repository with the same settings, `git credential fill` for `imvenkat178/some-other-repo.git` returned no credential ("could not read Username ... terminal prompts disabled"), confirming the entry is scoped to this repository path.
- **Not done / left broken:** Pushing workflow file changes with this credential is untested. The owner was advised to revoke this credential later because it was shared in chat; the older global `git:https://github.com` entry is unchanged.
- **Next agent should:** Ask the owner whether to open a pull request into `main` and which PR 1 option to apply.

### 2026-09-14 | Claude Code (Claude Opus 5) | Pushed the branch with the workflow scope
- **Goal:** Retry the push after the owner added the `workflow` scope.
- **Changed:** Pushed `chore/agent-memory-kit` to origin. Updated sections 1, 2, 4 and 6 of this file and regenerated `docs/roadmap/index.html`. No commit made.
- **Verified:** `gh auth status` listed `'workflow'`, but a plain `git push` was still rejected for the missing scope. `git config --show-origin` showed `credential.helper=manager` in the system gitconfig and `!gh auth git-credential` in `.git/config`. `git -c credential.helper= -c "credential.helper=!gh auth git-credential" push -u origin chore/agent-memory-kit` succeeded; `git ls-remote` returned `6529424874fb76ad62b98ab9e68c1da9c65705a5`, equal to local HEAD, with `6b97a3d` and `6529424` ahead of `origin/main`. `gh run list --branch chore/agent-memory-kit` listed no runs.
- **Not done / left broken:** No pull request opened, so CI has not run (G7.1). PR 1 still awaits the owner's choice (G1.3.2). The stored Git Credential Manager token is unchanged. These memory edits are uncommitted.
- **Next agent should:** Ask the owner whether to open a pull request into `main`, and which PR 1 option to apply.

### 2026-09-14 | Claude Code (Claude Opus 5) | Push rejected and pull request 1 compared
- **Goal:** Push the committed work, then resolve open pull request 1 (G1.3).
- **Changed:** Checked G1.3.1 and added G1.3.2 in `ROADMAP.md`; added a known limit for the push; regenerated `docs/roadmap/index.html`. Fetched `origin/docs/cheapest-multimodal-flight-plan`. No commit made.
- **Verified:** `git push -u origin chore/agent-memory-kit` was rejected: GitHub refused to update `.github/workflows/ci.yml` without the `workflow` scope; `gh auth status` showed scopes `gist`, `read:org`, `repo` on two later checks, so no retry was made. `gh pr view 1`: open, 2 commits (30fb62b, 083ea53), 7 documentation files, reported mergeable into main. `git merge-tree --write-tree` merged PR 1 into `origin/main` cleanly and into `chore/agent-memory-kit` with conflicts in `README.md` and `docs/FEATURE_STATUS.md`. `docs/MULTIMODAL_IMPLEMENTATION.md` on the branch describes itself as the implementation checkpoint for PR 1's C01–C12 plan and reports C01 (cash accounting, factual AI) as implemented; this was read from the document, not re-tested.
- **Not done / left broken:** Not pushed. PR 1 is still open pending the owner's choice (G1.3.2). These memory edits are uncommitted.
- **Next agent should:** Ask the owner to grant the `workflow` scope and choose what to do with PR 1, then apply both.

### 2026-09-14 | Claude Code (Claude Opus 5) | Committed the product release and documentation
- **Goal:** Commit all the work, as the owner asked.
- **Changed:** Marked G1.2 and G10.1 done; refreshed sections 1, 2, 4, 6 and 7; regenerated `docs/roadmap/index.html`; committed every pending change (the local-Llama product release: server, shopping, domain, source, tests, scripts, standalone build, docs and `docs/evaluations/`; plus the documentation work) on `chore/agent-memory-kit`.
- **Verified:** Before staging, scanned all 239 pending files for credential patterns (Duffel, OpenAI-style, LangSmith, GitHub and AWS keys, private keys, long secret assignments) and personal email addresses with no matches, and found no file over 2 MB and no `.env`, key or database files. The commit command ran only after `python scripts/roadmap.py check`, `python scripts/check_handoff.py --strict`, `python scripts/check_handoff.py --base origin/main` and `node --test tests/agent-memory.test.mjs tests/docs-reference.test.mjs` all succeeded in the same chained command. The full suite on this code earlier today: 704 tests, 702 passed, 2 memory tests failing only because the summary was stale at the time.
- **Not done / left broken:** Not pushed. `npm run build` not re-run. CI has not run this branch.
- **Next agent should:** Ask the owner whether to push and open a pull request, then confirm the CI run (G7.1).

### 2026-09-14 | Claude Code (Claude Opus 5) | Added the documentation goal, API and configuration references
- **Goal:** Close the documentation gaps found in the 2026-09-14 review: add a documentation goal, fix out-of-date statements, and write API and configuration references.
- **Changed:** Added G10 (11 sub-goals) to `ROADMAP.md`. Wrote `docs/README.md`, `docs/reference/API.md` from every route handler and `docs/reference/CONFIGURATION.md` from every `env.` read. Added `tests/docs-reference.test.mjs`. Fixed the port and pilot steps in `START_HERE.md`; in `README.md` fixed the test count, Planner row and architecture table and linked the references; added seven runtime variables to `.env.example`; added three rows to the `AGENTS.md` documentation map; regenerated `docs/roadmap/index.html`.
- **Verified:** Before the handoff update: `node --test tests/docs-reference.test.mjs` 2/2 passed; `npx eslint tests/docs-reference.test.mjs` passed; a scan found all 42 runtime variables in `.env.example`; `npm test` under PowerShell 704 tests, 702 passed, with only the two memory validator tests failing because the roadmap summary was not yet regenerated; `python scripts/roadmap.py write` then `check` OK. After this entry: `python scripts/check_handoff.py --strict` first failed because section 1 had renamed its **What happened** field, which was fixed; the post-fix results are the next command run, and `roadmap.py check`, the API and configuration reference tests and the agent entry-point test passed.
- **Not done / left broken:** Nothing committed. Request and response bodies are not specified (G10.3.3). README still opens with the dated checkpoint narrative (G10.2.3). Data model, feature pages, architecture, operations and contributor documents are open (G10.5 to G10.9), and SECURITY.md waits on the owner (G10.10).
- **Next agent should:** Ask the owner whether to commit the documentation work, then continue with G10.3.3 or G10.5.

### 2026-09-13 | Claude Code (Claude Opus 5) | Committed the memory kit and pages on a branch
- **Goal:** Commit the two pages and implement the agent memory kit in the repository.
- **Changed:** Created branch `chore/agent-memory-kit` and committed the memory kit, validators, Node memory test, CI steps, PR template, `.gitignore` entries, `docs/roadmap/`, `docs/agent-memory-kit/` and the `docs:memory` script line. The other `package.json` changes were staged out through a blob built from `HEAD`. Added G1.1.6 and two known limits.
- **Verified:** Recorded in the commit's pre-commit run: `python scripts/roadmap.py write` and `check` OK, `npm run docs:memory` regenerated both pages, `python scripts/check_handoff.py --strict` OK, and `node --test tests/agent-memory.test.mjs` 3/3 passed.
- **Not done / left broken:** Not pushed. The product work stays uncommitted pending G1.2. CI has not run on this branch.
- **Next agent should:** Ask the owner whether to push `chore/agent-memory-kit` and open a pull request, then answer G1.2.

### 2026-09-13 | Claude Code (Claude Opus 5) | Stored the kit and published roadmap and kit pages
- **Goal:** Build browsable pages like the FinPilot roadmap preview for Wayline's goals and for the agent memory kit, and store both as docs.
- **Changed:** Added `docs/roadmap/index.html`, `docs/agent-memory-kit/index.html`, `docs/agent-memory-kit/README.md` and `docs/agent-memory-kit/templates/`, copied from the current finpilot kit. Added `scripts/render-memory-pages.mjs` and the `docs:memory` npm script. Replaced `scripts/check_handoff.py` with the kit version that adds `--base`. Added G1.1.4, G1.1.5 and G7.1.3 to `ROADMAP.md`, plus two decisions and a documentation-map entry.
- **Verified:** `cmp` confirmed `scripts/check_handoff.py` matches the kit; `python scripts/roadmap.py check` OK; `python scripts/check_handoff.py --strict` OK; `python scripts/check_handoff.py --base origin/main` OK; `node --test tests/agent-memory.test.mjs` 3/3 passed; `npx eslint` on the two new scripts passed. Both pages were published as private claude.ai artifacts.
- **Not done / left broken:** Nothing committed. A headless Chrome screenshot of each page produced no file, so the pages were not visually checked before publishing. CI has not run the new steps.
- **Next agent should:** Rerun `npm run docs:memory` after any `ROADMAP.md` edit, then follow section 1.

### 2026-09-13 | Claude Code (Claude Opus 5) | Adopted the agent memory kit and classified launch gaps
- **Goal:** Install the Agent memory kit (claude.ai artifact 15174448) and classify the "what is missing for a complete product" review, plus an outside audit, into a goal tree.
- **Changed:** Added `AGENTS.md`, `CLAUDE.md`, `HANDOFF.md`, `ROADMAP.md` and `.agent-memory.json`. Copied `scripts/roadmap.py` and `scripts/check_handoff.py` unmodified from the finpilot kit templates, plus `.github/PULL_REQUEST_TEMPLATE.md`, whose validation-document line now names Wayline's reports. Added `tests/agent-memory.test.mjs` instead of the pytest files. Added both validators to `.github/workflows/ci.yml` and `__pycache__/` and `.pytest_cache/` to `.gitignore`.
- **Verified:** `cmp` confirmed both scripts match the kit. Baseline before these changes: `npx tsc -b` passed; `npm test` in Git Bash 695/699 with 4 backup failures, and `tests/core-launch.test.mjs` 25/25 under PowerShell; `npm run lint` 0 errors, 15 warnings. After these changes: `python scripts/roadmap.py write` wrote the summary (82 tasks, 52 sub-goals); `python scripts/roadmap.py check` OK; `python scripts/check_handoff.py --strict` OK; `node --experimental-strip-types --test tests/agent-memory.test.mjs` 3/3 passed. The full `npm test` was not re-run after adding the memory test.
- **Not done / left broken:** Nothing committed or pushed (G1.2 is a decision). The CI validator steps have not run on GitHub (G7.1). `npm run build` was not run. No product gaps were fixed; they are classified only.
- **Next agent should:** Ask the owner the G1.2 and G6.1 decisions, then start G2.2 or G3.5.
