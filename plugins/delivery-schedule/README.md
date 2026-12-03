# delivery-schedule

The unattended lane, stacked on `delivery`. Everything here runs with nobody watching: fifteen
`schedule-*` entry points that pick their own input and run a flow, a review, a sweep, or a
report, `schedule-bundle`, which runs a bundle's jobs across every repository on the machine
that opted in to them, fourteen job files a bundle runs, five bundle files that fire on a
cadence, and four skills that put those triggers in the host's scheduler
and read them back.

One capability, two host names. Claude Code calls it **Routines**; the GitHub Copilot app
calls it **Automations**. This plugin says *schedule* and records both as aliases, so one
catalog serves either host — the scheduler is resolved from the live tool list, never named.

Every schedule is a **local routine**: the session runs on your machine, in the repository's
main checkout, with the plugins you have installed there, and works in a fresh worktree of its
own. Never a cloud session — a cloud session starts on a clone without this marketplace's
plugins and cannot reach the skill it was scheduled to run. `delivery-schedule:update` disables
any cloud copy it finds for the repository.

## Installation

```bash
claude plugin marketplace add JSdotNet/devbook
```

Enable `delivery-schedule` with `/plugin` — the host installs `delivery` with it — then run
`delivery-schedule:init` in the repository.

## The entry points

A `schedule-*` entry point is a procedure that picks its own input, so it needs no person to
hand it one. Every one of them is also runnable by hand.

| Skill | Does | Lands as |
|---|---|---|
| `schedule-c4-update` | Runs `devbook:c4-update` and lands what moved in the generated C4 model; the only run that refreshes and compares level 2, since it can start the AppHost | A draft pull request |
| `schedule-devbook-validate` | Runs `devbook:validate` over every adopted folder, fixes what it reports | A pull request, and a report naming what `devbook-config:doctor` finds needs a person |
| `schedule-devbook-update` | Runs `devbook-config:update` with the safe answer at every question, so outstanding migrations run and stale copies are refreshed; never touches the scheduler | A draft pull request, or a report naming the person's step that is left |
| `schedule-devbook-verify` | Runs `devbook:verify-change` over every sync unit, with no direction, and opens an issue per unit with a `code-ahead` or `conflict` row nothing already covers; writes no chapter and plans no capture | One `devbook-drift` issue per such unit, and a report with the whole table; run by a bundle with `bundle` set, the table alone, in the bundle report |
| `schedule-instruction-review` | Cuts what changes nothing in the instruction assets a model loads, per `resources/instruction-tightening.md` | A draft pull request, one commit per file |
| `schedule-issue-sweep` | Classifies the unclassified issues in the repository's own labels, closes what high-confidence evidence shows already resolved, resolves up to N of the rest one at a time | Draft pull requests, closed issues, and a brief of what to validate and decide |
| `schedule-merge-review` | Reviews every pull request waiting on a reviewer, and names the files that keep conflicting with how to split them | One comment per pull request, hotspots in the summary |
| `schedule-package-update` | Updates outdated packages and verifies the build; at `major-only`, unattended, reports the major bumps alone | A pull request, or a report |
| `schedule-performance-review` | Scores ten findings, implements the best one | A pull request |
| `schedule-prose-check` | Runs `devbook:prose-check` over every adopted folder; as a bundle's job, applies the findings, skipping an edit a rejected earlier run proposed | A report, or in a bundle a draft pull request, one commit per chapter |
| `schedule-security-review` | Dependencies, secrets, CI hardening, code; as a bundle's job, opens no issue | One issue per new high finding, or in a bundle its findings in the bundle report |
| `schedule-tech-update` | Runs `devbook:tech-update` over every `tech/` layer and lands what moved | A draft pull request |
| `schedule-weekly-retro` | Reviews the week's sessions for AI usage through the `retro` skill's lenses — bottlenecks, context load, model and effort fit without it — in a fresh context, only while the plan has credit to spare | A draft pull request, one commit per recommendation |
| `schedule-weekly-update` | The repository's week: shipped, in flight, issues, releases, carry-over | A weekly update |
| `schedule-whats-new` | Pull requests across the tracked repositories over a window, each traced to its ticket | A change report |

