# Architecture

Status: experimental foundation with a sequential multi-task CLI pipeline.

## Boundaries
- CLI: parse and validate requests; default to dry-run.
- Planner: pure task and context transformations; no filesystem or network access.
- Provider adapters: map normalized requests to provider-specific arguments; never silently elevate permissions.
- Executor: explicit execution, bounded runtime, structured outcomes. Process runner captures bounded stdout/stderr, exit codes and elapsed time; timeout and cancellation target the direct child only. Pipeline invokes configured local CLI commands; live provider compatibility remains unverified.
- Scheduler core: dependency DAG, cycle detection, bounded concurrency and cooperative cancellation via an injected runner. Sequential pipeline integrates the scheduler and workspace manager; parallel real-provider execution remains future work.
- Workspace manager foundation: separate detached worktrees from a pinned committed HEAD, refusing cleanup of changed or newly committed worktrees. A sequential pipeline shares one detached worktree and retains it for human review; automatic merging is not implemented.
- Future context engine: relevant file selection, redaction, provenance and measured token budgets.
- Future persistence: versioned local run records without secrets or raw prompts by default.

## Execution contract
A task has an ID, goal, provider, dependencies, workspace and budget. A run transitions pending -> running -> succeeded/failed/cancelled. A failed dependency blocks downstream tasks. Retry only classified transient failures and never replay side effects without approval.

## Quality gates
Unit tests, fake-provider integration tests, OS matrix, real-provider opt-in smoke tests and independent review. No claim of token savings without baseline measurements.
