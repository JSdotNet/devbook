---
name: land
description: 'Merge a built change into the devbook — three-way merge each copy into its chapter, remove what change.md lists, delete .devbook/changes/<name>/ — in the same pull request as the code of its last step. Refuses a change that fails its check or conflicts with main. Use when: the last step of a change is built, "land this change", "merge the change into the devbook".'
---

# devbook-changes land

Open the reply with `devbook-changes@<version>`, `version` read from `../../.claude-plugin/plugin.json`, not recalled.

This rewrites chapters in the devbook, so every refusal below is stated in full and none is
skipped. `C` is `node .devbook/_tools/devbook-changes/change.mjs`, from the repository root,
on the branch that carries the last step's code.

1. **Ready.** Every step of `plan.md` is done, read as `../status/SKILL.md` reads it. A step
   still open: name it and stop, unless the person says the rest lands later as a new change.
2. **Current.** `C rebase <name>`. On a conflict, show the markers and stop: the person
   resolves them in the copy, and this skill runs again.
3. **Land.** `C land <name>`. It merges in memory and writes nothing on a refusal: report the
   refusal verbatim and stop.
4. **Check.** `node .devbook/_tools/devbook-meta/build.mjs --check`, then, where installed,
   `devbook:verify-change` over every chapter `land` wrote. A failure is reported as failing,
   with the chapters written, never as landed.
5. **Report** each chapter merged, added, and removed, and the verdicts, and leave the commit to
   the person or the flow: one commit holding the chapters and the deleted change folder.
