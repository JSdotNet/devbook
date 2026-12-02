# devbook

```meta
related: [".devbook/arc42/building-blocks/README.md", ".devbook/arc42/building-blocks/devbook-code-sync.md", ".devbook/arc42/building-blocks/devbook-procedures.md", ".devbook/arc42/adr/plugin-boundaries.md", ".devbook/arc42/adr/chapter-schema.md", ".devbook/arc42/adr/c4-model.md", ".devbook/arc42/tdr/4-delivery-depends-on-devbook.md", ".devbook/arc42/12-glossary.md#adoption", ".devbook/arc42/12-glossary.md#reconcile", ".devbook/arc42/12-glossary.md#drift-verdict"]
c4: ["marketplace.devbook"]
code: ["plugins/devbook"]
```

The convention itself. It answers for three things: a chapter can be addressed, the reference
pointing at it still resolves, and a repository can adopt the convention, upgrade it, and be
told when the two have drifted apart.

**Owns**

- The `meta` block and its field set
- The address a chapter is reached by
- The review of a chapter against its folder's rules
- The reconcile that materializes the convention into a repository
- The change folder and the merge of its deltas
- The contract around the [C4 model](#c4-model) an `arc42/` folder's chapters embed and point at

**Nested blocks**, each with its own file

- [devbook-code-sync](devbook-code-sync.md): the two directions between a chapter and the code
  that implements it
- [devbook-procedures](devbook-procedures.md): the five procedures every repository has and no
  plugin can write, `run`, `capture`, `diagnose`, `estimate`, and `prototype`, each with a goal
  this block fixes and a body the repository owns

This file is the convention's white box around them: the chapter, the folder, the check, and
the reconcile. The component view under [Structure](#structure) draws this file's parts and the
two nested blocks together.

What a chapter should *say* lies outside it, because the folder rules describe a shape, not
content.

| Concern | Owner |
| --- | --- |
| The procedure for changing a chapter | [delivery](delivery.md) |
| A review note and a decision on a change | The host that keeps the subject's state, through `devbook.decision@1`, which this block owns and never answers |
| The committed `_meta/` index | [devbook-derived](devbook-derived.md): this block's checker takes a `--write` flag and nothing in this block passes it |

## Interfaces

```meta
related: [".devbook/arc42/building-blocks/devbook-derived.md#interfaces", ".devbook/arc42/08-crosscutting-concepts.md#plugin-rule"]
```

Thirteen skills: seven own the convention in a repository, three cross the boundary between a
chapter and the code implementing it, each over seven chapter kinds and the demo a page
carries, and three carry a journey from its text to its run. The block also has the rules
`init` delivers, the tools it materializes, one workflow, one hook, three contracts other
plugins follow or answer, and the one file a repository may author to change what the check
accepts. None of the skills is a flow: this block ships the shape and the check, and the engine
owns the procedure for carrying a change.

The schedules for `validate`, `tech-update`, `c4-update`, and `verify-change` reach them through `delivery-schedule`'s own wrappers.

| Interface | Kind | Reached by |
| --- | --- | --- |
| `init` | skill | A person, or `devbook-config:init` during a fan-out |
| `update` | skill | A person, or `devbook-config:update` during a fan-out |
| `validate` | skill | A person, or the daily `devbook-validate` schedule |
| `tech-update` | skill | A person, or the weekly `tech-update` schedule |
| `c4-update` | skill | A person, or the weekly `c4-update` schedule, where `arc42/` is adopted |
| `prose-check` | skill | A person, or `delivery-schedule`'s `schedule-prose-check` wrapper |
| `chapter-review` | skill | A person, on one chapter or one change |
| `scenario-write`, `scenario-derive`, `scenario-run` | skills | A person, where `domain/` is adopted, and delivery's [phases](delivery-phases.md#phase-implement); described under [Scenario Tools](#scenario-tools) |
| `capture-specs`, `apply-change`, `verify-change` | skills | A person, one skill per run over a chapter, a sync unit, or a sync group, routed there by the session-start hook when a task crosses between a chapter and its code; `verify-change` also by the weekly `devbook-verify` schedule |
| `devbook-chapter-metadata.md`, `devbook-naming.md`, `devbook-writing.md`, and one rule per folder | rules | Either host, on opening a matching chapter, through `init`'s wrapper; a folder's rule lands only where adopted |
| `build.mjs` | checker CLI | `validate`, CI on every pull request through `devbook-meta.yml`, and `devbook-derived` with the `--write` flag |
| `delta.mjs` | delta merge, CLI and in-process | A person with `--check` or `--apply`, a bridge's archive, and the graph build through `checkDelta` for every open delta |
| `demo.mjs` | demo rules, in-process | The graph build through `demoProblems` and `linkedWalkthroughs`, and `delta.mjs` through `demoFileIssues` for every demo a change carries |
| `scenario.mjs` | journey rules, in-process | The graph build through `scenarioProblems`, for the journey invariants under [Chapter](#chapter) and the journey register |
| `chapter-hash.mjs` | fingerprint CLI | `devbook-openspec`'s archive, and any caller of `devbook.decision@1` |
| `chapter-fingerprint.vector.json` | shared test vector | spec-manager and Backlog, which must agree with it |
| `units.mjs` | unit lister, CLI and in-process | A person checking what one verify pass covers; `schedule-devbook-verify`, listing units from `--json`; Backlog's sync sweeps, selecting groups from `--groups --json` |
| `dotnet-packages.mjs`, `frontend-packages.mjs` | inventory scripts | `tech-update`, where `tech/` is adopted |
| `devbook-c4/containers.mjs`, `devbook-c4/components.mjs` | generator CLIs, never materialized | `c4-update`, from the plugin itself; a person with `--check`; `components.mjs --check` also in `devbook-derived`'s drift workflow |
| `devbook-c4/code-model/` | code-level generator, .NET console, never materialized | `c4-update`, run from the plugin with `dotnet run`, and with `--check` in `devbook-derived`'s drift workflow; described under [Code Model](#code-model) |
| `scenarios/check.mjs` | coverage check CLI | A person or CI, where `domain/` is adopted: every journey against the spec that implements it |
| `scenarios/signature.mjs` | signature CLI and in-process | `scenario-derive`, for the `// signature:` line a spec opens with; the coverage check and the reporter in-process |
| `scenarios/demo-sync.mjs` | demo sync CLI | `prototype` when it revises a demo, `scenario-write` after it changes a journey a walkthrough links, and migration `030-linked-walkthroughs`, through the frozen copy `032-scenarios-md` keeps, for the walkthroughs it links |
| `scenarios/shot.ts`, `scenarios/report.mjs` | `shot` helper and Playwright reporter | Derived specs import the `shot` helper; the repository's Playwright config names the reporter, which writes `run.json` and the screenshots |
| `scenarios/playwright.mjs`, `scenarios/package.json` | Playwright loader and module scope | The `shot` helper, which takes `@playwright/test` from the suite that runs it and loads as an ES module, so a suite that is its own npm package needs no mapping |
| `scenarios/scenario-page.vector.json` | shared test vector | spec-manager and Backlog, which recompute a page's signature and must agree with it |
| `emit-session-context.mjs` | SessionStart hook, declared for both hosts | The host, at session start |
| `resources/demo-address.md` | contract, `devbook.demo.address@1` | The demo template's script, spec-manager, and Backlog address and talk to a demo through it and never extend it |
| `resources/decision.md` | contract, `devbook.decision@1` | spec-manager and Backlog answer it over MCP; `chapter-review` and `devbook-openspec`'s archive resolve it from the live tool list |
| `resources/chapter-fingerprint.md` | contract, `devbook.chapter.fingerprint@1` | spec-manager and Backlog recompute the fingerprint a decision is recorded against |
| `run`, `capture`, `diagnose`, `estimate`, `prototype` | seeds under `assets/procedures/skills/`, each with a `goal` | `init` and `update` materialize them into `.agents/skills/<name>.md` with a wrapper per host, `run` as a `.claude/skills/run-<name>/SKILL.md` recipe with a Copilot twin; then any session, either host, by name |
| `assets/procedures/demo-template.html` | the starting demo template | `prototype`, through the repository's copy at `.devbook/design/demo-template.html`; the sample beside it, with a free walkthrough and a playthrough of the journey in its `scenarios.md`, by spec-manager and Backlog as a test fixture |

The three converter skills and `units.mjs` are described in
[devbook-code-sync](devbook-code-sync.md#interfaces), and the seeds and the demo template in
[devbook-procedures](devbook-procedures.md#interfaces). The rest are below.

### init

```meta
related: [".devbook/arc42/building-blocks/devbook.md#reconciler", ".devbook/arc42/building-blocks/devbook.md#reconciling-a-repository"]
```

- **Does:** brings devbook into a repository that has none: asks which folders and which
  procedures to adopt, scaffolds each folder, copies the payload, seeds each procedure, and
  writes the stamp.
- **Seeds:** an `arc42/` folder from `assets/seeds/arc42/`: a workspace holding the system, its
  person, and a context view, and the chapter 03 that embeds that view, each placeholder filled
  from the README.
- **Refuses:** where `components.devbook` exists: "already initialized, run update".
- **Why:** the stamp is what the next run reads, and a second init would ask again what it
  already answers.

### update

```meta
related: [".devbook/arc42/building-blocks/devbook.md#reconciler", ".devbook/arc42/building-blocks/devbook.md#reconciling-a-repository"]
```

- **Does:** brings a stamped repository level with the installed release in one idempotent
  operation: detect → resolve → plan → migrate → materialize → stamp and verify. An upgrade, a
  change in which folders are adopted, and an outstanding migration are the same run, and the
  stamp says which.
- **Refuses:** a repository without a stamp.
- **Why:** with no provenance, every file on disk would read as customized.
- **Only writer of:** everything it materializes: the rules and their per-host wrappers, the CI
  workflow, the tooling, the procedures and their wrappers, and one marker-fenced section of
  the repository's agent instructions.
- **Never:** overwrites a materialized file that changed underneath. It reports and leaves it.

A procedure dropped from `procedures.adopted` orphans its three files, reported and never
deleted. A path it no longer writes moves through a migration, since hash-matching cannot move
a customized body. An edit inside a marker-fenced section makes the next reconcile skip the
section, which is what the markers exist for.

### validate

```meta
related: [".devbook/arc42/building-blocks/devbook.md#reconciler", ".devbook/arc42/building-blocks/devbook.md#index-generator"]
```

- **Does:** validates the corpus: does every chapter satisfy the schema, does every reference
  resolve. It repairs what it can prove in the chapters and hands every other write back.
- **Never:** answers whether the installation is current: the stamp, the ledger, the `AGENTS.md`
  section. That is [devbook-config's `doctor`](devbook-config.md#doctor), the one context that
  reads every component's stamp.
- **Why:** two writers for one file is how a reconcile stops being idempotent, so this skill is
  deliberately narrow.

### tech-update

```meta
related: [".devbook/arc42/building-blocks/devbook.md#tech-inventory", ".devbook/arc42/building-blocks/delivery.md#flow-spec"]
```

- **Does:** refreshes a repository's technology graph from the deterministic package
  inventories, then analyses the repository for what appears in no package manifest (runtimes,
  services, platforms, protocols, tooling) and hands the authoring to the folder's own write
  path. It runs the check.
- **Never:** runs the writer.

### c4-update

```meta
related: [".devbook/arc42/building-blocks/devbook.md#c4-generators", ".devbook/arc42/building-blocks/devbook.md#code-model", ".devbook/arc42/adr/c4-model.md"]
```

- **Does:** starts its own isolated instance of the repository's Aspire AppHost, captures
  `aspire describe --format mermaid`, stops that instance, and runs the
  [C4 Generators](#c4-generators) into `.devbook/arc42/c4/generated/`, then the
  [Code Model](#code-model) console for the code level. It lists each resource with no mapping,
  project or aggregate root in no block, element with no description, and marked type no
  `domain/` chapter aliases, then runs the check.
- **Never:** lands the files, invents a mapping, a description, or an alias, or touches an
  AppHost instance it did not start.
- **Why:** like `tech-update`, it produces evidence and leaves the change to the folder's own
  write path, so a regenerated level is reviewed like any other chapter change.
- **Carried by:** the `arc42/` flow, or `delivery-schedule`'s
  [schedule-c4-update](delivery-schedule-entry-points.md#schedule-c4-update), the one run that
  refreshes level 2. `devbook-derived`'s drift workflow compares levels 3 and 4 on every pull
  request.

### prose-check

```meta
related: [".devbook/arc42/building-blocks/devbook.md#validate", ".devbook/arc42/building-blocks/devbook.md#chapter"]
```

- **Does:** the prose half beside `validate`'s structural half: reads every adopted folder,
  reports the sentence that says nothing a reader needs or names something the tree no longer
  has, and counts each changed chapter's words against a base.
- **Reports:**
  - a stale name after a fold
  - a term defined twice or swapped for a synonym
  - a hedge on a fact
  - a stack of nouns
  - a chapter whose subject is unclear
  - padding
  - text moved rather than cut
  - a paragraph or a step past the length `devbook-writing.md` sets
  - where `arc42/` is adopted, a Mermaid fence that draws architecture (any `C4*` kind, or a
    sequence, flowchart, or graph between workspace elements), with the view to draw instead
- **Never:** writes. An edit is a person's, through the folder's flow, or a draft pull request
  `delivery-schedule` opens inside a bundle for a person to keep or drop.
- **Why:** a chapter is content, so the standard is narrower than an instruction tightening and
  a record stays as it was taken.

### chapter-review

```meta
related: [".devbook/arc42/adr/annotations.md", ".devbook/arc42/12-glossary.md#review-pass"]
```

- **Does:** reads one chapter, or one change with its proposal and every delta, against its
  folder's rules and the writing goal, its neighbours one `related` or `depends-on` step away,
  and the evidence it claims. It posts one note per objection on the address of the passage it
  is about.
- **Posts:** through `devbook.decision@1` to the host that answers it in the session, named in
  the report. With none bound, it prints each note as it would be posted and writes nothing.
- **Never:** edits the chapter, approves, or accepts.
- **Why:** a review that could decide is no gate, and a decision is a person's, in the host.
- **Result:** an open `question` it leaves is changes requested. None open says nothing is
  outstanding, which is not approval.

## Structure

```meta
related: [".devbook/arc42/building-blocks/devbook-derived.md#structure", ".devbook/arc42/adr/chapter-schema.md", ".devbook/arc42/adr/checks-and-indexes.md"]
```

![devbook's components](c4:devbook)

Three aggregates (the chapter, the folder, and the graph derived from a corpus of them), eight
domain services, and the two value objects the aggregates share. Two of the services, the Unit
Lister and the Spec Converter, are [devbook-code-sync](devbook-code-sync.md#structure)'s. The
Procedure, its Goal, and the Demo Template are
[devbook-procedures](devbook-procedures.md#structure)'s. The six services left are below. The
chapter is the consistency boundary everything else is expressed in terms of.

### Model

```meta
```

```mermaid
classDiagram
    class DevbookFolder {
        +FolderKind kind
        +FolderLayout layout
        +adopted
    }
    class ChapterFile {
        +path
        +number
        +index
    }
    class Chapter {
        +heading
        +ChapterAddress address
    }
    class MetaBlock {
        +ChapterStatus status
        +ChapterType type
        +related
        +dependsOn
        +tests
        +ext
    }
    class ChapterAddress {
        +path
        +headingSlug
    }
    class TestReference {
        +level
        +runner
        +selector
    }
    class ReferenceGraph
    class GraphNode {
        +ChapterAddress id
        +label
    }
    class GraphEdge {
        +field
    }
    class ComponentStamp {
        +contractVersion
        +adopted
        +files
        +ledger
    }

    DevbookFolder "1" --> "many" ChapterFile : holds
    ChapterFile "1" --> "many" Chapter : contains
    ChapterFile --|> Chapter : is one itself, at file level
    Chapter "1" --> "1" MetaBlock : carries
    Chapter --> ChapterAddress : identified by
    MetaBlock "1" --> "many" TestReference : links
    MetaBlock "1" --> "many" ChapterAddress : references
    ReferenceGraph "1" --> "many" GraphNode : derives
    ReferenceGraph "1" --> "many" GraphEdge : derives
    GraphNode --> Chapter : projects
    GraphEdge --> GraphNode : from and to
    ComponentStamp --> DevbookFolder : records which are adopted
```

- **A file is a chapter as well as a container.** Its top-level heading carries a block
  describing the document as a whole, which is why `ChapterFile` both holds chapters and is
  one. `number` and `index` exist only at that level, because they place the document in its
  directory. A chapter's position is already its position in the document.
- **A chapter has no stored id.** `ChapterAddress` is derived from the path and the heading,
  so the association from a `MetaBlock` to another chapter is by value. Renaming a heading
  breaks every inbound edge on purpose: the alternative is an id nobody can see in the
  rendered Markdown.
- **The graph is a projection, never a peer.** `GraphNode` and `GraphEdge` are rebuilt from
  the corpus on every run and are equal by value; nothing writes to them, and nothing reads
  them as the source of a fact a chapter already carries.
- **`ext` is a field on the block, not an association.** It produces no edge and is carried
  through unvalidated, which makes it usable by a plugin devbook has never heard of. Two
  extensions never collide because each namespaces by its own name, a convention this block
  states and deliberately does not enforce.
- **A review note is not in the model.** It is kept by the host that keeps the subject's
  state and addressed by a chapter address, so it holds a reference to a chapter and the
  chapter holds none to it ([the annotations record](../adr/annotations.md)).
- **The stamp lives in the consuming repository.** It relates to a folder by adoption and to
  a migration by id presence in the ledger, never by comparing versions. It is
  [the plugin kernel](../08-crosscutting-concepts.md#stamp)'s concept, held here only for the
  keys this block owns.

### Chapter

```meta
```

Also called: section, heading, node.

A chapter is one heading that carries a `meta` block, together with the block. Its identity is
its address, the file path plus the slug of its heading. The address is derived and never
stored, so a heading rename is a re-identification and every reference to the old address stops
resolving in the same pass.

A chapter is not a file. One file holds many, and the file itself is a chapter too.

| Invariant | Enforced at | Evidence |
| --- | --- | --- |
| A heading is an addressable chapter if and only if it carries a `meta` fence | parse | `unit:node:plugins/devbook/tools/devbook-meta/workflow-state.test.mjs`, `unit:node:plugins/devbook/tools/devbook-meta/schema-gate.test.mjs` |
| A `#` line inside a fenced block is content, never a heading | parse | untested |
| The fence stays even when the block is empty | parse | untested |
| Every file carries a file-level block under its top-level heading | parse | untested |
| `type` is present wherever the folder defines a value set for the level | parse | `unit:node:plugins/devbook/tools/devbook-meta/schema-gate.test.mjs` |
| No block carries workflow state: `status` outside `tech/` and `ai/`, the six decision fields, `sync`, `issue`, `effort`, `roadmap`, and `change` are each an error naming `038-workflow-state-leaves-the-chapter` | parse | `unit:node:plugins/devbook/tools/devbook-meta/workflow-state.test.mjs` |
| A `tech/` or `ai/` block states its `rating` from the fixed adoption ladder, and no other folder carries one | parse | `unit:node:plugins/devbook/tools/devbook-meta/workflow-state.test.mjs`, `unit:node:plugins/devbook/tools/devbook-meta/schema-gate.test.mjs` |
| A leftover `.devbook/statuses.json` is reported once and never read | graph build | `unit:node:plugins/devbook/tools/devbook-meta/workflow-state.test.mjs` |
| The fingerprint, of a block and of a change, agrees with the shared vector | `chapter-hash.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/chapter-fingerprint.test.mjs` |
| A `domain/` file may carry a page the convention does not name, typed by its own filename | parse | `unit:node:plugins/devbook/tools/devbook-meta/additional-page.test.mjs` |
| A journey is a `##` typed `scenario` in a bounded context's `scenarios.md`, `scenarios.<name>.md`, or `scenarios.<name>.<page>.md`, and every `##` there is one; the type on a file-level block, on a chapter of any other file, or in another folder is an error; its `###` parts owe no block and stay addressable, and every journey and part anchor is unique in its file | parse | `unit:node:plugins/devbook/tools/devbook-meta/scenario-page.test.mjs`, `unit:node:plugins/devbook/tools/devbook-meta/structural-sections.test.mjs` |
| A journey carries no `status` and no `tests`, and its steps open with a bold Given, When, Then, or And | parse, graph build | `unit:node:plugins/devbook/tools/devbook-meta/scenario-page.test.mjs`, `unit:node:plugins/devbook/tools/devbook-meta/workflow-state.test.mjs` |
| `start`, `actor`, `data`, `profile`, `flags`, and `settings` sit on a journey's block alone; `actor`, `flags`, and `settings` resolve to an actor, a `feature-flag`, and a `setting` chapter, and `profile` and every portal named resolve in `.devbook/scenarios/profiles.json` when it exists | parse, graph build | `unit:node:plugins/devbook/tools/devbook-meta/scenario-page.test.mjs`, `unit:node:plugins/devbook/tools/devbook-meta/field-scope.test.mjs` |
| A `#### Scenario:` holding `Proved by: <scenarios file>#<part>` holds nothing else and names a part of a journey, from the requirement's folder, whose spec derives the requirement's `e2e` entry; a part no case names is reported as unclaimed, a journey outside the context holding most of the requirements it proves is a warning, and an inline case in a context with a journey is listed at `info` as a candidate to move into one | parse, graph build | `unit:node:plugins/devbook/tools/devbook-meta/scenario-page.test.mjs` |
| A `scenario:<context>/<scenarios file>#<label>` image names an existing scenarios file and a label in it, and neither it nor a `shot:` image counts as a diagram | parse, graph build | `unit:node:plugins/devbook/tools/devbook-meta/scenario-page.test.mjs` |
| A chapter's kind lives in `type` and never in the heading text | parse | untested |
| Every `related` and `depends-on` entry resolves to an existing chapter or file | graph build | untested |
| Every `tests` entry parses as `<level>:<runner>:<selector>` | parse | `unit:node:plugins/devbook/tools/devbook-meta/tests-field.test.mjs` |
| An `ext.*` key is carried through untouched, unvalidated, and produces no edge | graph build | untested |
| A folder-specific field describes a chapter, so the file-level block carries none of them | parse | `unit:node:plugins/devbook/tools/devbook-meta/field-scope.test.mjs` |
| `domain/`'s `depends-on`, `feature-flag`, and `setting` sit on a `feature` or `sub-feature`; `key`, `default`, and `scope` sit on the switch chapters they describe; `aliases` sits on any chapter, and on a `requirement` or `invariant` holds the codes the rule is cited by | parse | `unit:node:plugins/devbook/tools/devbook-meta/field-scope.test.mjs` |
| A `context-map` file, a `bounded-context` chapter, and a `deployment` field are errors naming `039-context-map-joins-c4`: a context's element, relationships, and subdomain class are the C4 workspace's | parse | `unit:node:plugins/devbook/tools/devbook-meta/layout.test.mjs`, `unit:node:plugins/devbook/tools/devbook-meta/field-scope.test.mjs` |
| No chapter carries an `annotation` fence: a leftover, open or resolved, is an error naming `038-workflow-state-leaves-the-chapter`, and one quoted inside another fence is that fence's content | parse | `unit:node:plugins/devbook/tools/devbook-meta/field-scope.test.mjs` |
| `ai/`'s `stage` and `layer` are a chapter's own, from the delivery path's seven words and the three layer words; each `substage` sits under a listed stage, each `feeds` entry carries a label and resolves, `evidence` is one of four words, and a `trial` or `candidate` chapter says what moves it up; a file-level placement field is an error and a usage with neither `stage` nor `layer` is reported | parse | `unit:node:plugins/devbook/tools/devbook-meta/ai-loop.test.mjs`, `unit:node:plugins/devbook/tools/devbook-meta/field-scope.test.mjs` |
| An `ai/` usage names the technology it rests on in `depends-on`; a `related` entry into `tech/` is reported | parse | `unit:node:plugins/devbook/tools/devbook-meta/ai-loop.test.mjs` |

Migration `035-delivery-path-stages` moves an `ai/` folder written in the DevOps loop's eight
stage words onto the path: it maps every `stage` list, de-duplicates it, and writes it in path
order. The checker's error on a loop word names it. It places nothing on a layer and writes
no `substage`, `feeds`, or `evidence`, because those are a reading of the repository, not a
rename.

Two enums are the chapter's own. **Chapter Status** is where the content stands: each folder
defines its own ladder — `domain/` uses `draft`, `proposed`, `active`, `deprecated` — and on
`domain/`'s alone sit two decision rungs: `approved`, the chapter is right, and `accepted`
above it, the built work satisfies it. The second stands on the first and keeps its record.
The other four folders have neither: what those rungs decide is asked of the model. Each ladder is a default a repository may replace
with its own transitional rungs, never touching the resting value, the decision rungs, or a
rating. Three folders have a resting value written
by omitting the field; two make the field mandatory because there the value is a rating, and
unrated is not the same as the lowest rung.

**Chapter Type** is what kind of thing the chapter
is: the classification that is never written into the heading. Three folders define a value
set that classifies every chapter, at chapter level and at file level separately; `arc42/`
deliberately defines none, because its only kind distinction is already carried by heading
level. `design/` defines one value, `requirement`, and types nothing else: a rule a component
keeps or breaks is a `### Requirement:` under the component's chapter, so a tool that reads
OpenSpec reads it, and everything else there is a guideline heading level already describes.

### Meta Block

```meta
```

Also called: meta fence, metadata block.

The fenced `meta` (YAML) block under a heading: flat keys, no nesting, and equal by value. It
turns a heading into a node, so deleting it as noise silently drops the chapter out of the graph
and out of every reference pointing at it.

The field set is closed except for one seam. `type`, `related`, `date`, `tests`, `number`,
and `index` are devbook's in every folder, `rating` is devbook's in `tech/` and `ai/`, and
each folder adds the fields its rule documents. `ext.<plugin>.<key>` belongs to whoever
namespaced it.

No field records workflow state. Since contract 38 a merged chapter is in force, and the tool
that runs a workflow keeps the state of a change proposal, a decision record, or a debt record
outside git, per the [chapter schema decision](../adr/chapter-schema.md#branch-true-devbook).
The check reports each field that left the block by name, as it does the `review`, `reviewer`,
and `review-at` fields contract 21 removed.

| Invariant | Enforced at | Evidence |
| --- | --- | --- |
| A heading without a `meta` block is not a node, so deleting one drops the chapter out of the graph and out of every reference to it | `build.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/schema-gate.test.mjs` |
| Flat keys, no nesting, and equal by value | schema validator | `unit:node:plugins/devbook/tools/devbook-meta/schema-gate.test.mjs` |
| The field set is closed except for `ext.<plugin>.<key>` | schema validator | `unit:node:plugins/devbook/tools/devbook-meta/field-scope.test.mjs` |
| Empty collections and nulls are omitted, so absence has exactly one spelling | schema validator | `unit:node:plugins/devbook/tools/devbook-meta/schema-gate.test.mjs` |
| A field that left the block in contract 38 is reported by name, with the migration that deletes it | schema validator | `unit:node:plugins/devbook/tools/devbook-meta/workflow-state.test.mjs` |

### Devbook Folder

```meta
related: [".devbook/arc42/08-crosscutting-concepts.md#devbook-folder", ".devbook/arc42/adr/chapter-schema.md", ".devbook/arc42/12-glossary.md#adoption"]
```

One of the five folders the convention governs, and the unit of adoption: a repository takes
a subset, and the tooling emits scopes for the folders that exist. The folder lives at
`.devbook/<kind>/` and owns its derived `_meta/`, written beside its chapters. The reading order
of its files comes from each folder's convention rather than from a stored field. When two
folders hold the same text, the earlier of `arc42`, `design`, `tech`, `domain`, `ai` keeps it,
per [the folder priority](../adr/chapter-schema.md#folder-priority).

| Invariant | Enforced at | Evidence |
| --- | --- | --- |
| Every folder lives under `.devbook/` and drops its leading dot there — `.devbook/.domain` resolves to nothing | layout detection | `unit:node:plugins/devbook/tools/devbook-meta/layout.test.mjs` |
| An address is the chapter's real repository path | graph build | `unit:node:plugins/devbook/tools/devbook-meta/layout.test.mjs` |
| A root-level dot-folder is reported as an error naming the move, and never indexed | layout detection | `unit:node:plugins/devbook/tools/devbook-meta/layout.test.mjs` |
| A folder's convention orders its files — root first, pinned first and last around the rest | outline build | `unit:node:plugins/devbook/tools/devbook-meta/layout.test.mjs` |
| A split file — `domain.order.md`, one chapter out of `domain.md` — reads directly after the file it is named after, or in its slot when that file is gone | outline build | `unit:node:plugins/devbook/tools/devbook-meta/layout.test.mjs` |
| Dropping a folder from `adopted` orphans its materialized files rather than deleting them | reconcile | untested |

**Folder Layout** is one `.devbook/` parent, five subfolders without their dots, the
repository rollup in `.devbook/_meta/`, the tooling in `.devbook/_tools/`, and the stack
config beside them. The layout is a constant rather than a detected value since
[the chapter schema record](../adr/chapter-schema.md); what is detected is which of the five
exist.

**Folder Kind** is `arc42`, `domain`, `tech`, `design`, `ai`, and `changes`. The kind decides
which rule file governs the folder, which `status` ladder applies, and which `type` value set
is legal. So it is a closed set, and adding the sixth, `changes`, was contract 23 rather than a
folder.

### Change

```meta
related: [".devbook/arc42/12-glossary.md#change", ".devbook/arc42/12-glossary.md#delta", ".devbook/arc42/12-glossary.md#proposal", ".devbook/arc42/building-blocks/devbook-openspec.md#constraints"]
```

A proposed change to the devbook, in `openspec/changes/<name>/`: the one folder kind outside
`.devbook/`, because OpenSpec's CLI resolves `changes/` only under `openspec/`.

- `proposal.md` and every delta under `devbook-delta/` are chapters the check lints, though none
  is a node in the graph.
- `solution.md` and `tasks.md` are the change's own and never checked.
- `archive/` is history and never read.

A change references the devbook and never the reverse: a devbook chapter whose `related`,
`depends-on`, or prose link points into `openspec/changes/` fails the check. A delta may name a
chapter only its own change adds.

`delta.mjs --apply` is the only way a change lands, and only once both gates have passed on
`proposal.md`. The change is decided as one, so `approved` and `accepted` are recorded once
there, with a hash over the proposal and every delta, and never on the chapters it lands in.
Their `change` points at the archived proposal. Chapter rungs stay for work outside the lane; a
merge lifts one whose content it changes. An agreed change is pending truth to `verify-change`
and `apply-change`, per `code-sync-protocol.md`. `--no-move` merges and leaves the folder for a
caller whose own tool moves it: [devbook-openspec](devbook-openspec.md#landing-a-change) lets
`openspec archive` do it.

A journey changes through a delta of its scenarios file like any `domain/` chapter: a new
journey is an `ADDED` entry with its parts one level down, and a part of an existing one is
replaced whole. The rules no single file can check, such as setup fields that resolve or a
`Proved by:` that names a part, would otherwise surface only at archive, after both gates. So
once every delta merges, `--check` lays the whole change over the corpus in memory, runs
`scenario.mjs`'s pass over the result, and reports each problem the change introduces against
the delta that causes it. A pointer may name a journey the same change adds, and a problem the
corpus already had is not the change's.

| Invariant | Enforced at | Evidence |
| --- | --- | --- |
| `archive/` is never indexed and never a folder kind | layout detection | `unit:node:plugins/devbook/tools/devbook-meta/change-folder.test.mjs` |
| Nothing in the change folder is a node or an edge in the graph, and a delta may name a chapter only its own change adds | graph build | `unit:node:plugins/devbook/tools/devbook-meta/change-folder.test.mjs` |
| A devbook chapter's `related`, `depends-on`, or prose link into `openspec/changes/` is an error | graph build | `unit:node:plugins/devbook/tools/devbook-meta/change-folder.test.mjs` |
| A delta's target is its path under `devbook-delta/`, re-rooted at `.devbook/` | parse | `unit:node:plugins/devbook/tools/devbook-meta/change-folder.test.mjs` |
| A delta opens with `change`, naming its own folder, and `delta`, and carries no other field | parse | `unit:node:plugins/devbook/tools/devbook-meta/change-folder.test.mjs` |
| Every chapter and section a delta names resolves in its target, or the merge writes nothing | `delta.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/change-folder.test.mjs` |
| A merge that would leave its target with a new error is refused | `delta.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/change-folder.test.mjs` |
| Every chapter block a merge touched carries `change`, and no other | `delta.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/change-folder.test.mjs` |
| `--no-move` merges every delta and leaves the folder open, writing nothing under `archive/` | `delta.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/change-folder.test.mjs` |
| A proposal is `type: change` at `proposed`, `approved`, or `accepted`, with one `category` | parse | `unit:node:plugins/devbook/tools/devbook-meta/change-folder.test.mjs` |
| A proposal's hash covers the proposal and every delta, and an open question anywhere in the change stands against its rung | graph build | `unit:node:plugins/devbook/tools/devbook-meta/change-folder.test.mjs` |
| `--apply` merges only an `accepted` change, signed, over its current hash | `delta.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/change-folder.test.mjs` |
| A merge writes no rung onto a chapter and lifts one whose content it changed | `delta.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/change-folder.test.mjs` |
| `--check` resolves a `Proved by:` and a journey's setup fields over the corpus with every delta of the change merged, and reports each new problem against the delta that causes it | `delta.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/change-scenarios.test.mjs` |
| `capture-specs` never plans over a chapter a change is open against | `code-sync-protocol.md` | untested |

### Demo

```meta
related: [".devbook/arc42/adr/demos.md", ".devbook/arc42/12-glossary.md#demo", ".devbook/arc42/building-blocks/devbook.md#change", ".devbook/arc42/building-blocks/devbook-procedures.md#goal"]
```

The one non-Markdown file a `domain/` folder holds: a self-contained `*.demo.html` that shows
what a person sees in a bounded context. It belongs to the Devbook Folder aggregate and is no
chapter, so it carries no `meta` block.

- `demo.html` belongs to the context and counts with `context.md`.
- `<page>.demo.html` belongs to `<page>.md`.
- Any other `*.demo.html` belongs to the chapters whose `demo` field names it.

Links run from Markdown to the demo, except a linked walkthrough's `part`, which names the
journey part it plays, and a playthrough's `journey`, which names the journey it plays end to
end. The file records its question and nothing about its lifecycle: under `domain/` it is the
demo, under a change's `devbook-delta/` it is a proposed demo, and anywhere else it is a
prototype. Every demo is built on the repository's template at
`.devbook/design/demo-template.html`. The template's starting copy and a sample demo built on it
ship with this block, under [Demo Template](devbook-procedures.md#demo-template). The
[demos record](../adr/demos.md) holds the reasons.

A `demo` field and a note point into a demo by an address, and a frame that hosts a demo
talks to it through five `postMessage` messages. Both are `resources/demo-address.md`,
versioned as `devbook.demo.address@1`, which this block owns and the demo template,
spec-manager, and Backlog follow. A demo opened with no parent frame ignores the messages, and
a host frames it sandboxed without same-origin.

A playthrough is the walkthrough that plays a whole journey: its `journey` names the journey,
and each step the part and the part step it shows, in the journey's order. A `feature` or
`sub-feature` chapter names the playthrough its page shows in its `playthrough` field, which
the graph carries on the feature's node. The work splits three ways, so none of them overlaps:

| Concern | Owner |
| --- | --- |
| The field and the contract | This block |
| Activation through `demo:play` | The host: spec-manager, Backlog |
| The look: the caption over the product, the steps grouped by part, and the pace | The repository's template |

The folder rules state it:

- `devbook-domain.md`: the naming, the pairing, one variant at real density, and the HTML contract
- `devbook-chapter-metadata.md`: the `demo` field and the file's `demo-meta` script
- `devbook-design.md`: the template
- `devbook-changes.md`: the demo delta, one of the two routes a demo has into `domain/`

`demo.mjs` in the checker:

- enforces the HTML contract and resolves every `demo` address
- resolves a linked walkthrough's `part` to its journey part
- reports a `step` past the part's steps as an error, a `signature` that is not the journey's
  as stale, and embedded `text` unlike its part step as drifted
- derives a `Proved by:` requirement's `demo` entries from the walkthroughs linked to its part,
  beside its derived `tests`
- computes the signature with the scenario tools' `signature.mjs`, loaded only when a demo links
  a walkthrough
- checks a playthrough as it checks a linked walkthrough, but against its whole journey: each
  step's part and step, the journey's order, the text, and the signature
- warns on a part no step shows and on a feature's `playthrough` whose journey does not name the
  feature

`chapterFingerprint` folds each demo into the fingerprint of the blocks it belongs to.
`delta.mjs --check` runs the same rules over every demo a change carries, and `--apply`
replaces the target whole.

`demo-template.mjs` holds every demo's managed region to the template. The begin marker's hash
certifies the region: text that hashes to its own marker is a release of the template exactly
as it shipped, so no list of past versions is kept. `--check`, which `build.mjs --check` runs,
reports a region on an earlier version than the template's as stale, a warning. It reports one
whose text matches no version as hand-edited, an error. `--refresh` re-stamps the template's marker,
then rewrites every demo's region from it and nothing else in the file. It is the one write
into a demo that is not `/prototype`'s, and it lifts no approval: the region is the template's,
so `chapterFingerprint` and a change's fingerprint both leave it out of a demo.

| Invariant | Enforced at | Evidence |
| --- | --- | --- |
| A page-named demo exists only beside its page and moves with it on a split | `demo.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/demo.test.mjs` |
| Every `demo` address resolves to a file, a screen or walkthrough, and an anchor | `demo.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/demo.test.mjs` |
| A requirement's walkthrough plays one of its own scenarios | `demo.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/demo.test.mjs` |
| A playthrough plays its journey's parts in the journey's order, each step's text the part step it names | `demo.mjs` `linkedWalkthroughs` | `unit:node:plugins/devbook/tools/devbook-meta/scenario-page.test.mjs` |
| A `playthrough` field sits on a feature and names a playthrough whole | `metadata.mjs`, `demo.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/scenario-page.test.mjs` |
| `demo-model` has the shape the template documents, and every walkthrough step resolves as the template resolves it | `demo.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/demo.test.mjs` |
| Every screen and anchor is listed in `demo-model` once, and no script but `demo-model` and `demo-meta` sits outside the managed region | `demo.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/demo.test.mjs` |
| A demo's `demo-meta` holds `question` and nothing else | `demo.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/demo-delta.test.mjs` |
| A demo fetches nothing from the network | `demo.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/demo.test.mjs` |
| A demo under `domain/` carries exactly one variant | `demo.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/demo.test.mjs` |
| A page's fingerprint covers its demos outside the managed region, so editing one changes the fingerprint a decision was recorded at and a template refresh changes none | `metadata.mjs` `chapterFingerprint` | `unit:node:plugins/devbook/tools/devbook-meta/demo.test.mjs` |
| A demo over 500 KB is a warning, never an error | `demo.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/demo.test.mjs` |
| A demo's managed region matches a template version, and one on an earlier version than the template's is a warning | `demo-template.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/demo-template.test.mjs` |
| `--refresh` rewrites only the managed region, and leaves a demo's own parts byte for byte | `demo-template.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/demo-template.test.mjs` |
| A demo delta lands by replacing its target whole, and only once its file passes the demo rules | `delta.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/demo-delta.test.mjs` |
| A change's fingerprint covers its demos, so a demo edited after the decision is not merged | `delta.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/demo-delta.test.mjs` |
| `devbook-delta/` holds Markdown deltas and demos directly in a `domain/<context>/` folder, and nothing else | `delta.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/demo-delta.test.mjs` |

### C4 Model

```meta
related: [".devbook/arc42/adr/c4-model.md", ".devbook/arc42/building-blocks/devbook.md#reference-graph", ".devbook/arc42/building-blocks/devbook-derived.md#view-renderer"]
```

Also called: the workspace, `workspace.dsl`.

The architecture model of an `arc42/` folder: one Structurizr DSL workspace at
`.devbook/arc42/workspace.dsl`, with `!identifiers hierarchical`, which may `!include` files
under `.devbook/arc42/c4/`. It is the one non-Markdown file `arc42/` holds and the only place
an element or a view is defined. It holds people, systems, containers, components, deployment
nodes, relationships, and views; prose, decisions, and debt stay in chapters and records.

This block owns the contract around it:

- the rule that names the file
- the `c4:<view key>` image embed and the chapter each view kind belongs to
- the `c4` and `c4-touches` fields in `arc42/` and `domain/` and a building block's `code`
- the limit that keeps Mermaid inside one element
- the checker that resolves every embed and identifier against the workspace and adds elements
  and views to the [Reference Graph](#reference-graph)

Drawing a view is not this block's: the committed SVG is
[devbook-derived](devbook-derived.md#view-renderer)'s, and a C4-aware viewer draws the workspace
itself. The [C4 model record](../adr/c4-model.md) holds the reasons, and the TDR `severity` field
and status ladder decided with it.

The reader is built: `devbook-meta/c4.mjs` reads the workspace, with no dependency outside
Node, into:

- its elements, each with its hierarchical identifier, kind, name, description, technology,
  tags, parent, group, and deployment environment
- its relationships
- its views, with key, scope, title, include, exclude, autolayout, a dynamic view's steps, and
  an image view's generated Mermaid source with its text
- its problems

It reads the DSL subset the decision supports: `workspace`, `model`, `views`,
`!identifiers hierarchical`, `!include`, `!element` reopening a system or container declared
before it, the static and deployment elements, `group`, `tags`,
relationships, the six view kinds, and an `image` view on a component whose `mermaid` source is
a `.mmd` file under `c4/generated/`, the code level. A construct outside that subset is a problem
naming its file and line, and reading goes on past it.

| Invariant | Enforced at | Evidence |
| --- | --- | --- |
| Every construct outside the supported subset is reported with its file and line, never dropped silently, and reading continues past it | `c4.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/c4.test.mjs` |
| A workspace that does not start with `!identifiers hierarchical` is a problem | `c4.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/c4.test.mjs` |
| An `!include` is a relative path to a file under the workspace's `c4/` folder; anything else is a problem and is not read | `c4.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/c4.test.mjs` |
| An `!element` stands at the top of the model and reopens a system or container declared before it; anything else is a problem and its block is not read | `c4.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/c4.test.mjs` |
| An image view is scoped to a component and has one `mermaid` source: a relative `.mmd` file under the workspace's `c4/generated/` folder that exists; any other source is a problem | `c4.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/c4.test.mjs` |
| Every relationship end, instance, view scope, environment, include, exclude, and dynamic step resolves to an element of the kind it needs | `c4.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/c4.test.mjs` |
| Every view has a key, unique in the workspace, that a `c4:` embed can address | `c4.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/c4.test.mjs` |
| Every element has a description of one line | `c4-graph.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/c4-graph.test.mjs` |
| Every `c4:` embed names a view the workspace defines, in the chapter its kind belongs to — an image view in the `## Structure` of a building block whose `c4` names its component or an element holding it — and every view is embedded in exactly one section; a view no chapter embeds is a warning | `c4-graph.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/c4-graph.test.mjs` |
| Every `c4` and `c4-touches` identifier resolves to an element, and no element is in both | `c4-graph.mjs`, `metadata.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/c4-graph.test.mjs` |
| `code` sits on a building block's top-level block and lists folders; a missing folder is a warning | `c4-graph.mjs`, `metadata.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/c4-graph.test.mjs` |
| A debt record's `status` is on the debt ladder, resting at `identified`, and its `severity` is one of four values | `metadata.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/c4-graph.test.mjs` |
| A decision record's `## History` table is headed `Date \| Change \| Why`; another header, or no table, is a warning | `metadata.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/history-header.test.mjs` |

The check reads the model in contract 33: `devbook-meta/c4-graph.mjs` runs the reader over
the workspace when it exists and adds each element and view to the
[Reference Graph](#reference-graph), with `contains`, `relationship`, `embeds`, `c4`, and
`c4-touches` edges. A building block's `code` is carried on its node. A debt record without
`severity`, and one still holding an `arc42/` rung, is a warning rather than an error, so a
debt set written before the fields keeps validating until each record is ranked. A decision
record whose History table is not headed `Date | Change | Why` is a warning for the same reason:
splitting each row's reason into its own column needs a person. The checker
does not open a Mermaid fence, so a fence that draws between elements is
[prose-check](#prose-check)'s finding, never a check failure.

Migration `033-c4-workspace` moves a repository that drew its architecture before the
workspace into it:

- creates `workspace.dsl` or moves it from `arc42/_c4/`
- turns each Mermaid C4 fence, each sequence whose participants all match elements, and each
  Archify `architecture` or `sequence` spec into elements and a view
- replaces the fence with the view's embed
- fills a debt record's `severity` and `status` from its `## Severity` and `## Status` sections

What it cannot place it reports and leaves.

| Invariant | Enforced at | Evidence |
| --- | --- | --- |
| The migration writes nothing when its workspace would read with a problem the original did not have | `033-c4-workspace/migrate.mjs` | `unit:node:plugins/devbook/migrations/033-c4-workspace/migrate.test.mjs` |
| A diagram whose view belongs in another chapter, a sequence with an unmatched participant, and a lifecycle or workflow spec are reported and left, never counted as work | `033-c4-workspace/migrate.mjs` | `unit:node:plugins/devbook/migrations/033-c4-workspace/migrate.test.mjs` |
| A second run changes nothing, and `--check` writes nothing | `033-c4-workspace/migrate.mjs` | `unit:node:plugins/devbook/migrations/033-c4-workspace/migrate.test.mjs` |

### Reference Graph

```meta
related: [".devbook/arc42/adr/checks-and-indexes.md", ".devbook/arc42/building-blocks/devbook.md#index-generator"]
```

Also called: graph, `graph.json`.

Every chapter as a node and every `related` / `depends-on` entry as an edge, derived by walking
the corpus and owned by nobody who writes prose. It answers *what points at this*, which no
single chapter can hold, and it is why a reference is a first-class field rather than a
Markdown link.

The graph is derived, never authored: the [Index Generator](#index-generator) builds it from
the chapters every time it checks. Its committed form under `_meta/` is
[devbook-derived](devbook-derived.md#refresh)'s to write, and a session never regenerates or
commits it.

| Invariant | Enforced at | Evidence |
| --- | --- | --- |
| One node per heading that carries a `meta` fence, and none per heading without one | graph build | untested |
| An edge exists only where a reference field resolves; an unresolved one is an error, not a dangling edge | graph build | untested |
| Two headings that slugify identically claim one anchor: the first keeps it, the later one is dropped, and the collision is an error where either is a chapter | graph build | `unit:node:plugins/devbook/tools/devbook-meta/anchor-collision.test.mjs` |
| `roadmap`, `aliases`, `alternatives`, `tests`, and `ext.*` stay node attributes and produce no edge | graph build | `unit:node:plugins/devbook/tools/devbook-meta/tests-field.test.mjs` |
| Output is deterministic — no timestamps — so a clean `git diff` proves a committed index is current | `build.mjs --write` | untested |

A **Graph Node** is one chapter or file, identified by its address, carrying the parsed
block, the composed label, and the folder it belongs to. The label composes the heading with
the `type` where that adds something, as in `Order (domain)`, so the kind stays
visible in a graph drawn from several repositories at once.

A **Graph Edge** is a directed pair of addresses plus which field produced it. It is equal by
value and carries no state of its own: an edge restates a field in some chapter's block, so it
is rebuilt rather than maintained.

### Reconciler

```meta
related: [".devbook/arc42/12-glossary.md#reconcile", ".devbook/arc42/adr/install.md"]
```

Brings a repository level with the installed release, in six phases: detect, resolve, plan,
migrate, materialize, stamp and verify. First install, a plugin upgrade, a change in which
folders are adopted, and an outstanding migration are one idempotent operation, and the stamp
says which of the four this run is.

- **Invocation:** by command, `devbook:init` where no stamp exists and `devbook:update` where
  one does. Each refuses the other's case.
- **Only writer of:** what it materializes. `validate` repairs chapters only, and
  devbook-config's `doctor` reads the stamp and writes nothing.
- **Why:** one writer is what makes re-running safe.

It coordinates the [Devbook Folder](#devbook-folder) aggregate and the component stamp. It is
the only thing in this block that touches a file outside a devbook folder: the rule wrappers
each host reads, the CI workflow templates, the procedures and their wrappers, and devbook's
own marker-fenced section of `AGENTS.md`.

| Invariant | Enforced at | Evidence |
| --- | --- | --- |
| First install, a plugin upgrade, a change in adopted folders, and an outstanding migration run the same six phases | `init`, `update` | untested |
| `init` refuses where a stamp exists and `update` where none does | `init`, `update` | untested |
| It is the only part of this block that touches a file outside a devbook folder | `init`, `update` | untested |

### Index Generator

```meta
related: [".devbook/arc42/building-blocks/devbook.md#reference-graph", ".devbook/arc42/12-glossary.md#derived-index", ".devbook/arc42/adr/checks-and-indexes.md"]
```

Walks the corpus once and projects it per scope, building the reference graph, the outline,
the term register, and the scenario register for the repository and for
each adopted folder.

The term register is `domain/`'s ubiquitous language as a list: every `term` chapter and every
other `domain/` chapter carrying `aliases`, each with its lede as its definition. A `requirement`
or `invariant` is out: its `aliases` are the codes a rule is cited by. It is built from the graph
and the ledes the same walk kept, never a second read. It carries its own `schemaVersion`,
because its first reader is outside this repository.

The journey register is the fifth: every journey with its address, setup fields, screenshot
labels, and parts, each part with the requirement cases whose `Proved by:` names it. The scenario
pass builds it, beside the nodes, with its own `schemaVersion` for the same reason.

It checks by default and writes only on `--write`, which nothing in this block passes: the
committed `_meta/` is [devbook-derived](devbook-derived.md#refresh)'s to ask for.

It is the only thing that decides whether a problem is an error or a warning. An unresolved
reference fails. A heading with no block is reported and tolerated, except in a structural
document the folder rules name, such as `technology-graph.md` or `adoption-map.md`, whose
sections are not chapters and draw nothing. A Markdown link in chapter prose is read too: a
relative target with no file behind it, or an anchor no heading in an indexed file renders, is a
warning. So a link to a deleted chapter is reported without failing a chapter that links ahead.
Every per-block rule reaches the gate through the schema validator the graph build calls per
file (`unit:node:plugins/devbook/tools/devbook-meta/schema-gate.test.mjs`).

**Invocation:** by command and by schedule. `--check` runs in CI on every pull request, and the
daily `devbook-validate` schedule runs `validate`.

| Invariant | Enforced at | Evidence |
| --- | --- | --- |
| It checks by default and writes only on `--write`, which nothing in this block passes | `build.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/layout.test.mjs` |
| An unresolved reference fails; a heading with no block is reported and tolerated | `build.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/schema-gate.test.mjs` |
| A structural document's heading with no block is not reported | `metadata.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/structural-sections.test.mjs` |
| A prose link whose file does not exist, or whose anchor no indexed heading renders, is a warning; absolute URLs, code, and fences are not read | `graph.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/prose-links.test.mjs` |
| It is the only thing that decides whether a problem is an error or a warning | `build.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/schema-gate.test.mjs` |
| The term register lists `domain/`'s `term` and aliased chapters only, never a `requirement`, an `invariant`, or `arc42/`'s glossary, and reports at warning severity alone | `naming.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/naming.test.mjs` |
| The journey register lists every journey by address, by file and then in file order, its parts in order with the labels under each and every requirement case pointing at it, writes an empty list outside `domain/`, and leaves `graph.json` unchanged | `scenarios-index.mjs`, `scenario.mjs` | `unit:node:plugins/devbook/tools/devbook-meta/scenarios-index.test.mjs` |

### Tech Inventory

```meta
related: [".devbook/arc42/building-blocks/devbook.md#tech-update", ".devbook/arc42/building-blocks/devbook.md#devbook-folder"]
```

Also called: `devbook-tech`, package inventory.

Two scripts read a repository's package manifests, .NET and frontend, and emit the deterministic
JSON the invariants below describe. `tech-update` grounds a `tech/` chapter in that evidence, so
a package-derived fact is reproducible and a hand-written one is visibly not.

| Invariant | Enforced at | Evidence |
| --- | --- | --- |
| The emitted JSON is deterministic: sorted, timestamp-free, build output ignored | the inventory scripts | untested |
| Materialized only where `tech/` is adopted | `init`, `update` | untested |

### C4 Generators

```meta
related: [".devbook/arc42/building-blocks/devbook.md#c4-update", ".devbook/arc42/building-blocks/devbook.md#c4-model", ".devbook/arc42/adr/c4-model.md"]
```

Also called: `devbook-c4`.

Two scripts write the generated part of a [C4 Model](#c4-model) from code, so the container and
component levels stay true without anyone typing them. `containers.mjs` reads the Mermaid
flowchart an Aspire AppHost's `aspire describe` prints, through a hand-written mapping file,
`.devbook/arc42/c4/aspire-map.json`, that drops a resource or names the identifier the rest
of the workspace knows its container by.
`components.mjs` reads the `.csproj` files, with no build, against each building block's `c4`
and `code`, and tags each component with one project's optional `<C4Tags>`, comma-separated:
the checker refuses `!element` on a component, so a generated bounded context's `Core`,
`Supporting`, or `Generic` class can only come from its project. Each writes one file under
`.devbook/arc42/c4/generated/` that reopens its parents with `!element`, and each runs from
the plugin, never from a materialized copy.

| Invariant | Enforced at | Evidence |
| --- | --- | --- |
| One container per mapped element, resources sharing an identifier folded into it, and one relationship per reference between two of them | `containers.mjs` | `unit:node:plugins/devbook/tools/devbook-c4/containers.test.mjs` |
| A resource with no mapping, and an element with no description, is reported and never guessed | `containers.mjs`, `components.mjs` | `unit:node:plugins/devbook/tools/devbook-c4/containers.test.mjs` |
| A project belongs to the block whose `code` folder holds it most closely; a reference between two blocks is one relationship | `components.mjs` | `unit:node:plugins/devbook/tools/devbook-c4/components.test.mjs` |
| A component carries the `<C4Tags>` of the project that describes it, else of its first project that has one, and no tags argument without one | `components.mjs` | `unit:node:plugins/devbook/tools/devbook-c4/components.test.mjs` |
| `--check` writes nothing and exits `1` while the committed file differs | both | `unit:node:plugins/devbook/tools/devbook-c4/components.test.mjs` |
| Both files read clean in a workspace that includes them after their parents | `c4.mjs` | `unit:node:plugins/devbook/tools/devbook-c4/components.test.mjs` |

### Code Model

```meta
related: [".devbook/arc42/building-blocks/devbook.md#c4-update", ".devbook/arc42/building-blocks/devbook.md#c4-generators", ".devbook/arc42/building-blocks/devbook.md#c4-model", ".devbook/arc42/adr/c4-model.md"]
```

The code level of the C4 model, generated so nobody types it. A .NET console under
`tools/devbook-c4/code-model/` loads a solution with Roslyn and finds every class or struct a
marker names: an interface `IAggregateRoot`, `IEntity`, `IValueObject`, or `IDomainEvent`, or a
base class of that name with or without its `I`. A repository with its own names passes them
with `--markers`. Interfaces come first because a C# `record` can implement one and keep its
own base.

```mermaid
flowchart LR
    sln[Solution] --> finder[Marked types]
    blocks["Building blocks: code and c4"] --> map[Component per type]
    finder --> map
    map --> mmd["code/component.mmd"]
    map --> dsl[code.dsl image views]
    aliases["domain/ aliases"] --> report[no-alias report]
    finder --> report
```

Each aggregate root lands under the `c4` element of the building block whose `code` folder
holds its file. The component's diagram draws each of its roots with the entities and value
objects they hold, and `code.dsl` gives it one `image` view, which `workspace.dsl` includes in
`views` and the block embeds under `## Structure`. A domain event is found and checked against
the aliases but never drawn. The [C4 Model](#c4-model) reader checks the view and the
[view renderer](devbook-derived.md#view-renderer) draws it.

| Invariant | Enforced at | Evidence |
| --- | --- | --- |
| The same code gives the same bytes, and a run from nothing writes exactly the committed files | `code-model` | `unit:node:plugins/devbook/tools/devbook-c4/code-model/code-model.test.mjs` |
| A type is marked by an interface or by a base class of a marker's name, and `--markers` replaces the four names | `code-model` | `unit:node:plugins/devbook/tools/devbook-c4/code-model/code-model.test.mjs` |
| A diagram holds its roots, their entities, and their value objects; another root and a domain event are never drawn | `code-model` | `unit:node:plugins/devbook/tools/devbook-c4/code-model/code-model.test.mjs` |
| What it writes reads with no problem in `c4.mjs`, and every image view draws | `code-model`, `c4.mjs`, `render.mjs` | `unit:node:plugins/devbook/tools/devbook-c4/code-model/code-model.test.mjs` |
| A marked type no `domain/` chapter carries in `aliases`, and a root in no block's `code` folder, are reported | `code-model` | `unit:node:plugins/devbook/tools/devbook-c4/code-model/code-model.test.mjs` |
| `--check` writes nothing and exits `1` when a file would change or a stale diagram remains | `code-model` | `unit:node:plugins/devbook/tools/devbook-c4/code-model/code-model.test.mjs` |
| A solution that does not load whole, which would read as types removed, writes and compares nothing and exits `3` | `code-model` | `unit:node:plugins/devbook/tools/devbook-c4/code-model/code-model.test.mjs` |
| An image view lands only on a component, the three-part identifier a block names in `c4`; a block naming none draws nothing | `code-model` | `unit:node:plugins/devbook/tools/devbook-c4/code-model/code-model.test.mjs` |

### Scenario Tools

```meta
related: [".devbook/arc42/building-blocks/devbook.md#reconciler", ".devbook/arc42/building-blocks/devbook.md#devbook-folder", ".devbook/arc42/adr/journey-specs.md"]
```

Also called: the scenario tooling, `.devbook/_tools/scenarios/`.

```mermaid
flowchart TD
    journey["Journey in scenarios.md: setup fields, parts, steps, shot: labels"] --> spec["The repository's spec: header with address and signature, one test per part"]
    spec --> suite["The repository's suite: fixtures, grouping, sign-in"]
    suite --> reporter["Reporter: run.json version 3, one screenshot per shot: label"]
    reporter --> folder["The journey's run folder beside its scenarios file"]
```

Connects a repository's e2e suite to its journeys through files, not a runtime. devbook points
at a journey's spec and leaves running it to the suite, per the
[journey specs record](../adr/journey-specs.md). Profiles live in
`.devbook/scenarios/profiles.json`. The reporter writes into `scenarios/<journey>/`, in the
working tree, so the run is committed with the change.

The coverage check reads files only and reports:

- a journey with no spec
- a signature mismatch
- label drift
- an image inside a step list
- a repeated anchor
- a dangling `scenario:` reference
- an unknown profile
- a page of the shape before contract 32

The demo sync re-copies each linked walkthrough's and playthrough's step `text` from the part it
names and its `signature` from the journey, replacing those values in the demo's `demo-model`
and no other byte. It reads the demo and resolves the part through devbook-meta's `demo.mjs`, so
it and the checker agree on what is stale or drifted. `init` or `update` materializes the tools
only where `domain/` is adopted, because journeys live there.

The signature is the first 8 hex of sha256 over the normalized setup fields (a data set by its
name and the hash of its folder), the part headings, the steps, and the labels, in document
order. Every reader recomputes it, so a stale run is computed and never stored, and
`scenario-page.vector.json` is the one vector every implementation is tested against.

Three skills carry a journey through the tools, one step each, and the journey is the source in
all three. Delivery's phases reach `scenario-derive` and `scenario-run` for the pages a run's
scope lists.

- `scenario-write` writes the journey in its context's `scenarios.md` and the `Proved by:` lines
  that point at its parts. A person reaches it from a chapter that needs a journey.
- `scenario-derive` brings a spec to the journey: the header from `signature.mjs`, one test per
  part, one step per step, the `shot` calls. It groups the parts and applies the setup the way
  the suite's other journey specs do. It leaves what the journey cannot say to the implementer
  and never touches the suite's fixtures. A person reaches it when the coverage check names it,
  and delivery from `implement`.
- `scenario-run` runs whole journeys, so the reporter writes, and reports each part's outcome. A
  person reaches it to prove a page, and delivery from `verify`.

`scenario-derive` builds on `qa:playwright-e2e-authoring` by name, which is a plugin of another
marketplace: where it is not installed, the repository's own specs are the model.

| Invariant | Enforced at | Evidence |
| --- | --- | --- |
| The signature agrees with the shared vector, and a caption, the lead, or whitespace does not change it | `signature.mjs` | `unit:node:plugins/devbook/tools/scenarios/signature.test.mjs` |
| The signature CLI prints one `<signature>  <address>` line per journey of a scenarios file, or the one an address names, and exits 1 on a path that is not a scenarios file or an address that names no journey | `signature.mjs` | `unit:node:plugins/devbook/tools/scenarios/signature.test.mjs` |
| A filtered run writes nothing; a label the run did not reach keeps its file; a label the journey dropped is pruned; the run lands beside the scenarios file | `report.mjs` | `unit:node:plugins/devbook/tools/scenarios/report.test.mjs` |
| A part is grouped under the spec of its file suite, not a helper that declares it | `report.mjs` | `unit:node:plugins/devbook/tools/scenarios/report.test.mjs` |
| A run that executed none of a journey's parts, such as a listing, writes nothing | `report.mjs` | `unit:node:plugins/devbook/tools/scenarios/report.test.mjs` |
| A failed part records the journey step that threw, numbered across the part, and its message | `report.mjs` | `unit:node:plugins/devbook/tools/scenarios/report.test.mjs` |
| Each shot records the signature of the run that took it, and a kept shot keeps its own | `report.mjs` | `unit:node:plugins/devbook/tools/scenarios/report.test.mjs` |
| The `shot` helper takes `@playwright/test` from the running Playwright before its own folder, and loads as an ES module | `playwright.mjs`, `package.json` | `unit:node:plugins/devbook/tools/scenarios/playwright.test.mjs` |
| The effective configuration is the profile, then the journey's flags and settings | `setup.mjs` | `unit:node:plugins/devbook/tools/scenarios/setup.test.mjs` |
| A spec that imports the runner devbook used to ship is pointed at the repository's own copy of it, customizations kept, and a second run changes nothing | migration `038-journey-specs-own-runner` | `unit:node:plugins/devbook/migrations/038-journey-specs-own-runner/migrate.test.mjs` |
| Each coverage finding is reported where it occurs, and a clean repository has none | `check.mjs` | `unit:node:plugins/devbook/tools/scenarios/check.test.mjs` |
| The demo sync replaces only a stale `signature` and drifted step `text`, keeps a copy's keyword style, leaves a current demo byte for byte, and with `--check` writes nothing and exits 1 while either remains | `demo-sync.mjs` | `unit:node:plugins/devbook/tools/scenarios/demo-sync.test.mjs` |
| A path taken from an argument, a scenarios file, a spec header, or a profile that resolves outside the repository is reported the way that tool reports a bad path, and is never read or written | `resolveInside` in `parse.mjs`, and in devbook-meta's `paths.mjs` | `unit:node:plugins/devbook/tools/scenarios/parse.test.mjs`, `unit:node:plugins/devbook/tools/devbook-meta/paths.test.mjs` |
| Materialized only where `domain/` is adopted | `init`, `update` | untested |

### Shared Value Objects

```meta
```

Two value objects used by more than one aggregate.

**Chapter Address**, also called reference, anchor, `path#slug`: `<path>#<heading-slug>` for
a chapter, or the bare `<path>` for a file. That is the repository-relative path plus a
GitHub-style slug of the heading text. It is exactly what renders as the heading's link target,
so it stays correct in any Markdown viewer and never has to be kept in sync by hand. "Exactly"
includes letters and digits outside ASCII: `## Café Ordering` addresses as `café-ordering`,
because an ASCII-only slug would agree with nothing the reader can click.

It is equal by value and derived from the content, so a changed heading is a re-identification
rather than a rename. That is the cost the convention accepts for having no stored ids to
reconcile.

Because nothing is assigned, two headings in one file that slugify identically claim one
address. The **first** keeps it, the one GitHub leaves unsuffixed, and the later one is dropped
rather than overwriting it, because last-writer-wins would silently move an address. A heading
carrying no `meta` block claims its anchor the same way, so the rule is about headings, not
chapters. The graph reports the collision where a chapter is on either side of it, because a
chapter that cannot be addressed has left the graph.

Two structural headings sharing an anchor is not reported. It is the ordinary shape of a chapter
file, where two rules in one `requirements.md` carry a `#### Scenario:` of the same name and
every event carries its own `### Payload`. Such a heading is only ever materialized when
something cites it.

**Test Reference**, also called tests entry, test link: `<level>:<runner>:<selector>`, where
only the first two colons delimit, because a selector routinely carries its own. It means *this
test asserts what this chapter claims*, never "this is roughly the area of code involved". It is
admissible where a code path is not, for one reason: it is executable. An entry that stops
resolving fails a run, out loud, in the same CI that runs the suite. A runner outside the known
table is a warning rather than an error: the pairing still holds, and only the run command is
lost.

## Runtime

```meta
related: [".devbook/arc42/building-blocks/devbook.md#reconciler", ".devbook/arc42/building-blocks/devbook-code-sync.md#runtime", ".devbook/arc42/adr/install.md"]
```

A repository taking the convention on and carrying it forward, and a chapter changing its
standing. A chapter and its implementation catching up with each other is
[devbook-code-sync](devbook-code-sync.md#catching-up-with-the-code)'s.

### Reconciling a Repository

```meta
related: [".devbook/arc42/tdr/3-devbook-rename-has-no-migration.md"]
```

```mermaid
flowchart TD
    init(["devbook:init"]) -->|"no stamp"| detect["Detect: layout, adopted folders, stamp"]
    start(["devbook:update"]) -->|"stamp present"| detect
    detect --> resolve["Resolve: installed release against the stamp"]
    resolve --> plan["Plan: what to migrate, copy, and fence"]
    plan --> pending{"Ledger missing a migration id?"}
    pending -->|yes| migrate["Migrate: run it, append the id"]
    migrate --> pending
    pending -->|no| materialize["Materialize: rules, wrappers, workflows, AGENTS.md section"]
    materialize --> drift{"A materialized file changed underneath?"}
    drift -->|yes| report["Report as customized, leave it alone"]
    drift -->|no| stamp["Stamp and verify"]
    report --> stamp
    stamp --> done(["Level with the release"])

    check(["devbook:validate"]) --> repair["Repair references, blocks, stale indexes"]
    repair -.->|"hands every other write back"| start
```

Six phases, one idempotent operation behind two entry points. The stamp, never a version
comparison, tells first install from upgrade from a change of adopted folders from an
outstanding migration, which makes running it twice harmless.

- **`validate` never writes what `init` and `update` own.** It repairs what it can prove (a
  broken reference, a malformed block, a field the schema no longer defines) and hands the
  rest back, because two writers for one file is how a reconcile stops being idempotent.
- **A customized file is reported, never overwritten.** An edit inside a marker-fenced section
  makes the next reconcile leave the section alone, which is why the markers are there.
- **A renamed payload path is a new key, not a moved one.** Reconcile resolves it as absent,
  creates it, and leaves the old file on disk unmanaged — recorded as
  [debt record 3](../tdr/3-devbook-rename-has-no-migration.md).

### A Chapter's Standing

```meta
related: [".devbook/arc42/building-blocks/devbook.md#chapter", ".devbook/arc42/adr/chapter-schema.md#branch-true-devbook", ".devbook/arc42/building-blocks/devbook-openspec.md"]
```

A chapter has no standing of its own to track. Once it merges it is in force, and the branch
it sits on states only what is true of that branch's code. Work ahead of the code is an open
change under `openspec/changes/`, and the change carries the decision.

```mermaid
stateDiagram-v2
    [*] --> Open: a change is proposed under openspec/changes
    Open --> Approved: a host records the approval over the fingerprint
    Approved --> Open: an edit changes the fingerprint
    Approved --> Accepted: a host records the acceptance over the fingerprint
    Accepted --> Merged: delta.mjs --apply with the accepted hash
    Merged --> [*]: the chapters are in force
```

- **The state lives in the host.** spec-manager and Backlog each keep a change proposal's,
  a decision record's, and a debt record's state, and answer `devbook.decision@1`. The two may
  differ, and a skill says which one answered it.
- **An approval is of what was read.** It is recorded against the fingerprint of the proposal
  and every delta, so any edit after it shows as a different fingerprint. `delta.mjs --apply`
  merges only when the `--accepted-hash` its caller passes is the change's fingerprint now.
- **Removal is a change.** A chapter that should no longer be followed is removed by a
  `REMOVED` delta, and the archived change keeps its text and the reason.
- **An open question still blocks the merge.** The host refuses to accept a change while a
  `question` note is open anywhere in it, so no `--accepted-hash` exists to pass `--apply`.
  The note is the host's comment thread, never a fence in the change.
- **A `tech/` or `ai/` rating is the exception.** It records a decision the branch makes, so it
  stays in the chapter as `rating`.

## Dependencies

```meta
related: [".devbook/arc42/08-crosscutting-concepts.md#layer", ".devbook/arc42/tdr/4-delivery-depends-on-devbook.md", ".devbook/arc42/adr/checks-and-indexes.md"]
```

An L0 foundation: its `dependencies` array is empty, and every relationship below is either a
conformance to something outside the marketplace or a downstream consumer reaching in. A
consumer that reaches only the converters or only the procedures is listed in
[devbook-code-sync](devbook-code-sync.md#inbound) or
[devbook-procedures](devbook-procedures.md#inbound) instead.

### Outbound

```meta
```

| Depends on | Pattern | Mechanism | Contract | Why |
| --- | --- | --- | --- | --- |
| [The plugin kernel](../08-crosscutting-concepts.md) | Shared Kernel | The plugin folder shape, the two manifests, the stamp, the migration folder | [Chapter 8](../08-crosscutting-concepts.md) | It is packaged as a plugin, and the kernel is what "packaged" means. |
| Claude Code Plugin API | Conformist | Manifest, skill discovery, `hooks/hooks.json`, and the `.claude/rules/` wrapper `init` writes | The host's own schemas | The host decides what loads; this block writes to the shape and has no say in it. |
| [devbook-skills](devbook-skills.md#dependencies) | Separate Ways | `devbook-writing.md` names the skill `show-me` for every chapter except `domain.md` and its splits | The skill name alone | Pictures read faster than prose. Without the skill, the rule's own table of diagram kinds applies, so nothing is declared. |
| The `qa` plugin, another marketplace | Separate Ways | `scenario-derive` names `qa:playwright-e2e-authoring` for the e2e folder, the test conventions, and how a step body is written | The skill name alone | The shape of a derived spec is this block's; how a Playwright step is written well is not. Without the skill, the repository's existing specs are the model, so nothing is declared. |
| Copilot Plugin API | Conformist | Manifest, `hooks.json`, and the `.github/instructions/` wrapper `init` writes | The host's own schemas | Same relationship, second reader. Both hosts ignoring unknown keys is what lets one rule body serve two wrappers. |
| A consuming repository | Customer-Supplier, this block supplying | `devbook:init` materializes rules, wrappers, the `tech/` inventory scripts, the adopted procedures, and one marker-fenced section of `AGENTS.md`; the stamp under `components.devbook` records it, and `devbook:update` keeps both current | Contract version, migration ids, the `meta` schema, each procedure's `goal` | The convention only exists where it has been installed, and the stamp is the record of what landed. A procedure's body is the repository's from its first edit; only the goal is refreshed. |

### Inbound

```meta
```

| Consumer | Pattern | Mechanism | Contract | What it relies on |
| --- | --- | --- | --- | --- |
| [devbook-derived](devbook-derived.md#dependencies) | Customer-Supplier, declared | Passes `--write` to this block's checker at `.devbook/_tools/devbook-meta/build.mjs`; its canvas loads `graph.mjs`, `outline.mjs`, and `metadata.mjs` from that folder at runtime; its drift workflow runs `components.mjs` and the code-model console with `--check`, fetched from the plugin at the version the stamp records | The checker's CLI, the three modules' exports, and the generators' `--check` options | That the tool lands where this block's install puts it, that the exports the canvas reads keep their names, and that `--check` writes nothing and exits `1` on drift. |
| [devbook-openspec](devbook-openspec.md#dependencies) | Customer-Supplier, declared | Configures OpenSpec to write this block's change folder; `archive` merges through `delta.mjs --apply --no-move` and lets `openspec archive` move the folder; `init` and `update` follow the reconcile protocol and stamp `components.openspec` | `devbook-changes.md`, `delta.mjs`, `chapter-hash.mjs`, and contract 24 | That a change's shape, the merge, and its gate check keep their meaning, and that `--no-move` leaves the folder where OpenSpec's archive finds it. |
| [delivery](delivery.md#dependencies) | **Undeclared**: see [debt record 4](../tdr/4-delivery-depends-on-devbook.md) | `flow-spec` is named for the folders and expects every chapter to carry this block's `meta` block; `flow-code`'s phases read the scenario register `build.mjs --print` emits, invoke `scenario-derive` and `scenario-run`, and compare `signature.mjs` with each run | None declared, on either side | Folder names, the chapter schema, and the scenario contract, none of which it pins. |
| [delivery-schedule](delivery-schedule.md#dependencies) | Separate Ways | Five of its own `schedule-*` wrappers invoke `validate`, `verify-change`, `tech-update`, `c4-update`, and `prose-check` | The skill names alone | Nothing but the names. A target whose plugin the repository has not enabled is reported and skipped, never scheduled. |
| [devbook-config](devbook-config.md#dependencies) | Conformist, read-only | Reads which folders and procedures are adopted and this block's stamp in the stack config, invokes `init` and `update` during a fan-out, answers the procedures question from the engine keys it just wrote, and runs the migrations' `--check` from `doctor` | The stack config schema, the folder layout, the two skill names, and `migrate.mjs --check` | That the layout stays detectable and the stamp keeps its shape. It writes none of it. |
| spec-manager and Backlog | Published Language | Answer `devbook.decision@1` over MCP; recompute the fingerprint and run its vector | The two contracts and the vector | That both keep their shape within `@1`, and that `chapter-hash.mjs` prints what the vector pins. |
| Both hosts, at read time | Conformist, reversed | A materialized rule fires when either host opens a matching chapter | The wrapper each host reads | That the glob in the wrapper resolves in the consuming repository, which is the whole reason the rule is installed rather than shipped. |

**The undeclared row is the one that matters.** `delivery` cannot be declared a dependent
without demoting all fourteen of its skills wherever this block is absent. It cannot be
left silent without the next payload-path rename landing the way `.backlog` did. The debt
record holds the four remediation options. The first, naming the coupling in prose and no longer
restating this block's rules, is the one to take.

**Nothing here ships a flow.** The engine's flows appear in this block only as the routing a
repository's session-start hook performs; how a chapter change is carried is the engine's, and the two meet only in a repository that installed both.

The checker and the `tech/` inventory are this block's, and so are `validate`, `chapter-review`,
and `tech-update`. The one thing this block never does is write a derived index:
`build.mjs --write` is `devbook-derived`'s to pass, per
[the checks and indexes record](../adr/checks-and-indexes.md).

Every relationship above degrades rather than fails. A repository that has not run `init`
still has readable Markdown, and a consumer of the `ext` namespace that is not installed
leaves keys that parse and mean nothing.
