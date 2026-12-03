---
name: prose-check
title: Prose check
target: delivery-schedule:schedule-prose-check
requires: [delivery-schedule, devbook]
tools: [Bash, Read, Glob, Grep, Skill]
---

Run `schedule-prose-check` from the repository root over every adopted devbook folder, with
the default limit. Mode is `bundle` when this prompt carries the line `Mode: bundle`, and
`report` otherwise.
