# devbook-changes

```meta
related: [".devbook/arc42/building-blocks/README.md", ".devbook/arc42/building-blocks/devbook-openspec.md", ".devbook/arc42/building-blocks/devbook.md#change", ".devbook/arc42/adr/plugin-boundaries.md", ".devbook/arc42/08-crosscutting-concepts.md#layer"]
c4: ["marketplace.devbook-changes"]
code: ["plugins/devbook-changes"]
```

This plugin is the change lane without OpenSpec. A change to the devbook is specified ahead of
the code under `.devbook/changes/<name>/`, agreed in the pull request that adds it, built step
by step, and merged into the chapters in the pull request that builds its last step. It sits
beside [devbook-openspec](devbook-openspec.md), which it replaces in a repository when its
`init` runs there.

**Owns**

- The change folder's shape under `.devbook/changes/`, and the rule that states it.
- `change.mjs`, which creates, checks, rebases, and lands a change.
- The import of an OpenSpec change, and the retirement of OpenSpec from a repository.

| Concern | Owner |
| --- | --- |
| The chapter lint a copy is checked with, and the delta merge an import runs | [devbook](devbook.md): `metadata.mjs` and `delta.mjs`, read from the repository's vendored copy |
| Agreeing to a change | A person, by merging the pull request that adds it |
| The steps' state | Backlog, which imports `plan.md` |
| Building a step | The engine's `flow-code`, or `run-plan-item` |

## Interfaces

```meta
```

| Interface | Kind | Reached by |
| --- | --- | --- |
| `init` | skill | A person |
| `update` | skill | A person |
| `propose` | skill | A person, or `flow-spec` drafting a change |
| `status` | skill | A person, and `land` as its readiness check |
| `land` | skill | A person, or the last step's `flow-code` run |
| `change.mjs` | CLI | Every skill above, vendored at `.devbook/_tools/devbook-changes/` |
| `devbook-change-lane` | rule | Both hosts, when a file under `.devbook/changes/` is opened |

## Structure

```meta
```

![devbook-changes's components](c4:devbook-changes)

### A change is copies

```meta
```

A change holds `change.md`, `solution.md`, `plan.md`, and one whole copy per chapter it
changes, at that chapter's path below `.devbook/`. A new chapter is written at its landing
path, and a deleted one is listed under `removes` in `change.md`. `change.md` records `base`,
the commit the copies were taken from.

A copy is an ordinary chapter. `check` runs devbook's lint over it and reports only the
errors its live chapter does not already have, and a reviewer reads `change.mjs diff`. The
graph never indexes `.devbook/changes/`, because `discoverLayout` reads only the five folder
names.

### Rebase and land are one merge

```meta
```

```mermaid
flowchart LR
    base["chapter at base"] --> merge{"git merge-file"}
    copy["the change's copy"] --> merge
    live["chapter on main"] --> merge
    merge -->|"clean"| out["rebase: the copy<br/>land: the chapter"]
    merge -->|"overlap"| stop["rebase: markers in the copy<br/>land: refuse, write nothing"]
```

`rebase` writes the result into the copy and moves `base` to HEAD, refusing while a target has
uncommitted edits. A chapter removed on main since `base` is a conflict of its own, and `base`
stays until the person settles it. `land` merges every copy in memory first and writes
nothing unless all are clean, then removes what `removes` lists and deletes the folder. Git
history is the archive.

### The plan

```meta
```

`plan.md` is a Backlog import plan: a `plan` entry tagged `+<name>` and pointing at
`change.md`, then numbered `prompt`, `task`, and `test` steps. Each step's `Read first:` line
and `devbook:` tokens name the copies it delivers. Backlog tracks the steps, so the plan
carries no checkboxes, and nothing reads state from a file.

### Leaving OpenSpec

```meta
```

`init` runs `change.mjs import-openspec`, which merges each open change's deltas through the
repository's own `delta.mjs` and writes each merged result as a copy. `proposal.md` becomes
`change.md` with `base` set, `solution.md` is carried as it is, and the skill rewrites
`tasks.md` as `plan.md`. Only then does it remove `openspec/`, OpenSpec's installed skills, the
`devbook-openspec-change` rule, `components.openspec`, and the bindings `devbook-openspec` asked
the engine for. A delta that does not merge stops the run before anything is removed.

## Dependencies

```meta
```

| Depends on | Pattern | Mechanism | Contract | Why |
| --- | --- | --- | --- | --- |
| [devbook](devbook.md#dependencies) | Customer-Supplier, declared `devbook >=1.38.0 <2.0.0` | `validateDocument` from `metadata.mjs` and `checkDelta` from `delta.mjs`, imported from `.devbook/_tools/devbook-meta/`; the reconcile protocol's stamp | devbook's chapter schema and its reconcile protocol | A copy is a devbook chapter, and only devbook knows what a valid one is |
| git | Conformist | `rev-parse`, `show`, `cat-file`, `merge-file`, `diff --no-index` | git's CLI | The three-way merge needs the chapter at `base` |
| backlog-tools | Separate Ways, never declared | `plan.md` follows its import-plan grammar | `backlog-import-grammar.md` | Steps are tracked where every other plan is |
