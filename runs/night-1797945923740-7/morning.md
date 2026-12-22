# ASTRA morning report · night-1797945923740-7

Bank response migration

## Regression checks
- Before: 5 tests (3 passed, 2 failed)
- After: 5 tests (5 passed, 0 failed)

## Local verification · verified
Candidate matches 1da82d2a5e2a42fc2015f24ac94ee6a6192601a6 · https://github.com/Mohiit70/Night-Shift-Hackathon/runs/156636521591

## Timeline (UTC)
- 2026-12-22T16:55:23.871Z · scout · started
- 2026-12-22T16:55:23.876Z · scout · completed
- 2026-12-22T16:55:23.883Z · reproduce · started
- 2026-12-22T16:55:24.060Z · reproduce · completed
- 2026-12-22T16:55:24.066Z · diagnose · started
- 2026-12-22T16:55:29.915Z · diagnose · completed

    The issue arises because legacy bank responses lack nested transaction IDs, while new responses include them, causing inconsistency in receipt parsing; a safe fix is to prioritize the nested transaction ID when available, falling back to the top-level ID otherwise to maintain backward compatibility and data integrity.

- 2026-12-22T16:55:29.919Z · repair · started
- 2026-12-22T16:59:09.940Z · repair · completed

    nova/contracts.js → const receipt = reply?.receipt ?? reply;

- 2026-12-22T16:59:09.947Z · verify · started
- 2026-12-22T16:59:10.049Z · verify · completed
- 2026-12-22T16:59:10.054Z · brief · started
- 2026-12-22T16:59:15.467Z · brief · completed

    Nova local tests passed: 3 of 5 before repair, 5 of 5 after repair. Repair performed by Tirion.

- 2026-12-22T16:59:15.491Z · gate · started
- 2026-12-22T16:59:16.418Z · gate · completed
