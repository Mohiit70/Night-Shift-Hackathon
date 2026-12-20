# ASTRA · Night Shift

A refund goes through. The receipt times out. What happens when an AI support
agent tries again?

ASTRA exercises that failure against Nova, a local commerce fixture. The
independent check counts ledger entries, even if the caller only sees one
successful response. No real money or customer data is involved.

## Acceptance criteria

- One logical refund creates one ledger entry across lost acknowledgements
  and concurrent deliveries.
- Different requests against the same order can both succeed.
- A permanent decline is never retried.
- A stopped run can resume without replaying completed work.
- A passing local test is separate from the SonarQube Cloud decision.

## Development

Use Node.js 22.18+ and install the locked dependencies with `npm ci`.
The workflow SDK is `@future-agi/omega-core`. The CLI is a separate package.

This is a Night Shift hackathon project in development. Tirion with local
Qwen3 4B Instruct is the coding tool. Codex assists with architecture,
environment setup, test design, integration, debugging and documentation.
