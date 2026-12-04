# C4 Model and Test Evidence

```meta
date: 2026-12-04
related: [".devbook/arc42/09-architecture-decisions.md", ".devbook/arc42/building-blocks/devbook.md#c4-model", ".devbook/arc42/adr/chapter-schema.md", ".devbook/arc42/adr/checks-and-indexes.md", ".devbook/arc42/adr/configuration.md", ".devbook/arc42/adr/journey-specs.md", ".devbook/arc42/adr/install.md", ".devbook/arc42/building-blocks/devbook-procedures.md#procedure"]
c4: ["marketplace.devbook.c4-model"]
c4-touches: ["marketplace.devbook.reference-graph", "marketplace.devbook.procedure"]
```

An arc42 folder's architecture is one Structurizr DSL workspace, `.devbook/arc42/workspace.dsl`,
and it is the only place an architecture element or view is defined. Chapters show its views
by an image embed addressed `c4:<view key>`, records and building blocks name its elements in
`meta`, Mermaid draws only state and flow inside one element or a component's generated code
diagram. No SVG of a view is committed: a reader without a C4-aware viewer sees the embed's
alt text. Each generated level is a repository procedure whose goal devbook fixes, and devbook
ships no generator.

Test evidence follows the same split. devbook fixes the test levels a claim expects, a
`policy.testing.level` that decides which findings block, seven evidence procedures whose goal
and output format it owns, and one evidence manifest every consumer reads; the repository owns
each recipe and where its evidence is stored.

The choice in full, for the model:

- **One workspace per repository.** `.devbook/arc42/workspace.dsl`, Structurizr DSL, with
  `!identifiers hierarchical` required. It may `!include` files under `.devbook/arc42/c4/`, so
  a large model splits by building block, and nothing outside that folder.
- **Generated files sit apart.** A script that reads the code writes its part of the model
  under `.devbook/arc42/c4/generated/`, and `workspace.dsl` includes it like any other file
  there. No person edits a file in that folder: the script's next run replaces it, so a change
  belongs in the code or in the hand-written workspace. A generated file adds its elements to
  a hand-written system or container with `!element`, and what a person writes for a script to
  read, such as an AppHost mapping, sits in `c4/` beside that folder, never in it.
- **Each generated level is a procedure.** Three repository procedures, one per level —
  `c4-containers`, `c4-components`, and `c4-code` — each with a goal devbook fixes and a recipe
  the repository owns at `.agents/skills/c4-<level>.md`, in the shape of `run` and `capture`.
  The goal: write that level's Structurizr fragment under `c4/generated/` — `containers.dsl`,
  `components.dsl`, or `code.dsl` with one Mermaid file per component under `code/` — and
  report every source element left unmapped, every element with no description, and every
  domain type no `domain/` chapter carries in `aliases`. devbook ships no generator.
  `devbook:c4-update` invokes the three and checks the result. The .NET and Aspire generators
  live in the `app-defaults` repository, which serves each level as a skill: containers from
  the AppHost, components from the `.csproj` graph, the code level from domain abstractions
  such as `IAggregateRoot`. A recipe names that skill, and naming it is no dependency of
  devbook's.
- **A component's code is an image view.** Structurizr has no code element, so level 4 is an
  `image` view on a component, `image <component> <key> { mermaid <file> }`, whose source is a
  generated Mermaid file under `c4/generated/`. No other source format and no inline text.
- **A chapter embeds a view.** `![Containers](c4:containers)` shows the view keyed
  `containers`, the same image-embed form as `shot:` and `scenario:`. Each view kind belongs to
  a chapter, and each view is embedded in exactly one section:

  | View kind | Embedded in |
  | --- | --- |
  | `systemLandscape`, `systemContext` | `03-context-and-scope.md` |
  | `container`, `component` | `05-building-block-view.md` or a `building-blocks/<slug>.md` |
  | `dynamic` | `06-runtime-view.md` or a building block's `## Runtime` |
  | `deployment` | `07-deployment-view.md` |
  | `image` | the component's building block, under `## Structure` |

- **Records and blocks name elements.** Two `meta` fields, in `arc42/` and `domain/` alike,
  list bare workspace identifiers: `c4` for the elements a chapter is about, `c4-touches` for
  the ones its consequences name but its decision is not about. A `building-blocks/<slug>.md`
  links its element with `c4` and lists its repository-relative code folders in `code`.
- **Mermaid stays inside one element.** A state machine or a flow inside one element keeps its
  Mermaid fence, and a component's code diagram is a generated Mermaid file behind an image
  view. Any diagram between elements is a view.
