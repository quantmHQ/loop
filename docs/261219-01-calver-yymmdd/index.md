# ADR-261219-01: Calver yymmdd

The calendar claim name drops the century: record folders and new allocations carry `<yymmdd>-<seq>-<slug>`, six date digits instead of eight. The first record allocated under the format is this one.

| Document                       | Summary                                                                                                                                   |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| [01-changelog.md](01-changelog.md) | Changelog: `day()` and `CALENDAR` in `next.ts` take the two-digit year; the 23 records renamed by `git mv`; docs, okfs, and README references rewritten in one sweep. |
