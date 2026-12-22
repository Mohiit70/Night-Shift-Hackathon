# ASTRA morning report · night-1797945923740-1

Bank response migration

## Regression checks
- Before: 5 tests (3 passed, 2 failed)
- After: 5 tests (5 passed, 0 failed)

## Local verification · verified
Candidate matches 1da82d2a5e2a42fc2015f24ac94ee6a6192601a6 · https://github.com/Mohiit70/Night-Shift-Hackathon/runs/156636521591

## Timeline (UTC)
- 2026-12-22T13:55:23.949Z · scout · started
- 2026-12-22T13:55:23.955Z · scout · completed
- 2026-12-22T13:55:23.968Z · reproduce · started
- 2026-12-22T13:55:24.158Z · reproduce · completed
- 2026-12-22T13:55:24.172Z · diagnose · started
- 2026-12-22T13:55:36.332Z · diagnose · completed

    The issue arises because legacy bank responses lack nested transaction IDs, while new responses include them, causing inconsistency in receipt parsing; a safe fix is to prioritize the nested transaction ID when available, falling back to the top-level ID otherwise to maintain backward compatibility and data integrity.

- 2026-12-22T13:55:36.338Z · repair · started
- 2026-12-22T13:59:30.302Z · repair · completed

    nova/contracts.js → const receipt = reply?.receipt ?? reply;

- 2026-12-22T13:59:30.319Z · verify · started
- 2026-12-22T13:59:30.421Z · verify · completed
- 2026-12-22T13:59:30.427Z · brief · started
- 2026-12-22T13:59:35.652Z · brief · completed

    Nova local tests passed: 3 of 5 before repair, 5 of 5 after repair. Repair performed by Tirion.

- 2026-12-22T13:59:35.691Z · gate · started
- 2026-12-22T13:59:36.899Z · gate · completed
