---
name: factory-contract
description: The factory configuration a delivery.sequencer@1 provider answers — the shared start, lanes over delivery's blocks with each step's who-and-how, conditional gates, Implement and Review in turns or together, the ship flow, the autonomy record — and every refusal its checker must give, each by code.
---

# Factory Contract

The shape is `factory.schema.json`; the blocks, their outcomes, the six operations, and autonomy
are delivery's, in `engine-contract.md` under **The Sequencer** — named here, never restated.
`defaults/lanes.json` is the seed and `conformance/*.json` the vectors. Long by kind: a contract
is the single source its checker, its seed, and its vectors point at.

## The configuration

- **`start`** is the shared start, `["update-base", "scope"]`. Scope derives the kind, and the
  kind picks the one lane that claims it.
- **`entry.onStart`**, optional, is the status a run moves its Backlog entry to when it starts.
- **`lanes`**, keyed by id. A lane has a display `name`, a `flow`, the `kinds` it claims — `flow-code`'s change
  kinds, or `flow-spec`'s folders `arc42`, `domain`, `tech`, `design`, `ai` — the step it begins
  at in `first`, and its `steps`, keyed by id.
- **A step is one block:** `phase` (a `phase-*` id, qualifier allowed), `check: "ready"`, or
  `gate`. It carries `next` and, on a phase step, only the fields of a `phases` entry — `agent`,
  `skill`, `model`, `effort`, `mcp`, `before`, `after`, `app` on `phase-verify`, `targets` on
  `phase-report-back` — plus `budget`, `when: { kinds }`, and `withReview` on `phase-implement`.
- **`next`** is one step id for every outcome, an object keyed by the block's outcomes, `scope`
  to go back to the shared start, or `null` to end. A step with `when` takes its `skipped` edge
  for any other kind. Any block may end `blocked`, which stops the run and is never an edge.
- **`budget`** bounds how often a run passes its step within one unit of work — Review's rounds
  per slice, the ready check's returns. Spent, the run goes to the next gate with the open items.
- **`withReview`** is `in-turns`, a slice built and then reviewed, or `together`, Review reading
  a snapshot of a finished slice while Implement builds the next.
- **A gate** is `"personal-validation"` or `{ kind, … }`: `approval` with `purpose`, `prompt`,
  `show`; `notification` with `mode` `inform` or `ask`, and `text`; a fact gate —
  `dependencies`, `no-impediment`, `pr-checks` (`approvingReview`), `in-iteration` — with a
  `timeout`, an ISO 8601 duration. `appliesWhen` holds `target` (`default-branch` or patterns
  such as `main, release/*`) and `paths` (globs); unknown means the gate applies. Personal
  Validation takes its one condition on the step, beside `"gate": "personal-validation"`.
- **`ship`** runs at Dark only: `checks`, `branch`, and `comments` reactions, each a skill and
  a `budget`, then `mergeReady`, within `watchDays`. Backlog's merge queue merges; no agent does.
- **`autonomy`** is the record — `level`, `limits`, `switches`, `reviewer`, `autoMerge` — and is
  read-only to every tool.

## Refusals

Checked on every save and again at `start_run`. A configuration that trips one stays a draft;
runs keep the last valid version. A checker reports every refusal it finds, each by code.

| Code | Refused | Why |
| --- | --- | --- |
| `shape` | Anything `factory.schema.json` refuses | The rules below read a well-formed graph |
| `unknown-block` | A `phase` outside delivery's blocks for the lane's flow | Configuration chooses among blocks; it never adds one |
| `prompt-text` | A `prompt`, `instructions`, `brief`, or `text` on a phase or check step | A lane says which blocks run and by whom, never what a block does |
| `missing-required-block` | A lane without a block delivery marks required for its flow | Plan, Verify, and Spec Check are the only optional ones |
| `kind-unclaimed` | A kind of either flow no lane claims | Scope's answer must lead to a lane |
| `kind-claimed-twice` | A kind two lanes claim | Scope's answer must lead to exactly one |
| `personal-validation-bypassed` | A path from `first` to `phase-create-pr` that skips `personal-validation` | It is never removed or moved, at any level |
| `shared-start` | A `start` other than update-base then scope, or either inside a lane | Every run opens with Update Base, and Scope picks the lane |
| `unknown-condition` | An `appliesWhen` key other than `target` and `paths` | Two conditions are all a gate may take |
| `personal-validation-condition` | A condition on Personal Validation other than `target: "default-branch"` | Nothing reaches the default branch without it |
| `gate-inside-together` | Implement and Review `together` that do not edge straight to each other | They overlap, so there is no moment to hold at |
| `unbounded-cycle` | A cycle with no `budget` on any of its steps | Every loop needs a bound |
| `unknown-outcome` | A `next` key the block never reports — `skipped` included, unless the step has `when` | The edge could never be taken |
| `unknown-field` | A key outside the step's fields: `app` off Verify, who-and-how on the ready check | A step chooses only what `config.json` could |
| `personal-validation-field` | Any key on Personal Validation but `gate`, `next`, `appliesWhen` | It takes no agent, model, or budget |
| `fact-gate-timeout` | A fact gate without a `timeout` | A wait must end |
| `pr-checks-before-validation` | A `pr-checks` gate reachable before `personal-validation` | Personal Validation's handoff opens the draft pull request |
| `unknown-step` | A `first` or `next` naming no step of the lane, other than `scope` | The edge leads nowhere |
| `missing-edge` | An object `next` without an edge for an outcome the block reports | The run would stop at an answer it was given |

Backlog cannot see which plugins a machine has, so an `agent` or `skill` is checked for shape
only. The runner resolves it when the phase starts, reports it through `set_run_context`, and runs
the phase on the engine's default when it resolves to nothing.

## Conformance vectors

Each `conformance/*.json` is `{ "description", "valid", "refusal", "configuration" }`. A valid
vector trips nothing; an invalid one trips exactly its `refusal` and nothing else. A provider's
own tests run every vector and agree with each.
