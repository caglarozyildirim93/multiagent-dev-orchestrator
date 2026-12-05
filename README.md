# MultiAgent Dev Orchestrator

An early-stage, open-source TypeScript CLI for routing software development tasks to Claude Code, Codex, Gemini CLI, or OpenCode through a common interface.

**Documentation:** [User guide and command reference](docs/index.md) · [Release readiness checklist](docs/release-checklist.md)

## Why?

Developers using multiple coding assistants need a simple, provider-independent way to route tasks and control the amount of reference context supplied to each agent.

## Quick start

Requires Node.js 22.6+ and, for execution, the selected provider's installed and authenticated CLI.

```sh
git clone https://github.com/caglarozyildirim93/multiagent-dev-orchestrator.git
cd multiagent-dev-orchestrator
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm start -- claude "Review this project"
```

The default mode prints the proposed command without running it. Add `--execute` to invoke the agent. Optionally add `--context path/to/file` to include up to 4,000 characters of reference context.

## Configuration (development branch)

Copy orchestrator.example.json to a local configuration file and explicitly pass its path:

```sh
npm start -- role:review "Review this project" --config orchestrator.example.json
```

Role preferences are ordered, user-configurable choices, not benchmark rankings. Explicit CLI limits override configuration defaults. Provider selection does not detect live quota or automatically retry execution. Configuration cannot enable execution; pass --execute explicitly. Do not use untrusted configuration or context files.

## Dependency planning (development branch)

```sh
npm start -- plan-tasks tasks.example.json --config orchestrator.example.json
```

The planner validates task IDs, roles and dependency references, rejects cycles, and groups independent tasks into deterministic waves with configured providers. This command only previews a user-authored task graph: it does not decompose arbitrary goals, execute tasks, share outputs or permit concurrent writes.

## Experimental sequential execution (development branch)

Preview the graph with plan-tasks first. Only for trusted tasks, trusted repositories and installed authenticated provider CLIs:

```sh
npm start -- run-tasks tasks.example.json --execute --config orchestrator.example.json
```

One dedicated detached Git worktree is created from committed HEAD for the entire run. Tasks run sequentially, so later tasks can see earlier file changes. Successful dependency stdout is passed as bounded, untrusted reference context to downstream providers; review tasks and avoid secrets. No automatic merge or cleanup occurs. Inspect the workspace path in the result before manually removing it. Uncommitted source changes are not included. Provider launchers, descendant termination and live credentials remain unverified; worktrees are not security sandboxes. This feature can consume provider subscription/API usage.

## Context preview and local run records

`npm start -- preview-context "Review payment" 4000` previews a bounded selection of tracked source files ranked by filename overlap. It does not invoke an AI provider. Common sensitive paths, symlinks, large files and duplicate redacted contents are excluded. Review the output before sharing: masking is incomplete, and tracked files can still contain confidential data. File selection is not automatically injected into the pipeline yet.

Add `--record <directory>` to run-tasks to save versioned task and process metadata locally after a run. Choose a directory outside the repository; never commit private run records. No raw prompts, outputs or workspace paths are recorded. This is not a resume mechanism. Character counts are not model token counts.

## Conservative provider failover

Add `--failover` to `run-tasks` to allow the next configured provider only after a confirmed pre-launch missing-executable error (ENOENT). No automatic retry after a nonzero exit, timeout, cancellation or suspected quota error. An in-memory availability registry supports caller-supplied quota/maintenance exclusions and expiry, but does not query live subscription usage. No quota bypass, permission escalation or automatic replay of possibly modified files. Provider attempts are recorded in execution summaries.

## Quality policy foundation

The development branch includes a library-level quality evaluator. Required tests, independent provider review and human approval must refer to the same exact commit. This evaluator does not authenticate evidence, execute a security scan or enforce GitHub branch rules. No merge is performed. See `docs/adr/0003-quality-evidence.md`.

## Experimental parallel execution

`npm start -- run-parallel tasks.json --execute --concurrency 2 --config orchestrator.example.json`

Only independent tasks (no dependencies) are accepted. Each task receives its own detached worktree from the same committed HEAD. Concurrency is explicitly bounded to 1–16 processes; use a small value to limit simultaneous provider usage. Results include workspace paths for human review. No automatic patch propagation, merging, cleanup or failover in this mode. Use run-tasks for dependent tasks. Worktrees are not security sandboxes.

## Experimental checkpoints

