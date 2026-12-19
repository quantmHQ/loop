# ADR-261219-01: Calver yymmdd

The calendar claim name drops the century: record folders and new allocations carry `<yymmdd>-<seq>-<slug>`, six date digits instead of eight. The first record allocated under the format is this one.

| Document                                                     | Summary                                                                                                                                                                                   |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [01-changelog.md](01-changelog.md)                           | Changelog: `day()` and `CALENDAR` in `next.ts` take the two-digit year; the 23 records renamed by `git mv`; docs, okfs, and README references rewritten in one sweep.                     |
| [02-serial-guard-changelog.md](02-serial-guard-changelog.md) | Changelog: `CALENDAR` recognizes both date widths so legacy eight-digit names stay out of the serial count; the commit charter drops every record-ID shape and carries placeholders only. |
