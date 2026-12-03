# Plugin Boundaries

```meta
date: 2026-12-04
related: [".devbook/arc42/09-architecture-decisions.md", ".devbook/arc42/05-building-block-view.md#plugin-folder", ".devbook/arc42/05-building-block-view.md#config-plugin", ".devbook/arc42/05-building-block-view.md#schedule-plugin", ".devbook/arc42/building-blocks/README.md", ".devbook/arc42/building-blocks/devbook-skills.md", ".devbook/arc42/08-crosscutting-concepts.md#plugin", ".devbook/arc42/08-crosscutting-concepts.md#layer", ".devbook/arc42/08-crosscutting-concepts.md#role", ".devbook/arc42/08-crosscutting-concepts.md#schedule", ".devbook/arc42/tdr/4-delivery-depends-on-devbook.md", ".devbook/arc42/adr/flow-engine.md", ".devbook/arc42/adr/surfaces.md"]
c4: ["marketplace"]
```

Every plugin is self-contained under `plugins/<name>/` and either works alone or declares
what it needs. There are three ways to couple — a declared dependency on a lower layer, a
bridge plugin depending on both sides, a surface capability resolved from the live tool list —
and a lower layer never names a higher one. What the marketplace ships is the convention
(`devbook`), the engine (`delivery`), one extension each for the
change lane and unattended work, an L0 plugin of guidance callers name by skill and of planning a person runs, four surfaces,
and a guide that names every plugin and depends on none. The repository's procedures are part of
the convention: a repository adopts them in `devbook`'s stamp the way it adopts a folder. An
extension owns procedure, never schema or state. The specialists are published
from another marketplace and are bound per repository, never depended on.

## Why

```meta
```

**The unattended lane is a separate plugin, and nothing spawns a session.** A flow owns a run,
a gate, and a user turn, none of which survives being split across sessions; shipping a
session-spawning mechanism inside the engine would put it one skill reference away from every
flow that must not use it. Fan-out lived in its own plugin, `fleet`, for that reason — until
the one use anyone had for it, a backlog swept and worked with nobody watching, turned out to
want one session and hours rather than five sessions and minutes. The issue sweep is a schedule
entry point now, sequential in the session the trigger gave it, and no skill in this
marketplace launches, tracks, or waits on another session. Everything that runs with nobody
watching is one folder, one dependency, one enable, and a schedule is a trigger that names an
entry point and never a procedure — a flow ends at a gate no unattended run can pass.

**An unattended run closes an issue on evidence, and only then.** *Never close* was absolute
until the issue sweep became a schedule entry point, and the sweep's first job is to find
issues the code already resolved. Leaving every one of those as a proposal makes the brief a
list the reader closes by hand each morning, which is the work the schedule exists to remove.
So the preamble names one exception: an issue that `already-fixed`, `obsolete-code-gone`, or
`duplicate` evidence — a commit on the base branch, a file that is gone, a sibling issue —
shows resolved at high confidence, closed with that evidence in the comment. `superseded`,
`not-reproducible`, and `wont-fix-by-design` stay proposals, because each is a judgement about
what the repository wants rather than a fact about what it contains. And every pull request the
sweep opens is a draft, proved or not: personal validation moves to the pull request, so
nothing may present itself as ready for review before a person has looked.

**An unattended run moves the stack forward, and never the scheduler.** Detection alone —
`doctor` inside the daily validate, the plugin check inside the package update — left every
upgrade as an issue someone had to turn into a session. A routine runs with the plugins
installed on the machine, so `devbook-config:update` with the safe answer at each question is a draft pull request a
person reviews rather than a session a person drives. Two steps stay a person's: installing or
upgrading a plugin on the machine, and `delivery-schedule:update`, which writes to the
scheduler — a schedule is created or changed only from a person's own turn, so an unattended
run that re-synced the catalog would be a schedule changing itself.

**A schedule is a local routine, never a cloud session.** A routine runs on the maintainer's
machine, in the repository's main checkout, with the plugins installed there, and does its
work in a fresh worktree of the base branch. The catalog was first written for cloud sessions,
on the unverified assumption that one loads this marketplace from the repository's committed
settings. On 2026-09-28 a cloud run of the Backlog issue sweep started with no plugin
installed and stopped without its skill, while the local routines for another repository had
been running their targets since 2026-09-26. So `delivery-schedule` creates through a local
scheduler only, disables any cloud copy carrying the repository's name, and no longer writes
the marketplace keys into a repository's committed settings. The cost is the machine: a
routine fires only while it is on and the host app runs, and one due while it was closed runs
on the next launch.

**A schedule may be a bundle: one local routine that runs several catalog jobs across every
repository on this machine.** One routine per repository and job had grown to 42 enabled
routines and 115 runs a week over six repositories by 2026-11-06, a list nobody could scan.
Grouping by job also fits how the reports are read: a week's results read best across every
repository, which a single repository's routine cannot show. Five bundles ship, three on the
weekend and two on weekdays, and no job is left with a routine per repository.

