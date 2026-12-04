# Changelog

## Unreleased
- Add explicit recovery graph preview that excludes completed tasks and requires acknowledgement of uncertain tasks; no automatic execution or workspace restoration.
- Add user documentation index, quick start, command reference, troubleshooting and release evidence checklist; run macOS CI on pull requests. Keep package private and publication disabled.
- Prepare private compiled JavaScript npm package, explicit distribution file allowlist and offline local tarball installation smoke tests. No registry publication.
- Add synthetic local planner, context and scheduler benchmarks with bounded sample counts, reproducible inputs and methodology documentation.
- Add non-executing installation diagnostics with Windows wrapper detection and platform tests.
- Add explicit provider authorization and opt-in reduced child environments for sequential and parallel runs; bound output-pipe waiting after cancellation or timeout. No sandbox or guaranteed descendant termination.
- Add reusable workflow templates, graph validation and exclusive task-file export.
- Add imported token usage and user-supplied price aggregation with explicit unknown-cost reporting; no automatic billing or telemetry.
- Add experimental declarative provider SDK registry and preview compatibility tests. Custom providers cannot yet execute through pipelines.
- Add read-only local run dashboard HTML export and metadata validation tests; no network service or live execution controls.
- Add experimental VS Code Explorer commands and bounded local CLI preview adapter, with Node-side integration tests. No Marketplace release or provider execution.
- Add MCP server registry and deny-by-default tool policy, preview CLI and tests. Track public product acceptance backlog; no live MCP transport yet.
- Add opt-in sequential checkpoint snapshots and read-only recovery preview bound to task/config fingerprint and base commit. No automatic replay or restoration.
- Add opt-in independent-task parallel execution with one retained worktree per task, bounded concurrency and integration tests. Reject dependencies until safe patch propagation is implemented.
- Add revision-bound quality policy with fail-closed required checks, independent review, blocking findings and explicit human approval; deterministic policy tests. Evidence collection and enforcement remain future work.
- Add provider availability registry with optional expiry and opt-in pre-launch missing-executable failover; record actual provider attempts. No live quota detection or replay of started tasks.
- Add opt-in tracked-file context preview with bounded reads, sensitive path filtering and within-selection content deduplication. Add explicit CLI metadata recording. No automatic file injection or measured token savings.
- Add budgeted dependency context, best-effort credential masking, character metrics and opt-in local metadata writer with tests. No token savings claim or automatic resumption.
- Add opt-in sequential pipeline with a retained dedicated worktree, bounded dependency-output handoff, structured process summaries and fake-provider integration tests.
- Add asynchronous process runner with bounded output, direct-child timeout and cancellation, and local Node subprocess tests. No provider credentials required.
- Add local Git worktree manager and disposable-repository isolation tests; preserve dirty worktrees for review.
- Add dependency-aware execution scheduler with bounded concurrency, blocked dependents and cooperative cancellation; fake-runner tests only.
- Add strict JSON configuration, role-based routing and dependency graph preview with cycle detection.
- Define architecture, product requirements, contributor rules and security boundaries.
- Record initial architectural decisions.
- Add validated execution options and deterministic tests.

## 0.1.0
- Initial single-agent routing prototype, dry-run, bounded reference context and CI configuration.
