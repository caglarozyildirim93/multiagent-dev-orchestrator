# Quick start

## Prerequisites

Node.js 22.6 or newer, npm, Git for worktree features, and separately installed and authenticated provider CLIs for actual execution. Preview commands do not require provider accounts.

Use the development branch in a trusted checkout. It is experimental and may change.

```sh
git clone -b feature/engineering-foundation https://github.com/caglarozyildirim93/multiagent-dev-orchestrator.git
cd multiagent-dev-orchestrator
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm start -- doctor
npm start -- claude "Review a sample project"
```

The last command prints an argument vector; it does not invoke Claude. Review preview output locally; it can contain task goals.

## Plan a workflow

```sh
npm start -- plan-tasks tasks.example.json --config orchestrator.example.json
```

The graph has named tasks, roles and dependencies. A role is a routing preference configured by the user, not an automatic decomposition or model-quality ranking. Copy the example files to a private project location and review the goals before execution.

## Execute a trusted project

Run the installed orchestrator command from the target repository, not from the orchestrator source checkout, unless you intend to change the orchestrator itself. See [local installation](distribution.md) to install a tarball. Use absolute paths for task and configuration files when working in another repository.

```sh
orchestrator plan-tasks /absolute/path/tasks.json --config /absolute/path/config.json
orchestrator run-tasks /absolute/path/tasks.json --execute --config /absolute/path/config.json
```

On Windows substitute valid Windows paths and quote paths containing spaces. If using a project-local installation, use npm exec --offline -- orchestrator instead of a global command. The pipeline creates a dedicated worktree from committed HEAD. Uncommitted source changes are not included. Later tasks share earlier edits in sequential mode. Successful execution is not proof of correctness. Review the retained workspace and test changes independently; no automatic merge or cleanup occurs.

For parallel mode, remove task dependencies and review each retained worktree separately. Use a low concurrency setting to avoid surprising provider usage.

Keep records, checkpoints, prompts and reports outside source control. Do not execute untrusted tasks or repositories. An isolated worktree does not limit the provider's OS permissions.
