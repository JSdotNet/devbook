// migrate.test.mjs — 004-c4-update-job drops c4-update's cron override and is idempotent.
//
//   node --test plugins/delivery-schedule/migrations/004-c4-update-job/migrate.test.mjs

import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { convert, main } from "./migrate.mjs";

test("drops c4-update's cron, keeping enabled, its other fields, and every other override", () => {
    const before = {
        enabled: ["devbook-validate", "c4-update"],
        overrides: { "c4-update": { cron: "0 7 * * 0", extra: 1 }, "issue-sweep": { maxResolve: 3 } },
    };
    const { entry, changes } = convert(before);
    assert.deepEqual(entry, {
        enabled: ["devbook-validate", "c4-update"],
        overrides: { "c4-update": { extra: 1 }, "issue-sweep": { maxResolve: 3 } },
    });
    assert.equal(changes.length, 1);
    assert.deepEqual(before.overrides["c4-update"], { cron: "0 7 * * 0", extra: 1 }, "the entry passed in is not changed");
    assert.deepEqual(convert(entry).changes, []);
});

test("an override left empty goes; an entry without one is untouched", () => {
    assert.deepEqual(convert({ overrides: { "c4-update": { cron: "0 7 * * 0" } } }).entry, { overrides: {} });
    assert.deepEqual(convert({ enabled: ["c4-update"] }), { entry: { enabled: ["c4-update"] }, changes: [] });
});

test("--check exits 1 while work remains; a run writes it, keeping CRLF and indent; then nothing to do", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "m004-"));
    try {
        await mkdir(path.join(root, ".devbook"));
        const file = path.join(root, ".devbook", "config.json");
        const config = { id: "x", components: { schedule: { enabled: ["c4-update"], overrides: { "c4-update": { cron: "0 7 * * 0" } } }, delivery: { pluginVersion: "2.0.0" } } };
        await writeFile(file, JSON.stringify(config, null, 4).replace(/\n/g, "\r\n") + "\r\n");
        assert.equal(await main(["--check", "--root", root]), 1);
        assert.equal(await main(["--root", root]), 0);
        const text = await readFile(file, "utf8");
        assert.ok(text.includes('\r\n    "components"'));
        const after = JSON.parse(text);
        assert.deepEqual(after.components.schedule, { enabled: ["c4-update"], overrides: {} });
        assert.deepEqual(after.components.delivery, { pluginVersion: "2.0.0" }, "another component's key is untouched");
        assert.equal(await main(["--check", "--root", root]), 0);
    } finally {
        await rm(root, { recursive: true, force: true });
    }
});

test("no stack config is nothing to do", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "m004-"));
    try {
        assert.equal(await main(["--check", "--root", root]), 0);
    } finally {
        await rm(root, { recursive: true, force: true });
    }
});
