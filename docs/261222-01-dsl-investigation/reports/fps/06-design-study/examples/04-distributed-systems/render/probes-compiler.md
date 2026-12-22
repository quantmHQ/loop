Served by: `leap({ probes: { name: 'okf', routine: 'compiler' } })` — to `core/eval`'s validate step, when no request is given.

clean-compile: compile docs/261212-04-loopback-sync
expect path [classify, compile, check, aggregate, index, curator, log, report]
expect never [route]
expect rounds settle 1
expect budget tokens 500000

rerouted-compile: compile docs/261218-02-cmds-facts and fold in any removed routing
expect path [classify, compile, reroute, check, aggregate, index, curator, log, report]
expect rounds settle 1..2
expect budget tokens 900000

halted-page: compile docs/261220-03-stale-page where one page never settles
expect path [classify, compile, check, route, recheck, aggregate, index, curator, log, report]
expect rounds settle 3
expect overflow settle
expect budget tokens 1200000
