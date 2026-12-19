# Serial guard changelog

## The defect

`next.ts` narrowed `CALENDAR` to `^(\d{6})-(\d+)-` when the calendar mint dropped the century. The guard that keeps calendar-shaped names out of the serial count — `peak.record`'s `if (calendar !== null) return max` — stopped recognizing legacy eight-digit names. A repository running `strategy = "serial"` with legacy records counted them as serial integers around twenty million; its next serial name jumped to eight digits. The comment on `peak.record` — a calendar-shaped name never counts as serial — promised otherwise.

## The fix

`CALENDAR` matches both widths: `^(\d{6}|\d{8})-(\d+)-`. Minting stays six-digit; recognition covers the legacy shape, so the guard skips it again. The calendar branch is unaffected — an eight-digit date never equals a six-digit `day()`, so legacy names contribute nothing to new sequences. Pinned by a spec: a legacy `20261219-01-old` under the serial strategy allocates `00001-demo`, not `20261220-demo`.

## The charter strip

The commit charter carried the record ID's shape — `YYMMDD-NN`, and before it `YYYYMMDD-NN` — in its record-resolution, footer spec, and examples. The shape is a property of the claim configuration — `strategy`, widths, the date — resolved by the engine and visible in the record folder names. The agent receives the ID verbatim from the task, the `docs` tool, or the directory listing and copies it into the trailer; it never constructs one. The charter now carries trailer structure and placeholders only: `[#N]`, `ADR-<ID>`. No prompt states a format the configuration owns.
