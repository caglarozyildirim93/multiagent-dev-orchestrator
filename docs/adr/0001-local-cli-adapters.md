# ADR 0001: Local CLI adapters

Status: accepted for the prototype.

Use local authenticated provider CLIs behind a common interface instead of storing provider credentials or implementing direct API clients. This minimizes credential handling and allows independent provider upgrades. Tradeoffs: CLI argument compatibility, platform-specific launchers and limited usage telemetry. Do not claim universal compatibility until smoke tests pass.