- **Debt records gain a severity and a ladder.** A TDR carries `severity` (`low`, `medium`,
  `high`, `critical`) and a status ladder of its own — `identified`, `planned`, `in-progress`,
  `resolved` — resting at `identified`. The `## History` table header of a decision record is
  fixed as `Date | Change | Why`.
- **C4 relation fitness.** `c4-update --check` also fails when a code reference between two
  elements is no drawn relation and no listed exception, or a drawn relation has no reference
  in the code.

The choice in full, for test evidence:

- **Four test levels.** A `tests` link's level is `unit`, `seam`, `integration`, or `e2e`.
  `seam` drives a use case or a component through its public surface with its ports faked;
  `integration` keeps meaning real infrastructure. The level a claim expects:

  | Claim | Expected level |
  | --- | --- |
  | A requirement | `seam`, `integration`, or `e2e` |
  | A requirement scenario with `Proved by:` | its journey's `e2e` link |
  | An invariant | `unit` |
  | A quality scenario in chapter 10 | `count` or `bench` |

- **A testing level decides what blocks.** `policy.testing.level`, 1 to 4 — `foundation`,
  `traceable`, `reviewable`, `guarded` — decides which test-evidence findings fail a check.
  Below its level a finding warns. The default is 1, so a repository that sets nothing only
  sees warnings. Like `policy.qa.ceiling`, a personal overlay may not set it.
- **Seven evidence procedures.** `test-evidence`, `journey-run`, `proof`, `perf-evidence`,
  `publish-evidence`, `pr-evidence`, and `notify-evidence`, each with a goal and an output
  format devbook fixes and a recipe the repository owns at `.agents/skills/<name>.md`, like the
  C4 levels. A procedure with no recipe leaves its column of the trace empty and is reported
  once; it never fails a check. `proof` has no seed recipe, and `notify-evidence` sends through
  Backlog only.

  | Procedure | Goal |
  | --- | --- |
  | `test-evidence` | Run the tests and say, per test, the chapter it proves, its level, and its outcome |
  | `journey-run` | Walk each journey and write its `run.json` and shots |
  | `proof` | Show each proving test fails without the rule it proves |
  | `perf-evidence` | Measure the counts and benchmarks quality scenarios name, against their budget |
  | `publish-evidence` | Put a run's evidence where a reviewer opens it after the worktree is gone, and write the manifest |
  | `pr-evidence` | Give the pull request its Evidence section from the manifest |
  | `notify-evidence` | Send the one to six frames a person decides from |

- **One manifest.** `manifest.json`, `version: 1`, lists every evidence item a run produced,
  each with its `claim`, `kind`, `path`, and `outcome`. The trace, the pull request, a
  notification, and a viewer read only the manifest, never a runner's own result format.
- **Evidence lives off the code branch.** The store is the orphan branch `evidence/main`,
  updated by the nightly build. A feature may publish to a short-lived
  `evidence/<branch-slug>`, deleted when its pull request merges or closes. Without one, the
  pull request's Evidence section is text and a link to the CI artifact. Nothing is committed
  to the code branch.
- **An invariant may name its rule.** An optional `rule:` field on an invariant chapter names
  the rule in code that enforces it, so `proof`'s report can mark the chapter proven.

## Why

```meta
```

**Two notations drew the same system and agreed on nothing.** In Backlog, the first
repository to need a model, Mermaid `C4Context` and `C4Container` fences and Archify specs each
drew the context and containers in their own chapter, and no element in one was the element in
another. A container renamed in 05 stayed
under its old name in 03 and 07, and no check could say so, because a fence is a picture and
not a model. One workspace makes every view a projection of the same elements, so a rename is
one edit and a view that names a missing element fails.

**The embed reuses the form that already counts.** devbook's diagram count already reads an
image embed, and `shot:` and `scenario:` already address a picture by a key the checker
resolves. `c4:<key>` joins them, so a chapter that embeds a view counts as one with a diagram
and an unknown key is a broken reference like any other.

**A view belongs to the chapter that documents it.** arc42 already assigns each level of
structure to a chapter: context to 03, building blocks to 05, runtime to 06, deployment to 07.
Mapping view kinds onto those chapters, and allowing each view in one section, means a view
has one home, and the checker can report a view embedded twice or nowhere.

**Identifiers in `meta` make the model navigable both ways.** A record that names
`backlog.cloud` in `c4` is found from the element, and the reverse direction — an element's
records, chapters, and code — is derived from those edges, never stored. Bare identifiers
suffice because a repository has exactly one model. `code` sits on the building block and not
in the workspace, because the block is the chapter that already documents the element's code.

**Mermaid keeps what C4 has no form for.** A state machine, a lifecycle, or an algorithm's
flow lives inside one element and has no C4 view. Between elements, a fence would bring back
the second notation this decision removes.

