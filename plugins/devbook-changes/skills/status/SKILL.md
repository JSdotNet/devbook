---
name: status
description: 'Report every open change under .devbook/changes/ — category, base, copies modified, added, and removed, whether main moved since base, check errors — and name the one next move per change: rebase, resolve, build a step, or land. Writes nothing. Use when: "where is this change", what changes are open, is it ready to land.'
---

# devbook-changes status

Open the reply with `devbook-changes@<version>`, `version` read from `../../.claude-plugin/plugin.json`, not recalled.

Write nothing. `C` is `node .devbook/_tools/devbook-changes/change.mjs`, from the repository root.

1. **List.** `C list`: one row per change. None open: say so and stop.
2. **Check** each change named, or every one: `C check <name>`, errors and warnings verbatim.
3. **Steps.** Read `plan.md` and, where the Backlog server is in the tool list, each step's
   state by the plan's `+<name>` tag. Without it, say the step column is unread.
4. **Drift.** Where `devbook:verify-change` is installed, run it over each copy's target: a
   `code-ahead` row the change covers reads `covered by change <name>`.
5. **Next move**, exactly one per change, in this order of precedence: resolve the conflict
   markers `check` names; `C rebase <name>` when main moved; build the first open step
   (`run-plan-item` or `flow-code`); `devbook-changes:land` when every step is done.
