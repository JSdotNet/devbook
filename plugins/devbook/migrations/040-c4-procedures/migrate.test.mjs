// 040-c4-procedures against a repository the old generators served: each generated level
// gets a recipe naming its app-defaults skill and is adopted, an existing recipe is kept,
// a level with no generated file is left alone, the stamp keeps every other byte and its
// line endings, a second run changes nothing, and without arc42/ there is nothing to do.
//
//   node --test plugins/devbook/migrations/040-c4-procedures/migrate.test.mjs

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { hash, recipe } from "./migrate.mjs";

const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), "migrate.mjs");
const run = (root, ...flags) => spawnSync(process.execPath, [SCRIPT, "--root", root, ...flags], { encoding: "utf8" });

function write(root, rel, content) {
    mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    writeFileSync(path.join(root, rel), content, "utf8");
}

function repo({ adopted = ["arc42"], levels = ["containers.dsl", "components.dsl", "code.dsl"], procedures } = {}) {
    const root = mkdtempSync(path.join(tmpdir(), "devbook-040-"));
    for (const file of levels) write(root, `.devbook/arc42/c4/generated/${file}`, "// generated\n");
    const devbook = { pluginVersion: "1.39.0", contractVersion: 39, adopted, ...(procedures ? { procedures } : {}), materialized: { "AGENTS.md#devbook": { from: "1.39.0", hash: "sha256:x", managed: true } } };
    const stamp = { id: "shop", components: { delivery: { pluginVersion: "1.39.0", devbook: "not this one" }, devbook, schedule: { enabled: ["c4-update"] } } };
    write(root, ".devbook/config.json", JSON.stringify(stamp, null, 2).replace(/\n/g, "\r\n") + "\r\n");
    return root;
}

const stampOf = (root) => JSON.parse(readFileSync(path.join(root, ".devbook/config.json"), "utf8"));

test("writes a recipe per generated level, adopts it, and stamps it as the repository's", async () => {
    const root = repo({ levels: ["containers.dsl", "code.dsl"], procedures: { adopted: ["run"] } });
    try {
        assert.equal(run(root, "--check").status, 1);
        const applied = run(root);
        assert.equal(applied.status, 0, applied.stderr);
        for (const name of ["c4-containers", "c4-code"]) {
            const body = readFileSync(path.join(root, `.agents/skills/${name}.md`), "utf8");
            assert.match(body, new RegExp(`app-defaults:${name}`));
            assert.match(body, new RegExp(`^---\\nname: ${name}\\n`));
            assert.equal(body, await recipe(name));
        }
        assert.ok(!existsSync(path.join(root, ".agents/skills/c4-components.md")), "no generated file, no recipe");
        const devbook = stampOf(root).components.devbook;
        assert.deepEqual(devbook.procedures.adopted, ["run", "c4-containers", "c4-code"]);
        const entry = devbook.materialized[".agents/skills/c4-code.md"];
        assert.equal(entry.managed, false);
        assert.equal(entry.hash, hash(readFileSync(path.join(root, ".agents/skills/c4-code.md"), "utf8")));
        assert.equal(stampOf(root).components.delivery.devbook, "not this one");
        assert.deepEqual(stampOf(root).components.schedule, { enabled: ["c4-update"] });
        const text = readFileSync(path.join(root, ".devbook/config.json"), "utf8");
        assert.ok(!/[^\r]\n/.test(text), "the stamp keeps CRLF");
        assert.match(text, /"adopted": \["arc42"\]/);
        assert.equal(run(root, "--check").status, 0);
        const before = readFileSync(path.join(root, ".devbook/config.json"), "utf8");
        assert.equal(run(root).status, 0);
        assert.equal(readFileSync(path.join(root, ".devbook/config.json"), "utf8"), before, "a second run changes nothing");
    } finally {
        rmSync(root, { recursive: true, force: true });
    }
});

test("keeps a recipe already there and adopts it", () => {
    const root = repo({ levels: ["components.dsl"] });
    try {
        write(root, ".agents/skills/c4-components.md", "---\nname: c4-components\n---\n\nmine\n");
        assert.equal(run(root).status, 0);
        assert.equal(readFileSync(path.join(root, ".agents/skills/c4-components.md"), "utf8"), "---\nname: c4-components\n---\n\nmine\n");
        const devbook = stampOf(root).components.devbook;
        assert.deepEqual(devbook.procedures.adopted, ["c4-components"]);
        assert.equal(devbook.materialized[".agents/skills/c4-components.md"].managed, false);
    } finally {
        rmSync(root, { recursive: true, force: true });
    }
});

test("nothing to do without arc42/, without generated files, or without a stamp", () => {
    for (const root of [repo({ adopted: ["domain"] }), repo({ levels: [] }), mkdtempSync(path.join(tmpdir(), "devbook-040-"))]) {
        try {
            const checked = run(root, "--check");
            assert.equal(checked.status, 0, checked.stdout);
            assert.match(checked.stdout, /nothing to do/);
        } finally {
            rmSync(root, { recursive: true, force: true });
        }
    }
});
