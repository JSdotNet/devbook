---
name: schedule-bundle
description: 'Run one bundle of catalog jobs across every repository this machine checks out that opted in to them: one subagent per repository and job, each fed its job file''s prompt, at most four at once and two writers, every change a draft pull request, ending in one report. A bundle schedule''s target. Use when: a bundle routine fires, or running a bundle by hand. DO NOT USE FOR: one repository''s schedule (schedule-run).'
---

# Scheduled: Bundle

Open the reply with `delivery-schedule@<version>`, `version` read from `../../.claude-plugin/plugin.json`, not recalled.

Runs under *Running an Entry Point* in `../../resources/report-contract.md`, unattended or by
hand; it asks nothing. A bundle file's shape is *The Schedule File* in
`../../resources/schedule-catalog-contract.md`.

## Inputs

- Bundle: a catalog `name` whose file under `../../resources/schedules/` carries `jobs` (required).

## Phases

1. **Read.** The bundle file; each job's file, `../../resources/jobs/<job>.job.md` — `title`,
   body, `maxResolve` — read verbatim,
   the script resolving each repository's `maxResolve` override from its stamp;
   `../../resources/schedule-preamble.md`, and never the pickup gate: a bundle has none. Then the
   checkout list, per *The Machine Record* in `../../resources/machine-sync.md`, the user layer
   alone. Not a bundle, or no checkouts: report so and stop.
2. **Run.** Copy `bundle.workflow.js` beside this file, unchanged, into the session's scratchpad
   first — the `Workflow` tool refuses a `scriptPath` in the plugin cache — and invoke the tool
   with that copy and `args` `{ bundle: { name, title, jobs }, schedules, preamble, checkouts }`.
   The schedule's prompt, or the person's turn, is the opt-in the tool requires. The script plans
   the repository × job matrix — selection, one repository per `origin`, each job's
   precondition — and runs each cell's assembled prompt under the cap, a repository another
   bundle's job holds waiting at the back. Never rewrite a prompt, or retry a cell: each job's
   procedure is its own skill's.
3. **Session jobs.** The result's `session` cells — a job whose skill calls `Workflow`, or the
   weekly retro's `Agent` and plan-limits tool, which a subagent of the script lacks — run here, after the script returns, one at a time in
   its order: follow each `prompt` as this turn's instruction, so the job's skill calls
   `Workflow` at the top level, and set its cell from the outcome. A `busy` cell goes last and
   reads `not run` when still busy; at the usage limit the rest read `not run`.
4. **Report** in `report.md` beside this file, from the cells.

## Do not

- Start a session, or write the checkout list into a repository.
- Mark a pull request ready, or open an issue. A weekend job writes nothing else; a weekday job
  makes the writes its skill makes run by hand and no more, per `ownWrites` in `JOBS`.

## Surface Reporting

`start_run` with `skillId: "schedule-bundle"` and the stages Read, Run, Session jobs, Report;
the Run stage's output is the count of cells per state. A run whose verdict is `nothing-ran`
finishes `blocked`, never `done`.
