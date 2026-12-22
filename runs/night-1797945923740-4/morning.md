# ASTRA morning report · night-1797945923740-4

Bank response migration

## Regression checks
- Before: 5 tests (3 passed, 2 failed)
- After: 5 tests (5 passed, 0 failed)

## Local verification · verified
Candidate matches 1da82d2a5e2a42fc2015f24ac94ee6a6192601a6 · https://github.com/Mohiit70/Night-Shift-Hackathon/runs/156636521591

## Timeline (UTC)
- 2026-12-22T15:25:23.895Z · scout · started
- 2026-12-22T15:25:23.898Z · scout · completed
- 2026-12-22T15:25:23.916Z · reproduce · started
- 2026-12-22T15:25:24.166Z · reproduce · completed
- 2026-12-22T15:25:24.183Z · diagnose · started
- 2026-12-22T15:25:33.008Z · diagnose · completed

    The issue arises because legacy bank responses lack nested transaction IDs, while new responses include them, causing inconsistency in receipt parsing; a safe fix is to prioritize the nested transaction ID when available, falling back to the top-level ID otherwise to maintain backward compatibility and data integrity.

- 2026-12-22T15:25:33.015Z · repair · started
- 2026-12-22T15:29:00.002Z · repair · completed

    nova/contracts.js → const receipt = reply?.receipt ?? reply;

- 2026-12-22T15:29:00.027Z · verify · started
- 2026-12-22T15:29:00.165Z · verify · completed
- 2026-12-22T15:29:00.177Z · brief · started
- 2026-12-22T15:29:05.248Z · brief · completed

    Nova local tests passed: 3 of 5 before repair, 5 of 5 after repair. Repair performed by Tirion.

- 2026-12-22T15:29:05.255Z · gate · started
- 2026-12-22T15:29:06.228Z · gate · completed