| Bundle | Fires, local time | Jobs, in order |
| --- | --- | --- |
| Saturday code health | Saturday 05:00 | Devbook stack update, then package update and security review |
| Sunday devbook review | Sunday 04:00 | Devbook validate, C4 model refresh, technology graph refresh, devbook verify, prose check, instruction review, then the weekly update and change report as the digest |
| Issue sweep | Monday to Friday 06:00 | Issue sweep |
| Merge review | Monday to Friday 08:00 | Merge review |
| Weekly retro | Saturday and Sunday 12:00 | Weekly retro |

Saturday's jobs build, test, or change installs, so they can fail. Running them the day before
keeps a failure out of Sunday's report, and the stack update runs first because the Sunday jobs
read what it lands. In each repository the stack update also starts before the other two. They
build from the base branch, not from its draft, so the order makes the run predictable and puts
first the finding a later failure most often comes from: a plugin behind on this machine.
Package update takes only the major bumps where Dependabot covers NuGet, because Dependabot
proposes the minor and patch ones there, and a repository with no .NET package manifest skips
it before a subagent starts. Security review opens no issue in a bundle; its findings join the
one report, as devbook verify's drift does. Sunday's jobs all work on the chapters and
instruction files of the same repositories, and the digest ends the run, so its one report is the single Sunday read.
A job that is not about the repositories stays outside.

**The weekly retro is a weekend bundle of its own, after the other two.** It first stayed
outside, and the one machine running it across every repository did so through a routine made
by hand, `All repos · Weekly retro`, which no sync updates and which kept the pickup check the
catalog had already removed. The catalog now ships that bundle under the same title, so a
machine-level sync takes the hand-made routine over rather than adding a second. It reviews the
week, bundles included, so it fires at 12:00 on both weekend days, after Saturday's and
Sunday's bundles, and each repository's retro still runs at most once a week: Sunday's firing is
the retry for a repository the credit gate stopped on Saturday, and a stop is a skipped cell,
never a failure. It runs in the bundle's own session, like the issue sweep, because its review
is delegated to a fresh agent and its gate reads the plan's limits, neither of which a subagent
of the bundle can count on. One repository at a time also lets each gate read what the earlier
retros spent. Each repository lands its own draft, as its own routine did.

**Merge review and issue sweep are weekday bundles, one job each.** Nine per-repository
routines were left once the weekend bundles shipped: merge review in six repositories and issue
sweep in three. Both weekend bundles passed their first runs on 2026-11-18, Saturday's eighteen
jobs and Sunday's twenty-two with nothing failed, so the fan-out, the cap, and the one report
hold across repositories. What kept these two jobs out was their cadence, not the mechanism:
a verdict is read the morning a pull request waits for it, and a sweep's drafts the morning
they land, so each runs on weekdays rather than inside a weekend bundle. They are two bundles
rather than one because nothing orders them: merge review leaves drafts out, so it never reads
what the sweep lands, and a sweep running long must not hold back the verdicts. Issue sweep
keeps each repository's `maxResolve`: the bundle assembles the job's prompt by the rule the
repository's own routine used, the stamp's override included, so a run resolves as many issues
as before. Once each bundle's first run passes, its routines are retired by the rule below, a
person's yes for each repository and job that ran.

**A job a bundle runs is never a per-repository schedule, and each repository opts in.** By
2026-12-03 the one person running the marketplace scheduled everything through the machine's
bundles and had deleted every per-repository routine they covered. A job that was both a
bundle's job and a catalog schedule could still be selected per repository and fire twice, and
the rule that kept the two apart, *covered once the bundle has run it*, was the hardest part of
`update` to read. So the thirteen bundle jobs leave the schedule catalog for
`resources/jobs/`, each a target and a prompt with no cadence, and a name is a job or a
schedule, never both, which the catalog checker enforces. The bundle still decides per
repository from that repository's own `components.schedule.enabled`: it runs a job only where
the list names it. A repository with no entry, or no list, takes part in no job. The other
default, every job, would put the issue sweep's closes and the writers' drafts on a repository
that never asked, the morning after someone adds a checkout. The entry records no plugin
version: only per-repository routines read it, and each migration is idempotent by content.
`003-bundled-jobs` removes it and every job's `cron` override, since a bundle keeps its own
cadence.

**`c4-update` is a job of Sunday devbook review too.** It first stayed a per-repository
schedule on the belief that a bundle could not start an AppHost. Nothing supports that belief.
A bundle subagent has the shell `devbook:c4-update` needs, and the skill starts an isolated
AppHost instance of its own, so two repositories never share one. No repository had selected
it, and keeping one schedule per repository kept a whole second path alive in `init` and
`update`. It runs right after `devbook-validate`, only where the repository has an `arc42/`
folder and a C4 procedure under `.agents/skills/`: how a level is generated is the
repository's recipe, per the [C4 model record](c4-model.md), so no file type stands in for a
source. `004-c4-update-job` drops its `cron` override. If a recipe cannot start the AppHost
after all, the cell fails and says so, as the issue sweep's first
run proved for `Workflow`. With no schedule left per repository, `init` and `update` create no
routine for a repository: they record its opt-in and disable a routine left for a job, and the
catalog checker refuses a schedule that is not a bundle.

