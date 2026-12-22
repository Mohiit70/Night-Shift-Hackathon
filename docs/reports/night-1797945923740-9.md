# ASTRA morning report · night-1797945923740-9

Lost receipt recovery

## Regression checks
- Before: 6 tests (4 passed, 2 failed)
- After: 6 tests (6 passed, 0 failed)

## Local verification · verified
Candidate matches 1da82d2a5e2a42fc2015f24ac94ee6a6192601a6 · https://github.com/Mohiit70/Night-Shift-Hackathon/runs/156636521591

## Timeline (UTC)
- 2026-12-22T17:55:23.946Z · scout · started
- 2026-12-22T17:55:23.950Z · scout · completed
- 2026-12-22T17:55:23.959Z · reproduce · started
- 2026-12-22T17:55:24.147Z · reproduce · completed
- 2026-12-22T17:55:24.162Z · diagnose · started
- 2026-12-22T17:55:31.166Z · diagnose · completed

    The issue arises because concurrent redeliveries or partial refunds could lead to duplicate payments due to missing idempotency checks; a safe fix is to ensure each request includes a unique, stable idempotencyKey that the bank uses to deduplicate requests, preventing double processing.

- 2026-12-22T17:55:31.176Z · repair · started
- 2026-12-22T17:59:08.757Z · repair · completed

    nova/refund.js → idempotencyKey: request.requestId,

- 2026-12-22T17:59:08.777Z · verify · started
- 2026-12-22T17:59:08.912Z · verify · completed
- 2026-12-22T17:59:08.927Z · brief · started
- 2026-12-22T17:59:14.409Z · brief · completed

    Nova local tests passed before repair: 4 of 6. After repair: 6 of 6. Repair completed by Tirion.

- 2026-12-22T17:59:14.434Z · gate · started
- 2026-12-22T17:59:15.277Z · gate · completed
