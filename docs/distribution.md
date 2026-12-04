# Local package distribution (experimental)

Requires Node.js 22.6+ and npm. From a trusted development branch checkout:

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run test:pack
npm pack --dry-run
npm pack
```

The TypeScript 5.8.3 development compiler emits JavaScript into dist using relative import extension rewriting. The build uses noCheck (transpilation, not type checking). No runtime dependencies are required. npm pack runs the build; the files allowlist includes compiled JavaScript, CLI wrapper, selected examples and documentation. Inspect the contents before sharing. Never publish private run records.

Install the generated tarball in a disposable directory with npm install --offline --ignore-scripts --no-audit --no-fund <absolute-path-to-tarball>, then run the locally installed binary with npm exec --offline -- orchestrator doctor. Preview is default. Provider execution needs explicit approval and separately installed authenticated provider CLIs.

The package remains private. No npm registry release or publisher claim has been made. The pack smoke test installs into a temporary directory and checks the compiled entry point, preview and doctor without AI calls. It checks the generated platform shim and invokes the installed CLI through npm exec in offline mode. Live provider compatibility and registry distribution remain pending.

The development compiler is locked to a version and registry integrity hash. Full type checking remains follow-up work. Release requires reviewed security and compatibility evidence, an intentional version and publisher decision, and explicit publication approval.
