---
name: devbook-change-lane
description: The change folder under .devbook/changes/ — a pending change to the devbook held as future-state copies of the chapters it touches, beside change.md, solution.md, and a plan.md in Backlog's import-plan grammar — and how it stays current with main, is reviewed, and lands.
---

# The change lane

A change specified ahead of the code lives in `.devbook/changes/<name>/`, a kebab-case name,
until it lands. The chapters under `.devbook/` stay true of the code; the change holds what
they will say once it is built. Nothing in a change is part of the devbook graph: a chapter
never links into `.devbook/changes/`, and a change links to chapters freely.

| File | Holds |
|---|---|
| `change.md` | `# Title`, a meta block — `type: change`, `category` (`feature`, `behaviour-change`, `defect`), `base`, optional `removes` and `demo` — then `## Why` and `## Scope` |
| `solution.md` | `## Load first`: chapters a builder reads beyond the copies, by address and why. `## Approach`: order, structure, trade-offs. Nothing in it lands |
| `plan.md` | The steps, as a Backlog import plan |
| `<folder>/<path>` | A whole copy of `.devbook/<folder>/<path>` as it will read, or a new chapter at that path |

**A copy is a chapter.** Write it under its target folder's rule and
`devbook-chapter-metadata.md`, whole: never a fragment, never ADDED or MODIFIED sections.
Start one with `change.mjs copy <name> <path>`; write a new chapter straight into the change.
A file the change deletes is listed in `removes` as `[".devbook/<path>"]`, never copied.
A demo is a copy too: the `/prototype` file, trimmed to the agreed variant, at the path
where it lands.

**`base` is load-bearing.** It is the commit the copies were taken from, and the three-way
merge uses the chapter at `base` as the common ancestor. Never edit it by hand: `new` and
`rebase` write it. A copy edited against a newer chapter than `base` merges wrongly.

**The plan follows Backlog's import-plan grammar** (backlog-tools' `import-plan` skill and
its `backlog-import-grammar.md`): one `plan` entry carrying the `+<name>` tag and
`` `devbook:.devbook/changes/<name>/change.md` ``, then numbered steps, each `prompt`, `task`,
or `test` with `!ready`, `id:`, `after:`, `repo:`, and `effort:`. Each step's `Read first:`
line and `devbook:` tokens name the copies it delivers, by
`.devbook/changes/<name>/<path>#<anchor>`, and `solution.md`'s sections it needs. The plan
references the change; it never restates a copy. No checkboxes: Backlog tracks the steps.

**Agreeing is a pull request.** The pull request that adds or revises the change is its
review, and merging it is the approval. Write no status, approval, or verdict into any
file. A reviewer reads `change.mjs diff <name>`. An open review question blocks the merge.

**Keep it current.** `change.mjs rebase <name>` carries main's edits into the copies and
moves `base` to HEAD. A true overlap leaves conflict markers in the copy: resolve them in
the copy, never in the live chapter. Run `change.mjs check <name>` after every edit.

**Land with the code.** The pull request that builds the last step runs `land`
(`devbook-changes:land`), which merges every copy into `.devbook/`, removes what `removes`
lists, and deletes the folder. Git history is the archive. A change that lands without code
is a plain `flow-spec` edit instead, and never needed a change.

`.devbook/_tools/devbook-changes/change.mjs` is the tool for all of it; run it from the
repository root.
