# Project handoff

> Shared working memory for everyone (human or AI) who works on this repository.
> The protocol for using this file is in [AGENTS.md](AGENTS.md).
> Validate your edits with `python scripts/check_handoff.py --strict`.
>
> Sections 1 to 7 describe the **current** truth and are rewritten in place.
> Section 8 is an **append-only** log, newest entry first.

## 1. Last step (read this first)

- **When:** 2026-12-22
- **Who:** ChatGPT
- **What happened:** The owner approved the separate Concept 02.2 prototype for frontend rollout on 2026-12-22, with backend changes deferred. The existing preview branch now includes the editorial ivory/sage/lavender homepage, AI-first prompt, real structured search, compact Plan/My journeys/Saved navigation, real saved route/comparison list, a single-column conversation with existing inline tool results, an on-demand itinerary drawer, and contextual trip links. Existing server APIs and provider permissions are unchanged. Comprehensive airline policy and live deal-monitoring expansion remain future backend work. Earlier on 2026-12-22 the owner requested a consumer-facing redesign and then a muted glassmorphism/shader-style theme (no neon). PR #4 on `ui/abstract-travel-preview` replaces the workspace rail with top navigation, makes Explore the landing page, keeps real planner actions, moves technical status into a disclosure, and adds translucent slate surfaces with CSS gradient mesh. Render preview `wayline-abstract-preview` was still serving the first CSS-only commit; auto-deploy had not picked up subsequent pushes. CI run 51140147872 passed TypeScript and lint, but failed three tests; the intentional navigation default expectation is now updated, while two unrelated date-dependent travel tests remain unverified. Before this session, on 2026-09-14, recorded that CI run 34917182505 passed on the G2.4 commit `fec38c5` (719/719 tests). Before that, at the owner's request, closed G2.4: added `GET /api/health/live` and `GET /api/health/ready`. Readiness checks the database, schema migrations and a per-lane job worker heartbeat, and returns 503 with the failing checks. The container health check now uses readiness, and `tests/health-probes.test.mjs` covers each failure. Before that, at the owner's request, added goal G11 and implemented GTFS-Realtime decoding for vehicles, trip updates and alerts (opt-in with `MBTA_REALTIME_SOURCE=gtfs-rt`), OpenTripPlanner vehicle-position and alert updaters, a schedule freshness status, clustered vehicle map markers, optional vector map style settings, and `scripts/transit-refresh.mjs` for G2.9. All were verified in the running container stack; the refresh rebuilt the graph and moved the schedule end date to 2026-11-16. Before that, finished G7.1.3 and G2.2 at the owner's request. The CI branch handoff check passed on GitHub (run 34909759816), closing G7.1. After Docker Desktop was restarted, the container stack was built and run end to end: the app image built, routing data downloaded, the Boston graph built, both services reported healthy, a South Station to Harvard search returned 5 journeys, and a session survived both an app restart and a restart after SIGKILL. That closed G2.2. Before that, PR #2 was merged into `main` as merge commit `2484230` after CI passed (run 34880174148 on its head `70e68a0`, then run 34880513668 on `main`, 704/704 tests), and the merged branch `chore/agent-memory-kit` was deleted locally and on GitHub. Before that, PR 1 was closed without merging, with its three plans kept in `docs/history/` (commit `917cb7d`), and PR #2 was opened from `chore/agent-memory-kit` into `main` (https://github.com/imvenkat178/wayline/pull/2). Its first CI run (34879457353) failed in `npm test` because 15 flight workspace tests asserted a Windows-only path separator; the test was fixed and pushed. Before that, a push of `chore/agent-memory-kit` was first rejected for a missing `workflow` scope; after the owner granted it, the branch was pushed using the GitHub CLI credential. Open PR 1 was also compared with the branch for G1.3 (conflicts in `README.md` and `docs/FEATURE_STATUS.md`). Earlier on 2026-09-14 added goal G10 (Documentation, 11 sub-goals) to `ROADMAP.md` and delivered its first references: `docs/README.md` (index), `docs/reference/API.md` (every endpoint), `docs/reference/CONFIGURATION.md` (all 59 environment variables), and `tests/docs-reference.test.mjs`, which fails when a server API path or environment variable is undocumented. Fixed out-of-date statements in `START_HERE.md` and `README.md`, completed `.env.example`, and added the references to the `AGENTS.md` documentation map. Then, at the owner's request, committed all remaining work, the local-Llama product release and this documentation, as one commit on `chore/agent-memory-kit` (G1.2, G10.1).
  Earlier sessions (2026-09-13, see section 8): installed the agent memory kit and turned the launch-gap review into `ROADMAP.md`: 9 goals and 52 sub-goals, each with evidence checked against the code, docs, git or a test run. Then stored the current kit in `docs/agent-memory-kit/`, updated `scripts/check_handoff.py` to the kit version that adds `--base`, and added two generated pages, `docs/roadmap/index.html` and `docs/agent-memory-kit/index.html` (`npm run docs:memory`), published as private claude.ai artifacts. No application code changed.
