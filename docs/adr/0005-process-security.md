# ADR 0005: Process security boundaries

Status: experimental implementation.

Provider execution requires explicit opt-in and a configured provider allowlist. Sequential and independent parallel pipelines can opt into a reduced child environment. It retains selected operating-system paths and home directories and omits API keys by default. Library callers can explicitly request provider-specific key forwarding. Single-agent execution and Git subprocesses do not yet use this restriction.

No shell interpolation or unrestricted permission flags are supplied. A trusted PATH and trusted local executables are required. The process runner bounds output and timeout escalation but does not guarantee termination of descendant processes. Worktrees and reduced environments are not operating-system sandboxes. Providers can still access files, local authentication, and networks allowed by their own permissions.

Independent review, full process-tree termination, credential isolation and permission enforcement remain release blockers.
