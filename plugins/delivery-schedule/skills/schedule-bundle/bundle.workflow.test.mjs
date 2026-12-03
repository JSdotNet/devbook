// bundle.workflow.test.mjs — the bundle's planning and cap, driven through a fake agent.
//
//   node --test plugins/delivery-schedule/skills/schedule-bundle/bundle.workflow.test.mjs
//
// The script runs under the host's Workflow tool, which hands it `args`, `agent`, `phase`, and
// `log` as globals. Here the same body runs as an async function with fakes for each, so the
// selection, deduplication, preconditions, prompt assembly, and cap are tested as written.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SOURCE = (await readFile(path.join(HERE, "bundle.workflow.js"), "utf8")).replace(/^export const meta\s*=/m, "const meta =");
const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
const body = new AsyncFunction("args", "agent", "parallel", "pipeline", "phase", "log", SOURCE);

const JOBS = ["devbook-validate", "c4-update", "tech-update", "devbook-verify", "prose-check", "instruction-review", "weekly-update", "change-report"];
const SATURDAY = ["devbook-update", "package-update", "security-review"];
const WEEKDAY = ["issue-sweep", "merge-review"];
const WRITERS = new Set(["devbook-validate", "c4-update", "tech-update", "prose-check", "instruction-review", "devbook-update", "package-update", "issue-sweep"]);
const DIGEST = new Set(["weekly-update", "change-report"]);
const PREAMBLE = 'You are the scheduled run "{{title}}" for {{repo}}, cloned at `{{checkout}}`, base {{base}}, branch schedule/{{name}}/.';

const schedules = Object.fromEntries([...JOBS, ...SATURDAY, ...WEEKDAY].map((j) => [j, { title: `Title of ${j}`, body: `Run the ${j} skill for {{repo}}.` }]));

const checkout = (p, origin, extra = {}) => ({
  path: p, exists: true, toplevel: p, commonDirParent: p, origin, nameWithOwner: "", base: "main", stamped: true,
  enabled: [...JOBS, ...SATURDAY, ...WEEKDAY], overrides: [], facts: { devbook: true, tech: true, arc42: true, c4: true, units: true, nuget: true }, ...extra,
});

const tick = (ms) => new Promise((r) => setTimeout(r, ms));

// Runs the script. `reports` is what the plan agent returns; `onJob(label, n)` decides each
// job's result, `n` its start order. Returns the script's result and what the fake observed.
async function run({ checkouts, reports, onJob, jobs = JOBS, scheds = schedules, name = "sunday-devbook-review", title = "Sunday devbook review" }) {
  const seen = { starts: [], prompts: {}, running: [], maxRunning: 0, maxWriters: 0, sameRepoWriters: false, sameRepoJobs: false, digestBeforeMainDone: false, finished: [] };
  const agent = async (prompt, opts) => {
    if (opts.label === "plan") return { checkouts: reports };
    const [job, repo] = opts.label.split(":");
    const n = seen.starts.length;
    seen.starts.push(opts.label);
    seen.prompts[opts.label] = prompt;
    const me = { job, repo };
    seen.running.push(me);
    const writers = seen.running.filter((r) => WRITERS.has(r.job));
    seen.maxRunning = Math.max(seen.maxRunning, seen.running.length);
    seen.maxWriters = Math.max(seen.maxWriters, writers.length);
    if (new Set(writers.map((w) => w.repo)).size !== writers.length) seen.sameRepoWriters = true;
    if (new Set(seen.running.map((r) => r.repo)).size !== seen.running.length) seen.sameRepoJobs = true;
    if (DIGEST.has(job) && seen.running.some((r) => !DIGEST.has(r.job))) seen.digestBeforeMainDone = true;
    try {
      await tick(1 + ((n * 7) % 5));
      return onJob ? onJob(opts.label, n, seen) : { outcome: "done", pullRequest: "", summary: "finished", report: `report of ${opts.label}` };
    } finally {
      seen.running.splice(seen.running.indexOf(me), 1);
      seen.finished.push(opts.label);
    }
  };
  const logs = [];
  const result = await body(
    { bundle: { name, title, jobs }, schedules: scheds, preamble: PREAMBLE, checkouts },
    agent, null, null, () => {}, (m) => logs.push(m),
  );
  return { result, seen, logs };
}

const cell = (result, repo, job) => result.cells.find((c) => c.repo === repo && c.job === job);

