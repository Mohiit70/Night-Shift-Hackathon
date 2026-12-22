# ASTRA morning report · night-1797945923740-3

Lost receipt recovery

## Regression checks
- Before: 6 tests (4 passed, 2 failed)
- After: 6 tests (6 passed, 0 failed)

## Local verification · verified
Candidate matches 1da82d2a5e2a42fc2015f24ac94ee6a6192601a6 · https://github.com/Mohiit70/Night-Shift-Hackathon/runs/156636521591

## Timeline (UTC)
- 2026-12-22T14:55:23.931Z · scout · started
- 2026-12-22T14:55:23.935Z · scout · completed
- 2026-12-22T14:55:23.944Z · reproduce · started
- 2026-12-22T14:55:24.166Z · reproduce · completed
- 2026-12-22T14:55:24.190Z · diagnose · started
- 2026-12-22T14:55:34.820Z · diagnose · completed

    The issue arises because concurrent redeliveries or partial refunds could lead to duplicate payments due to missing idempotency checks; a safe fix is to ensure each request includes a unique, stable idempotencyKey that the bank uses to deduplicate requests, preventing double processing.

- 2026-12-22T14:55:34.835Z · repair · started
- 2026-12-22T14:59:25.054Z · repair · completed

    nova/refund.js → idempotencyKey: request.requestId,

- 2026-12-22T14:59:25.068Z · verify · started
- 2026-12-22T14:59:25.203Z · verify · completed
- 2026-12-22T14:59:25.237Z · brief · started
- 2026-12-22T14:59:30.166Z · brief · completed

    Nova local tests passed before repair: 4 of 6. After repair: 6 of 6. Repair completed by Tirion.

- 2026-12-22T14:59:30.196Z · gate · started
- 2026-12-22T14:59:31.330Z · gate · completed
