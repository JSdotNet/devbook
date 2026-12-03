# Sequencer

```meta
date: 2026-12-03
related: [".devbook/arc42/09-architecture-decisions.md", ".devbook/arc42/adr/flow-engine.md", ".devbook/arc42/adr/configuration.md", ".devbook/arc42/adr/surfaces.md", ".devbook/arc42/adr/chapter-schema.md#branch-true-devbook", ".devbook/arc42/building-blocks/delivery-backlog.md", ".devbook/arc42/08-crosscutting-concepts.md#phase", ".devbook/arc42/08-crosscutting-concepts.md#gate"]
c4: ["marketplace.delivery-backlog"]
c4-touches: ["marketplace.delivery.flow-runner", "marketplace.delivery.gate", "marketplace.delivery.stack-config", "backlog"]
```

The order a run follows is a capability, `delivery.sequencer@1`, resolved from the live tool list
like a surface. When a provider answers with a configuration, the runner asks it for every next
step and holds every gate it returns; when none answers, the runner follows its built-in order.
The engine names no provider. `delivery-backlog` is the first one: it reaches the **Factory** in
the Backlog desktop app, where a person arranges delivery's building blocks into lanes, one
configuration per repository. Each repository has an autonomy level, and at Factory and Dark a
reviewer on another provider plus every merge check answer Personal Validation, up to a ceiling
the repository commits.

## Why

```meta
```

**A capability, not a file.** The order lives where a team already plans and watches its work,
so it is drawn and edited there and the repository holds no copy. The runner finds the provider
the way it finds a surface: by group name in the live tool list, in either host spelling. No
provider, or a provider that holds no configuration for the repository, is the built-in order of
the [flow engine](flow-engine.md), unchanged. A run pins the configuration version it started on.
Once it starts on one it never falls back mid-run: a provider that stops answering is a tooling
failure, because two orders for one run would be two places that decide.

**Delivery ships the blocks, the Factory arranges them.** Delivery publishes every phase, the ready
check, and the gate kinds as building blocks. Each block is marked required or optional and reports
a closed set of outcomes, and an edge in a lane is one of those outcomes. Plan, Verify, and Spec
Check are optional. Spec Check stays optional: a repository without chapters has nothing for it to
check. Everything else is required: Implement or Drafting, Review or Check Review, Build & Test for
code, the ready check, Personal Validation, and the closing phases. A step names a block and the
same who-and-how fields as a [`phases` entry](configuration.md), resolved the same way, with the
personal overlay still winning for model and effort. A step never carries prompt text, so a lane
decides which blocks run, in what order, and by whom, never what a block does.

**One configuration per repository, with lanes.** The defaults are three lanes:

| Lane | Flow | Takes |
| --- | --- | --- |
| Feature | `flow-code` | Every kind but `defect` |
| Bug | `flow-code` | `defect` |
| Spec | `flow-spec` | Every devbook folder |

Update Base and Scope are a shared start. Scope derives the kind, and the kind picks the lane.
Every kind is in exactly one lane, so a repository may split `dependency` off into a lane of its
own, and a kind may now change which phases run. Every lane ends in Personal Validation, Create
Pull Request, Report Back, and Summary. This supersedes two bullets of the flow engine: the
rejection of a per-repository stage definition, and the rule that a kind never changes which
phases run. Both still hold for the built-in order.

**Implement and Review may work at the same time.** A lane sets whether the two take turns, a slice
implemented and then reviewed before the next starts, or work together, Review reading a finished
slice while Implement builds the next one. Together, Review reads a snapshot of the finished slice,
because nothing is committed yet and the working tree keeps moving. Its blockers reach Implement at
the end of a slice, within the same round budget, and no gate may sit between the two. Taking turns
stays the default of the built-in order.

**A gate may say when it applies.** A condition names the target branch, the default branch or a
pattern such as `main, release/*`, and changed paths, such as `src/payments/**`. The target is
fixed at Update Base and pinned on the run, so an entry's text cannot change it; retargeting the
pull request puts every skipped gate back. Unknown means the gate applies. A skipped gate is
recorded with its condition and is never an approval.

**Personal Validation may be limited to the default branch, at every level.** Work into a
sub-branch is then validated when that branch is merged into the default one, as one change, with
the list of what was skipped in view. Review, Build & Test, Verify, and the ready check still run
on every task. Personal Validation takes no other condition, so nothing reaches the default branch
without it.

**Autonomy says who answers Personal Validation, never whether it runs.**

| Level | Starts the work | Answers Personal Validation | Merges |
| --- | --- | --- | --- |
| Manual | A person, every session | A person | A person |
| Assisted | The dispatcher, from what a person queued | A person, on every draft pull request | A person |
| Factory | As Assisted | A reviewer on another provider plus every merge check | A person, or Backlog's merge queue once switched on |
| Dark | As Factory | As Factory | The ship flow, through Backlog's merge queue |

