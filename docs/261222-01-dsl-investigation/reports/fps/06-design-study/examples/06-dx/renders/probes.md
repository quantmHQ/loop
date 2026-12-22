compiles-one-record: compile docs/261210-01-control-grammer into the wiki
expect: the report step emits a Compilation Result whose outcome is compiled 261210-01-control-grammer
expect: index.md, curator.md and log.md each written or unchanged, byte-compare honored
expect: no halted pages and no blockers
settle-overflow-halts-pages: compile a record folder whose pages keep standing lint findings past limit 3
expect: overflow fires: remaining failing pages marked halted with their standing findings verbatim
expect: halted pages are excluded from aggregation while settled pages proceed
expect: the report carries the halted pages with their standing findings verbatim