**No two bundles run a job in the same repository at once.** Issue sweep fires at 06:00 and merge
review at 08:00. The reason no bundle runs two jobs in one repository holds across bundles too:
each job fetches into the checkout and adds a worktree there. Issue sweep keeps 06:00 because its
runs are the long ones, a resolution being Scope through Build & Test, and its drafts should be
waiting when the working day starts. Merge review reads at most ten pull requests per repository
and writes no file, so it can start later and still be read that morning. A gap only makes a
collision unlikely, so each bundle checks a repository before starting a job there: one where
another bundle's job still runs goes to the back of the queue, and one still busy when nothing
else is left is reported not run, for the next weekday. The two hours are tuned after the first
runs, as the cap is.

**A sweep inside a bundle runs in the bundle's own session, because nesting does not work.**
Issue sweep runs `triage.workflow.js` and `resolve-issue.workflow.js` through the `Workflow`
tool. Run as a subagent of the bundle's own `Workflow` call, it was not given that tool: every
cell of the issue sweep bundle failed so from 2026-11-25 to 2026-11-30, in every repository.
So a job whose skill calls `Workflow` runs one repository at a time in the bundle's own
session, after `bundle.workflow.js` returns its prompts, and each sweep calls `Workflow` at the
top level as its routine did. That is still one session and spawns none; the cost is a fresh
context per job, since the sweeps now share one. Merge review calls no script of its own and
stays fanned out.

**A bundle that ran nothing says so, and retires nothing.** The failed week ended each run as a
plain report, and the per-repository sweeps had already been deleted as replaced, so no
repository was swept and nothing flagged it. A run where no cell landed a draft or finished is
reported as *Nothing ran* and closes its surface run blocked. A per-repository routine is
retired, and a job counted as covered by a bundle, only once a finished run shows that job's
cell in that repository as a draft or done; until then it is disabled, never deleted, so a
person loses no run history to a job the bundle has not yet taken over.

**A bundle fans out prompts the catalog already has, and carries no procedure of its own.** Its
skill runs one subagent per repository and job through the `Workflow` tool, as the issue sweep
already does, and never a separate session per job. Each subagent gets the prompt
`delivery-schedule:update` already assembles for that repository and job. Branch names, the
check for an open pull request, and the report frame therefore stay as they are. A fresh
context per job keeps heavy skills apart, and one failure is one cell of the report rather than
a stopped run.

**A bundle runs at most four subagents at a time.** At most two of them are jobs that write, and
no two jobs run in the same repository, so two worktrees never race on one repository's fetch or
branches: every job's preamble fetches into the checkout and adds a worktree there, a read-only
job's included. Read-only jobs fill the other slots from other repositories. When the plan's usage limit is hit, the
bundle starts no new job and lists the rest as not run, for the next week or `schedule-run`.
Seven jobs over six to eight repositories is about forty subagents, so the cap, not the cadence,
sets how long a run takes. It is tuned after the first runs. The weekday bundles keep it. Issue
sweep is a writer, so at most two sweeps run at once, one fewer than the three its routines
started together, and each sweep's own scripts stay inside its triage and resolution limits.
Merge review changes no file and pushes no branch, so it counts as a reader and four of its six
repositories run at once. On a weekday the bundles share the plan's usage with the person's own
sessions, which is why the cap is not raised.

**In a bundle, every job that changes files lands as a draft pull request, and no job opens an issue.**
The preamble marks a pull request ready once build and tests pass, but a bundle never does:
forty changes at once are reviewed on the pull request, as the issue sweep's are. Devbook
verify's drift table moves into the bundle report instead of `devbook-drift` issues. Prose check
opens a draft pull request with its edits, one commit per chapter, and skips an edit an earlier
closed pull request rejected, as instruction review already does. That reverses the prose check
catalog entry, which leaves out an editor on purpose: a list of findings is work a person still
has to turn into edits, while a commit per chapter is one they can keep or drop. The weekly
update and the change report change no file and stay in the bundle report.

A weekend bundle's job writes nothing else: it comments on, labels, and closes no issue, since
none of its jobs needs to. A weekday bundle's job makes the writes its skill makes run by hand, and no
more. Merge review posts one verdict comment per head commit and never approves or merges. Issue
sweep writes its classification and marker labels, comments its questions and likely duplicates,
closes an issue only on the high-confidence evidence the unattended lane already allows, and
lands each resolution as a draft. Those writes are the job: withheld, they would become a
weekday report a person applies by hand in several repositories, which is the work the routines
exist to remove. So the lines a bundle adds to each prompt state its own write rule, and the
weekday rule extends the weekend one for these two jobs alone; nothing a weekend job may write
changes.

