---
name: c4-update
title: C4 model refresh
target: delivery-schedule:schedule-c4-update
requires: [delivery-schedule, devbook]
tools: [Bash, Read, Write, Edit, Glob, Grep, Skill]
---

Run `schedule-c4-update`: it runs `devbook:c4-update`, which invokes the repository's own C4
procedures, and lands what moved as one draft pull request, titled as the skill says. If there
is no `arc42/` folder, say so and stop.
