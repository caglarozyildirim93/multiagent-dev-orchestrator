# Local package distribution (experimental)

Requires Node.js 22.6+. From a trusted checkout of the development branch:

```sh
npm test
npm pack --dry-run
npm pack
```

Inspect the listed contents before creating or sharing the tarball. The package includes the CLI entry point, source, documentation and selected examples. The package remains private to prevent accidental npm publication. No registry release has been made.

Install the locally generated tarball in a disposable directory using npm install with its exact local path, then run the installed binary with npx --no-install orchestrator doctor. Preview is the default. Provider execution requires explicit approval and separately installed authenticated provider tools.

The npm CLI wrapper uses Node's own executable and separate arguments without shell interpolation. Windows-generated npm shims and real provider launchers still require compatibility verification. A tarball can be installed locally despite private package metadata; this is not a security boundary.

Release requires reviewed security and compatibility evidence, an intentional version and publisher decision, and explicit publication approval.