test("runs only the jobs a repository selects, and assembles each prompt without a pickup gate", async () => {
  const { result, seen } = await run({
    checkouts: ["D:/Repos/devbook"],
    reports: [checkout("D:/Repos/devbook", "https://github.com/JSdotNet/devbook.git", { enabled: ["devbook-validate", "weekly-update"] })],
  });
  assert.deepEqual(seen.starts, ["devbook-validate:JSdotNet/devbook", "weekly-update:JSdotNet/devbook"]);
  assert.equal(cell(result, "JSdotNet/devbook", "tech-update").state, "not-selected");
  assert.equal(cell(result, "JSdotNet/devbook", "devbook-validate").state, "done");
  const prompt = seen.prompts["devbook-validate:JSdotNet/devbook"];
  assert.ok(prompt.startsWith('You are the scheduled run "Title of devbook-validate" for JSdotNet/devbook, cloned at `D:/Repos/devbook`, base main, branch schedule/devbook-validate/.'));
  assert.ok(prompt.includes("Run the devbook-validate skill for JSdotNet/devbook."));
  assert.match(prompt, /\nMode: bundle\n/);
  assert.match(prompt, /take the `worktree add` branch/);
  assert.match(prompt, /draft pull request, never ready for review/);
  assert.match(prompt, /read its own `AGENTS\.md` and `CLAUDE\.md`/);
  assert.ok(!prompt.includes("{{"), "every placeholder is substituted");
  assert.ok(!/pick(ed)? up|Skipped:/.test(prompt), "no pickup gate");
});

test("substitutes maxResolve from the repository's override, else the schedule's field", async () => {
  const scheds = { ...schedules, "devbook-validate": { title: "V", body: "Resolve {{maxResolve}} items.", maxResolve: 10 }, "tech-update": { title: "T", body: "Resolve {{maxResolve}} items.", maxResolve: 10 } };
  const { seen } = await run({
    scheds,
    checkouts: ["D:/a"],
    reports: [checkout("D:/a", "https://github.com/o/a", { enabled: ["devbook-validate", "tech-update"], overrides: [{ name: "devbook-validate", maxResolve: 3 }] })],
  });
  assert.match(seen.prompts["devbook-validate:o/a"], /Resolve 3 items\./);
  assert.match(seen.prompts["tech-update:o/a"], /Resolve 10 items\./);
});

test("runs a repository once per origin, the first main checkout winning, and skips what is not one", async () => {
  const { result } = await run({
    checkouts: ["D:/Repos/devbook", "D:/Repos/devbook-wt-schedule", "D:/Repos/ai-agent-stack", "D:/Repos/wt", "D:/Repos/plain", "D:/Repos/gone", "D:/Repos/backlog", "D:/Repos/azure", "D:/Repos/unread"],
    reports: [
      checkout("D:/Repos/devbook", "https://github.com/JSdotNet/devbook.git"),
      checkout("D:/Repos/devbook-wt-schedule", "git@github.com:JSdotNet/devbook.git"),
      checkout("D:\\Repos\\ai-agent-stack\\", "ssh://git@github.com/jsdotnet/DEVBOOK"),
      checkout("D:/Repos/wt", "https://github.com/o/wt", { toplevel: "D:/Repos/wt", commonDirParent: "D:/Repos/main" }),
      checkout("D:/Repos/plain", "https://github.com/o/plain", { stamped: false }),
      checkout("D:/Repos/gone", "", { exists: false }),
      checkout("D:/Repos/backlog", "https://github.com/jsdotnet/backlog", { nameWithOwner: "JSdotNet/Backlog" }),
      checkout("D:/Repos/azure", "https://dev.azure.com/org/project/_git/repo"),
    ],
  });
  assert.deepEqual(result.repos.map((r) => r.repo), ["JSdotNet/devbook", "JSdotNet/Backlog"]);
  assert.equal(result.repos[0].checkout, "D:/Repos/devbook");
  const reasons = Object.fromEntries(result.skippedCheckouts.map((s) => [s.path, s.reason]));
  assert.match(reasons["D:/Repos/devbook-wt-schedule"], /same `origin` as D:\/Repos\/devbook/);
  assert.match(reasons["D:/Repos/ai-agent-stack"], /same `origin`/);
  assert.match(reasons["D:/Repos/wt"], /worktree/);
  assert.match(reasons["D:/Repos/plain"], /components\.schedule/);
  assert.equal(reasons["D:/Repos/gone"], "missing");
  assert.equal(reasons["D:/Repos/unread"], "not read");
  assert.match(reasons["D:/Repos/azure"], /is not `<host>\/<owner>\/<repo>`/);
  assert.equal(result.cells.filter((c) => c.repo === "JSdotNet/devbook").length, JOBS.length);
});

test("a repository whose components.schedule has no enabled list takes part in no job", async () => {
  const { result, seen } = await run({
    checkouts: ["D:/a"],
    reports: [checkout("D:/a", "https://github.com/o/a", { enabled: undefined })],
  });
  assert.deepEqual(seen.starts, []);
  assert.ok(result.cells.every((c) => c.state === "not-selected"));
  assert.equal(result.verdict, "nothing-to-run");
});

