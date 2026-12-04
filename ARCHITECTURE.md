# Architecture

Status: proposed foundation; the current implementation is a single-agent CLI.

## Boundaries
- CLI: parse and validate requests; default to dry-run.
- Planner: pure task and context transformations; no filesystem or network access.
- Provider adapters: map normalized requests to provider-specific arguments; never silently elevate permissions.
- Executor: explicit execution, bounded runtime, structured outcomes. Process runner captures bounded stdout/stderr, exit codes and elapsed time; timeout and cancellation target the direct child only. Provider integration is not yet enabled.
- Scheduler core: dependency DAG, cycle detection, bounded concurrency and cooperative cancellation via an injected runner. Real provider execution and scheduler/workspace integration remain future work.
- Workspace manager foundation: separate detached worktrees from a pinned committed HEAD, refusing cleanup of changed or newly committed worktrees. Integration and explicit merge review remain future work.
- Future context engine: relevant file selection, redaction, provenance and measured token budgets.
- Future persistence: versioned local run records without secrets or raw prompts by default.

## Execution contract
A task has an ID, goal, provider, dependencies, workspace and budget. A run transitions pending -> running -> succeeded/failed/cancelled. A failed dependency blocks downstream tasks. Retry only classified transient failures and never replay side effects without approval.

## Quality gates
Unit tests, fake-provider integration tests, OS matrix, real-provider opt-in smoke tests and independent review. No claim of token savings without baseline measurements.
