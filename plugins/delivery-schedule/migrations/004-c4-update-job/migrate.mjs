#!/usr/bin/env node
// 004-c4-update-job — see MIGRATION.md.
//
//   node migrate.mjs --check   verify only; exit 1 while work remains
//   node migrate.mjs           rewrite components.schedule in .devbook/config.json
//   node migrate.mjs --root ../other-repo
//
// `c4-update` became a job of the Sunday devbook review bundle, which reads no cron, so its
// `cron` override goes, and the override with it once nothing else is left in it. `enabled` is
// kept as it is: it is the repository's opt-in. Idempotent by content: once the entry carries no
// such cron, there is nothing to do, and a second run writes nothing.
// delivery-schedule:update runs it in step 1, so the entry keeps its two writers.

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const STAMP = ".devbook/config.json";
const JOB = "c4-update";

/** The entry in its new shape, and what changed. Pure: the entry passed in is not changed. */
export function convert(entry) {
    const changes = [];
    const overrides = entry?.overrides;
    const value = overrides && typeof overrides === "object" && !Array.isArray(overrides) ? overrides[JOB] : undefined;
    if (!value || typeof value !== "object" || Array.isArray(value) || !("cron" in value)) return { entry, changes };
    const { cron, ...rest } = value;
    changes.push(`${JOB}: cron override ${JSON.stringify(cron)} dropped — it runs in the Sunday devbook review bundle, on that bundle's cadence`);
    const next = { ...overrides };
    if (Object.keys(rest).length) next[JOB] = rest;
    else delete next[JOB];
    return { entry: { ...entry, overrides: next }, changes };
}

/** Exit code: 1 under `--check` while the entry at `root` still needs converting. */
export async function main(argv) {
    const checkOnly = argv.includes("--check");
    const rootIndex = argv.indexOf("--root");
    const root = path.resolve(rootIndex !== -1 ? argv[rootIndex + 1] ?? "." : process.cwd());
    const file = path.join(root, STAMP);

    let text = null;
    let config = null;
    try {
        text = await readFile(file, "utf8");
        config = JSON.parse(text);
    } catch { /* no stack config: nothing scheduled */ }
    const entry = config?.components?.schedule;
    const { entry: next, changes } = entry ? convert(entry) : { changes: [] };
    if (!changes.length) {
        console.log("004-c4-update-job: nothing to do.");
        return 0;
    }
    console.log(`004-c4-update-job: components.schedule in ${STAMP}:`);
    for (const c of changes) console.log(`- ${c}`);
    if (checkOnly) return 1;

    config.components.schedule = next;
    const indent = /^\{\r?\n([ \t]+)"/.exec(text)?.[1] ?? 2;
    const eol = text.includes("\r\n") ? "\r\n" : "\n";
    await writeFile(file, JSON.stringify(config, null, indent).replace(/\n/g, eol) + eol, "utf8");
    console.log("004-c4-update-job: written.");
    return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    process.exit(await main(process.argv.slice(2)));
}
