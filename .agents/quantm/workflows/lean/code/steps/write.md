## objective

The smallest complete change exists, and everything it breaks is fixed.

1. First pass: write the minimum that works.
2. Returned pass: fix only what never_cut flagged.
3. Fix every caller, test, and fixture the change breaks.
4. Fix bugs at the root cause once in shared code, never in one caller.
5. Mark known limits with a comment: `shortcut: <limit>, <when to upgrade>`.