test("checks each job's precondition before any subagent starts", async () => {
  const { result, seen } = await run({
    checkouts: ["D:/a", "D:/b"],
    reports: [
      checkout("D:/a", "https://github.com/o/a", { facts: { devbook: true, tech: false, units: true, nuget: true } }),
      checkout("D:/b", "https://github.com/o/b", { facts: { devbook: false, tech: false, units: false, nuget: true } }),
    ],
  });
  assert.deepEqual(cell(result, "o/a", "tech-update"), { repo: "o/a", job: "tech-update", state: "skipped", reason: "no `tech/` folder", pullRequest: "", report: "" });
  for (const job of ["devbook-validate", "devbook-verify", "prose-check"]) assert.equal(cell(result, "o/b", job).reason, "devbook not adopted");
  assert.ok(!seen.starts.some((l) => l.startsWith("tech-update:")));
  assert.ok(!seen.starts.some((l) => l.endsWith(":o/b") && !["instruction-review", "weekly-update", "change-report"].includes(l.split(":")[0])));
  assert.equal(cell(result, "o/a", "devbook-verify").state, "done");
});

test("C4 update: skipped with no arc42/ folder or no .csproj, run as a writer after devbook validate otherwise", async () => {
  const facts = (extra) => ({ devbook: true, tech: true, arc42: true, c4: true, units: true, nuget: true, ...extra });
  const { result, seen } = await run({
    checkouts: ["D:/a", "D:/b", "D:/c"],
    reports: [
      checkout("D:/a", "https://github.com/o/a", { facts: facts({ arc42: false }) }),
      checkout("D:/b", "https://github.com/o/b", { facts: facts({ c4: false }) }),
      checkout("D:/c", "https://github.com/o/c"),
    ],
  });
  assert.equal(cell(result, "o/a", "c4-update").state, "skipped");
  assert.equal(cell(result, "o/a", "c4-update").reason, "no `arc42/` folder");
  assert.equal(cell(result, "o/b", "c4-update").reason, "no C4 source: no `.csproj`");
  assert.ok(!seen.starts.includes("c4-update:o/a") && !seen.starts.includes("c4-update:o/b"));
  assert.equal(cell(result, "o/c", "c4-update").state, "done");
  const mine = seen.starts.filter((l) => l.endsWith(":o/c")).map((l) => l.split(":")[0]);
  assert.deepEqual(mine.slice(0, 2), ["devbook-validate", "c4-update"]);
  assert.deepEqual(result.jobs.find((j) => j.name === "c4-update"), { name: "c4-update", title: "Title of c4-update", writes: true, digest: false, detail: false });
  assert.match(seen.prompts["c4-update:o/c"], /cross-bundle lock/);
  assert.match(seen.prompts["c4-update:o/c"], /Comment on, label, reopen, or close no issue\./);
});

test("holds the cap: four at once, two writers, one job per repository, digest last", async () => {
  const names = ["a", "b", "c", "d", "e", "f"];
  const { result, seen } = await run({
    checkouts: names.map((n) => `D:/${n}`),
    reports: names.map((n) => checkout(`D:/${n}`, `https://github.com/o/${n}`)),
  });
  assert.equal(seen.starts.length, names.length * JOBS.length);
  assert.ok(seen.maxRunning <= 4, `ran ${seen.maxRunning} at once`);
  assert.equal(seen.maxRunning, 4, "the cap is used, not just respected");
  assert.ok(seen.maxWriters <= 2, `ran ${seen.maxWriters} writers at once`);
  assert.equal(seen.sameRepoWriters, false);
  assert.equal(seen.sameRepoJobs, false);
  assert.equal(seen.digestBeforeMainDone, false);
  assert.deepEqual(result.peak, { agents: 4, writers: 2 });
  // The digest starts only once every other job has settled, and the first start is the first cell.
  const firstDigest = seen.starts.findIndex((l) => DIGEST.has(l.split(":")[0]));
  assert.ok(seen.starts.slice(firstDigest).every((l) => DIGEST.has(l.split(":")[0])));
  assert.equal(seen.starts[0], "devbook-validate:o/a");
  assert.ok(result.cells.every((c) => c.state === "done"));
});

test("runs one repository's jobs one at a time, in bundle order", async () => {
  const { seen } = await run({ checkouts: ["D:/a"], reports: [checkout("D:/a", "https://github.com/o/a")] });
  assert.equal(seen.maxRunning, 1);
  assert.deepEqual(seen.starts, JOBS.map((j) => `${j}:o/a`));
});