- **State left behind:** All work is on `main` through merge commit `2484230` (PR #2): `6b97a3d` (memory kit), `6529424` (local-Llama release and documentation), `917cb7d` (PR 1 plans kept as history), `c4fc03d` (Linux CI test fix) and `70e68a0` (CI record). That record was merged through PR #3 as `c542dff`, and both `chore/agent-memory-kit` and `chore/record-pr2-merge` are deleted. Later changes to the roadmap page, its generator and `AGENTS.md` (the "Working on now" panel and the artifact republish step) were committed directly on `main` at the owner's request and pushed. The G7.1.3 and G2.2 work was committed directly on `main` at the owner's request and pushed, and the verification results are recorded in a follow-up commit on `main`. The container stack was left running on this laptop; `docker compose stop` stops it and the named volumes keep its data. The G11 and G2.9 changes were committed directly on `main` at the owner's request and pushed; the running app container was rebuilt with them and uses the default V3 real-time source. The G2.4 changes were committed directly on `main` at the owner's request and pushed; the running app container was rebuilt with them.
- **Resume by:**
  1. `git status --short` and compare it with section 2.
  2. `python scripts/roadmap.py next` to see actionable work and pending decisions.
  3. Ask the P0 decisions: G6.1 (Launch 1 scope), G2.1 (hosting) and G2.10 (model hosting). While waiting, continue documentation with G10.3.3 (request and response bodies) or G10.5 (data model), or start G2.2 (container image) or G3.5 (proxy-aware rate limiting); none of these depends on a decision.

## 2. Repository state

| Item | Current value |
| --- | --- |
| Branch | Preview work is on `ui/abstract-travel-preview` (PR #4); production remains on `main`. Previously `main`, pushed to `origin/main` with a direct commit after merge commit `c542dff` (PR #3) (https://github.com/imvenkat178/wayline, public). `chore/agent-memory-kit` and `chore/record-pr2-merge` were deleted after their merges |
| Last commit | A direct commit on `main` (2026-09-14) adding GTFS-Realtime ingestion, schedule freshness, map clustering and the graph refresh script, after `31d30bf` (verified container stack record), after `b4ac28e` (CI branch check and container stack), after `e2b086f` (the "Working on now" roadmap panel and artifact republish step), after `c542dff` 2026-09-14 "Merge pull request #3 from imvenkat178/chore/record-pr2-merge" (handoff record `f7f44d2`), after `2484230` "Merge pull request #2 from imvenkat178/chore/agent-memory-kit", containing `70e68a0` (CI record), `c4fc03d` (CI test fix), `917cb7d` (PR 1 history), `6529424` (product release and documentation), `6b97a3d` (memory kit, 2026-09-13) and `0f02d7a` 2026-09-11 "Boston core launch: real transit planning, AI trip agent, recovery, PDFs, encrypted offline/backups" |
| Uncommitted | None; the G2.4 readiness work is in a direct commit on `main` (ignored paths such as `data/`, `tmp/`, `models/`, `.env` and `.env.container` excluded). |
| Toolchain verified here | Windows 11; Node v24.19.0; npm 11.17.0; Python 3.12.10 (`python`; `python3` is only the Microsoft Store alias); git 2.55.0 |
| Last full test run | 2026-09-14 `npm test` under PowerShell with the uncommitted G2.4 changes: 719 tests, 719 passed after `roadmap.py write` (a first run had 717, with the 2 memory validators failing while the summary was stale). Earlier, with the uncommitted G11 changes: 714 tests, 712 passed; the 2 failures were the memory validators while the roadmap summary was stale. Earlier, GitHub Actions run 34909759816 on Linux (commit `b4ac28e`): `npm test` 704/704 passed. Earlier, run 34879908288 (commit `c4fc03d`): 704/704. Earlier, 2026-09-14 `npm test` under PowerShell: 704 tests, 702 passed; the 2 failures were the memory validator tests, run while the roadmap summary was stale before `roadmap.py write` (re-run afterwards below). Earlier, 2026-09-13 `npm test` in Git Bash: 699 tests, 695 passed, 4 failed (backup cases broken by Git Bash's `whoami.exe`, G7.7); `tests/core-launch.test.mjs` under PowerShell: 25/25 passed; `npx tsc -b` passed; `npm run lint` 0 errors, 15 warnings; `npm run build` not run this session |
| CI | `.github/workflows/ci.yml`; last main run 34629463576 on 2026-09-11 succeeded. PR #2's first run 34879457353 (2026-09-14, head `917cb7d`) failed in `npm test`: 689 of 704 tests passed, and all 15 failures in `tests/workspace-flights.test.mjs` came from a cleanup assertion that hard-coded the Windows `\` separator; the build and memory validator steps were skipped. Run 34879908288 on the fix commit `c4fc03d` succeeded: `tsc -b`, lint, `npm test` (704/704), `npm run build`, `roadmap.py check` and `check_handoff.py --strict` all passed. After the merge, run 34880513668 on `main` at `2484230` passed with 704/704 tests, and run 34881125652 on `main` at `c542dff` passed with 704/704 tests. Run 34909759816 on `main` at `b4ac28e` passed with 704/704 tests and ran the new branch handoff check against `e2b086f`. Run 34917182505 on `main` at `fec38c5` (G2.4) passed every step, including the branch handoff check, with 719/719 tests. The workflow triggers only on pushes to `main` and pull requests into `main`. |

## 3. Done (capability ledger)

Working and covered by tests unless noted. Git history and `docs/FEATURE_STATUS.md` hold the details.

- **Boston transit planning:** OTP 2.10 graph from MBTA GTFS and Massachusetts OSM, live MBTA predictions, vehicles and alerts, NWS weather, and MapLibre maps with route geometry. Live checks are recorded in `docs/CORE_LAUNCH.md` and `docs/FEATURE_STATUS.md`.
- **AI trip assistant (G8.1):** 39-action registry planned by local llama3.1:8b with validated actions, protected forms, clarification and cancellation. `docs/LOCAL_LLAMA_REPORT.md`: 699/699 deterministic, 512/518 corpus, 12/12 critical journeys.
- **Trip safety and recovery:** versioned owner-scoped trips, durable 60-second recovery scheduling with revalidation, deduplicated inbox and Web Push outbox (push not verified on a real browser, G7.3).
- **Exports and offline:** branded itinerary PDF, calendar export, and encrypted offline packs verified in a cold-started Chrome.
- **Encrypted local backups:** hourly and daily retention, separate recovery key, tamper checks and restore tests (off-site copy missing, G2.7).
- **Account security (G3.1):** scrypt passwords, hashed sessions, CSRF, AES-256-GCM records, TOTP MFA, device revocation, enumeration-resistant recovery, and export and deletion that propagate to jobs.
- **Booking foundations (G5.7):** Duffel adapter with review binding, signed webhooks and reconciliation, fixture-tested only; every provider gate is off.
- **CI (G7.1):** typecheck, lint, tests, build, both memory validators and a branch handoff check on pushes and pull requests to main; first full pass with the branch check in run 34909759816.
- **Health probes (G2.4):** `/api/health/live` answers while the process runs; `/api/health/ready` returns 503 with per-check details when SQLite, the schema migrations or a background job lane is unhealthy. The container health check uses readiness.
- **Containers (G2.2):** `Dockerfile` and `docker-compose.yml` build a 191 MB non-root app image and run it with OpenTripPlanner 2.10 and a saved Boston graph. Verified end to end on 2026-09-14 on Docker Desktop: health checks, a South Station to Harvard search, session persistence across `docker compose restart app`, and restart after SIGKILL. See README "Run with containers".
- **Transit data, routing and maps (G11.1 to G11.4, G11.6):** GTFS-Realtime VehiclePositions, TripUpdates and ServiceAlerts decode into the app's vehicle, prediction and alert shapes (`server/adapters/gtfsRealtime.mjs`, opt-in with `MBTA_REALTIME_SOURCE=gtfs-rt`, verified in the container stack). OpenTripPlanner runs trip update, vehicle position and alert updaters. The connection panel reports the routing graph's schedule end date. The map clusters vehicles, and OpenTripPlanner routes walking plus transit.
- **Technical references (G10.3, G10.4, G10.11):** `docs/README.md` indexes every document; `docs/reference/API.md` and `docs/reference/CONFIGURATION.md` cover every API path and environment variable, enforced by `tests/docs-reference.test.mjs`. Request and response bodies are not yet specified (G10.3.3).
- **Shared agent memory (G1.1):** this file, `ROADMAP.md`, `AGENTS.md`, both validators inside `npm test` and CI, the stored kit in `docs/agent-memory-kit/`, and browsable pages regenerated by `npm run docs:memory`.

## 4. Next (current focus)

The complete goal tree lives in [ROADMAP.md](ROADMAP.md): goals, sub-goals and tasks with horizon, priority, status and dependencies. Run `python scripts/roadmap.py next` for actionable work and pending decisions. Every roadmap ID below must exist and still be open; `scripts/check_handoff.py` enforces this.

Current focus, chosen by the last session:

1. `G3.5` IP rate limits break behind any reverse proxy; this is a code-only P0 fix and the next hosting step that needs no decision.
2. `G6.1` The Launch 1 scope decides which hardening work matters; ask the owner to approve it.
3. `G2.5` Structured request logs and metrics build on the new health probes and need no decision.
4. `G7.2` Browser end-to-end tests are the largest remaining CI gap now that continuous integration is complete, and need no decision.
5. `G2.7` Off-site backups are the largest data-loss risk once G2.1 picks a host.

## 5. Improvement areas (ideas, not commitments)

Record new ideas in the "Ideas not yet goals" section of `ROADMAP.md`.

## 6. Known limits and risks (do not re-discover)

- Not approved for production passenger data, according to README; no independent security review has been done (G3.7).
- Every supplier integration is fixture-tested only: Duffel sandbox, FlightAware licence and Distribusion access have not happened (G5.1, G5.3, G5.4). Keep every provider gate off.
- The accepted model runs CPU-only on the laptop: p95 13365 ms, maximum 4708853 ms (`docs/LOCAL_LLAMA_REPORT.md`) (G2.10, G8.2).
- Backups are local only and do not survive disk loss (G2.7). The data key has no rotation path (G2.8).
- Password recovery email is log-only and addresses are never verified (G3.2, G3.3).
- IP rate limits use the socket address, so they are wrong behind a proxy. Inferred from `server/server.mjs:191`, not reproduced (G3.5).
- The container stack has only run on this laptop's Docker Desktop, with a locally generated key in the git-ignored `.env.container`. The backup recovery key sits in the same data volume as the database (G2.7, G2.8). After each app start, the service connections panel shows sources as "not checked" until the first periodic or manual connection check runs, even while searches already work. No deployment pipeline, request logging or error tracking exists (G2.3, G2.5, G2.6). Readiness reports a job lane stale after three poll intervals (at least 30s) without a drain, or when one job runs longer than 10 minutes, so a slow backup or model call can briefly mark the container unhealthy.
- The map uses the public OSM tile server, which is not for heavy production traffic (G2.11).
- Many roadmap features display Sample or heuristic values (G6.2).
- Web Push, cross-browser offline, OCR and barcode import are unverified on real devices (G7.3). There are no browser end-to-end tests in CI (G7.2).
- In Git Bash on Windows, 4 backup tests fail because `whoami.exe` resolves to the GNU binary. Run tests in PowerShell or cmd until G7.7 is fixed.
- CI run 34879908288 built these commits successfully, but CI does not commit build output back, so the committed `standalone/` bundle still comes from the local-Llama release session (G1.4).
- Since 2026-09-14 this repository authenticates to GitHub with a repository-scoped credential the owner supplied, stored in Windows Credential Manager for `https://github.com/imvenkat178/wayline.git`. `.git/config` resets `credential.helper` to `manager` and sets `credential.useHttpPath=true`; global git settings and other repositories are unchanged. An authenticated `git ls-remote` succeeded with it; pushing workflow changes with it is untested until the next push that touches `.github/workflows/`. Never write the credential into files, logs or chat.
- Docker Desktop 4.88.1 on this machine quits with "Windows Subsystem for Linux (WSL) is not installed" when it starts before WSL is running: its backend runs `c:\windows\system32\wsl.exe --version`, which failed at 2026-09-14T23:39Z. After any `wsl.exe` command had started WSL, a restart brought the engine up in about one minute. The "Windows Subsystem for Linux" optional feature is disabled (WSL 2.7.14 comes from the Store); enabling it, which needs admin rights and a reboot, may remove the race.
- MBTA real-time data still comes from the V3 JSON API by default. The GTFS-Realtime path was verified once in the container stack on 2026-09-14 and has not run for a longer period. A cancelled trip whose TripUpdate lists no stops is not reported as a cancelled prediction (G11.1).
- The local pilot's `.runtime/boston/router-config.json` keeps only the trip update updater until `npm run transit:setup` copies the new `infra/otp` configuration; the container stack already runs all three updaters.
- The clustered vehicle map and the vector style settings have not been checked visually in a browser, and no vector style provider has been chosen (G11.4, G11.5, G2.11).
- On this machine `python3` is the Microsoft Store alias; use `python`. `tests/agent-memory.test.mjs` tries `python3`, then `python`.

## 7. Decisions (do not re-litigate without a reason)

| Date | Decision | Why |
| --- | --- | --- |
| 2026-09-13 | Session memory lives in `HANDOFF.md` and the goal tree in `ROADMAP.md`, both checked by scripts | One source of truth for every person and agent |
| 2026-09-13 | The kit's pytest files are replaced by `tests/agent-memory.test.mjs`; the Python scripts stay unmodified | This repository tests with `node --test`, so validators must run where agents already run tests |
| 2026-09-13 | Horizons map to releases: short-term is Launch 1 (hosted Boston pilot, no booking), mid-term is Launch 2 (contracted booking and operational maturity), long-term is growth | Matches the two-release plan from the 2026-09-13 gap review; still subject to the owner's G6.1 answer |
| 2026-09-13 | `docs/`, `standalone/` and `output/` do not count as code for `--strict` (`.agent-memory.json`) | They are documentation or generated output, so they should not force a handoff entry on their own |
| 2026-09-13 | The kit's `agent-memory.yml` workflow is stored in `docs/agent-memory-kit/templates/` but not installed; `ci.yml` runs the validators instead | Avoids duplicate CI jobs, and adding a workflow file needs a GitHub token with the `workflow` scope |
| 2026-09-13 | The roadmap and kit pages are generated from `ROADMAP.md` and the kit README, never edited by hand | A hand-edited snapshot would drift from the validated source |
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

### 2026-12-22 | ChatGPT | Approved Concept 02.2 frontend integration
- **Goal:** Roll out the approved design while deferring backend changes.
- **Changed:** Planner, TripWorkspace, App shell, Saved page, theme metadata, journey navigation and route test. Reuses existing APIs and real action reviews; no mock inventory or mock agent execution added.
- **Verified:** Source changes committed via GitHub; local clone unavailable because DNS is blocked. CI and Render build verification are pending.
- **Not done / left broken:** Full visual parity and browser end-to-end testing still required; airline knowledge expansion and live provider permissions are deferred. Prior unrelated backend CI failures remain. No roadmap status changed or generated artifact refreshed because the frontend is not yet verified.
- **Next agent should:** Verify build and live deploy revision, test desktop/mobile interactions and existing APIs, resolve CI regressions before merging.

### 2026-12-22 | ChatGPT | Consumer glass and atmospheric gradient redesign
- **Goal:** Replace internal dashboard styling and bright accents with a consumer-facing glass interface.
- **Changed:** App navigation, Planner, premium CSS, theme metadata, navigation regression test, preview branch and Render service. No supplier gates enabled.
- **Verified:** Prior CI run 51140147872 passed TypeScript and lint, 716/719 tests passed. Navigation expectation was updated; latest run and browser rendering not yet verified.
- **Not done / left broken:** Render auto-deploy did not pick up previous branch updates; clean deploy needed. Two travel-engine fixture failures remain (past-date clarification and ground duration). Local roadmap generation and validators were not run; roadmap artifact was not refreshed.
- **Next agent should:** Verify Render deploy commit and actual desktop/mobile rendering, diagnose date-sensitive fixtures and rerun CI before merging PR #4.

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
