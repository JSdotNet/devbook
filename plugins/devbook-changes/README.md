# devbook-changes

The change lane, without OpenSpec. A change to the devbook is specified ahead of the code,
agreed in a pull request, built step by step, and lands in the chapters with the code of its
last step. It replaces [devbook-openspec](../devbook-openspec), which stays in the
marketplace until no repository uses it.

An L1 extension: it depends on `devbook` and nothing else, and runs devbook's chapter lint and
delta merge from the repository's vendored `.devbook/_tools/devbook-meta/`.

## Installation

```bash
/plugin install devbook-changes --marketplace JSdotNet/devbook
```

Then run `devbook-changes:init` in the repository. Where
`devbook-openspec` was adopted, `init` imports its open changes and retires it.

## The lane

```mermaid
flowchart LR
    propose["propose<br/>copies + change.md<br/>+ solution.md + plan.md"] --> pr["pull request<br/>merged = agreed"]
    pr --> rebase["change.mjs rebase<br/>main's edits flow in"]
    rebase --> build["build each plan step<br/>run-plan-item / flow-code"]
    build --> land["land<br/>in the last step's PR"]
    rebase -.->|main moves again| rebase
```

```
.devbook/
  changes/<name>/
    change.md            why, scope, category, base, removes
    solution.md          load first, then the approach
    plan.md              Backlog import plan; each step names the copies it delivers
    domain/<ctx>/...md   whole future-state copy of .devbook/domain/<ctx>/...md
  _tools/devbook-changes/change.mjs
```

The shape is [`rules/devbook-change-lane.md`](rules/devbook-change-lane.md).

## What it ships

| Part | What it is |
|---|---|
| `tools/change.mjs` | `new`, `copy`, `list`, `diff`, `check`, `rebase`, `land`, `import-openspec`. Vendored by `init` to `.devbook/_tools/devbook-changes/`. The merge is `git merge-file` with the chapter at `base` as the ancestor |
| `rules/devbook-change-lane.md` | The change folder's shape, installed as a trio on `.devbook/changes/**` |
| `init` | Vendors the tool, installs the rule, stamps `components.changes`; imports and retires OpenSpec where adopted |
| `update` | Replaces what `init` materialized while unmodified, and re-stamps |
| `propose` | Writes or revises a change; runs inside `flow-spec` when an engine is installed |
| `status` | Each open change, its check, its steps, and its one next move. Writes nothing |
| `land` | Rebases, lands, and checks a change in the pull request that builds its last step |

## Why copies, not deltas

`devbook-openspec`'s deltas were sections copied with no record of what they were copied from,
so every rename or prose pass on main had to be repeated in every open delta by hand. A copy
here carries `base`, so `rebase` and `land` run a three-way merge and only a true overlap
needs a person. A copy is also an ordinary chapter: the lint, a migration, and a reviewer's
diff treat it like one.

## The stamp

`components.changes` in `.devbook/config.json`: `pluginVersion` and `materialized`, per
devbook's `assets/reconcile-protocol.md`. No contract version and no migration ledger yet.

## License

MIT