None of them is a flow, and none may be scheduled as one: a `flow-*` skill ends at Personal
Validation, and no unattended run can pass a gate.

The two change reports read the same sources, stated once in
`resources/change-window-contract.md`: the weekly update is the record of one repository's
week, and `schedule-whats-new` reads the pull request rows alone, across several repositories,
and traces each to its ticket.

## The catalog

| Schedule | Cadence | Runs | Needs | Lands as |
|---|---|---|---|---|
| `sunday-devbook-review` | Sunday 04:00, local time | `schedule-bundle`: devbook validate, C4 refresh, tech update, devbook verify, prose check, instruction review, then the weekly update and change report, in every repository on the machine that takes part | `delivery-schedule`, and each job's own | Draft pull requests and one report |
| `saturday-code-health` | Saturday 05:00, local time | `schedule-bundle`: devbook stack update first, then package update and security review, in every repository on the machine that takes part | `delivery-schedule`, and each job's own | Draft pull requests and one report |
| `weekday-issue-sweep` | Weekdays 06:00, local time | `schedule-bundle`: issue sweep in every repository on the machine that takes part, each at its own `maxResolve` | `delivery-schedule`, and each job's own | Labels, comments, evidence-backed closes, draft pull requests, and one report |
| `weekday-merge-review` | Weekdays 08:00, local time | `schedule-bundle`: merge review in every repository on the machine that takes part | `delivery-schedule`, and each job's own | One comment per pull request head commit, and one report |
| `weekend-retro` | Saturday and Sunday 12:00, local time | `schedule-bundle`: the weekly retro in every repository on the machine that takes part, after the weekend bundles, at most once a week each | `delivery-schedule`, and each job's own | Draft pull requests and one report |

Each is one file under `resources/schedules/`, and each is a bundle: one routine per machine.
No job has a routine per repository.

### The jobs

A job is the work a bundle runs in each repository that opted in to it: one file under
`resources/jobs/`, with a target and a prompt and no cadence of its own.

| Job | Runs | Needs | Lands as |
|---|---|---|---|
| `package-update` | `schedule-package-update`, minor and patch, or majors only where Dependabot covers NuGet | `delivery-schedule`, `delivery` | A draft pull request, or where Dependabot covers NuGet a report |
| `merge-review` | `schedule-merge-review`, up to 10 pull requests | `delivery-schedule`, `delivery` | One comment per pull request head commit |
| `issue-sweep` | `schedule-issue-sweep`, every open issue, `maxResolve 10`, high confidence only | `delivery-schedule`, `delivery` | Draft pull requests, closed issues, and a brief |
| `change-report` | `schedule-whats-new`, 7-day window | `delivery-schedule`, `delivery` | A report |
| `devbook-validate` | `schedule-devbook-validate`, every adopted folder | `delivery-schedule`, `devbook` | A draft pull request when something was fixed |
| `c4-update` | `schedule-c4-update`, every C4 level the repository has a source for | `delivery-schedule`, `devbook` | A draft pull request when the generated model moved |
| `devbook-verify` | `schedule-devbook-verify`, every sync unit | `delivery-schedule`, `devbook` | Its drift table, in the bundle report |
| `devbook-update` | `schedule-devbook-update`, every adopted component bar the scheduler | `delivery-schedule`, `devbook-config`, `devbook` | A draft pull request when something moved |
| `security-review` | `schedule-security-review`, all four layers | `delivery-schedule`, `delivery` | Its ranked findings, in the bundle report |
| `instruction-review` | `schedule-instruction-review`, all assets, rewrites on | `delivery-schedule`, `delivery` | A draft pull request when something was cut |
| `tech-update` | `schedule-tech-update`, every `tech/` layer | `delivery-schedule`, `devbook` | A draft pull request |
| `weekly-update` | `schedule-weekly-update`, 7-day window | `delivery-schedule`, `delivery` | A report |
| `weekly-retro` | `schedule-weekly-retro`, at most once a week, only below 75% of every plan window | `delivery-schedule`, `delivery` | A draft pull request when something was recommended, and a report |
| `prose-check` | `schedule-prose-check`, every adopted folder, findings applied | `delivery-schedule`, `devbook` | A draft pull request, one commit per chapter |

