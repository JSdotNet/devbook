// 039-no-derived-index against a repository that adopted devbook-derived: every
// copy still hashing to what landed is deleted, a customized one and an
// unmanaged section are left, the `_meta/` folders under `.devbook/` go, the
// stamp loses `components.derived` and keeps everything else with its line
// endings, a second run changes nothing, and no stamp means nothing to do.
//
//   node --test plugins/devbook/migrations/039-no-derived-index/migrate.test.mjs

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { cutSection, hashPath } from "./migrate.mjs";

const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), "migrate.mjs");
const run = (root, ...flags) => spawnSync(process.execPath, [SCRIPT, "--root", root, ...flags], { encoding: "utf8" });

const AGENTS = "# Repo\n\nOwn text.\n\n<!-- devbook-derived:begin -->\n## Devbook tooling\n\nNever regenerate _meta/.\n<!-- devbook-derived:end -->\n";

function write(root, rel, content) {
    mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    writeFileSync(path.join(root, rel), content, "utf8");
}

async function repo({ customizeScript = false, sectionManaged = true } = {}) {
    const root = mkdtempSync(path.join(tmpdir(), "devbook-039d-"));
    write(root, "AGENTS.md", AGENTS.replace(/\n/g, "\r\n"));
    write(root, "build/Update-DevbookIndex.ps1", "Write-Host 'refresh'\n");
    write(root, ".github/workflows/devbook-meta-nightly.yml", "name: nightly\n");
    write(root, ".devbook/_tools/c4-render/render.mjs", "export {};\n");
    write(root, ".devbook/_tools/c4-render/README.md", "# c4-render\n");
    write(root, ".devbook/_tools/devbook-meta/build.mjs", "// kept\n");
    write(root, ".devbook/_meta/index.json", "{}\n");
    write(root, ".devbook/arc42/_meta/c4/context.svg", "<svg/>\n");
    write(root, ".devbook/arc42/intro.md", "# Intro\n");
    const materialized = {};
    for (const rel of ["build/Update-DevbookIndex.ps1", ".github/workflows/devbook-meta-nightly.yml", ".devbook/_tools/c4-render"]) {
        materialized[rel] = { from: "1.30.0", hash: await hashPath(path.join(root, rel)), managed: true };
    }
    materialized["AGENTS.md#devbook-derived"] = { from: "1.30.0", hash: cutSection(AGENTS, "devbook-derived").hash, managed: sectionManaged };
    materialized[".agents/rules/devbook-derived-artifacts.md"] = { from: "1.30.0", hash: "sha256:gone", managed: true };
    if (customizeScript) write(root, "build/Update-DevbookIndex.ps1", "Write-Host 'mine'\n");
    const stamp = { id: "shop", components: { devbook: { adopted: ["arc42"] }, derived: { pluginVersion: "1.30.0", materialized }, delivery: { pluginVersion: "1.38.0" } } };
    write(root, ".devbook/config.json", JSON.stringify(stamp, null, 2).replace(/\n/g, "\r\n") + "\r\n");
    return root;
}

const has = (root, rel) => existsSync(path.join(root, rel));

test("removes what landed unchanged, the _meta/ folders, and the stamp entry", async () => {
    const root = await repo();
    try {
        assert.equal(run(root, "--check").status, 1);
        const applied = run(root);
        assert.equal(applied.status, 0, applied.stderr);
        for (const gone of ["build/Update-DevbookIndex.ps1", ".github/workflows/devbook-meta-nightly.yml", ".devbook/_tools/c4-render", ".devbook/_meta", ".devbook/arc42/_meta"]) {
            assert.equal(has(root, gone), false, gone);
        }
        for (const kept of [".devbook/_tools/devbook-meta/build.mjs", ".devbook/arc42/intro.md"]) assert.ok(has(root, kept), kept);
        assert.equal(readFileSync(path.join(root, "AGENTS.md"), "utf8"), "# Repo\r\n\r\nOwn text.\r\n");
        const raw = readFileSync(path.join(root, ".devbook/config.json"), "utf8");
        assert.ok(raw.includes("\r\n"));
        const config = JSON.parse(raw);
        assert.equal(config.components.derived, undefined);
        assert.deepEqual(Object.keys(config.components), ["devbook", "delivery"]);
        assert.equal(run(root, "--check").status, 0);
        assert.equal(run(root).status, 0);
    } finally {
        rmSync(root, { recursive: true, force: true });
    }
});

