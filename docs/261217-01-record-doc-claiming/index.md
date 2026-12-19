# ADR-261217-01: Record doc claiming

Workflow documents land on the record they belong to — changelogs claim in-record, bugfix resolves the preceding document first, and every document takes the general `{nn}-{name}-{kind}.md` name.
Stages: diagnosis → changelog (executed 02, 04)

| Document                                                                   | Summary                                                                                                                                                                                                          |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [01-record-doc-claiming-diagnosis.md](01-record-doc-claiming-diagnosis.md) | Record-less `docs.next` claims mint detached record homes, search-first resolution picks by relevance, and documents land off the general `{nn}-{name}-{kind}.md` naming.                                        |
| [02-record-doc-claiming-changelog.md](02-record-doc-claiming-changelog.md) | Changelog claims bind to the record the work flew against, bugfix resolves the preceding document first, and both land the general `{nn}-{name}-{kind}.md` name — two prompt files, no engine change.            |
| [03-record-doc-claiming-diagnosis.md](03-record-doc-claiming-diagnosis.md) | The bugfix write step's format leap does not resolve because no address shape reaches the routine-root format; the fix moves the format into `steps/` and corrects the address, no engine change.                |
| [04-record-doc-claiming-changelog.md](04-record-doc-claiming-changelog.md) | The format leap resolves — the format lands in `steps/` on both roots and `write.njk` addresses it by the served `{step, routine}` shape; one file move, one line edit, no engine change.                        |