test("at the usage limit starts nothing new and marks the rest not run", async () => {
  const { result, seen } = await run({
    checkouts: ["D:/a", "D:/b", "D:/c"],
    reports: ["a", "b", "c"].map((n) => checkout(`D:/${n}`, `https://github.com/o/${n}`)),
    onJob: (label, n, s) => {
      if (n === 2) { s.startsAtLimit = s.starts.length; return { outcome: "usage-limit", pullRequest: "", summary: "usage limit", report: "" }; }
      return { outcome: "draft", pullRequest: `https://github.com/o/x/pull/${n}`, summary: "landed", report: "r" };
    },
  });
  assert.equal(result.stoppedBy, "usage limit");
  assert.equal(seen.starts.length, seen.startsAtLimit, "nothing starts once the limit is seen");
  const notRun = result.cells.filter((c) => c.state === "not-run");
  assert.equal(notRun.length, 3 * JOBS.length - seen.starts.length + 1);
  assert.ok(notRun.every((c) => c.reason === "usage limit"));
  assert.ok(result.cells.filter((c) => c.state === "draft").every((c) => c.pullRequest.startsWith("https://")));
  assert.equal(result.cells.filter((c) => c.state === "queued").length, 0);
});

test("reads a thrown usage-limit error as the limit, and two empty agents in a row as well", async () => {
  const thrown = await run({
    checkouts: ["D:/a"],
    reports: [checkout("D:/a", "https://github.com/o/a")],
    onJob: (label, n) => { if (n === 0) throw new Error("Claude usage limit reached"); return { outcome: "done", pullRequest: "", summary: "ok", report: "" }; },
  });
  assert.equal(thrown.result.stoppedBy, "usage limit");
  assert.equal(cell(thrown.result, "o/a", "devbook-validate").state, "not-run");

  const empty = await run({
    checkouts: ["D:/a"],
    reports: [checkout("D:/a", "https://github.com/o/a", { enabled: ["devbook-validate", "tech-update", "devbook-verify", "weekly-update"] })],
    onJob: () => null,
  });
  assert.equal(empty.result.stoppedBy, "two agents in a row returned nothing");
  assert.deepEqual(empty.result.cells.filter((c) => c.state !== "not-selected").map((c) => c.state), ["not-run", "not-run", "not-run", "not-run"]);
  assert.equal(empty.seen.starts.length, 2, "nothing starts after the second empty agent");
});

test("one failed job is one cell, and the run carries on", async () => {
  const { result } = await run({
    checkouts: ["D:/a"],
    reports: [checkout("D:/a", "https://github.com/o/a")],
    onJob: (label) => (label.startsWith("tech-update:") ? null : { outcome: "done", pullRequest: "", summary: "ok", report: "" }),
  });
  assert.equal(cell(result, "o/a", "tech-update").state, "failed");
  assert.equal(result.stoppedBy, null);
  assert.equal(result.cells.filter((c) => c.state === "done").length, JOBS.length - 1);
});

test("a plan that returns nothing runs nothing and says why per checkout", async () => {
  const { result, seen } = await run({ checkouts: ["D:/a"], reports: undefined });
  assert.equal(seen.starts.length, 0);
  assert.deepEqual(result.skippedCheckouts, [{ path: "D:/a", reason: "not read" }]);
});

const saturday = (opts) => run({ jobs: SATURDAY, name: "saturday-code-health", title: "Saturday code health", ...opts });

test("Saturday code health: the stack update starts first in each repository, though a reader could fill the slot", async () => {
  const names = ["a", "b", "c", "d", "e"];
  const { result, seen } = await saturday({
    checkouts: names.map((n) => `D:/${n}`),
    reports: names.map((n) => checkout(`D:/${n}`, `https://github.com/o/${n}`)),
  });
  assert.equal(seen.starts.length, names.length * SATURDAY.length);
  for (const n of names) {
    const mine = seen.starts.filter((l) => l.endsWith(`:o/${n}`)).map((l) => l.split(":")[0]);
    assert.deepEqual(mine, SATURDAY, `o/${n} ran its jobs in bundle order`);
    const updated = seen.finished.indexOf(`devbook-update:o/${n}`);
    assert.ok(updated >= 0 && seen.finished.indexOf(`package-update:o/${n}`) > updated && seen.finished.indexOf(`security-review:o/${n}`) > updated);
  }
  assert.ok(seen.maxWriters <= 2 && seen.maxRunning <= 4);
  assert.equal(seen.sameRepoJobs, false);
  assert.ok(result.cells.every((c) => c.state === "done"));
  assert.deepEqual(result.jobs.map((j) => [j.name, j.writes, j.detail]), [["devbook-update", true, false], ["package-update", true, false], ["security-review", false, true]]);
});