test("leaves a customized copy and an unmanaged section, and reports both", async () => {
    const root = await repo({ customizeScript: true, sectionManaged: false });
    try {
        const applied = run(root);
        assert.equal(applied.status, 0, applied.stderr);
        assert.match(applied.stdout, /left: build\/Update-DevbookIndex\.ps1/);
        assert.match(applied.stdout, /left: AGENTS\.md#devbook-derived/);
        assert.ok(has(root, "build/Update-DevbookIndex.ps1"));
        assert.match(readFileSync(path.join(root, "AGENTS.md"), "utf8"), /devbook-derived:begin/);
        assert.equal(JSON.parse(readFileSync(path.join(root, ".devbook/config.json"), "utf8")).components.derived, undefined);
    } finally {
        rmSync(root, { recursive: true, force: true });
    }
});

test("asks about an edited workflow, writes nothing until answered, and follows the answer", async () => {
    for (const [flag, kept] of [["--remove-workflows", false], ["--keep-workflows", true]]) {
        const root = await repo();
        try {
            write(root, ".github/workflows/devbook-meta-nightly.yml", "name: nightly\non: { schedule: [{ cron: '17 2 * * *' }] }\n");
            write(root, ".github/workflows/devbook-meta-drift.yml", "name: drift\n");
            const asked = run(root);
            assert.equal(asked.status, 0, asked.stderr);
            assert.match(asked.stdout, /ask: \.github\/workflows\/devbook-meta-nightly\.yml/);
            assert.match(asked.stdout, /ask: \.github\/workflows\/devbook-meta-drift\.yml/);
            assert.ok(has(root, ".devbook/_meta"));
            assert.ok(JSON.parse(readFileSync(path.join(root, ".devbook/config.json"), "utf8")).components.derived);
            assert.equal(run(root, "--check").status, 1);
            assert.equal(run(root, flag).status, 0);
            assert.equal(has(root, ".github/workflows/devbook-meta-nightly.yml"), kept, flag);
            assert.equal(has(root, ".devbook/_meta"), false);
            assert.equal(run(root, "--check").status, 0);
        } finally {
            rmSync(root, { recursive: true, force: true });
        }
    }
});

test("never deletes a materialized key outside the repository", async () => {
    const root = await repo();
    const outside = mkdtempSync(path.join(tmpdir(), "devbook-039d-out-"));
    try {
        write(outside, "keep.txt", "mine\n");
        const stampFile = path.join(root, ".devbook/config.json");
        const config = JSON.parse(readFileSync(stampFile, "utf8"));
        const escape = path.relative(root, path.join(outside, "keep.txt")).replace(/\\/g, "/");
        config.components.derived.materialized[escape] = { from: "1.30.0", hash: await hashPath(path.join(outside, "keep.txt")), managed: true };
        writeFileSync(stampFile, JSON.stringify(config, null, 2) + "\n", "utf8");
        const applied = run(root);
        assert.equal(applied.status, 0, applied.stderr);
        assert.ok(existsSync(path.join(outside, "keep.txt")));
        assert.match(applied.stdout, /left: \.\.\//);
    } finally {
        rmSync(root, { recursive: true, force: true });
        rmSync(outside, { recursive: true, force: true });
    }
});

test("does nothing without the stamp", () => {
    const root = mkdtempSync(path.join(tmpdir(), "devbook-039d-"));
    try {
        write(root, ".devbook/config.json", JSON.stringify({ id: "shop", components: { devbook: { adopted: ["arc42"] } } }) + "\n");
        write(root, ".devbook/_meta/index.json", "{}\n");
        assert.equal(run(root, "--check").status, 0);
        assert.equal(run(root).status, 0);
        assert.ok(has(root, ".devbook/_meta/index.json"));
    } finally {
        rmSync(root, { recursive: true, force: true });
    }
});
