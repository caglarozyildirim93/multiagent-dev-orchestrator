# Architecture

Status: experimental foundation with a sequential multi-task CLI pipeline.

## Boundaries
- CLI: parse and validate requests; default to dry-run.
- Planner: pure task and context transformations; no filesystem or network access.
- Provider adapters: map normalized requests to provider-specific arguments; never silently elevate permissions.
- Executor: explicit execution, bounded runtime, structured outcomes. Process runner captures bounded stdout/stderr, exit codes and elapsed time; timeout and cancellation target the direct child only. Pipeline invokes configured local CLI commands; live provider compatibility remains unverified.
- Scheduler core: dependency DAG, cycle detection, bounded concurrency and cooperative cancellation via an injected runner. Sequential pipeline integrates the scheduler and workspace manager; independent-task parallel execution uses separate worktrees and a bounded scheduler. Dependent parallel execution and patch integration remain future work.
- Workspace manager foundation: separate detached worktrees from a pinned committed HEAD, refusing cleanup of changed or newly committed worktrees. A sequential pipeline shares one detached worktree and retains it for human review; automatic merging is not implemented.
- Context foundation: bounded dependency handoffs, duplicate removal, best-effort credential masking and character metrics. Opt-in file context preview ranks tracked source paths by keyword overlap, bounds reads and deduplicates masked contents by SHA-256 within a selection. Pipeline file injection, persistent caching and measured token budgets remain future work.
- Persistence foundation: opt-in versioned local run metadata writer excludes raw prompts, outputs and workspace paths. CLI supports explicit --record for completed run metadata; optional sequential checkpoints record task transitions, graph/config fingerprint and base commit. Read-only recovery inspection validates matching inputs; recovery planning excludes completed tasks and requires acknowledgement of uncertain tasks. Verified workspace restoration and actual resumption remain future work.

- Provider availability: explicit in-memory exclusions with expiry and role-constrained selection; opt-in failover only on confirmed pre-launch ENOENT. Live quota detection and persistent availability remain future work.

- MCP foundation: validated local server registry, exact tool allowlists, explicit approval policy and discovery-result filtering. Transport, invocation-bound consent and agent integration remain future work.

- VS Code preview extension: trusted local workspace and explicit confirmation, user-selected absolute Node executable and source checkout, shell-free bounded preview subprocess, structured JSON output. No provider execution or live orchestration UI yet.

- Local dashboard: bounded read-only parsing of versioned run metadata and standalone escaped HTML snapshots. No network listener, writes to run state, or live execution controls.

- Provider SDK foundation: declarative immutable command descriptor registry, built-in preview compatibility and custom argument-vector previews. No plugin execution or dynamic pipeline routing yet.

- Workflow templates: versioned declarative goal interpolation, strict parameter validation and dependency graph compilation. No evaluation or implicit execution.
- Usage analytics: imported token measurements and user-supplied per-model USD rates, duplicate rejection and explicit missing-price coverage. Live provider telemetry remains future work.

- Process security: explicit provider allowlist and opt-in reduced environment in sequential/parallel pipelines. Timeout escalation bounds output-pipe waiting, but does not guarantee descendant termination. No OS sandbox. See ADR 0005.

- Benchmark harness: bounded synthetic planner, context and scheduler measurements with warmup, samples and percentile reporting; no real-provider calls.

- Distribution foundation: TypeScript transpilation with relative import rewriting, private npm manifest with explicit file allowlist and local tarball installation smoke test. No registry publication.

## Execution contract
A task has an ID, goal, provider, dependencies, workspace and budget. A run transitions pending -> running -> succeeded/failed/cancelled. A failed dependency blocks downstream tasks. Retry only classified transient failures and never replay side effects without approval.

## Quality gates
A pure revision-bound quality policy checks required test evidence, independent provider review, zero blocking findings and explicit human approval. Evidence authentication, actual review execution and branch protection are not implemented. See ADR 0003.

Unit tests, fake-provider integration tests, OS matrix, real-provider opt-in smoke tests and independent review. No claim of token savings without baseline measurements.

## Model routing and recovery integration boundaries
- Model routing is advisory: pure ranking consumes caller-supplied normalized evidence; unknown metrics use neutral priors and are labeled. Discovery composes existing doctor launcher diagnostics, configured role/provider allowlists and explicit availability exclusions. Launcher detection does not establish authentication or model entitlement. Live catalog discovery, capability validation, model-specific argument compilation and execution integration remain pending. Preserve explicit authorization and pre-launch-only failover; no automatic replay after execution begins.
- Handoff persistence foundation: explicit opt-in, bounded masked immutable local records with SHA-256 corruption detection, not authentication or encryption. Trusted local filesystem only. Workspace verification is read-only; pipeline persistence, binding handoff references to checkpoint identity and approved resume remain pending. Default metadata remains output-free.

- Model capability registry validates immutable caller-supplied records keyed by provider and model, including context token capacity, normalized reasoning levels, tool and structured-output support, source and optional evidence timestamp. Optional discovery requirements exclude missing or insufficient capabilities before advisory ranking. Source labels are not authenticated evidence; no freshness enforcement or provider-specific argument mapping yet. Context tokens are separate from existing character budgets. Existing execution and checkpoint contracts remain unchanged.

- Reasoning policy composes capability-aware discovery and ranking using explicit caller-supplied complexity, risk and optional maximum effort. Architecture and review have a medium floor; critical risk requires extra-high. Select the least supported normalized level within the allowed interval per eligible model, or return no recommendation. These are advisory ordinal levels, not measured token budgets. No prompt classification, provider argument mapping, automatic execution or quota guarantees.

- Quota and cost evidence compose with advisory reasoning routing before recommendation. Quota snapshots are caller-supplied and time-bounded; only fresh observed zero balances exclude a candidate. Estimated or stale balances do not establish availability. Cost policy reuses usage pricing with explicit estimated token counts and per-task USD caps; unknown rates are excluded unless explicitly allowed. These estimates are not subscription bills or spend reservations. Preserve provider allowlists, capability requirements, reasoning floors and existing quota exclusions. No live collection or execution changes.

- Adaptive performance routing derives role-scoped success and speed scores from bounded, caller-imported outcome evidence. Stale and cancelled samples are excluded; failed reviews count against success. Minimum sample thresholds and a neutral four-observation prior reduce small-sample bias. This is advisory only, not authenticated telemetry; no changes to execution authorization, quota or cost eligibility.

- Model switching preview consumes a fresh reasoning-routing result, reuses canFailover, excludes all models of a provider after a confirmed pre-launch ENOENT, and bounds attempts. Explicit opt-in is required for fallback; any other unsuccessful process outcome requires review. No process launch, model flag compilation or automatic replay. Callers must refresh routing evidence before selection.

- Sequential pipeline supports explicit trusted library routing configuration per task. Reuses reasoning and switching previews, current provider exclusions, role authorization and existing process runner. Experimental model command compiler supports Codex only; other mappings fail closed. Selected model and reasoning are recorded in process summaries. No change to default routing, CLI configuration, parallel pipeline, checkpoint schema or automatic replay policy. Live CLI support, aggregate budgets and checkpoint binding remain unverified.
