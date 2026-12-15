<frame>
The harness measured the flight; you read what it recorded.
</frame>

<objective>
The ledger read.
</objective>

<commands>
`leap({ cmds: { name: 'core', routine: 'eval', step: 'evaluate' } })` - the step's command: `ledger`, fed the session id.
</commands>

<ledger>
- wall time; tokens by kind; model and variant; harness and version; loop and its hash
- each step window the flight's leaps cut: tokens, reasoning, duration
- reasoning in a gap with no tool calls is agonizing
- the path flown: steps in order, stops hit, steps never entered, steps re-entered
- the loop the flight entered first, beside the loop asked for
- child sessions' cost, apart from the flight's own
</ledger>

What the record does not carry stays null.
