# VS Code preview extension (experimental)

Open this extension folder in VS Code and press F5 using the supplied launch configuration. In the Extension Development Host open a trusted local workspace, then use the MultiAgent Orchestrator section in Explorer or the Command Palette. Select a trusted orchestrator source checkout, a local Node.js 22.6+ executable and a task or MCP JSON file. Confirm the explicit preview dialog.

The extension runs only plan-tasks and preview-mcp, never --execute. Results appear in the Output channel, not an HTML webview. Cancellation and output size are bounded for the preview process. Task goals may appear in local output; avoid secrets. No telemetry is sent by this extension. It executes code from the selected checkout, which must be trusted; this is not a sandbox.

No VSIX or Marketplace release yet. Extension Host behavior requires manual smoke testing; Node-side preview integration is covered by repository tests. Task execution, live dashboard and checkpoint management remain future work.
