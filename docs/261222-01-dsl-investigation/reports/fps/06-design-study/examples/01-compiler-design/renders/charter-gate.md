> The render of `leap({ name: 'okf', routine: 'compiler' })` with no params bound — the engine-generated param gate, returned with `isError: true`. This replaces the hand-authored lens gate `okf/distill` carries in its charter today.

```text
missing required param: folder — the record folder path to compile.
re-leap with params: { folder: <value> }
```

> The flight agent re-reads its request, binds `folder`, and re-leaps. The gate is generated from the `param folder … required` lever — one shape for every workflow, impossible to forget or typo.
