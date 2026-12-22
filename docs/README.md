# Wayline documentation

Start with the document that matches what you need. Planned documents are tracked under goal G10 in [ROADMAP.md](../ROADMAP.md).

## Getting started

| Document | Use it to |
| --- | --- |
| [START_HERE.md](../START_HERE.md) | Install and run the app for the first time |
| [README.md](../README.md) | Understand features, setup, architecture, security boundaries and known gaps |
| [CORE_LAUNCH.md](CORE_LAUNCH.md) | Run the Boston pilot with local routing, and back up or restore its data |

## Technical reference

| Document | Use it to |
| --- | --- |
| [reference/API.md](reference/API.md) | Look up any HTTP endpoint: method, access, limits and error codes |
| [reference/openapi.json](reference/openapi.json) | Load the OpenAPI 3.1 contract into a client generator or API tool (also served at `/api/openapi.json`) |
| [reference/CONFIGURATION.md](reference/CONFIGURATION.md) | Look up any environment variable: default, effect and where it is read |
| [WORKFLOW_API.md](WORKFLOW_API.md) | Follow the conversation, protected booking, recovery and monitoring sequences |
| [adr/](adr/README.md) | Read why the main architectural choices were made (eight decision records) |
| [FREE_STACK.md](FREE_STACK.md) | See which open-data services Wayline can use and their limits |

## Features and status

| Document | Use it to |
| --- | --- |
| [TEXT_WAYLINE.md](TEXT_WAYLINE.md) | Use named trips, stable SMS choices, reached-location recovery and per-trip alerts |
| [FEATURE_STATUS.md](FEATURE_STATUS.md) | Check the status of all 105 requested features and each dated checkpoint |
| [ORIGINAL_REQUIREMENTS.md](ORIGINAL_REQUIREMENTS.md) | Read the complete original feature request |
| [WORKSPACE_COMPLETION.md](WORKSPACE_COMPLETION.md) | See what the 11 September workspace pass delivered |
| [MULTIMODAL_IMPLEMENTATION.md](MULTIMODAL_IMPLEMENTATION.md) | See the 12 September flight comparison and multimodal work |
| [CONVERSATIONAL_WORKSPACE_IMPLEMENTATION.md](CONVERSATIONAL_WORKSPACE_IMPLEMENTATION.md) | See the conversational trip workspace milestones |

## AI assistant

| Document | Use it to |
| --- | --- |
| [LOCAL_LLAMA_REPORT.md](LOCAL_LLAMA_REPORT.md) | Review measured model accuracy, latency and acceptance results |
| [TRAVELER_WORKFLOW_COVERAGE.md](TRAVELER_WORKFLOW_COVERAGE.md) | See each assistant action and the tests that cover it |
| [evaluations/](evaluations/) | Inspect the raw evaluation reports behind those documents |

## Providers and integrations

| Document | Use it to |
| --- | --- |
| [PROVIDER_READINESS.md](PROVIDER_READINESS.md) | See what Duffel, FlightAware, Distribusion and checkout providers need before going live |
| [CHECKPOINT.md](CHECKPOINT.md) | Read the historical 8 September validation record |

## Design

| Document | Use it to |
| --- | --- |
| [application-theme.md](application-theme.md) | Understand the coastal visual theme and its assets |
| [prototype.md](prototype.md) | Run and review the design prototype |

## Project memory

| Document | Use it to |
| --- | --- |
| [AGENTS.md](../AGENTS.md) | Follow the working protocol for people and coding agents |
| [HANDOFF.md](../HANDOFF.md) | See where the last session stopped, known limits and decisions |
| [ROADMAP.md](../ROADMAP.md) | See every goal, sub-goal and task, or browse it at [roadmap/index.html](roadmap/index.html) |
| [agent-memory-kit/](agent-memory-kit/README.md) | Read about the memory kit and its templates |

## History

Plans and reviews kept for the record. They describe earlier states of the code, not current behaviour.

| Document | Use it to |
| --- | --- |
| [history/CONVERSATIONAL_TRIP_WORKSPACE.md](history/CONVERSATIONAL_TRIP_WORKSPACE.md) | Read the 12 September plan that made the chat trip workspace the main feature (S01–S08) |
| [history/CHEAPEST_MULTIMODAL_TRAVEL_PLAN.md](history/CHEAPEST_MULTIMODAL_TRAVEL_PLAN.md) | Read the flight, ground pricing and recovery plan behind packages C01–C12 |
| [history/REVIEW_2026-09-12.md](history/REVIEW_2026-09-12.md) | Read the 12 September repository review and findings N01–N06 |

## Original materials

[original/](original/README.md) keeps the first README, START_HERE and FREE_STACK files unchanged.

- [SMS pilot and complete texting roadmap](SMS_PILOT.md): phone linking, consent, shared conversations, delivery behavior, tracking and all 43 proposal capabilities.