**No run waits on the one before it.** A bundle's changes wait on GitHub as drafts, and its
report buries nothing, because the app now archives a session left inactive for seven days. The
pickup check that once held a report-only schedule until its last session was archived had made
every skipped run one more unarchived session, and 226 sat open on 2026-11-06. It went with the
last schedule that was not a bundle, together with the `result` field that chose it and the
schedule-level `maxResolve`, which only a job uses.

**A bundle finds its repositories on this machine, and that list is personal.** It reads each
main checkout's `components.schedule` selection and deduplicates by `origin` remote, because one
repository may have several checkouts that carry a selection. Each job's preconditions, such as
an adopted folder or a `tech/` layer, are checked before any subagent starts, so a job that could
only report their absence never runs. The list of checkouts lives under the user's devbook
config directory and never in a repository, because which folders a machine holds is a fact
about the machine. Once a bundle's first run passes, the per-repository routines it replaces are
deleted, so no job fires twice. The cost is reach: a bundle covers only the checkouts on the
machine that runs it.

**A run's report stays in the run's own session.** The catalog published every report as a
GitHub issue labelled `schedule-report` because a cloud session leaves nothing its owner can
open later. A local routine does: its session stays on the host's Routines page. So a report
is the run's last message, in a `report.md` template the entry point carries beside its
`SKILL.md` on the frame of `resources/report-contract.md` — a verdict line, *Needs you* first,
one table row per item, *Run* last. An issue is opened only where a skill's procedure files a
finding someone must work — a `devbook-drift` row, a security finding. The first issues read
as a wall of links on 2026-09-30, several pull requests packed into each bullet; that is what
the template's one-row-per-item rule exists to prevent. The cost is reach: the report lives on
one machine's scheduler page, and a morning brief no longer extends its window back to the
last one nobody closed.

**A role plugin holds no flow control.** The ported specialists each arrived with a mandatory
approve-handoff sequence, session-spawning tools, and a plan-and-checkpoint loop of their own.
A gate a plugin owns cannot be governed — configuration may add a gate and never remove one,
and a gate in an instruction file is outside that in both directions; two sequencers disagree
silently; and spawning in a role is fan-out through the back door. A specialist used bare is
less guided, which is the honest trade, and the checker refuses those tools on any non-runner
agent.

**The specialists left, and the by-name references with them.** Deleting seven plugins changed
no mechanism, which is the evidence the boundary was already right. `delivery` carried two
hundred `plugin:asset` references into them, and naming is not depending — but this marketplace
naming a plugin published from another is a coupling nothing here can check. Every stage names
the point it fills, and a repository's config is the only place a specialist's name appears, so
`delivery` alone is visibly capability-free at seven roles and seven services.

**Flows belong to `delivery`.** `devbook` enforces what a folder holds; the engine holds the
flow for each folder. The bridge that once held them was not a bridge: both foundations named
it, and it restated devbook's rules. No bridge is needed because rules reach a session through
the host, not a flow — `init` materializes them and any session reads them by path — so
the engine names folders and never the `devbook` plugin. What remains real and undeclared is
[debt 4](../tdr/4-delivery-depends-on-devbook.md).

**The guide is its own plugin.** A skill that explains the stack must name every part of it,
and a lower layer never names a higher one; both cannot hold in one plugin, so `devbook-config`
declares no `dependencies` and stays reachable with `devbook` absent. Its write skills
stop at the engine keys and invoke `devbook:init` or `devbook:update` for the stamp. It names a host's own
plugin directories on purpose: where a plugin is installed is a fact about a host and nothing
else, and no slot exists for it.

**The committed index was an extension, and is retired.** `devbook-derived` kept `_meta/`
committed where a repository enabled it; none did but this one, so it left the marketplace
([checks and indexes](checks-and-indexes.md)). The review plugin had no rule, no install, and
no stamp, and once contract 38 moved review state to the hosts it had nothing left to write:
it is removed, and `chapter-review` is `devbook`'s ([annotations](annotations.md)).

**The repository's procedures are an extension over the convention, not a payload of the
engine.** `start` and `capture` began as two seeds the engine's install wrote, because the
engine was the first thing that needed them. But the engine never read them as a plugin's
files: it named the skill and the path and expected a running application or evidence
back, which is the one shape that lets a repository hand-write both. Once `show` and `debug`
joined them — one composing the first two into a demo, one finding a cause with a breakpoint
rather than a person — four repository-owned procedures no phase calls two of had no reason to
ride in the engine, and a repository with no engine at all still wants all four. So they are
`devbook-procedures`, an L1 over `devbook` because the reconcile protocol and the stamp are
devbook's; the engine keeps its contract for what Validation expects back and names the skill
alone. The seam the move added is the **goal**: one sentence per procedure the plugin owns and
the wrapper carries, refreshed on every upgrade, while the body under `.agents/skills/` is the
repository's from the first edit. `delivery:init` and `delivery:update` survive as the stamp's holder, and `update`
releases its old claim on the two seeds — the protocol's adoption-changed case, which is why
the handover ships no migration.

