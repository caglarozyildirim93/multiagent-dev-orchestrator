# Product requirements

## Problem
Developers switching between coding assistants repeat context and manually coordinate handoffs.

## Target users
Individual developers and small engineering teams using authenticated local coding CLIs.

## MVP acceptance criteria
- Preview execution without invoking providers.
- Validate provider, task, context budget and timeout.
- Run an explicitly approved task with structured failure handling.
- Test deterministic behavior without paid credentials.
- Document provider and OS limitations.

## Next milestones
Dependency-aware pipelines, isolated workspaces, resumable runs, policy-based routing, usage measurement and review gates.

## Non-goals
Bypassing provider quotas, sharing credentials, automatic permission escalation, or claiming guaranteed savings.

## Success metrics
Task completion rate, elapsed time, repeated context volume, measured provider tokens when available, and review defect rate. Baselines are not yet established.
