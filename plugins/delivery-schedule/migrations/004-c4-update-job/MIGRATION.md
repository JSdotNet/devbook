# 004 — `c4-update` is a job of the Sunday devbook review, from 1.39.0

```meta
appliesTo: [delivery-schedule]
breaking: no
```

## What

`c4-update` was the last per-repository schedule. It is now a job, `resources/jobs/c4-update.job.md`,
that the `sunday-devbook-review` bundle runs right after `devbook-validate`, in every repository
whose `components.schedule.enabled` names it and that has an `arc42/` folder and a `.csproj`.

- Its `cron` override is dropped: a bundle never reads one. An override left empty goes, and
  every other field stays.
- `enabled` is unchanged. A repository that named `c4-update` keeps taking part, now through
  the bundle.

`migrate.mjs --check` exits `1` while the entry carries a `cron` override for `c4-update`, and
prints what it would change. Without `--check` it rewrites the entry and no other key.
`delivery-schedule:update` runs it in step 1, and disables any routine
`<owner>/<repo> · C4 model refresh` left on the machine.

## Why

A bundle subagent has the shell `devbook:c4-update` needs, and the skill starts an isolated
AppHost instance of its own, so nothing kept the refresh out of a bundle. One per-repository
schedule kept a whole second path alive in `init` and `update`. The decision is
`.devbook/arc42/adr/plugin-boundaries.md`.

## What breaks

Nothing in the repository. A repository that wants the refresh names `c4-update` in
`components.schedule.enabled`; one that does not is no longer refreshed. A machine that never runs
`update` again keeps its old routine until the person disables or deletes it on the host's own
page; machine sync deletes it, on a yes, once the bundle has run the job there.