**The procedures fold into `devbook`.** `devbook` is the plugin's only dependency, and what the
plugin takes from it is the machinery to write copies into a repository: the reconcile
protocol, the stamp with its per-file hashes, and migrations. `devbook:init` and
`devbook:update` already reconcile, stamp, and migrate, so the procedures become one more
part a repository adopts in `devbook`'s stamp, with their own `adopted` list kept. Demos
already live in `devbook` — `demo.mjs` and the demo address contract — so `prototype` and its
template sit beside their checker, and the reconcile protocol is read inside the plugin that
owns it instead of across a boundary. `run`, `capture`, `diagnose`, and `estimate` depend on
nothing, and the repository-owned copies keep their names, so `delivery` and every other
caller that names a procedure by skill changes nothing. The marketplace loses a plugin. The
cost is one stamp migration, which [install](install.md) records; a repository that wants
`run` and `capture` without a devbook folder already installs `devbook` as the dependency.

**The change lane is an extension over the convention, and OpenSpec is installed, never
copied.** A change is a set of deltas against devbook chapters, merged by devbook's own
`delta.mjs` and decided in the host that keeps the proposal's state, through
`devbook.decision@1`, so everything the lane adds is
procedure around a shape devbook owns: `devbook-openspec`, an L1 over `devbook`. It configures
OpenSpec through its documented surfaces — a project schema and `config.yaml` — rather than
forking a dozen skills against a project that releases every few weeks, and it names the engine
only as the `spec` and `tracker` providers a repository binds, so a repository without an engine
builds each step through OpenSpec's own `openspec-apply-change`.

**A second lane keeps the idea and drops OpenSpec.** `devbook-changes`, another L1 over
`devbook`, holds a change as whole copies of the chapters it will change, with the commit they
were taken from, so `git merge-file` carries main's edits in and lands the copies with only a
true overlap left for a person. Merging the change's pull request is the agreement, and
`plan.md` is a Backlog import plan whose steps point at the copies. It sits beside
`devbook-openspec` while repositories move: its `init` imports their open OpenSpec changes
through devbook's own merge and retires OpenSpec. The trade-off is a full copy per touched
chapter, against a delta's single section.

**Showing before telling is a plugin of its own, named by skill and never by plugin.** A
person takes in a diagram, a file tree, or a type signature faster than the paragraph that
describes it. Three places want that: a devbook chapter, a pull request description, and the
report a flow gives the person at each stage and gate. The guidance is one skill, `show-me`, in
`devbook-skills`, an L0 plugin that depends on nothing. `devbook` and `delivery` name the skill
alone, the way `delivery` names `run` and `capture`, and declare no dependency on it. Where the
skill is absent, each caller keeps its own short rule: `devbook-writing.md` keeps its table of
diagram kinds, and the engine reports in prose as before. A declared dependency would install a
second plugin with each foundation for guidance that only improves how output reads, and a
missing skill must cost readability, never a load. `domain.md` and its splits are the exception
in the devbook: they keep the diagrams `devbook-domain.md` prescribes, because that rule already
fixes the model chapter's shape. A session-start hook carries the skill into ordinary replies,
which no caller names; it is guarded like every other, and it still installs nothing.

The same plugin holds `research-brief`, on the same terms: a cited answer from primary sources
to a question the repository cannot answer. `delivery`'s Scope phase names it when an external
fact decides scope, and its Drafting phase names it for `arc42/` and `tech/`. It returns the
brief and writes nothing, so one skill serves every place a brief lands — a decision record's
options, an OpenSpec change's `research.md`, a ticket — without knowing any of them. Without
it, each caller cites the primary source itself or leaves the fact open.

`pr-body` joins them: a pull request description as Summary, Evidence, and Merge Danger, the
last declaring a one-way or two-way door and its blast radius. `delivery`'s Create Pull Request
phase and `delivery-schedule`'s draft pull request contract name it, and `schedule-merge-review`
weighs its verdict by the declared door. The door is the reviewer's question, so it is
written where the reviewer reads: a one-way door — a migration, a renamed config key or stamp
field, deleted data, an edited `accepted` chapter — links the decision record it rests on. A
repository's own pull request template still wins; the skill fills the sections that match.

`retro` joins them too: one session or one delivery run read back with the person present,
through one set of lenses, ranked by what the next run would save. The weekly retro schedule
read the same evidence through three lenses of its own, so the set now lives in `retro` alone
and `schedule-weekly-retro` names the skill for it, keeping its three as the rule for when the
skill is absent. `delivery`'s Summary offers a retro once a run took two or more revise rounds
at Personal Validation, because repeated rounds are the clearest sign the environment cost the
run something. Its one rule carried from upstream decides where a finding lands: a mechanical
violation gets a check, because a check fires every time and a written rule costs context on
every load and still fails.