test("Saturday code health: no package manifest skips package update at the precondition, and the rest still run", async () => {
  const { result, seen } = await saturday({
    checkouts: ["D:/a", "D:/b"],
    reports: [
      checkout("D:/a", "https://github.com/o/a"),
      checkout("D:/b", "https://github.com/o/b", { facts: { devbook: true, tech: true, units: true, nuget: false } }),
    ],
  });
  assert.deepEqual(cell(result, "o/b", "package-update"), { repo: "o/b", job: "package-update", state: "skipped", reason: "no .NET package manifest", pullRequest: "", report: "" });
  assert.ok(!seen.starts.includes("package-update:o/b"));
  assert.deepEqual(seen.starts.filter((l) => l.endsWith(":o/b")), ["devbook-update:o/b", "security-review:o/b"]);
  assert.equal(cell(result, "o/a", "package-update").state, "done");
  const prompt = seen.prompts["package-update:o/a"];
  assert.match(prompt, /"All repos · Saturday code health"/);
  assert.match(prompt, /\nMode: bundle\n/);
  assert.match(prompt, /draft pull request, never ready for review/);
});

const weekday = (job, opts) => run({ jobs: [job], name: `weekday-${job}`, title: job === "issue-sweep" ? "Issue sweep" : "Merge review", ...opts });
const six = ["a", "b", "c", "d", "e", "f"];
const sixRepos = { checkouts: six.map((n) => `D:/${n}`), reports: six.map((n) => checkout(`D:/${n}`, `https://github.com/o/${n}`)) };

