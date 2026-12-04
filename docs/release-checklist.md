# Release readiness checklist

Status: experimental development branch; no release approved.

A passing synthetic or fake-provider test suite is not production certification. Every check must be tied to the exact candidate commit. Do not mark checks complete from older runs or caller assertions alone.

## Required candidate evidence

- [ ] All Linux, Windows and macOS CI jobs pass for the candidate SHA.
- [ ] Compiled tarball contents reviewed and clean offline installation smoke tests pass.
- [ ] Live opt-in smoke tests for each supported provider and OS, using a trusted disposable test repository and explicitly approved credentials.
- [ ] Independent security review; resolve blocking findings or narrow supported scope.
- [ ] Validate native launcher compatibility, timeout/cancellation limitations and restricted-environment behavior.
- [ ] Verify no secrets, private run data, prompts, or unexpected files are included in the package.
- [ ] Document supported and unsupported features and validate installation instructions.
- [ ] Complete independent code review and required GitHub checks for the candidate.
- [ ] Confirm package name availability, publisher ownership, version, license and intentional release channel.
- [ ] Obtain explicit human approval for the exact reviewed revision before changing private package metadata, tagging, merging or publishing.

## Open scope decisions

Automatic resume, dependent parallel patch integration, live MCP transport, real provider token/usage collection, dynamic quota handling, custom provider execution, full VS Code controls and live dashboard controls are incomplete. Full type checking, process descendant cleanup and OS sandboxing also remain open. A limited experimental preview may be scoped only after its supported behavior and limitations are reviewed. Do not claim a fully featured production platform until the acceptance criteria are met.

## Release mechanics

No automatic publishing workflow is configured. After all applicable checks are satisfied, the maintainer can review the package archive and choose an intentional release process. Keep the package private until that decision. Do not store registry credentials in the repository.
