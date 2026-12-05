# ADR 0002: Explicit execution and isolated writers

Status: accepted design; isolation not yet implemented.

Default to preview mode. Require explicit execution. Avoid shell interpolation and permission bypass. Future concurrent writing tasks must use separate worktrees and explicit merge review. Worktrees prevent accidental file conflicts but are not security sandboxes.
