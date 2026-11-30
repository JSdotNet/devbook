# Bundle report

The frame and its rules are `../../resources/report-contract.md`. Follow this shape exactly.

```markdown
## <Bundle title> · All repos · <YYYY-MM-DD>

**<Verdict: drafts to review across how many repositories, and what stopped the rest.>**

### Needs you
| What | Where | Do |
| --- | --- | --- |
| Review the draft: <own words> | `<owner/repo>` · <job title> | [#<n>](<url>) |
| <a job's own Needs you row, its words kept> | `<owner/repo>` · <job title> | <its Do> |
| <job title> failed: <why> | `<owner/repo>` | `schedule-run <bundle name>`, or the job's own routine where it still has one |
| <job title> could not call Workflow from a bundle subagent | `<owner/repo>`, one row per entry in `noWorkflow` | Its own routine `<owner/repo> · <job title>` still runs it; or, when the scheduler lists no such routine, the job runs nowhere: restore it with `delivery-schedule:update` in that repository |

### Jobs
| Repository | <job title> | <job title> | … |
| --- | --- | --- | --- |
| `<owner/repo>` | draft [#<n>](<url>) | done | skipped: <reason> |
| `<owner/repo>` | failed: <why> | not run | — |

### Drift
| Repository | Verdict | Unit | Chapter | Evidence | Issue |
| --- | --- | --- | --- | --- | --- |

### Security
| Repository | Severity | Layer | Where | Finding |
| --- | --- | --- | --- | --- |

### Digest

#### <owner/repo>

<the weekly update, then the change report, each as its job returned it, headings one level down>

### Run
| Outcome | What | Why |
| --- | --- | --- |
| skipped | `<checkout>` | <the reason the plan gave> |
| skipped | <n> jobs not run | <usage limit, or two agents in a row returned nothing> |
| not run | `<owner/repo>` · <job title> | another bundle's job was still running there: <its lock line> |
| worktree | none of the bundle's own | each job removes or leaves its own, per its report |

*`schedule-bundle@<version>` · <n> repositories × <m> jobs · <ISO datetime UTC>*
```

- *Jobs* has one row per repository and one column per job, in the bundle's order, the digest
  jobs included. A cell is one of: `draft` with its link, `done`, `skipped: <reason>`,
  `failed: <why>`, `not run`, or `—` where the repository does not select the job.
  `delivery-schedule:update` reads `draft` and `done` as the job having run there, and nothing
  else.
- A `noWorkflow` row comes first in *Needs you*, in place of that cell's failed row: it is the
  first run's proof that a sweep cannot nest its scripts in a bundle, and it decides how the
  bundle runs next. List the scheduler before writing it: its *Do* names whether the
  repository's own routine still exists, never assumes it.
- *Needs you* gathers every job's own *Needs you* rows, most urgent first, then one row per
  draft. The ten-row rule holds across the whole section.
- *Drift* is every repository's devbook verify table, per that skill's *In a bundle*, the
  `Repository` column added. *Security* is every repository's security review *Findings* at
  `high` and above, ranked by severity across repositories, `Issue` dropped, then one line with
  the count below `high`; each of its rows is also a *Needs you* row. A bundle opens no issue, so
  a finding still open is reported again each week. *Digest* is one subsection per repository
  whose digest jobs ran. Omit any of the three when empty.
- A cell an agent returned nothing for reads `failed`, unless a second followed it: the host
  gives no reason, so two in a row are read as the usage limit and both read `not run`.
- *Run* carries each skipped checkout, the jobs left unstarted, and one row per job a busy
  repository kept from starting; that cell reads `not run`, and the next weekday runs it. Each job's own *Run* stays
  in its report; the cell links the draft that holds it.