Add `--checkpoint <private-directory>` to `run-tasks` to write local task-state snapshots before and after each task. Use `inspect-checkpoint <state.json> <tasks.json> [--config <path>]` to preview completed, uncertain and not-started tasks against the same committed HEAD and configuration. Use `plan-recovery <state.json> <tasks.json> [--config <path>] [--ack <task-id>]...` to preview a continuation graph that excludes completed tasks. Acknowledge each uncertain task only after manually reviewing its effects. Verify and preserve completed work separately: neither command restores files, binds an existing workspace, retains prior stdout or authorizes execution. No automatic resume, replay or workspace restoration is performed. Keep checkpoint directories outside source control; task identifiers and a graph fingerprint remain in the records. Retain worktrees independently for manual recovery.

## MCP policy preview

`npm start -- preview-mcp mcp.example.json` validates a user-owned server registry and displays allowed tool names without starting servers. Tools are denied by default. The policy library requires explicit caller approval as well as a matching allowlist. No MCP transport or live tool execution is implemented yet. Do not store credentials in server arguments. See ADR 0004.

## VS Code extension preview

See [extension setup](extensions/vscode/README.md) to run the experimental Explorer panel and command palette integration in the Extension Development Host. It previews task graphs and MCP policy using a user-selected trusted checkout and Node executable; no provider execution or Marketplace distribution yet.

## Local dashboard snapshot

Generate a local HTML report from private run metadata created with `--record`:

```sh
npm start -- dashboard ../run-records ../orchestrator-report.html
```

Open the resulting HTML file in a browser. The report is read-only and has no HTTP server, scripts, agent execution or remote access. It shows task status, provider, process duration and character totals. At most 200 matching run directories are scanned in name order, then valid records are sorted by date. The output must be a new file; regenerate to another filename for updated data. Keep reports private: task IDs may reveal project details. Token and cost telemetry are not yet available.

## Experimental provider SDK

See [provider descriptor SDK](docs/provider-sdk.md) for registering custom command descriptors and generating preview argument vectors. Custom provider execution and package distribution are not supported yet.

## Reusable workflows and imported usage reports

```sh
npm start -- build-workflow workflow.example.json workflow-values.example.json generated-tasks.json
npm start -- plan-tasks generated-tasks.json
npm start -- usage-report usage.example.json pricing.example.json
```

The workflow builder substitutes explicitly declared string parameters into goal fields only, validates the graph and writes a new task file without executing agents. Review the expanded goals before execution. Existing files are not overwritten. Usage reports aggregate caller-imported token measurements by provider/model and estimate USD cost using caller-supplied rates per million tokens. Missing rates yield an unknown total, not zero cost. The example counts and rates are fictional. Subscription fees, cache discounts, live prices and provider telemetry are not collected automatically.

## Reduced environment (experimental)

Append `--restricted-env` as the final argument to `run-tasks` or `run-parallel` to launch providers with a reduced environment. The default remains inherited environment for compatibility. Restricted mode excludes API keys, arbitrary secrets, and common injection variables; it retains operating-system paths and home directories. Library callers may explicitly request selected provider API-key forwarding. Git subprocesses and single-agent commands do not use the restricted environment yet. No filesystem or network sandbox is provided; local authentication files may remain accessible. Timeouts bound direct-child termination and output-pipe waiting; detached descendants may survive. See ADR 0005.

## Installation diagnostics

Run `npm start -- doctor` to inspect Node.js version, OS, architecture, Git and the four provider launchers on absolute PATH entries. This does not execute providers or check authentication. On Windows, batch/PowerShell-only launchers are reported as unsupported; use a trusted native launcher where available. A found file is not proof of executable compatibility. Paths may contain local usernames; review before sharing diagnostics.

## Synthetic benchmarks

Run `npm run benchmark -- 5 100` to measure planning, context construction and scheduler overhead locally. No AI provider is invoked. See [benchmark methodology](docs/benchmark.md). The results are not evidence of real token savings or AI throughput.

## Local package installation

See [local package distribution](docs/distribution.md) for building, packing and installing the experimental CLI in a disposable directory. The package uses compiled JavaScript and remains private to prevent accidental registry publication.

## Safety and limitations

Review prompts before execution. Do not include credentials or confidential data. Agents inherit the current working directory and their own permissions. This tool is not a sandbox. Context truncation is character-based, not token-based. Actual token savings, provider compatibility and Windows launcher behavior have not yet been validated. Sequential pipeline execution is experimental; independent-task parallel execution is experimental; dependent parallel integration remains planned.

## Status

Early prototype (0.1.0). See [roadmap](ROADMAP.md). Contributions and feedback are welcome.
