# Troubleshooting

## Node or package installation

Use Node.js 22.6+ and npm. Run npm ci in the trusted source checkout before building the package. For local package installation, use the exact tarball path and offline installation as described in the distribution guide. Do not install an unverified registry package with a similar name.

## Provider not found

Run orchestrator doctor. It inspects absolute PATH entries and reports found, not_found or unsupported_wrapper. A found file does not prove authentication or safe execution. Install the provider using its official instructions and verify its local login separately. Windows batch and PowerShell-only launchers are not supported by the current shell-free provider execution path. Do not enable shell interpolation to work around this restriction.

## Run failed or timed out

Inspect the structured result and retained worktree. A failed dependency blocks downstream tasks. No automatic retry after an agent has started, because it may have modified files or performed external actions. Child descendants may survive cancellation; inspect them before retrying. No automatic resumption or cleanup is implemented.

## Checkpoint mismatch

Use the original task graph, configuration and committed starting revision. Checkpoints are untrusted local state; inspect retained worktree changes manually before deciding how to continue. They do not authenticate provider work.

## Usage and privacy

Character counts are not model tokens. Import actual provider-reported measurements into usage-report with user-supplied rates. Subscription cost and unknown pricing are not zero-cost evidence. Redaction is best effort. Never share records, output, prompts, local paths or API credentials without reviewing them.

## Support

Report reproducible non-sensitive issues in GitHub Issues. Include platform, Node version, revision and sanitized steps. Report security vulnerabilities through the private process in SECURITY.md, not public exploit details.
