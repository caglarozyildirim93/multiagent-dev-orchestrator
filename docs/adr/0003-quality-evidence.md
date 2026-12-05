# ADR 0003: Revision-bound quality evidence

Status: accepted foundation.

Require explicit named checks, a review from a provider different from every listed author, zero blocking findings and explicit human approval for the exact revision. Missing, duplicate, stale or failed required checks block eligibility.

The policy evaluator consumes caller-supplied metadata. It does not authenticate the reviewer or approver, verify test provenance, scan vulnerabilities or enforce GitHub protection. Provider output must never be treated as authorization. Trusted CI and authenticated review adapters are future integration work. No automatic merge.

Public distribution requires documented trust boundaries, supported platform checks, reproducible installation and a security reporting process.
