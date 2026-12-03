// migrate.test.mjs — 003-bundled-jobs converts components.schedule and is idempotent.
//
//   node --test plugins/delivery-schedule/migrations/003-bundled-jobs/migrate.test.mjs

import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { convert, main } from "./migrate.mjs";

test("drops pluginVersion and every job's cron, keeping enabled and every other override", () => {
    const before = {
        pluginVersion: "1.34.0",
        enabled: ["devbook-validate", "issue-sweep", "c4-update"],
        overrides: {
            "devbook-validate": { cron: "0 3 * * 0" },
            "issue-sweep": { cron: "0 5 * * 1-5", maxResolve: 3 },
            "c4-update": { cron: "0 9 * * 0" },
        },
    };
    const { entry, changes } = convert(before);
    assert.deepEqual(entry, {
        enabled: ["devbook-validate", "issue-sweep", "c4-update"],
        overrides: { "issue-sweep": { maxResolve: 3 }, "c4-update": { cron: "0 9 * * 0" } },
    });
    assert.equal(changes.length, 3);
    assert.equal(before.pluginVersion, "1.34.0", "the entry passed in is not changed");
    assert.deepEqual(convert(entry).changes, []);
});

test("adds no key the entry lacks", () => {
    assert.deepEqual(convert({ enabled: [] }), { entry: { enabled: [] }, changes: [] });
});

test("--check exits 1 while work remains; a run writes it, keeping CRLF and indent; then nothing to do", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "m003-"));
    try {
        await mkdir(path.join(root, ".devbook"));
        const file = path.join(root, ".devbook", "config.json");
        const config = { id: "x", components: { schedule: { pluginVersion: "1.0.0", enabled: ["merge-review"], overrides: { "merge-review": { cron: "0 7 * * 1-5" } } }, delivery: { pluginVersion: "2.0.0" } } };
        await writeFile(file, JSON.stringify(config, null, 4).replace(/\n/g, "\r\n") + "\r\n");
        assert.equal(await main(["--check", "--root", root]), 1);
        assert.equal(await main(["--root", root]), 0);
        const text = await readFile(file, "utf8");
        assert.ok(text.includes('\r\n    "components"'));
        const after = JSON.parse(text);
        assert.deepEqual(after.components.schedule, { enabled: ["merge-review"], overrides: {} });
        assert.deepEqual(after.components.delivery, { pluginVersion: "2.0.0" }, "another component's key is untouched");
        assert.equal(await main(["--check", "--root", root]), 0);
    } finally {
        await rm(root, { recursive: true, force: true });
    }
});

test("no stack config is nothing to do", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "m003-"));
    try {
        assert.equal(await main(["--check", "--root", root]), 0);
    } finally {
        await rm(root, { recursive: true, force: true });
    }
});