test("Merge review: a reader, so four repositories run at once, each prompt keeping the verdict comment and nothing else", async () => {
  const { result, seen } = await weekday("merge-review", sixRepos);
  assert.deepEqual(result.jobs.map((j) => [j.name, j.writes]), [["merge-review", false]]);
  assert.equal(seen.maxRunning, 4);
  assert.equal(seen.maxWriters, 0);
  assert.ok(result.cells.every((c) => c.state === "done"));
  const prompt = seen.prompts["merge-review:o/a"];
  assert.match(prompt, /"All repos · Merge review"/);
  assert.match(prompt, /draft pull request, never ready for review/);
  assert.match(prompt, /Open no issue\./);
  assert.match(prompt, /Make the writes this job's skill makes when run by hand, and no others: the one verdict comment per pull request head commit/);
  assert.match(prompt, /never approves, requests changes, merges, or pushes/);
  assert.ok(!/Comment on, label, reopen, or close no issue/.test(prompt));
});

const sessionPrompt = (result, repo, job = "issue-sweep") => (result.session.find((s) => s.repo === repo && s.job === job) || {}).prompt;

test("Issue sweep: no subagent starts; every cell goes back to the session in checkout order, each prompt keeping the routine's labels, comments, closes, and drafts", async () => {
  const { result, seen } = await weekday("issue-sweep", sixRepos);
  assert.deepEqual(result.jobs.map((j) => [j.name, j.writes]), [["issue-sweep", true]]);
  assert.deepEqual(seen.starts, [], "a sweep never runs as a Workflow subagent: it could not call Workflow there");
  assert.deepEqual(result.session.map((s) => s.repo), six.map((n) => `o/${n}`));
  assert.ok(result.cells.every((c) => c.state === "session" && !("prompt" in c)));
  assert.equal(result.verdict, "session-pending");
  const prompt = sessionPrompt(result, "o/a");
  assert.match(prompt, /run in that bundle's own session, one repository at a time, not a routine of its own/);
  assert.match(prompt, /invoke the skill and let it make those calls itself/);
  assert.match(prompt, /record the outcome `failed` with the summary `no Workflow in the bundle session`/);
  assert.match(prompt, /Carry nothing from a repository this session swept earlier/);
  assert.match(prompt, /Before rule 1, check the cross-bundle lock/);
  assert.match(prompt, /"All repos · Issue sweep"/);
  assert.match(prompt, /Open no issue\./);
  assert.match(prompt, /classification and marker labels/);
  assert.match(prompt, /likely duplicate/);
  assert.match(prompt, /closes its own procedure makes on high-confidence evidence/);
  assert.match(prompt, /each resolution as a draft pull request, with the claim, outcome, and failure-marker comments and labels `draft-pr-contract\.md` puts on the issue it resolves/);
});

test("a weekend job's prompt writes nothing to an issue", async () => {
  for (const job of [...JOBS, ...SATURDAY]) {
    const { seen } = await run({ jobs: [job], checkouts: ["D:/a"], reports: [checkout("D:/a", "https://github.com/o/a")] });
    const prompt = seen.prompts[`${job}:o/a`];
    assert.match(prompt, /Open no issue\. Comment on, label, reopen, or close no issue\./, job);
    assert.ok(!/Make the writes this job's skill makes when run by hand/.test(prompt), job);
  }
});

test("Issue sweep in a bundle resolves each repository's own maxResolve, the stamp's override first", async () => {
  const scheds = { ...schedules, "issue-sweep": { title: "Issue sweep", body: "Run `schedule-issue-sweep` for {{repo}} with `maxResolve {{maxResolve}}`; up to {{maxResolve}} resolved.", maxResolve: 10 } };
  const names = ["a", "b", "c", "d"];
  const overrides = { a: [{ name: "issue-sweep", maxResolve: 3 }], b: [], c: [{ name: "issue-sweep", maxResolve: 0 }], d: [{ name: "merge-review", maxResolve: 2 }] };
  const { result, logs } = await weekday("issue-sweep", {
    scheds,
    checkouts: names.map((n) => `D:/${n}`),
    reports: names.map((n) => checkout(`D:/${n}`, `https://github.com/o/${n}`, { overrides: overrides[n] })),
  });
  assert.match(sessionPrompt(result, "o/a"), /`maxResolve 3`; up to 3 resolved/);
  assert.match(sessionPrompt(result, "o/b"), /`maxResolve 10`; up to 10 resolved/);
  assert.match(sessionPrompt(result, "o/c"), /`maxResolve 0`; up to 0 resolved/, "0 is an override: triage alone");
  assert.match(sessionPrompt(result, "o/d"), /`maxResolve 10`/, "another schedule's override does not apply");
  assert.ok(!logs.some((l) => /ignored|not a whole number/.test(l)));
});

test("an override for a schedule with no maxResolve field, or not a whole number, is reported and ignored", async () => {
  const scheds = { ...schedules, "issue-sweep": { title: "Issue sweep", body: "Resolve {{maxResolve}}.", maxResolve: 10 }, "merge-review": { title: "Merge review", body: "Review {{repo}}." } };
  const bad = await weekday("issue-sweep", { scheds, checkouts: ["D:/a"], reports: [checkout("D:/a", "https://github.com/o/a", { overrides: [{ name: "issue-sweep", maxResolve: -1 }] })] });
  assert.match(sessionPrompt(bad.result, "o/a"), /Resolve 10\./);
  assert.ok(bad.logs.some((l) => /o\/a: the override maxResolve -1 for issue-sweep is not a whole number/.test(l)));
  const none = await weekday("merge-review", { scheds, checkouts: ["D:/a"], reports: [checkout("D:/a", "https://github.com/o/a", { overrides: [{ name: "merge-review", maxResolve: 4 }] })] });
  assert.match(none.seen.prompts["merge-review:o/a"], /Review o\/a\./);
  assert.ok(none.logs.some((l) => /override maxResolve for merge-review is ignored, since that schedule sets none/.test(l)));
});

// A fake for the cross-bundle lock: `busy[label]` is how many times that cell finds another
// bundle's lock before it is free.
const lockedBy = (busy) => {
  const asked = {};
  return (label, n, s) => {
    asked[label] = (asked[label] || 0) + 1;
    s.asked = asked;
    if (asked[label] <= (busy[label] || 0)) return { outcome: "busy", pullRequest: "", summary: "weekday-issue-sweep issue-sweep 2026-11-18T05:00:00Z", report: "" };
    return { outcome: "done", pullRequest: "", summary: "finished", report: "r" };
  };
};

test("a writer's prompt checks the cross-bundle lock before rule 1 and holds it while it runs", async () => {
  const { seen } = await saturday({ checkouts: ["D:/a"], reports: [checkout("D:/a", "https://github.com/o/a")] });
  const prompt = seen.prompts["package-update:o/a"];
  assert.match(prompt, /Before rule 1, check the cross-bundle lock\. Its path is `<common>\/schedule-bundle\.lock`/);
  assert.ok(prompt.includes('`git -C "D:/a" rev-parse --path-format=absolute --git-common-dir`'));
  assert.match(prompt, /names a bundle other than `saturday-code-health`, and started less than 12 hours ago/);
  assert.match(prompt, /return the outcome `busy`/);
  assert.match(prompt, /write it as `saturday-code-health package-update <now, ISO UTC>`/);
  assert.match(prompt, /before you return, whatever the outcome, a usage limit and a failure included, delete it when it still names `saturday-code-health package-update`/);
  assert.match(prompt, /delete the lock, then return the outcome `usage-limit`/);
  assert.ok(prompt.indexOf("cross-bundle lock") < prompt.indexOf("In rule 1, take the `worktree add` branch"));
});

test("a reader neither waits on nor takes the cross-bundle lock, and every job retries git's own lock files", async () => {
  const { seen } = await saturday({ checkouts: ["D:/a"], reports: [checkout("D:/a", "https://github.com/o/a")] });
  const reader = seen.prompts["security-review:o/a"];
  assert.match(reader, /This job lands no change, so it takes no cross-bundle lock: neither read nor write `<common>\/schedule-bundle\.lock`/);
  assert.ok(!/check the cross-bundle lock|outcome `busy`|delete the lock/.test(reader));
  assert.match(reader, /If the plan's usage limit stops you, return the outcome `usage-limit` at once/);
  const merge = (await weekday("merge-review", { checkouts: ["D:/a"], reports: [checkout("D:/a", "https://github.com/o/a")] })).seen.prompts["merge-review:o/a"];
  assert.match(merge, /takes no cross-bundle lock/);
  for (const prompt of [reader, merge, seen.prompts["package-update:o/a"]]) {
    assert.match(prompt, /fails because a `\.lock` file under the common git dir already exists[^]*at most three times/);
  }
});

test("a busy repository goes to the back of the queue and runs once another job has settled", async () => {
  const names = ["a", "b", "c"];
  const { result, seen } = await run({
    jobs: ["devbook-validate"],
    checkouts: names.map((n) => `D:/${n}`),
    reports: names.map((n) => checkout(`D:/${n}`, `https://github.com/o/${n}`)),
    onJob: lockedBy({ "devbook-validate:o/a": 1 }),
  });
  assert.deepEqual(seen.starts, ["devbook-validate:o/a", "devbook-validate:o/b", "devbook-validate:o/c", "devbook-validate:o/a"]);
  assert.equal(seen.asked["devbook-validate:o/a"], 2, "asked again once, after another job settled");
  assert.ok(result.cells.every((c) => c.state === "done"));
  assert.ok(seen.maxWriters <= 2);
});

test("a repository still busy when nothing else is left is reported not run, and is not asked in a loop", async () => {
  const names = ["a", "b", "c", "d"];
  const { result, seen } = await run({
    jobs: ["devbook-validate"],
    checkouts: names.map((n) => `D:/${n}`),
    reports: names.map((n) => checkout(`D:/${n}`, `https://github.com/o/${n}`)),
    onJob: lockedBy({ "devbook-validate:o/b": 99 }),
  });
  const b = cell(result, "o/b", "devbook-validate");
  assert.equal(b.state, "not-run");
  assert.match(b.reason, /^another bundle's job was still running there: weekday-issue-sweep issue-sweep/);
  assert.ok(seen.asked["devbook-validate:o/b"] <= names.length, `asked ${seen.asked["devbook-validate:o/b"]} times`);
  for (const n of ["a", "c", "d"]) assert.equal(cell(result, `o/${n}`, "devbook-validate").state, "done");
  assert.equal(result.stoppedBy, null);
});

test("a busy repository keeps the bundle's order: its later jobs wait behind the busy one", async () => {
  const { result, seen } = await saturday({
    checkouts: ["D:/a", "D:/b"],
    reports: [checkout("D:/a", "https://github.com/o/a"), checkout("D:/b", "https://github.com/o/b")],
    onJob: lockedBy({ "devbook-update:o/a": 1 }),
  });
  const mine = seen.starts.filter((l) => l.endsWith(":o/a")).map((l) => l.split(":")[0]);
  assert.deepEqual(mine, ["devbook-update", "devbook-update", "package-update", "security-review"]);
  assert.ok(result.cells.every((c) => c.state === "done"));
  assert.equal(seen.sameRepoJobs, false);
});

test("a bundle mixing a session job with fanned-out ones runs the others as subagents and hands the sweep back", async () => {
  const { result, seen } = await run({
    jobs: ["issue-sweep", "merge-review"],
    name: "weekday-mixed",
    title: "Mixed",
    checkouts: ["D:/a", "D:/b"],
    reports: [checkout("D:/a", "https://github.com/o/a"), checkout("D:/b", "https://github.com/o/b", { enabled: ["merge-review"] })],
  });
  assert.deepEqual(seen.starts.sort(), ["merge-review:o/a", "merge-review:o/b"]);
  assert.deepEqual(result.session.map((s) => [s.repo, s.job]), [["o/a", "issue-sweep"]]);
  assert.equal(cell(result, "o/b", "issue-sweep").state, "not-selected");
  assert.ok(!seen.prompts["merge-review:o/a"].includes("`Workflow` tool"), "only a session job carries the Workflow line");
  assert.match(seen.prompts["merge-review:o/a"], /a subagent of that bundle's session, not a routine of its own/);
  assert.equal(result.verdict, "session-pending", "the skill reaches the verdict once the sweep has run");
});

test("Weekly retro: every cell goes back to the session, a writer of drafts alone, its prompt keeping the Agent and credit-gate lines", async () => {
  const scheds = { ...schedules, "weekly-retro": { title: "Weekly retro", body: "Run `schedule-weekly-retro` for {{repo}} on {{base}} with threshold `75`." } };
  const reports = six.map((n) => checkout(`D:/${n}`, `https://github.com/o/${n}`, { enabled: ["weekly-retro"] }));
  const { result, seen } = await run({ jobs: ["weekly-retro"], name: "weekend-retro", title: "Weekly retro", scheds, checkouts: sixRepos.checkouts, reports });
  assert.deepEqual(result.jobs.map((j) => [j.name, j.writes]), [["weekly-retro", true]]);
  assert.deepEqual(seen.starts, [], "a retro never runs as a Workflow subagent: it delegates through Agent");
  assert.deepEqual(result.session.map((s) => s.repo), six.map((n) => `o/${n}`), "one repository at a time, in checkout order");
  assert.equal(result.verdict, "session-pending");
  const prompt = sessionPrompt(result, "o/a", "weekly-retro");
  assert.match(prompt, /Run `schedule-weekly-retro` for o\/a on main with threshold `75`\./);
  assert.match(prompt, /"All repos · Weekly retro"/);
  assert.match(prompt, /run in that bundle's own session, one repository at a time, not a routine of its own/);
  assert.match(prompt, /delegates its review to a fresh-context agent through the `Agent` tool/);
  assert.match(prompt, /record the outcome `failed` with the summary `no Agent in the bundle session`/);
  assert.match(prompt, /A run its credit gate stops, or this week's earlier retro, is no failure: record the outcome `skipped`/);
  assert.match(prompt, /Carry nothing from a repository this session ran earlier/);
  assert.match(prompt, /names a bundle other than `weekend-retro`/);
  assert.match(prompt, /Comment on, label, reopen, or close no issue/);
  assert.ok(!prompt.includes("`Workflow` tool"), "the retro carries the Agent line, not the sweep's");
});

test("a run where every cell failed or was not run reads nothing-ran, never a plain success", async () => {
  const failed = await run({
    jobs: ["merge-review"], name: "weekday-merge-review", title: "Merge review",
    checkouts: ["D:/a", "D:/b"],
    reports: [checkout("D:/a", "https://github.com/o/a"), checkout("D:/b", "https://github.com/o/b")],
    onJob: () => ({ outcome: "failed", pullRequest: "", summary: "gh not authenticated", report: "" }),
  });
  assert.ok(failed.result.cells.every((c) => c.state === "failed"));
  assert.equal(failed.result.verdict, "nothing-ran");

  const limited = await run({ checkouts: ["D:/a"], reports: [checkout("D:/a", "https://github.com/o/a")], onJob: () => null });
  assert.equal(limited.result.verdict, "nothing-ran");

  const one = await run({
    jobs: ["merge-review"], name: "weekday-merge-review", title: "Merge review",
    checkouts: ["D:/a", "D:/b"],
    reports: [checkout("D:/a", "https://github.com/o/a"), checkout("D:/b", "https://github.com/o/b")],
    onJob: (label) => (label.endsWith(":o/a") ? { outcome: "done", pullRequest: "", summary: "ok", report: "" } : null),
  });
  assert.equal(one.result.verdict, "ran", "one finished cell is a run that did something");

  const skipped = await run({
    jobs: ["tech-update"],
    checkouts: ["D:/a"],
    reports: [checkout("D:/a", "https://github.com/o/a", { facts: { devbook: true, tech: false, units: true, nuget: true } })],
  });
  assert.equal(skipped.result.verdict, "nothing-to-run", "a precondition's skip is not a failure");
});

test("a busy repository waiting at the back is reported not run with the rest when the usage limit stops the run", async () => {
  const names = ["a", "b", "c"];
  const { result } = await run({
    jobs: ["devbook-validate"],
    checkouts: names.map((n) => `D:/${n}`),
    reports: names.map((n) => checkout(`D:/${n}`, `https://github.com/o/${n}`)),
    onJob: (label) => {
      if (label.endsWith(":o/a")) return { outcome: "busy", pullRequest: "", summary: "saturday-code-health package-update 2026-11-18T07:00:00Z", report: "" };
      return { outcome: "usage-limit", pullRequest: "", summary: "usage limit", report: "" };
    },
  });
  assert.equal(result.stoppedBy, "usage limit");
  assert.ok(result.cells.every((c) => c.state === "not-run"), JSON.stringify(result.cells.map((c) => c.state)));
  assert.equal(cell(result, "o/a", "devbook-validate").reason, "usage limit");
  assert.equal(result.verdict, "nothing-ran");
});

