# ADR 0005: Reduced child-process environment

Status: experimental opt-in control.

The restricted environment retains selected operating-system variables and excludes other inherited variables. It can optionally include the selected provider's explicitly named API key at library level; CLI restricted mode excludes API keys. No automatic cross-provider credential forwarding. Existing local authentication may still work via home directories, but live compatibility is not verified.

This reduces ambient environment exposure only. It is not a sandbox or network restriction: processes can read user files, use installed credentials, invoke tools, or alter Git configuration under their own privileges. Git operations and extension hosts are outside this control. Worktrees are not security boundaries. Only trusted tasks, repositories and executable installations may be used.

Timeout/cancellation should terminate the direct child and bound the wait for inherited output streams. Detached descendants may survive; users must inspect before replaying work.