At Factory and Dark four switches send a change to a person instead: protected areas, devbook
changes, spec approval, and a spot-check share of automatic merges. Spec approval is on by default
at Factory and Dark. A stand-in is recorded as one: the run stores who answered, and a pull request
the stand-in passed says so. Nothing a reviewer writes counts as a person's approval.

**The ceiling is committed.** `policy["autonomy.ceiling"]` in `.devbook/config.json` takes
`manual`, `assisted`, `factory`, or `dark`, and absent means `assisted`. A run uses the lower of
the repository's level and that ceiling, and every overlay is refused the key. Taking a person out
of the gate is the one thing the Factory loosens, so it is the one thing a reviewer must see in a
pull request. The key has a safe default, so no migration is owed.

**Dark is Factory plus the ship flow.** At Dark a change is not finished at ready for review: the
ship flow watches the pull request, fixes failing checks, updates a stale branch, and answers a
trusted review comment, with delivery's pull-request blocks, until Backlog's own dispatcher and
merge queue merge it. No agent merges. Nothing files work against a vision and nothing hands the
repository to another factory: there is no scout and no CodeDen.

**Three gate answers.** The engine keeps approve, revise, and decline. A host maps its own answers
onto them: Backlog's Approve + follow-up is approve, and Reject is decline. The host files any
follow-up itself; the runner never files one.

**Fact and notification gates are the host's.** Beside the decision gates, a provider may hold
two more kinds, and the host answers or watches them:

- **Fact gates:** dependencies done, no open impediment, the pull request's checks, in this
  iteration.
- **Notification gates:** `inform`, which tells a person and holds nothing, and `ask`, which holds
  until a person replies.

A fact only holds a
run back or lets it go, and never counts as a person's answer, so it can never stand in for
Personal Validation or an approval.

**Claude Code follows the sequencer; Copilot keeps the built-in order.** On Copilot the runner keeps
the built-in order and says so once per run, as it does for an effort it cannot set.

**The configuration is per person.** It replicates between the owner's own devices, as the
[branch-true decision](chapter-schema.md#branch-true-devbook) lets each host keep a repository's
workflow state for its owner. It may live outside the repository because the guards do not depend
on review: the provider refuses on every save a lane without a required block, a kind in no lane or
two, a path to Create Pull Request that skips Personal Validation, a cycle without a budget, and an
outcome its block never reports. A configuration that breaks a rule stays a draft, and runs keep the
last valid version. Every run reports the configuration and version it followed, or that it ran the
built-in order with the `phases` map.

**Named Factory.** The Backlog tab is Factory, its page the Factory map, the record the factory
configuration, and the app's feature flag `factory`.

## Rejected

```meta
```

- A standalone `flow-backlog` runner shipped by `delivery-backlog`: it would duplicate the gate, the
  ready check, the commit point, and the surface fan-out, and call `phase-*` skills that only the
  flow runner may call.
- The configuration committed in `.devbook/config.json`: the order would sit in a JSON file nobody
  draws, and a team that owns its process in Backlog wants to see and change it there.
- Answering the sequencer through `delivery-surface-backlog`: a surface decides nothing, and a
  surface server that started deciding would make every install of it opt into a sequencer.
- An open phase list, or prompt text in a step: configuration chooses among blocks the engine
  implements and never adds one.
- Falling back to the built-in order when the provider stops answering mid-run.
- Personal Validation removed or moved at any level, or conditioned on anything but the default
  branch.
- A fact gate or a notification counting as a person's answer.
- Spec Check required: a repository with no chapters could not configure a lane.
- The runner filing a follow-up entry: that is the host's, which knows its own tracker.
- A scout, a vision file, and CodeDen at Dark: Dark stays inside Backlog's own dispatcher and merge
  queue.
- One configuration shared by a team: no shared store exists, and a per-person record replicates
  through the one Backlog already has.
- A ceiling raised by an overlay, or an autonomy level raised by any tool: a level is raised only by
  a person in the app, and the ceiling only by a pull request.

## History

```meta
```

| Date | Change | Why |
| --- | --- | --- |
| 2026-12-03 | `delivery.sequencer@1` decided, with `delivery-backlog` as its first provider and Backlog's Factory behind it: lanes per repository over delivery's building blocks, Implement and Review together over a slice snapshot, conditional gates, Personal Validation limited to the default branch, four autonomy levels with a stand-in at Factory and Dark under the committed `policy["autonomy.ceiling"]`, Dark as Factory plus the ship flow, and host-held fact and notification gates. Supersedes two bullets of the [flow engine](flow-engine.md). | A team that plans its work in Backlog wanted to see and change the order a run follows there, and to let a repository run with less of a person in the loop without weakening the gate. |
