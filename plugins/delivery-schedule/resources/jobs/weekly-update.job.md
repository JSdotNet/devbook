---
name: weekly-update
title: Weekly update
target: delivery-schedule:schedule-weekly-update
requires: [delivery-schedule, delivery]
tools: [Bash, Read, Glob, Grep, Skill]
---

Run `schedule-weekly-update` for the repository `{{repo}}` on `{{base}}` over the last 7 days.

The update is the report.
