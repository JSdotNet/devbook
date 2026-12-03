---
name: instruction-review
title: Instruction review
target: delivery-schedule:schedule-instruction-review
requires: [delivery-schedule, delivery]
tools: [Bash, Read, Write, Edit, Glob, Grep, Skill]
---

Run `schedule-instruction-review` in the repository `{{repo}}` with scope `all` and rewrites
on.

The draft pull request it opens is the publication, and its ledger is the report. When
nothing was cut, the report says so — no issue. A file skipped because an
earlier pull request was closed unmerged stays skipped; do not reopen the question.
