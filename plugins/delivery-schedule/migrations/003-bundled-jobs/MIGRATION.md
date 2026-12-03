# 003 — a bundled job is never a per-repository schedule, from 1.39.0

```meta
appliesTo: [delivery-schedule]
breaking: no
```

## What

Thirteen catalog entries became jobs: files under `resources/jobs/` that only a bundle runs.
They have no cadence of their own and never get a per-repository routine.

| Job | Bundle |
| --- | --- |
| `devbook-update`, `package-update`, `security-review` | `saturday-code-health` |
| `devbook-validate`, `tech-update`, `devbook-verify`, `prose-check`, `instruction-review`, `weekly-update`, `change-report` | `sunday-devbook-review` |
| `issue-sweep` | `weekday-issue-sweep` |
| `merge-review` | `weekday-merge-review` |
| `weekly-retro` | `weekend-retro` |

`components.schedule` changes shape with them:

- `pluginVersion` is removed. The entry is the repository's opt-in, and which release wrote it
  is no fact about the repository.
- A job's `cron` override is dropped: a bundle never reads one. An override left empty goes,
  and every other field — a job's `maxResolve`, `c4-update`'s `cron` — stays.
- `enabled` is unchanged. A job named there is one the repository takes part in when a bundle
  runs it.

`migrate.mjs --check` exits `1` while the entry carries `pluginVersion` or a job's `cron`, and
prints what it would change. Without `--check` it rewrites the entry and no other key.
`delivery-schedule:update` runs it in step 1, and in step 6 disables any routine
`<owner>/<repo> · <job title>` left on the machine.

## Why

The person runs scheduled work through machine-level bundles alone. A per-repository routine
beside a bundle ran the same job twice, and a version stamp that only per-repository routines
read was noise. The decision is `.devbook/arc42/adr/plugin-boundaries.md`.

## What breaks

Nothing in the repository. A machine that never runs `update` again keeps its old routines for
these jobs until the person disables or deletes them on the host's own page; machine sync
deletes them, on a yes, once a bundle has run the job there.
