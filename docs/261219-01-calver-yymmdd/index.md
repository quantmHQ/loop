# ADR-261219-01: Calver yymmdd

The calendar claim name drops the century: record folders and new allocations carry `<yymmdd>-<seq>-<slug>`, six date digits instead of eight. The first record allocated under the format is this one.

| Document                                                     | Summary                                                                                                                                                                          |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [01-changelog.md](01-changelog.md)                           | `day()` and `CALENDAR` in `next.ts` take the two-digit year, the 23 records rename by `git mv`, and docs, okfs, and README references rewrite in one sweep.                      |
| [02-serial-guard-changelog.md](02-serial-guard-changelog.md) | `CALENDAR` recognizes both date widths so legacy eight-digit names stay out of the serial count, and the commit charter drops every record-ID shape for placeholders.            |