Every prompt starts with `resources/schedule-preamble.md`: the unattended rules, stated once.
A repository opts in to a job by naming it in `components.schedule.enabled`; a repository with
no such list takes part in none. It changes a job's `maxResolve` under
`components.schedule.overrides` rather than in the catalog.

No chapter states which way it syncs, so `devbook-verify` reports drift on every sync unit and
writes nothing. Levelling chapters and code in a direction is not this plugin's: the direction
is kept outside the repository by the tool that runs the sweep, which lands through this
plugin's `resources/draft-pr-contract.md` and `scripts/resolve-issue.workflow.js`.

`devbook-validate` is one job, not one per folder. The generator walks every adopted folder
in a single pass, and the failures worth catching — a reference into a chapter another folder
renamed — are exactly the ones a per-folder split would not see.

`devbook` is named, not depended on: a schedule whose target plugin the repository has not
enabled is reported and skipped, never scheduled.

A report is the run's last message in its own session, never an issue, per
`resources/report-contract.md`. A report whose earlier runs were skipped reaches its window
back to the last run that was not, so nothing between two runs is lost.

A report-only schedule would wait for you: while an earlier run of a `result: session`
schedule is still unarchived, the next run replies `Skipped: …` and stops. No schedule in the
catalog carries that gate today: every report-only job reports into its bundle's one report. The rule is in `resources/schedule-catalog-contract.md` under
*The Pickup Gate*.

## The four catalog skills

| Skill | Does |
|---|---|
| `delivery-schedule:init` | Asks which jobs the repository takes part in and stamps `components.schedule`; creates no routine; refused where that stamp exists |
| `delivery-schedule:update` | Runs the stamp's migrations, changes the selection on request, disables any routine left for a job or a retired schedule, rewrites `components.schedule`; refused where no stamp exists. At machine level it syncs the bundles instead — below |
| `schedule-status` | Lists the schedules with their last runs, what each published, and the log where one failed |
| `schedule-run` | Fires a bundle now and reports the run |

All four resolve the scheduler from the live tool list, match by name — `All repos · <title>`
for a bundle — and treat no scheduler as a normal outcome. The file, the prompt,
the stamp, and the operations are in `resources/schedule-catalog-contract.md`.

### Bundles, at machine level

A bundle is one routine, `All repos · <title>`, that runs several catalog jobs in every
repository on this machine. Ask `delivery-schedule:update` for the bundles from any folder that
is not a worktree. It reads your checkouts and enabled bundles from `ext.delivery-schedule` in
your user overlay, syncs each bundle, and offers to delete the per-repository routines a bundle
has run in their place. Nothing is written into a repository. The rules are in
`resources/machine-sync.md`.

The routine runs `schedule-bundle`. Its workflow script, `skills/schedule-bundle/bundle.workflow.js`,
reads each checkout once, runs a repository once however many checkouts share its `origin`,
runs a job only where the repository names it in `components.schedule.enabled` — none where
that list is absent — skips a job whose precondition is missing — `tech-update` where there is
no `tech/` folder, `c4-update` where there is no `arc42/` folder or no `.csproj`,
`package-update` where there is no .NET package manifest —
and runs one subagent per repository and job from its job file's prompt,
with `Mode: bundle` added. The issue sweep and the weekly retro run in the bundle's own session
instead, one repository at a time, because their skills call tools a subagent is not given:
`Workflow` for the sweep, `Agent` and the plan's limits for the retro. At most four run at once and two of them write, never two jobs in one
repository — and no two writers across bundles either, by a lock in the checkout's git directory that a job writing nothing ignores — and a repository's jobs start in the bundle's order; at the plan's usage limit nothing new starts. Every change is a draft pull
request and no job opens an issue. A weekend job writes nothing else; a weekday job — issue
sweep, merge review — makes the writes its skill makes run by hand. The one report has a row per
repository and a column per job. The planning is
tested by `node --test plugins/delivery-schedule/skills/schedule-bundle/bundle.workflow.test.mjs`.

