---
name: init
description: 'Opt this repository in to the bundle jobs it takes part in, asking which, and stamp components.schedule. Creates no routine: the machine''s bundles run the jobs. Refused once that stamp exists. Triggers on: "schedule init", "set up my routines", "set up my automations", "schedule this repository".'
---

# schedule init

Open the reply with `delivery-schedule@<version>`, `version` read from `../../.claude-plugin/plugin.json`, not recalled.

First opt-in of this repository. Everything it reads and writes is in
`resources/schedule-catalog-contract.md`.

**Refuse when `components.schedule` exists.** Say "already initialized, run
`delivery-schedule:update`" and stop: the stamp holds a selection somebody made, and asking
again would overwrite it.

1. **Choose.** Read every `resources/jobs/*.job.md` in this plugin. Ask which jobs this
   repository takes part in when a bundle runs them, offering none as the default: a job writes
   unattended in every repository that names it, so taking part is the person's choice.
   Nothing chosen is a valid answer: no job runs here.
2. **Stamp.** Write `components.schedule` per step 6 of `../update/SKILL.md`, from a worktree
   too. Nothing reaches the scheduler: a job has no routine of its own.
3. **Report** each chosen job with the bundle that lists it, *runs in All repos · <title>*,
   and point at `delivery-schedule:update` for the bundles, which syncs them at machine level.
