# ASTRA morning report · night-1797945923740-0

Lost receipt recovery

## Regression checks
- Before: 6 tests (4 passed, 2 failed)
- After: 6 tests (6 passed, 0 failed)

## Local verification · verified
Candidate matches 1da82d2a5e2a42fc2015f24ac94ee6a6192601a6 · https://github.com/Mohiit70/Night-Shift-Hackathon/runs/156636521591

## Timeline (UTC)
- 2026-12-22T13:25:23.776Z · scout · started
- 2026-12-22T13:25:23.778Z · scout · completed
- 2026-12-22T13:25:23.785Z · reproduce · started
- 2026-12-22T13:25:23.880Z · reproduce · completed
- 2026-12-22T13:25:23.910Z · diagnose · started
- 2026-12-22T13:25:36.720Z · diagnose · completed

    The issue arises because concurrent redeliveries or partial refunds could lead to duplicate payments due to missing idempotency checks; a safe fix is to ensure each request includes a unique, stable idempotencyKey that the system uses to deduplicate requests at the payment service level.

- 2026-12-22T13:25:36.732Z · repair · started
- 2026-12-22T13:35:46.523Z · repair · completed

    nova/refund.js → idempotencyKey: request.requestId,

- 2026-12-22T13:35:46.935Z · verify · started
- 2026-12-22T13:35:47.421Z · verify · completed
- 2026-12-22T13:35:47.666Z · brief · started
- 2026-12-22T13:35:59.699Z · brief · completed

    Nova local tests passed before repair: 4 of 6. After repair: 6 of 6. Repair completed by Tirion.

- 2026-12-22T13:35:59.713Z · gate · started
- 2026-12-22T13:36:00.899Z · gate · completed