## Migrations

A routine keeps the cron it was created with, and a retired schedule's routine keeps firing,
so a catalog change reaches a repository only through `delivery-schedule:update`. A migration
under `migrations/<nnn>-<slug>/` names the routines that still carry an old default or a
retired name: `migrate.mjs --check` exits `1` while work remains, and `update` runs every one
in step 1, disables what it names in step 5, and writes the stamp in step 6; one that only
reshapes the stamp, like `003` and `004`, rewrites it itself when run without `--check`.

| Migration | Does |
|---|---|
| `migrations/001-weekend-cadence/` | Named the routines the weekend cadence moved, for a stamp below `1.15.0`; inert since `1.39.0`, when every name it moved became a job or was retired |
| `migrations/002-retired-schedules/` | Names the retired `devbook-pull-sweep`, `devbook-push-sweep`, and `morning-brief` where the selection or its overrides still carry them; `update` drops them and disables their routines |
| `migrations/003-bundled-jobs/` | Removes `pluginVersion` from `components.schedule` and drops each bundle job's `cron` override; `update` disables the per-repository routines left for those jobs |
| `migrations/004-c4-update-job/` | Drops `c4-update`'s `cron` override, now that the Sunday devbook review runs it; `update` disables the routine left for it |

## What a scheduled run never does

- **Pass a gate.** It parks with a handoff brief where Personal Validation would be.
- **Merge, approve, or delete.** Every change lands as a pull request from a branch under
  `schedule/<name>/<date>`, and a run updates the pull request its previous run left open
  rather than opening a second.
- **Close, with one exception.** An issue that high-confidence evidence — a commit, a file, a
  pull request, a sibling issue — shows already resolved, closed by the issue sweep with that
  evidence in the comment. Every other closure is a proposal in a brief, with the command.
- **Carry anything personal into the repository.** The scheduler ids, the checkout's path,
  and the tools you approved live in the scheduler. The stamp records
  the selection and the `maxResolve` overrides, and nothing that would be wrong for the next
  person who opens the file.

## Why it is its own plugin

The entry points sat in `delivery` and the triggers in a plugin beside it, which split one
subject across two folders and made the engine carry procedures no attended flow ever reaches.
Together they are one thing — work that runs with nobody watching — so they are one plugin,
stacked on the engine they call into. It is an L1 extension: it owns no flow, holds no gate,
and adds no phase.

It is the one plugin here whose subject is a host capability — scheduled local routines — and
that is a divergence from the rule that nothing in this marketplace names one, taken on purpose
and recorded in `.devbook/arc42/adr/plugin-boundaries.md`. The catalog is host-neutral
data; only the scheduler resolution knows which tool answers.

## Before the first schedule

A routine loads the plugins installed on this machine for the checkout, so install every
plugin a schedule `requires` first: `delivery-schedule:update` skips a schedule whose plugin
this session has not loaded, and names it. Run it from the repository's main checkout, never a
worktree — the routine keeps the folder it was created from. Keep each routine's worktree
option on, its default here: `delivery-schedule:update` sets it where the scheduler lets it,
and names every routine you still have to switch on in the host's own page. The first run is the proof, and
it is where the routine's tools are approved: fire one with `schedule-run` and read it with
`schedule-status` before trusting the cadence. A local scheduler runs only while its host
is running; a routine due while it was closed runs on the next launch.

## Checking the catalog

```bash
node plugins/delivery-schedule/tools/schedule-catalog/check.mjs
```

Fails on a malformed entry, a cron that could fire more than hourly, a target that is a flow
or does not exist, a schedule that is not a bundle, a `requires` list that omits the target's plugin, or a placeholder the
contract does not name.
