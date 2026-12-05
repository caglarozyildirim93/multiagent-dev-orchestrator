# Security

This project is an early prototype, not a sandbox. Providers may read or modify files using their own permissions.
Do not execute untrusted tasks, repositories or provider binaries. Use trusted disposable test repositories when validating behavior; worktrees do not restrict OS permissions. Review context before sending it to a provider. Never pass secrets or private customer data.
Dry-run is the default; execution requires explicit opt-in. Do not bypass provider approval mechanisms.
Report vulnerabilities privately through GitHub private vulnerability reporting if enabled; otherwise request a private reporting channel without posting exploit details publicly.
