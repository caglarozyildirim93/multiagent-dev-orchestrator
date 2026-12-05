# Synthetic local benchmarks

Run npm start -- benchmark 5 100 with Node.js 22.6 or newer. This measures planning, context construction and fake-runner scheduler overhead on deterministic synthetic inputs. Each measurement performs a warmup and reports raw samples, lower median and nearest-rank p95. No fixed time threshold is asserted in CI, because runner performance varies.

Record OS, architecture, Node version, revision, task count and iteration count when comparing runs. The reported character counts are not tokens. This benchmark does not measure real agent throughput, subscription consumption, model quality, or token savings. Provider calls are zero.

For real-provider evaluation, use a trusted disposable repository, a fixed task suite, identical model settings and explicit execution approval. Collect provider-reported usage independently. Do not publish prompts or credentials.
