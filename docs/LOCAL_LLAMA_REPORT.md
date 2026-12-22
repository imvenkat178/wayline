# Local-Llama implementation and acceptance report

Generated: 2026-09-29T21:52:59.751Z. Status: **local acceptance passed; provider capabilities gated**.

## Acceptance results

| Gate | Result |
|---|---|
| Deterministic and transaction-safety suite | 752/753 passed; 1 skipped |
| Intent/argument corpus | 518/518 (100.00%); 259 cases repeated twice |
| Critical journeys | 12/12 passed; six journeys repeated twice |
| Required actual model inference | Every model-required corpus/critical turn checks Llama provenance and positive model-call count; fallback fails acceptance |
| Execution failures in corpus | 0 |
| Current worktree | Corpus: true; critical journeys: true |
| Source stability | Corpus hash and evaluated code hashes persisted; corpus code unchanged: true; journey code unchanged: true |
| Production build | Passed; existing large-chunk warning remains |
| Lint | 0 errors; 15 warnings |

Acceptance thresholds are at least 95% overall, at least 90% per family, all deterministic safety tests passing, and every critical journey passing twice. The corpus tests intent/argument routing through the real conversation HTTP executor. Critical journeys separately perform protected-form API operations and assert persisted outcomes. Financial supplier responses are fixtures.

## Tested local model

- Model: llama3.1:8b-instruct-q4_K_M. Ollama 0.34.0.
- Digest: 46e0c10c039e019119339687c3c1757cc81b9da49709a3b3924863ba87ca666e.
- Configuration: temperature zero, actual JSON-schema output, 8192-token context; bounded action planner with conditional intent verification. No cloud model substitution.
- Hardware: 13th Gen Intel(R) Core(TM) i7-13620H; 34.03 GB system RAM.
- Ollama loaded model size: 6.25 GB; VRAM 0 bytes.
- OS runner working-set snapshot during validation: 5.01 GB; process-lifetime peak 6.28 GB. This is not an isolated peak benchmark.
- HTTP corpus latency: median 4957 ms, p95 9215 ms, maximum 92001 ms. Includes application validation and conditional second model calls; this is not an isolated hardware benchmark.

The installed llama3.2:latest (3B) failed its diagnostic: 10/13 completed cases passed before the run was stopped for critical routing mistakes. Its diagnostic median was 26,914 ms. The 8B configuration is the tested configuration that passed acceptance and is used for this acceptance run. These different-stage diagnostics are not a controlled speed comparison. Failed/interrupted historical reports are preserved.

## Accuracy by workflow family

| Family | Correct / attempted | Accuracy |
|---|---:|---:|
| planning | 168 / 168 | 100.00% |
| monitoring | 50 / 50 | 100.00% |
| information | 56 / 56 | 100.00% |
| personal | 74 / 74 | 100.00% |
| tickets | 26 / 26 | 100.00% |
| utilities | 62 / 62 | 100.00% |
| booking | 26 / 26 | 100.00% |
| servicing | 40 / 40 | 100.00% |
| clarification | 16 / 16 | 100.00% |

## Critical conversations

- purchase, reload, exchange, refund request and payment record; repeat 1: PASS
- planning, comparison, hypothetical change, reload and imported ticket; repeat 1: PASS
- commutes, passes, price watches, sharing and flight exports; repeat 1: PASS
- supplier recovery, completed travel, reload and cancellation review; repeat 1: PASS
- asynchronous progress, reconnect, replay and cancellation; repeat 1: PASS
- return-date clarification, reload, flexible airports and multi-city; repeat 1: PASS
- purchase, reload, exchange, refund request and payment record; repeat 2: PASS
- planning, comparison, hypothetical change, reload and imported ticket; repeat 2: PASS
- commutes, passes, price watches, sharing and flight exports; repeat 2: PASS
- supplier recovery, completed travel, reload and cancellation review; repeat 2: PASS
- asynchronous progress, reconnect, replay and cancellation; repeat 2: PASS
- return-date clarification, reload, flexible airports and multi-city; repeat 2: PASS

## Remaining recognition errors

No recognition errors in this run.

These errors remain in the denominator. Neither grants transaction authority; exact protected review is still required. Direct controls remain available.

## Validation boundaries

- Optional Redis integration: not run (TEST_REDIS_URL unavailable); all other deterministic tests passed.
- Real Llama with fixture inventory: see the measured gates above.
- Supplier sandbox: **not run**.
- Authorized live provider: **not run**.
- Browser: current representative checks passed. This is not a comprehensive assistive-technology certification.

See [provider readiness and remaining permissions](PROVIDER_READINESS.md) for contracted inventory, Cards/3DS certification, licensed status and retention, external checkout transport, ticket-file availability and coupon usability.

## Reproduce and inspect

Run npm run check, npm run build and npm run lint. With Ollama running and the selected model installed, run npm run test:llama and npm run test:llama:journeys sequentially, then npm run report:workflows. The runners default to the acceptance report paths below. EVAL_OUTPUT and JOURNEY_OUTPUT can preserve additional benchmark runs; COVERAGE_MODEL_REPORT and COVERAGE_JOURNEY_REPORT select them for reporting.

- [Full evaluated corpus](evaluations/llama-plan-acceptance-2026-09-29.json)
- [Critical journeys](evaluations/local-llama-plan-journeys-2026-09-29.json)
- [Browser verification](evaluations/browser-plan-current-2026-09-29.json)
- [Model memory snapshot](evaluations/ollama-memory-plan-2026-09-29.json)
- [Workflow matrix](evaluations/feature-matrix.json)
- [3B diagnostic](evaluations/llama-3b-system-prompt-diagnostic.json)


## Warm latency and inference work

| Run | Correct | Warm median wall time | Warm p95 wall time | Model calls | Prompt tokens |
|---|---:|---:|---:|---:|---:|
| Earlier optimized | 16/16 | 3007 ms | 18549 ms | 18 | 31454 |
| Current source | 16/16 | 3860 ms | 17880 ms | 18 | 31454 |

Both warm rows use the same eight prompts on repeat two. The current median is 28% higher than the earlier optimized run; p95 is 4% lower. Model calls and prompt-token totals are unchanged. Hardware scheduling and other local load were not controlled.

The original one-pass baseline was 6/8 correct, with a 24002 ms median across all eight cases and 12 model calls. It had no warm repeat, so its latency is not a direct warm comparison. Local inference has no per-call cloud API charge; electricity and hardware cost were not measured.

Current benchmark: [evaluations/latency-plan-final-2026-09-29.json](evaluations/latency-plan-final-2026-09-29.json).