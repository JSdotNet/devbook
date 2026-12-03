---
name: package-update
title: Package update
target: delivery-schedule:schedule-package-update
requires: [delivery-schedule, delivery]
tools: [Bash, Read, Write, Edit, Glob, Grep, WebFetch, Skill]
---

Run `schedule-package-update` with strategy `minor-and-patch`, or `major-only` where
`.github/dependabot.yml` has an `updates` entry with `package-ecosystem: "nuget"`: Dependabot
proposes the minor and patch updates there.
