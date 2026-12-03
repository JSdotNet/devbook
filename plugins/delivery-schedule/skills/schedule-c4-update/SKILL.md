---
name: schedule-c4-update
description: 'Run devbook:c4-update over the repository''s arc42 workspace — each level through the repository''s own c4-containers, c4-components, and c4-code procedures — and land what moved as one draft pull request, never a merge. The c4-update job''s target, and the only run that refreshes and compares the generated levels.'
---

# Scheduled: C4 Update

Open the reply with `delivery-schedule@<version>`, `version` read from `../../.claude-plugin/plugin.json`, not recalled.

Runs under *Running an Entry Point* in `../../resources/report-contract.md`.

## Purpose

Keep the generated part of the C4 model level with the code on a cadence. Every level is
refreshed and compared here alone: a recipe may start the application, which only a run on
this machine can do.

## Inputs

- Scope: every level whose procedure the repository adopted (default).

## Skill Dependencies

- **`devbook:c4-update`** — invokes the three procedures and returns the reports a person
  decides on. Stops when the repository has no `arc42/` folder.

## Workflow

1. **Refresh.** Invoke `devbook:c4-update`. No `arc42/` folder: say so and stop. A level it
   skipped — no procedure, or a recipe with no source — is a *Run* row with the reason the
   procedure gave.
2. **Land.** If any file under `.devbook/arc42/c4/generated/` moved, open a **draft** pull
   request titled `chore(c4): C4 model refresh <YYYY-MM-DD>` with each file's change and every
   report `c4-update` returned in its body.
3. **Report** in `report.md` beside this file, per `../../resources/report-contract.md`.

## Do not

- Do not edit a mapping, a description, a `domain/` alias, or a procedure's recipe to silence
  a report: each is a person's call, and the run lists it under *Needs you*.
- Do not commit what a recipe captured on the way, or leave an application it started running.
- Do not write a `_meta/` folder: no index or view render is committed.
