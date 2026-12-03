---
name: weekend-retro
title: Weekly retro
cadence: weekly
cron: "0 12 * * 0,6"
target: delivery-schedule:schedule-bundle
requires: [delivery-schedule]
tools: [Bash, Read, Write, Edit, Glob, Grep, Skill, Workflow, Agent]
result: github
jobs: [weekly-retro]
---

Run `schedule-bundle` with bundle `{{name}}`, "{{title}}", across every main checkout this
machine lists. Nobody reads this session while it runs: take the safe answer wherever one is
asked, and end with the bundle report.
