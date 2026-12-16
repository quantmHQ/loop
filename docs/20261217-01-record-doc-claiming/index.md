# ADR-20261217-01: Record doc claiming

Workflow documents land on the record they belong to — changelogs claim in-record, bugfix resolves the preceding document first, and every document takes the general `{nn}-{name}-{kind}.md` name.
Stages: diagnosis → changelog (executed 02)

| Document                                        | Summary                                                                                                                                          |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| [01-record-doc-claiming-diagnosis.md](01-record-doc-claiming-diagnosis.md) | Diagnosis: record-less `docs { next }` claims mint detached record homes, search-first resolution picks by relevance, documents land off the general `{nn}-{name}-{kind}` style. |
| [02-record-doc-claiming-changelog.md](02-record-doc-claiming-changelog.md) | Changelog: changelog claims bind to the record the work flew against, bugfix resolves preceding-document-first, both land `{nn}-{name}-{kind}.md`; two prompt files, no engine change. |