**Level 4 only pays when nobody types it.** C4's own guidance calls code diagrams optional and
a poor fit for long-lived documentation, because they drift the moment a type changes.
Generated from the types on every run, they cost nothing to keep, and a separate
`c4/generated/` folder tells a person at a glance which files the script owns. Structurizr's
`image` view is how its own tooling attaches a code-level diagram to a component, so the
workspace stays plain Structurizr, and a Mermaid file is something the renderer can draw
without a runtime outside Node. The component's building block already documents its
internal structure, so its `## Structure` is where the zoom-in is shown.

**How a level is generated is the stack's, not devbook's.** The first generators read an
Aspire AppHost, `.csproj` files, and a Roslyn-loaded solution, so devbook carried a .NET
console and a .NET SDK in its CI for one stack's sake, and a repository on any other stack got
nothing. What every repository shares is the output: a fragment the workspace includes and a
list of what a person must decide. That is a goal, and a goal with a repository-specific body
is what a procedure already is. One procedure per level, because a repository can have a
source for one level and none for another, and each level's recipe changes for its own
reasons. A seed that skips its level and says so keeps a repository with no source honest
instead of failing. The generators sit with the stack's other defaults in `app-defaults`,
which already serves skills, so a .NET repository's recipe is one line naming the skill.

**No committed picture.** GitHub renders neither the DSL nor a `c4:` address, and a
committed SVG per view would keep the repository readable on its own. It was rendered on the
committed index's scheduled refresh, and went with it, per
[checks and indexes](checks-and-indexes.md): a picture kept current by a plugin no repository
adopted is a picture nobody saw.

**Debt needs an order and a state.** A TDR held only `number` and `date`, so a reader could
not tell which item mattered most or whether anyone had started on it. `severity` orders the
set, and a ladder of its own keeps a debt's progress apart from a chapter's approval rungs. A
fixed History header lets a reader show a concern's decisions in order across every record.

**A drawn relation should exist, and an existing one should be drawn.** The generated levels
keep elements true, but a relation a person draws by hand can still name a dependency the code
dropped, and a project reference can still cross a boundary the model never shows. Checking
both directions in `c4-update --check` makes the picture a reviewer reads true by construction.

**A requirement is proved at the lowest level that shows it.** devbook expected every
requirement to link an `e2e` test, while a reviewable test strategy proves each scenario at the
application's seam and keeps journeys for the few flows the product lives by. Followed
together, a repository wrote an end-to-end test per scenario or lived with a warning on most
requirements. `seam` names that level, so the expectation follows the pyramid, and every
existing `e2e` link stays valid.

**Evidence is the same split as a C4 level.** Running tests, walking journeys, proving a rule
fails, and publishing the result depend on the stack: a runner, a language, a store, a
package. What every repository shares is the output. Fixing the output and leaving the recipe
to the repository means devbook depends on file formats, never on xUnit, Playwright, a
mutation tool, or a rules package, and a repository that drops a procedure loses one column of
the trace instead of failing a check. Recording both in one decision keeps one rule for every
procedure devbook defines.

**One manifest keeps consumers apart from producers.** The trace, the pull request body, a
notification, and Backlog's viewers each need the same list of items. Each reading the files a
procedure happened to write would tie all four to every recipe; reading one index ties them to
one format.

**A level lets a repository adopt in steps.** A check that blocks on every test finding the day
it ships would fail most repositories at once. Warning by default and blocking from the level a
repository chooses lets the findings be read before they gate. The level is what a reviewer
relies on, so a file no reviewer sees may not lower it, for the reason
[configuration](configuration.md) gives for `policy.qa.ceiling`.

**Evidence belongs where history does not keep it.** Screenshots and run files committed with
a change stay in every clone forever and swell each review diff, and evidence kept only in the
worktree is gone when the worktree is. An orphan branch shares no history with the code, can
be pruned or squashed freely, and still addresses each file by commit, so a pull request pins
the frame it shows.

**`proof` and `notify-evidence` start narrow.** A proving run needs a package or a mutation
tool a repository chooses on purpose, so no seed recipe guesses one. Backlog is the one
surface that already carries images to a person's phone, so `notify-evidence` sends there and
nowhere else until a second surface needs it.

## Rejected

```meta
```

