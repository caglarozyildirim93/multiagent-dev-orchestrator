# ADR 0004: MCP trust boundary

Status: policy foundation only.

A user-owned server registry validates local process descriptors and exact tool allowlists. Tool access is denied by default and requires explicit approval in addition to the allowlist. Discovery metadata is untrusted. Server configuration is not proof that a server or tool is safe.

This module performs no network calls, process launches, MCP negotiation or tool invocation. The boolean approval argument is a trusted caller assertion, not authenticated user consent. Future transport must use a maintained MCP SDK, validate arguments, bind approval to exact invocation and server identity, enforce time and output limits, and avoid ambient credentials where possible. Never auto-install a server or interpret agent output as approval.

No shell interpolation, wildcard tool permission or automatic credential sharing.