`wayfinder` widens what the plugin is. The other four are guidance a caller names; `wayfinder`
is a procedure a person invokes, no plugin names it, and it writes — a `wayfinder:map` issue and
its decision tickets on the repository's tracker. It belongs here anyway, because what it
needs is what L0 allows: the host's issue CLI, `research-brief` beside it, and a `grilling` or
`prototype` skill named alone, with an inline fallback for grilling. It writes nothing in the
repository and stamps nothing, so the plugin still installs nothing and declares nothing. A map
spans many sessions and resolves one decision per session, which a flow cannot be: a flow is one
session ending at a gate. Nor does it name the engine or the change lane — the destination a
map reaches, a spec or a decision, is handed to whichever lane the person picks. The issue sweep
leaves its issues alone by label, so an unattended run never claims or closes a ticket that
belongs to a person's map.

## Rejected

```meta
```

- Fan-out or scheduling as skills inside the engine; the triggers outside and the procedures in.
- The unattended stack update running `delivery-schedule:update` with the rest: a schedule
  would re-sync the scheduler that fires it, from no person's turn.
- Cloud sessions as the schedule's runtime, beside or instead of local routines. A cloud clone
  installs none of the marketplace's plugins, so the run cannot reach its skill; keeping both
  would fire every schedule twice. A setup script that installs the plugins in the cloud
  environment would make the environment, not the repository, the thing a schedule depends on,
  and it is personal.
- One session per job in a bundle: a skill that starts sessions breaks the rule that nothing
  here spawns one, and each would be one more session to archive.
- A bundle skill that restates each job's procedure: a second copy of every job's rules, drifting
  from the prompt `delivery-schedule:update` assembles.
- A bundle written by hand rather than shipped in the catalog: no sync updates it, and
  `All repos · Weekly retro` kept the pickup check the catalog had already removed.
- A lower cadence per repository instead of bundles: the scheduler page still lists one routine
  per repository and job.
- A pull request marked ready in a bundle once build and tests pass: forty changes arrive at
  once, and none has had a person look at it.
- Merge review and issue sweep in a weekend bundle: they are read every weekday, so a pull
  request would wait days for its verdict and a week of issues for triage.
- Merge review and issue sweep in one weekday bundle: nothing orders the two, and the verdicts
  would wait on the slowest sweep.
- Both weekday bundles at 06:00: two jobs would fetch into one checkout and add worktrees there
  at once. Nor does one bundle fire the other: that is a schedule starting a run from no
  person's turn.
- A weekday bundle held to drafts only, as the weekend ones are: merge review would post no
  verdict and the sweep would label and close nothing, leaving each for a person to apply.
- Keeping the issue sweep routines if a bundle subagent cannot call `Workflow`: three routines
  stay on the list for a limit the bundle's own session works around.
- A tighter cap for the weekday bundles: the routines already ran three sweeps at once, and the
  cap's two writers are fewer.
- The list of checkouts in a repository: it names folders on one machine.
- Reports as `schedule-report` issues once schedules ran locally: a report is read once, and
  as an issue it needs closing, sits in the backlog the issue sweep triages, and is written
  for GitHub's renderer rather than the session it came from.
- Keeping the specialists with their references, on the argument that an unresolvable reference
  degrades one stage.
- The guide as a skill inside `devbook`, or as an L1 extension over it.
- A `devbook-flows` bridge holding the folder flows.
- Keeping the seeds in `delivery` and adding `show` and `debug` there: two skills no phase
  calls, in a plugin a repository without an engine never enables.
- `show-me` inside `devbook`: a pull request and a flow's report are not devbook's concerns,
  and a repository running the engine without devbook would lose it.
- `devbook` and `delivery` declaring `devbook-skills` in `dependencies`: guidance that only
  improves readability would decide whether a foundation loads.
- A migration for the seed handover: `delivery` is payload-only and the protocol gives such a
  component hash-matching and orphaning as its whole mechanism.
- Folding `devbook-procedures` into `devbook-skills`: the procedures need the reconcile
  protocol, so `devbook-skills` would depend on `devbook` and become L1, while
  `devbook-writing.md` in `devbook` names `show-me` from it — a lower layer naming a higher
  one. It would also change what `devbook-skills` is, from a plugin that installs nothing to one
  with an install, a stamp, and migrations.
- Splitting the procedures, `prototype` into `devbook` and the other four into
  `devbook-skills`: the four still need the install machinery, which needs either a
  dependency on `devbook`, the layering problem again, or a copy of the reconcile protocol,
  which breaks one rule, one file.
- `wayfinder` as a flow in `delivery`, or inside `devbook-openspec`: a flow is one session
  ending at a gate and a map spans many, and the change lane starts from a proposal, which is
  what a map finds its way to. Naming either would make an L0 plugin name a higher layer.
- Keeping `devbook-procedures` as an L1 plugin of its own: it duplicates the adoption, stamp,
  and migration surface `devbook` already has, for a plugin no repository can install without
  `devbook`.

