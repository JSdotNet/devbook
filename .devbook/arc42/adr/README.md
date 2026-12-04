# Decision Records

```meta
index: root
related: [".devbook/arc42/09-architecture-decisions.md"]
```

A choice this repository made and can defend — one whose reversal would cost a migration of
code, data, or an installed machine. One record per concern, named for the concern,
always describing the standing choice, with a `## History` table carrying every decision that
shaped it. A naming, layout, or process choice is not a record: the rule or chapter that states
it carries the reason.

`devbook-arc42.md` fixes the History header as `Date | Change | Why`, per the
[C4 model record](c4-model.md), and every record here uses it. The older records were split
row by row when [TDR 10](../tdr/10-the-c4-rules-run-ahead-of-this-devbook.md) was resolved;
a row whose reason was never written down reads an em dash in the Why column.

A record belongs here rather than in [chapter 11](../11-risks-and-technical-debt.md) when
**something was decided**. A debt record names a gap somebody found and left open. The test is
whether the document can end in an answer; if it ends in two options and no pick, it is
[debt](../tdr/README.md).

## The set

```meta
```

| Concern | Standing choice | Last decided |
| --- | --- | --- |
| [Hosts](hosts.md) | One authored copy per asset, a wrapper per host where filenames differ, nothing names a host's own file or capability save five recorded divergences, a checker over hand-authored files. | 2026-09-28 |
| [Configuration](configuration.md) | One committed `.devbook/config.json` with the engine's four keys — `bindings`, `phases`, `policy`, `gates` — the optional `areas`, and every component's entry; one complete phase map per flow, with model and effort as team defaults; an overlay that wins field by field and can only tighten the guards; runtime facts in the `run` recipe. | 2026-10-05 |
| [Install](install.md) | A plugin reaches a repository only through its `init` and is kept current by its `update`, one way, hash-tracked; `validate` checks the corpus and `devbook-config:doctor` the installation; only `devbook` carries a ledger; this repository adopts like any other, its vendored copies checked against the plugins; component pairs are hidden from the menu behind `devbook-config`; a procedure's path moves by script; procedures install with `devbook`, their stamp entry moved by `027-procedures-in-devbook`. | 2026-12-03 |
| [Checks and Indexes](checks-and-indexes.md) | Three checks on every pull request and the validator on the `--check` path, all `devbook`'s; no committed `_meta/` index, its plugin `devbook-derived` retired and `--write` left with no caller here. | 2026-12-03 |
| [Chapter Schema](chapter-schema.md) | One layout under `.devbook/`; a branch's devbook states only what is true of its code, and workflow state exists only for a change proposal, a decision record under discussion, and a debt record, kept by each host outside git, with `status`, the rungs, and `sync` out of the `meta` block since contract 38 and a `tech/` or `ai/` rating spelled `rating`; a context opens with `context.md`, describes its skills, and a term is a chapter or an alias in `domain.md`; `model.md` is context, never a sync unit, and a flow opens the chapter of what moves. | 2026-10-29 |
| [Demos](demos.md) | One self-contained `*.demo.html` per bounded context or page under `domain/`, named for the page it belongs to or placed by a chapter's `demo` field; written only by `/prototype` as a standalone file that knows its question and not its lifecycle, and carried into `domain/` by a `flow-spec` pull request or an OpenSpec proposal, its author's choice; the template lives in `design/`. | 2026-10-02 |
| [Journey Specs](journey-specs.md) | devbook points at a journey's spec through files — the header, part titles, `shot()`, the reporter, the coverage check — and the repository runs it, grouping the parts and applying the setup itself. | 2026-11-12 |
| [C4 Model and Test Evidence](c4-model.md) | One Structurizr DSL workspace per repository at `arc42/workspace.dsl`, the only place an element or view is defined; chapters embed a view as `c4:<key>` in the chapter its kind belongs to; `c4`, `c4-touches`, and a block's `code` name elements in `meta`; Mermaid only inside one element; no committed SVG per view; each generated level is a repository procedure — `c4-containers`, `c4-components`, `c4-code` — and devbook ships no generator; a TDR carries `severity` and its own status ladder; tests link at `unit`, `seam`, `integration`, or `e2e`, `policy.testing.level` decides what blocks, and seven evidence procedures write one `manifest.json` kept on an `evidence/main` orphan branch. | 2026-12-04 |
| [Annotations](annotations.md) | A review note is a comment thread in each host, read, posted, and resolved through `devbook.decision@1`, which `devbook` owns; the fence is retired, a leftover is an error, and migration 038 deletes every one; only an open question blocks; `chapter-review` is `devbook`'s. | 2026-10-29 |
| [Surfaces](surfaces.md) | A viewer is a `delivery-surface-*` server or canvas, bound per capability group in the order `delivery.surface` gives, skipped when it answers `unavailable` at open; the engine ships and names none, four plugins implement the contract — Backlog through a proxy — each exposing only its names; no graph canvas ships. | 2026-12-03 |
| [Hooks](hooks.md) | A session-start hook speaks only where the repository adopted the plugin; a tool matcher names its tools. | 2026-09-07 |
| [Flow Engine](flow-engine.md) | Two flows, `flow-code` and `flow-spec`, over a closed list of phases, the unit of configuration; `review` in tandem with `implement`; `spec-check` and a ready check before the gate; Report Back by origin; every outside party is a binding; the runner holds every gate and prepends Update Base; a sequencer may arrange the phases into lanes. | 2026-12-03 |
| [Sequencer](sequencer.md) | The order a run follows is `delivery.sequencer@1`, resolved from the live tool list; `delivery-backlog` answers it from Backlog's Factory, lanes per repository over delivery's blocks, kept per person; four autonomy levels, with a stand-in at Personal Validation up to the committed `policy["autonomy.ceiling"]`; no sequencer is the built-in order. | 2026-12-03 |
| [Plugin Boundaries](plugin-boundaries.md) | One folder per plugin, three ways to couple, a lower layer never names a higher one; review, fan-out, the unattended lane, and the guide are their own plugins, and the committed index is retired; the repository's procedures fold into `devbook`; the specialists live elsewhere; a schedule is a local routine, and a bundle runs catalog jobs across a machine's repositories. | 2026-12-04 |
| [Releases](releases.md) | Every plugin `1.25.1`, moved together; a contract bump is a minor release and ships a migration when one is owed, which lives for one major; the marketplace name is a frozen per-machine key. | 2026-09-29 |

