---
name: init
description: 'Bring the change lane into a repository: vendor change.mjs, install the change-folder rule, stamp components.changes — and, where devbook-openspec was adopted, import every open OpenSpec change as chapter copies and retire OpenSpec. Refused where components.changes exists: run devbook-changes:update. Use when: adopting devbook-changes, moving off devbook-openspec, "devbook-changes init".'
---

# devbook-changes init

Open the reply with `devbook-changes@<version>`, `version` read from `../../.claude-plugin/plugin.json`, not recalled.

This file exceeds the 40-line body budget on purpose: the install and the retirement of OpenSpec are one run, and half of either leaves a repository with two lanes.

Read devbook's `assets/reconcile-protocol.md` for **The stamp** and its hash rules, and
devbook's `assets/rule-wrappers.md` for the rule trio. Run every command from the repository root.

**Refuse**, naming the fix, when `components.changes` exists (run `devbook-changes:update`),
when `components.devbook` is absent (run `devbook:init`), or when
`.devbook/_tools/devbook-meta/` is missing (run `devbook:update`).

## What lands

| From this plugin | Into the repository | Stamped |
|---|---|---|
| `tools/change.mjs` | `.devbook/_tools/devbook-changes/change.mjs` | file hash, `managed: true` |
| `rules/devbook-change-lane.md` and its `paths` | the trio | per file, `managed: true` |

## Retiring OpenSpec

Only where `components.openspec` or `openspec/` exists. Every deletion here is in git and is
shown in the plan before anything is written.

1. **Import.** `node .devbook/_tools/devbook-changes/change.mjs import-openspec`. Each open
   change under `openspec/changes/` becomes `.devbook/changes/<name>/` through devbook's own
   delta merge. A delta that does not merge stops the run with nothing deleted: report it.
2. **Rewrite each `tasks.md` as `plan.md`** per `../../rules/devbook-change-lane.md`: one
   step entry per `## Step N`, its `delivers:` addresses rewritten to the copies, its
   `owner: me` step a `task`. Delete `tasks.md`. Then `change.mjs check`.
3. **Remove** `openspec/`; the `devbook-openspec-change` trio under `.agents/rules/`,
   `.claude/rules/`, and `.github/instructions/`; the `openspec-*` skills and `opsx` commands
   OpenSpec installed under `.claude/`, `.agents/`, and `.github/`; and `components.openspec`.
4. **Unbind** in `.devbook/config.json`: a `phases.flow-code.phase-scope.skill` of
   `devbook-openspec:spec`, its `devbook-openspec:status --replan` chore, and a
   `bindings["delivery.tracker"]` of `devbook-openspec:tracker`. Keep every other key.
5. Tell the person to disable `devbook-openspec` with `/plugin`; never do it for them.

## The run

1. **Plan.** One table: each path above as `create`, `skip-customized`, `import`, or
   `remove`, and write nothing. Wait for the person's yes when anything is removed.
2. **Materialize**, then retire OpenSpec when it applies.
3. **Stamp** `components.changes`: `pluginVersion` and `materialized`, each entry with
   `from`, `hash`, and `managed`.
4. **Verify.** `change.mjs check` and `node .devbook/_tools/devbook-meta/build.mjs --check`.
   A failure is reported as failing, never as initialized.
5. **Report** what landed, each imported change, what was removed, and that a pending change
   is now proposed with `devbook-changes:propose`. Leave the commit to the person.