## History

```meta
```

| Date | Change | Why |
| --- | --- | --- |
| 2026-12-04 | The `c4-update` job runs where `arc42/` is adopted and `.agents/skills/` holds a `c4-containers`, `c4-components`, or `c4-code` procedure, no longer wherever a `.csproj` is tracked. | Each level is now a repository procedure, per the [C4 model record](c4-model.md), so a `.csproj` says nothing about whether a level has a source. |
| 2026-12-04 | The pickup gate, the schedule's `result` field, and its `maxResolve` are removed, and the preamble's rule 1 always adds the run's own worktree. No migration: the fields lived in shipped catalog files, never in a repository's stamp. | Once every schedule is a bundle, none of them was reachable. |
| 2026-12-03 | `c4-update` becomes a job of Sunday devbook review, after `devbook-validate`, skipped where there is no `arc42/` folder or no `.csproj`. `004-c4-update-job` drops its `cron` override, and no schedule is left per repository. | A bundle subagent can start an isolated AppHost, no repository had selected the schedule, and it alone kept the per-repository path alive. |
| 2026-12-03 | `devbook-changes` is a second change lane, an L1 over `devbook` beside `devbook-openspec`: a change is whole copies of the chapters it will change under `.devbook/changes/<name>/`, kept current and landed by `git merge-file` against the commit the copies were taken from, agreed by merging its pull request, and planned as a Backlog import plan. Its `init` imports a repository's open OpenSpec changes and retires OpenSpec. | Deltas copied whole sections with no record of their source, so every edit on main had to be repeated by hand in every open change; the OpenSpec CLI added a fixed root, a recurring `specs/` folder, and a validate that checked nothing of devbook's. |
| 2026-12-03 | A bundle's job is never a per-repository schedule: the thirteen jobs move to `delivery-schedule`'s `resources/jobs/` with no cadence, `components.schedule.enabled` is a repository's opt-in that the bundle reads, no entry or no list is no job, and the entry drops `pluginVersion` through `003-bundled-jobs`. `c4-update` is the one per-repository schedule left. | Every routine a bundle covered had been deleted, a job selectable both ways could fire twice, and a version only per-repository routines read was noise. |
| 2026-12-03 | The weekly retro ships as a weekend bundle, `All repos · Weekly retro`, at 12:00 local time on Saturday and Sunday: it runs in the bundle's own session one repository at a time, and a credit-gate stop is a skipped cell. | A hand-made bundle ran it across the machine with nothing to sync it; the retro delegates through `Agent` and reads the plan's limits, which a bundle subagent cannot count on. |
| 2026-12-03 | `devbook-derived` leaves the marketplace; no plugin keeps a committed index. | It was adopted nowhere but here. |
| 2026-11-18 | Merge review and issue sweep become weekday bundles, `All repos · Merge review` and `All repos · Issue sweep`, replacing nine per-repository routines once each first run passes and a person says yes. Issue sweep fires at 06:00 and merge review at 08:00, and no bundle starts a job in a repository where another bundle's job still runs. A weekday job makes the writes its own routine makes, verdict comments or labels, evidence-backed closes, and drafts, while the weekend bundles stay drafts only. The cap stays, with merge review a reader. Issue sweep keeps each repository's `maxResolve`. The first run proves a sweep can call `Workflow` from a bundle subagent; if it cannot, the sweep bundle runs its jobs one at a time in its own session. | Both weekend bundles passed their first runs, and these two jobs had stayed out for their cadence alone. |
| 2026-11-10 | Saturday code health ships: a repository's jobs start in the bundle's order, package update takes only majors where Dependabot covers NuGet and skips a repository with no .NET package manifest, and security review's findings go into the bundle report instead of issues. | A reader filling a free slot could start security review before the stack update, whose finding explains a later failure; Dependabot already proposes the minor and patch bumps where it covers NuGet; a bundle opens no issue. |
| 2026-11-10 | A bundle runs no two jobs in one repository, read-only ones included. | Every job fetches into its repository's checkout and adds a worktree there, so two readers race on the same refs as two writers do. |
| 2026-11-10 | A schedule may be a bundle: one local routine that runs catalog jobs across every repository on the machine, one `Workflow` subagent per repository and job, fed the prompt `delivery-schedule:update` assembles. Two ship: Saturday code health and Sunday devbook review. At most four subagents run, two writers, never two in one repository. Every change lands as a draft and opens no issue, verify's drift table and the digest stay in the report, and prose check lands its edits as a draft. There is no pickup check, and the checkout list is personal. | 42 routines over six repositories were a list nobody could scan, and a week's reports read best across repositories. |
| 2026-11-05 | `devbook-skills` gains a session-start hook and `show-me` an orientation card; `delivery`'s handback, gates, and summary name the card, still with no declared dependency. | A person switching between sessions must see what a reply is about at once, and ordinary replies have no caller to name the skill. |
| 2026-10-12 | A routine's worktree option is on by default: `delivery-schedule:update` sets it where the scheduler takes it and reports each routine a person must switch on by hand, and the preamble's rule 1 works in the host's worktree when there is one and adds its own only when there is not. | — |
| 2026-10-06 | `devbook-skills` ships `wayfinder`, adapted from `mattpocock/skills`, and widens from guidance callers name to planning a person runs: a `wayfinder:map` issue with decision tickets as child issues linked by native blocking, one ticket per session, on the repository's tracker through the host's issue CLI. It stays L0, names `research-brief` and a `grilling` skill alone, and never names the engine or the change lane. | — |
| 2026-10-06 | `devbook-skills` ships `retro`, adapted from `mattpocock/skills` and merged with `schedule-weekly-retro`'s lenses, which now names it for them; the engine's Summary offers it after two or more revise rounds. A mechanical violation gets a check, never a written rule. | — |
| 2026-10-05 | The fold lands: the seeds, the wrapper shape, and the demo template and sample move under `devbook`'s `assets/procedures/`, `devbook:init` and `devbook:update` adopt and reconcile the procedures, the session-start paragraph joins devbook's hook, and `devbook-procedures` leaves the marketplace. | — |
| 2026-10-05 | `devbook-skills` ships `pr-body`, adapted from `mattpocock/skills`; the engine's Create Pull Request phase and the schedule sweeps' draft pull requests name it alone, and `schedule-merge-review` weighs its verdict by the declared door, a one-way door with no decision record linked being Blocking. | — |
| 2026-10-05 | `devbook-procedures` folds into `devbook`: the procedures become a part a repository adopts in `devbook`'s stamp. Decided here; the fold lands as its own change. | `devbook` is the plugin's only dependency and already reconciles, stamps, and migrates, and demos already live there. |
| 2026-10-05 | `devbook-skills` ships `research-brief`, adapted from `mattpocock/skills`; the engine's Scope phase and its `arc42/` and `tech/` Drafting name it alone and cite external facts themselves when it is absent. It writes nothing. | — |
| 2026-10-01 | `devbook-skills` is an L0 plugin shipping `show-me`; `devbook-writing.md` and the engine's pull request and report-back name the skill alone and keep their own rule when it is absent. `domain.md` keeps `devbook-domain.md`'s diagrams. | — |
| 2026-09-30 | A scheduled run's report is its session's last message, never a `schedule-report` issue; every reporting entry point carries a `report.md` template on the frame of `delivery-schedule`'s `resources/report-contract.md`. | — |
| 2026-09-28 | `devbook-openspec` is the change lane's plugin, an L1 over `devbook`: it installs and configures the OpenSpec CLI at `openspec/` in the repository root, provides `spec` and `tracker` to an engine by name, and lands a change by merging through devbook's `delta.mjs` before `openspec archive` moves the folder. | — |
| 2026-09-28 | Every schedule is a local routine: `delivery-schedule` creates through a local scheduler only, disables cloud copies, and stops writing the marketplace keys into committed settings; the `{{checkout}}` placeholder and a worktree rule enter the preamble, and `ext.schedule` is no longer read. | — |
| 2026-09-26 | The weekly `devbook-update` schedule runs `devbook-config:update` unattended and lands a draft pull request; it installs no plugin and never runs `delivery-schedule:update`. | — |
| 2026-09-26 | `devbook-procedures` seeds a fifth procedure, `estimate`: story points sized against the repository's own finished work. Nothing depends on it; a caller that finds it absent sizes by its own rule and says so. | A pace measured in points means the same across plans. |
| 2026-09-21 | `fleet` is deleted: the issue sweep is a `delivery-schedule` entry point, sequential in one session, and nothing in the marketplace spawns a session. An unattended run closes an issue on high-confidence evidence of it being resolved, the one exception to *never close*; every pull request the sweep opens is a draft. | — |
| 2026-09-21 | `devbook-procedures` seeds `start`, `show`, `capture`, and `debug` with a fixed goal per wrapper; `delivery` seeds nothing and names the skills alone. | — |
| 2026-09-17 | `devbook-derived` is the committed index's plugin; the review plugin ships skills only. | — |
| 2026-09-07 | The five folder flows move into `delivery`; the `devbook-flows` bridge is removed. | — |
| 2026-09-07 | `delivery-schedule` holds every unattended entry point and its triggers; a schedule is never a procedure. | — |
| 2026-09-07 | Seven specialist plugins leave; every stage names a point, and no plugin names one published elsewhere. | — |
| 2026-09-07 | `devbook-config` is a plugin of its own with no dependencies. | — |
| 2026-09-04 | A role plugin holds no gate, no sequencing, no spawning, no delegation. | — |
| 2026-09-03 | The sweep skills land in `fleet`, an L1 extension over `delivery`. | — |
| 2026-09-02 | One folder per plugin; dependency, bridge, and surface are the three ways to couple. | — |
