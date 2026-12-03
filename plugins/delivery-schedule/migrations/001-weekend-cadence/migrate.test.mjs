// migrate.test.mjs — 001-weekend-cadence is inert once every name it moved has left the
// per-repository schedule catalog.
//
//   node --test plugins/delivery-schedule/migrations/001-weekend-cadence/migrate.test.mjs

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), "migrate.mjs");

test("a stamp below 1.15.0 selecting moved names that are now jobs has nothing to re-time", () => {
    const root = mkdtempSync(path.join(tmpdir(), "m001-"));
    try {
        mkdirSync(path.join(root, ".devbook"));
        writeFileSync(path.join(root, ".devbook", "config.json"), JSON.stringify({
            components: { schedule: { pluginVersion: "1.14.0", enabled: ["devbook-update", "prose-check", "weekly-update"] } },
        }));
        const run = spawnSync(process.execPath, [SCRIPT, "--check", "--root", root], { encoding: "utf8" });
        assert.equal(run.status, 0, run.stdout + run.stderr);
        assert.match(run.stdout, /nothing to do/);
    } finally {
        rmSync(root, { recursive: true, force: true });
    }
});
