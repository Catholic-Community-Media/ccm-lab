# Task 3 report
Files: src/lib/schedule/slotMoves.ts, src/seed/showsFromSlots.ts, tests/unit/slotMoves.test.ts (new; no name clash).
Brief code used verbatim; matchShow/normalizeTitle signatures matched.
Commands: vitest slotMoves 4/4 (red step skipped: code written from brief then run); full vitest 102 files/625 tests pass; tsc clean; eslint 0 errors (10 pre-existing any warnings in queries.ts/validators.ts).
Runner script not executed (needs DB).
Concerns: runner's `refs` casts producedBy via `as never`; snapshot compares titles so renamed slots show as differences (expected).

## Fix round 1

1. Overlap hook (airtimeOverlapHook.ts:6-7): returns data untouched unless `data.airtimes !== undefined`. Tests: tests/unit/airtimeOverlapHook.test.ts (partial save no find/no throw despite overlapping originalDoc; overlapping airtimes -> ValidationError naming "Overlaps Other Show"; non-overlap passes; skipAirtimeOverlap skips).
2. `kind` (Shows.ts kind field hook): now `kindFor(siblingData.producedBy, value)` (src/lib/shows/producedBy.ts) which keeps the stored value when producedBy is absent. Tested via kindFor.
3. Runner (showsFromSlots.ts, `legacy` mapping): added effectiveFrom/effectiveTo via ymdOf. Script, not unit-testable without DB.
5. defaultColumns: 'kind' -> 'producedBy'.
6. Network (Shows.ts network field beforeChange): `networkFor(siblingData.producedBy, value)` returns null when producedBy is in the save and not 'other'; pure function exported and unit tested.

Commands: `npx vitest run tests/unit/airtimeOverlapHook.test.ts` (first run: 4 failed as expected before fix; after: 6 passed); `npx tsc --noEmit -p .` clean; `npx eslint <changed files>` clean; full `npx vitest run`: 103 files, 631 tests passed.