## Where a numbered record went

```meta
```

Until 2026-09-17 this folder held numbered files, one per decision — eighty-four by the time
the last one landed — and text elsewhere still says "record 47" where it was written against
that set. Git history holds the
files; this table says which concern each one folded into, so an old number still resolves.

| Concern | Records |
| --- | --- |
| Hosts | 3, 4, 17, 27, 58 |
| Configuration | 10, 11, 40, 70, 71, 72, 75 |
| Install | 28, 37, 38, 39, 56, 61, 67, 68 |
| Checks and Indexes | 29, 53, 57, 78, 79, 81 |
| Chapter Schema | 6, 7, 45, 48, 55, 80, 82, 83 |
| Annotations | 8, 52, 60, 62, 63, 77 |
| Surfaces | 5, 14, 15, 16, 18, 47 |
| Hooks | 41, 42 |
| Flow Engine | 9, 12, 13, 30, 31, 32, 46, 49, 50, 51, 54, 73, 74 |
| Plugin Boundaries | 2, 19, 22, 23, 24, 26, 34 |
| Releases | 1, 64, 65, 66, 84 |

Eleven were not technical choices and their reasons moved to the file that states the
choice: 20 to `AUTHORING.md`, 21 to [chapter 1](../01-introduction-and-goals.md), 25, 33, 35,
and 36 to the kernel concepts in [chapter 8](../08-crosscutting-concepts.md), 43 to
`.agents/rules/plugin-rules.md`, 44 to chapter 8's
[strategic rules](../08-crosscutting-concepts.md#strategic-rules), 59 to `AGENTS.md`, 69 to
the [devbook block](../building-blocks/devbook.md#interfaces), and 76 to
`.agents/rules/skills.md`.
