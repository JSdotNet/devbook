---
name: propose
description: 'Write or revise a pending change to the devbook under .devbook/changes/<name>/ — whole copies of the chapters it will change, change.md, solution.md, and a plan.md Backlog can import — so the change is specified and agreed before any code is built. Use when: specify a change ahead of the code, "propose a change", revise an open change, park a design that is not built yet. DO NOT USE FOR: a chapter edit that lands now (flow-spec alone), building a step (flow-code), landing (land).'
---

# devbook-changes propose

Open the reply with `devbook-changes@<version>`, `version` read from `../../.claude-plugin/plugin.json`, not recalled.

The shape is `.agents/rules/devbook-change-lane.md`; read it first. With a delivery engine
installed this runs inside `flow-spec`, whose pull request is the change's review. `C` below is
`node .devbook/_tools/devbook-changes/change.mjs`, run from the repository root.

1. **Start or resume.** A new change: `C new <name> --category <feature|behaviour-change|defect>`.
   An open one: `C rebase <name>` first, and resolve any conflict markers in the copies.
2. **Read** the chapters the change touches and walk their `related` links. Never load a
   devbook folder whole.
3. **Write the copies.** `C copy <name> <.devbook/path>` for each chapter that changes, then
   edit the copy whole under its folder's rule. Write a new chapter straight into the change at
   its landing path. List a deleted file in `change.md`'s `removes`.
4. **Write `change.md`** — Why and Scope — and **`solution.md`** — Load first, then Approach.
5. **Write `plan.md`** in Backlog's import-plan grammar, per the rule: each step names the
   copies it delivers in its `Read first:` line and `devbook:` tokens. Size it with the
   repository's `estimate` skill when it has one.
6. **Check.** `C check <name>` until it reports no error, then show the person `C diff <name>`.
7. **Report** the change, its copies, and its steps, and stop. The person agrees by merging the
   pull request; never write an approval anywhere.
