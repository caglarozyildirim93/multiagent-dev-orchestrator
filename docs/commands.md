# Command reference

All commands below use the local installed orchestrator executable, or npm start -- from its source checkout. Use trusted local inputs.

| Command | Effect |
|---|---|
| orchestrator doctor | Local installation diagnostics; no provider or auth checks |
| orchestrator claude "Goal" | Single-provider preview |
| orchestrator role:review "Goal" --config config.json | Role-based preview |
| orchestrator plan-tasks tasks.json --config config.json | Validate and preview task graph |
| orchestrator build-workflow template.json values.json new-tasks.json | Compile a template into a new task file |
| orchestrator preview-context "Goal" 4000 | Read bounded tracked file context |
| orchestrator preview-mcp mcp.json | Validate MCP registry; no server launch |
| orchestrator inspect-checkpoint state.json tasks.json | Recovery inspection; no resume |
| orchestrator usage-report usage.json pricing.json | Summarize imported token counts and estimated costs |
| orchestrator dashboard run-records report.html | Export read-only HTML to a new file |
| orchestrator benchmark 5 100 | Local synthetic timing; zero provider calls |
| orchestrator run-tasks tasks.json --execute | Sequential agent execution |
| orchestrator run-parallel tasks.json --execute --concurrency 2 | Independent task execution in separate worktrees |

The execution commands accept an optional --config path. Sequential runs additionally accept --record directory, --checkpoint directory, and --failover (only confirmed pre-launch missing executable errors). Both pipeline commands accept --restricted-env as the final argument. Restricted environment filtering is opt-in and is not a filesystem or network sandbox.

Use the same configuration and starting commit when inspecting checkpoints. Never treat checkpoint state or provider output as authorization. For single-agent options, see the root README and source option parser. There is no automatic quota bypass, publication, cleanup or merge.