- **A ```` ```c4 ```` fence with a `view:` line.** GitHub shows it as a code block, and the
  diagram count does not read it. The image embed degrades to alt text instead.
- **DSL `properties` for an element's code folders.** c4hero drops properties when it saves
  the workspace, so the folders would be lost the first time someone edited the model there.
- **An embed that points at the SVG path.** The view key would hide inside a generated path
  under `_meta/`, and a chapter would depend on a file a session never writes.
- **Keeping the renderer in `devbook` without the refresh.** Nothing would run it: a session
  never writes `_meta/`, and `c4-update` writes the model, not its pictures.
- **Rendering with the Structurizr CLI.** It needs a Java runtime outside the plugin, on every
  machine and runner that refreshes the index.
- **Forbidding all Mermaid in arc42.** State and flow inside one element have no C4 form, and
  moving them into prose and tables loses what the diagram showed.
- **Code elements in the model.** Structurizr has no element below a component, and inventing
  one through tags or properties would leave a workspace no other Structurizr tool reads.
- **PlantUML or Kroki sources for an image view.** Each needs a Java runtime or a network
  service to draw, outside the plugin.
- **Hand-written code diagrams.** They go stale with the first refactoring, which is why C4
  calls the level optional.
- **Keeping the .NET generators in `devbook`.** Every repository would install a stack it may
  not run, and a second stack would mean a second set of generators in the same plugin.
- **One procedure for all three levels.** A repository with an AppHost but no domain markers
  would edit one recipe to say half of it does not apply, and a level could not be dropped
  from `procedures.adopted` on its own.
- **A plugin dependency on `app-defaults`.** devbook would refuse to install, or a skill would
  fail, wherever that plugin is absent, though most stacks do not need it.
- **Counting the application seam as `integration`.** It blurs the one level that means real
  infrastructure, so a reader could no longer tell which links cross a real boundary.
- **Keeping `e2e` as a requirement's only level.** Most requirements would carry a warning, and
  a warning nobody acts on hides the ones that matter.
- **devbook parsing each runner's result format.** Every runner would be a format devbook
  supports and releases for; the procedures' own output is one format.
- **A missing recipe failing the check.** A repository with no journeys or no benchmarks would
  fail for a capability it never claimed.
- **Committing evidence with the change.** The repository's history grows with every run, and
  each review diff carries binary files nobody reviews line by line.
- **CI artifacts as the store.** They expire and open as a zip download, so a pull request
  cannot show a frame inline. They stay the fallback when no evidence branch is used.
- **Blob storage as the store.** It needs credentials and a second access model, and its
  signed links expire.
- **A personal overlay setting the testing level.** A reviewer would see a gate in the
  committed file that one machine quietly lowers.

## History

```meta
```

| Date | Change | Why |
| --- | --- | --- |
| 2026-12-04 | Test evidence joins the record: levels `unit`, `seam`, `integration`, and `e2e`, with `count` and `bench` for quality scenarios; `policy.testing.level` 1 to 4, default 1 and closed to personal overlays; seven evidence procedures whose goal and output devbook fixes; one `manifest.json`; an `evidence/main` orphan branch with optional `evidence/<branch-slug>` branches; an optional `rule:` on invariants; and relation fitness in `c4-update --check`. | Tests and C4 levels are both procedures whose output devbook fixes, and a requirement proved only end to end contradicted the test pyramid. |
| 2026-12-04 | Each generated level is a repository procedure — `c4-containers`, `c4-components`, `c4-code` — with a goal devbook fixes and a recipe at `.agents/skills/c4-<level>.md`; `c4-update` invokes them and devbook ships no generator. The .NET and Aspire generators move to `app-defaults` as skills a recipe names, and `040-c4-procedures` writes that recipe where a repository already generated a level. | devbook carried one stack's generators and SDK, and a repository on any other stack had no way to generate a level. |
| 2026-12-03 | No committed SVG per view: the renderer and `_meta/c4/` leave with `devbook-derived`, and an embed degrades to its alt text where no C4 viewer runs. | The renderer's only caller was the committed index's refresh, retired per [checks and indexes](checks-and-indexes.md). |
| 2026-11-26 | A generated file reopens its hand-written parent with Structurizr's `!element`, and a script's hand-written input, the AppHost mapping `aspire-map.json`, sits in `c4/` rather than `c4/generated/`. | A generated container or component must sit inside an element the workspace already declares, and a file a person edits cannot live in the folder no person edits. |
| 2026-11-26 | Generated model files under `.devbook/arc42/c4/generated/`, included by `workspace.dsl` and edited by no person, and an `image` view on a component, sourced from a generated Mermaid file there and embedded as `c4:<key>` in its building block's `## Structure`, as the code level. | Generating the lower levels from code keeps them true at no cost, and Structurizr has no code element, only an image view. |
| 2026-10-20 | One Structurizr workspace per repository, views embedded by `c4:<key>` in the chapter that owns their kind, `c4`, `c4-touches`, and `code` in `meta`, Mermaid only inside one element, a committed SVG per view rendered by `devbook-derived`, and TDR `severity` and status with a fixed History header. | Mermaid and Archify drew the same system twice with nothing to check them against each other, and the Backlog app needs one model to navigate. |
