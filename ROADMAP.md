# Roadmap

- 0.1: single-agent preview and execution prototype.
- 0.2: engineering foundation, validated options, bounded file reads, fake-provider integration tests and platform compatibility.
- 0.3: dependency-aware scheduling and isolated worktrees.
- 0.4: context selection, shared memory and usage measurement.
- 0.5: policy routing and recoverable failures.
- 0.6: quality gates and security review.
- 1.0: validated provider support and stable interfaces.

Each milestone requires tests, documentation and review. No measured token savings or adoption claims yet.

## Public product implementation backlog

Status is incremental; a coded module is not production-ready until its acceptance tests and trust boundaries are verified.

| Sprint | Module | Open acceptance work |
|---|---|---|
| 9 | Shared memory | Retrieval and durable handoff |
| 10 | Token optimization | Opt-in pipeline file selection, measured provider usage |
| 11 | Availability | Verified quota signals, persistent exclusions |
| 12 | Quality | Trusted evidence collection and enforcement |
| 13 | Parallel execution | Dependency artifact integration and conflict review |
| 14 | Recovery | Continuation graph preview implemented; verified workspace binding, preserved handoffs and approved execution pending |
| 15 | MCP | SDK transport, discovery, invocation-bound approval, integration tests |
| 16 | VS Code | Extension Host smoke tests, packaging, execution controls and task monitoring |
| 17 | Dashboard | Read-only HTML snapshot implemented; live controls and telemetry pending |
| 18 | Provider SDK | Declarative preview registry implemented; execution adapters, capabilities and stable API pending |
| 19 | Workflow builder | Template expansion and validation implemented; interactive editor and conditional workflows pending |
| 20 | Usage analytics | Imported token counts and supplied prices implemented; live provider telemetry and dashboard integration pending |
| 21 | Security | Opt-in reduced child environment and provider authorization; sandboxing, descendant termination, audit and independent security review pending |
| 22 | Platform compatibility | Non-executing installation diagnostics; native launcher compatibility pending; macOS CI configured for PRs (results pending) |
| 23 | Benchmarks | Synthetic local harness implemented; real-provider baselines pending |
| 24 | npm distribution | Compiled local tarball and smoke tests added; CI confirmation, full type checking, registry publication pending |
| 25 | Public documentation | User guide, command reference and troubleshooting added; independent onboarding validation pending |
| 26 | Release | Candidate checklist added; independent security review, live compatibility evidence and release approval pending |

No public release before security review, live provider smoke tests and documented limitations.

## Recovery and intelligent routing follow-up
- Sprint 27: checkpoint snapshot validation, retained workspace verification and opt-in handoff record/store foundations implemented. Pipeline binding, durable run identity, approved resume and end-to-end recovery tests remain open.
- Sprint 28: advisory model ranking and caller-supplied inventory filtering using existing doctor and role policies implemented. Capability registry and advisory reasoning policy are implemented; live evidence and execution mapping remain pending. Pending: verified provider model catalogs, measured quota/cost/performance, policy-bound adapter compilation and pipeline integration. No new execution path or automatic replay. Require deterministic tests, live opt-in compatibility checks and architecture review before enabling dynamic execution.

- Sprint 28 quota and cost follow-up: caller-supplied time-bounded quota evidence and estimated per-task cost caps are integrated into advisory reasoning routing. Pending: CI verification for this branch, authenticated live telemetry, aggregate run budgets, adaptive performance evidence and provider execution integration.

- Sprint 28 performance follow-up: role-scoped historical outcome and duration scoring integrated into advisory routing. Pending CI confirmation, authenticated telemetry, reasoning-level-specific measurements and execution integration.

- Sprint 28.8: bounded advisory model switching reuses pre-launch failover classification and policy-filtered routing. Regression tests added; CI verification, trusted attempt provenance, provider-specific argument compilation and opt-in pipeline integration remain pending.

- Sprint 28.9: opt-in sequential library pipeline routing and experimental Codex argument compilation implemented with fake-runner integration tests. CI confirmation, live CLI compatibility, other provider mappings, CLI configuration and durable routing evidence remain pending.
