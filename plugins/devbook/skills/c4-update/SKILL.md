---
name: c4-update
description: 'Regenerate the generated C4 levels of an arc42 workspace by invoking the repository''s own procedures — c4-containers, c4-components, c4-code — into .devbook/arc42/c4/generated/, then run the arc42 check and report what has no mapping, description, or domain/ alias. Writes the generated files and lands nothing. Use when: refresh the C4 model from code, regenerate the code diagrams, the generated C4 files are stale. DO NOT USE FOR: hand-written elements or views (the arc42 flow).'
---

# C4 model update

Open the reply with `devbook@<version>`, `version` read from `../../.claude-plugin/plugin.json`, not recalled.

Rewrite the generated part of `.devbook/arc42/workspace.dsl`, per "C4 model" in
`devbook-arc42.md`. With no `arc42/` folder, stop and adopt it through `devbook:update`.
devbook generates nothing itself: each level is the repository's procedure, and how it reads
the code is that procedure's recipe.

1. **Generate.** Invoke `c4-containers`, then `c4-components`, then `c4-code`, each by skill
   name, from the repository root. A procedure that is absent was not adopted: skip its level
   and say so, never generate it another way. A procedure that skips its level or fails is
   reported as it says, and the next level still runs.
2. **Read the reports.** An unmapped resource, a module or domain type in no block's `code`,
   an element with no description, and a domain type no `domain/` chapter carries in
   `aliases` are each a person's call: list them, and never invent an identifier, a mapping
   entry, a description, or an alias to silence one. The mapping and the descriptions are
   theirs; the files under `generated/` are the procedures'.
3. **Check:** where `workspace.dsl` does not yet `!include` a file this run wrote, say so —
   `code.dsl` inside `views`, and each image view embedded in its block's `## Structure`. Then
   run `node .devbook/_tools/devbook-meta/build.mjs --scope arc42 --check` and repair what it
   reports per `devbook:validate`. Its `C4 fitness` findings — a code reference no drawn
   relation shows, a drawn relation the code lacks, an exception that excuses nothing — are a
   person's call like step 2's: draw or remove the relation, or list the pair with a reason in
   `.devbook/arc42/c4/relation-exceptions.json`, per "C4 model" in `devbook-arc42.md`. They
   warn below `policy.testing.level` 3 and fail the check from 3.
4. **Report** one row per level — generated, skipped and why, or failed — then the files that
   moved and every open report from step 2.
5. **Land nothing.** Hand the files to the `arc42/` flow, unless this skill runs inside it or
   a schedule carries the result. Never write a `_meta/` folder.
