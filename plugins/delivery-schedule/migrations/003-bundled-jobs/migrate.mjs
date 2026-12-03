#!/usr/bin/env node
// 003-bundled-jobs — see MIGRATION.md.
//
//   node migrate.mjs --check   verify only; exit 1 while work remains
//   node migrate.mjs           rewrite components.schedule in .devbook/config.json
//   node migrate.mjs --root ../other-repo
//
// components.schedule drops `pluginVersion`, and every job's `cron` override: a job runs only in
// a bundle, which reads no cron. An override left empty goes. Idempotent by content: once the
// entry carries neither, there is nothing to do, and a second run writes nothing.
// delivery-schedule:update runs it in step 1, so the entry keeps its two writers.

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const STAMP = ".devbook/config.json";

/** The names this release moved from the schedule catalog to resources/jobs/. */
export const JOBS = [
    "change-report", "devbook-update", "devbook-validate", "devbook-verify", "instruction-review",
    "issue-sweep", "merge-review", "package-update", "prose-check", "security-review",
    "tech-update", "weekly-retro", "weekly-update",
];

/**
 * The entry in its new shape, and what changed. Pure: the entry passed in is not changed, and a
 * key the entry lacks is not added. `enabled` is kept as it is: it is the repository's opt-in.
 */
export function convert(entry) {
    const changes = [];
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) return { entry, changes };
    const next = { ...entry };
    if ("pluginVersion" in next) {
        delete next.pluginVersion;
        changes.push(`pluginVersion ${JSON.stringify(entry.pluginVersion)} removed`);
    }
    if (next.overrides && typeof next.overrides === "object" && !Array.isArray(next.overrides)) {
        const overrides = {};
        for (const [name, value] of Object.entries(next.overrides)) {
            if (!JOBS.includes(name) || !value || typeof value !== "object" || !("cron" in value)) {
                overrides[name] = value;
                continue;
            }
            const { cron, ...rest } = value;
            changes.push(`${name}: cron override ${JSON.stringify(cron)} dropped — its bundle runs on its own cadence`);
            if (Object.keys(rest).length) overrides[name] = rest;
        }
        next.overrides = overrides;
    }
    return { entry: next, changes };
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
        console.log("003-bundled-jobs: nothing to do.");
        return 0;
    }
    console.log(`003-bundled-jobs: components.schedule in ${STAMP}:`);
    for (const c of changes) console.log(`- ${c}`);
    if (checkOnly) return 1;

    config.components.schedule = next;
    const indent = /^\{\r?\n([ \t]+)"/.exec(text)?.[1] ?? 2;
    const eol = text.includes("\r\n") ? "\r\n" : "\n";
    await writeFile(file, JSON.stringify(config, null, indent).replace(/\n/g, eol) + eol, "utf8");
    console.log("003-bundled-jobs: written.");
    return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    process.exit(await main(process.argv.slice(2)));
}
