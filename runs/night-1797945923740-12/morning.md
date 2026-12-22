# ASTRA morning report · night-1797945923740-12

Lost receipt recovery

## Regression checks
- Before: 6 tests (4 passed, 2 failed)
- After: 6 tests (6 passed, 0 failed)

## Local verification · verified
Candidate matches 1da82d2a5e2a42fc2015f24ac94ee6a6192601a6 · https://github.com/Mohiit70/Night-Shift-Hackathon/runs/156636521591

## Timeline (UTC)
- 2026-12-22T19:25:23.873Z · scout · started
- 2026-12-22T19:25:23.874Z · scout · completed
- 2026-12-22T19:25:23.883Z · reproduce · started
- 2026-12-22T19:25:24.082Z · reproduce · completed
- 2026-12-22T19:25:24.089Z · diagnose · started
- 2026-12-22T19:25:30.833Z · diagnose · completed

    The issue arises because concurrent redeliveries or partial refunds could lead to duplicate payments due to missing idempotency checks; a safe fix is to ensure each request includes a unique, stable idempotencyKey that the bank uses to deduplicate requests, preventing double processing.

- 2026-12-22T19:25:30.839Z · repair · started
- 2026-12-22T19:29:15.504Z · repair · completed

    nova/refund.js → idempotencyKey: request.requestId,

- 2026-12-22T19:29:15.520Z · verify · started
- 2026-12-22T19:29:15.658Z · verify · completed
- 2026-12-22T19:29:15.666Z · brief · started
- 2026-12-22T19:29:20.786Z · brief · completed

    Nova local tests passed before repair: 4 of 6. After repair: 6 of 6. Repair completed by Tirion.

- 2026-12-22T19:29:20.794Z · gate · started
- 2026-12-22T19:29:21.718Z · gate · completed
