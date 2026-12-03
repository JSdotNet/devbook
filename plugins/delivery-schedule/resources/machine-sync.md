---
name: machine-sync
description: The machine-level mode of delivery-schedule:update — the bundle routines titled "All repos · <title>", the checkout list and bundle selection it reads from the user's devbook config directory, the per-repository routines left for a job that it deletes once a bundle has run that job, and why a job never has a per-repository routine.
---

# Machine Sync

A bundle is one routine for the whole machine, so `delivery-schedule:update` syncs it at machine
level: when the person asks for the bundles, "all repos", or a bundle by name. It needs no
`components.schedule` stamp and writes nothing into any repository. The rest is
`schedule-catalog-contract.md`.

## The Machine Record

`<config dir>/config.local.json`, the user layer of the overlay, under `ext.delivery-schedule`,
the namespace the delivery engine's `engine-contract.md` *The overlays* reserves. `<config dir>`
is `$XDG_CONFIG_HOME/devbook` when set, else `%APPDATA%\devbook` on Windows and
`~/.config/devbook` elsewhere.

- `checkouts`: absolute paths of main checkouts, forward slashes, for example
  `["D:/Repos/devbook", "D:/Repos/Backlog"]`. Read from the user layer alone; the key in a
  repository layer is reported and ignored.
- `bundles`: the bundle `name`s this machine runs. Absent, it runs none.

This mode writes either key only on the person's own turn — a checkout they name, or a bundle
they enable or disable — and leaves every other key in the file as it is. A named folder whose
`git rev-parse --show-toplevel` differs from the parent of its `--git-common-dir` is a
worktree and is refused.

## Steps

1. **Read** the record and every bundle file, one whose frontmatter carries `jobs`. Report and
   skip a listed checkout that is missing, a worktree, or has no `components.schedule`: it
   takes part in no job, per the contract's *The Stamp*. Resolve
   each other one to `<owner>/<repo>` by its `origin` remote; the first per repository wins.
2. **Stop in a worktree:** the routine starts in this session's folder and would outlive it.
3. **Check `requires`** of each bundle and each of its jobs against this session's plugins, per
   the contract's *The Prerequisite*. A job missing one is reported, and step 6 never retires it.
4. **Resolve the local scheduler.** None: print each enabled bundle's prompt with its cron and
   continue at step 6.
5. **Sync.** Match on `All repos · <title>`. An enabled bundle is created or updated with its
   body as the prompt, `{{name}}` and `{{title}}` substituted, without the preamble or the
   pickup gate, weekend and weekday bundles alike. Its cron is local time and is not converted. Its worktree option is off: the
   bundle's skill assembles each job's prompt at run time per the contract's *The Prompt*, and
   has the preamble's rule 1 take its `worktree add` branch, since no job starts in a worktree
   of its own repository. A catalog bundle
   not enabled has its routine set `enabled: false`; any other `All repos` title is left alone.
6. **Retire** the per-repository routines left for a job, and only those. Read the reports of the bundle routine's
   finished runs, from its run log or session. A job ran in a repository when a report's
   *Jobs* cell for the pair reads `draft` or `done`. A `failed`, `not run`, or `skipped`
   cell does not count; neither does a run whose verdict opens *Nothing ran*, a run with no
   readable report, the bundle's plan, or the bundle routine merely existing. A pair no
   finished run shows as `draft` or `done` has never run in the bundle: its repository keeps
   its own routine, and the report says *kept: not yet run by the bundle*. For each pair that ran, the
   covered routine is `<owner>/<repo> · <title>`, `<title>` being the job file's title.
   List those routines and wait for the person's reply. Delete nothing without a yes: a
   deleted routine cannot be restored, and its run history goes with it. On a yes, delete each
   through the scheduler's `delete`; without one, set `enabled: false` and say the deletion is
   done on the host's own page. Never delete a routine that is not on the list.
7. **Report** one table: bundle, local cron, created / updated / disabled / waiting for its
   first run, and the link. Then one row per covered routine, deleted, disabled, or left, and
   each skipped checkout with its reason. Point at `schedule-run` for a bundle not yet run.

## A Job a Bundle Covers

A job is a file under `resources/jobs/`, and only a bundle runs it: it never has a
per-repository routine, whether or not this machine runs the bundle that lists it. A routine
`<owner>/<repo> · <job title>` is one left from before jobs left the schedule catalog. The
per-repository `update` disables it; step 6 above deletes it, on the person's yes, once the
bundle has run the job in that repository. Until then it is disabled, never deleted, so the
person loses no run history to a job the bundle has not yet taken over.

The repository's `components.schedule.enabled` keeps naming the job: it is the opt-in the
bundle reads. A job selected in a repository that no enabled bundle on this machine lists is
reported as *runs in no bundle here*, never scheduled per repository.
