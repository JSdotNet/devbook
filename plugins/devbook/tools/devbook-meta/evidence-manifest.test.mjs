// The evidence manifest, version 1: `validateManifest` accepts the shape the
// C4 model and test evidence record fixes and rejects every way out of it, and
// the JSON Schema beside it carries exactly the same value sets, so a tool that
// reads the schema and one that calls the validator never disagree.
//
// Run: `node --test evidence-manifest.test.mjs`
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DEPTHS, KINDS, OUTCOMES, ROLES, validateManifest } from "./evidence-manifest.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const schema = JSON.parse(readFileSync(path.join(here, "evidence-manifest.schema.json"), "utf8"));

const valid = () => ({
    version: 1,
    branch: "claude/guest-checkout",
    commit: "3f9c2e1",
    ranAt: "2026-12-04T15:02:06Z",
    depth: "full",
    items: [
        { claim: ".devbook/domain/ordering/requirements.md#guest-pays", kind: "test", path: "tests/results.trx", outcome: "passed" },
        { claim: ".devbook/domain/ordering/requirements.md#guest-pays", kind: "red-run", path: "tests/red.trx", outcome: "failed" },
        { claim: ".devbook/domain/ordering/requirements.md#guest-pays", kind: "screenshot", role: "after", path: "capture/03-paid.png", outcome: "captured" },
        { kind: "log", path: "logs/apphost.txt", outcome: "captured" },
    ],
});

test("a manifest in the version 1 shape is valid", () => {
    assert.deepEqual(validateManifest(valid()), []);
});

test("every kind, role, outcome, and depth the record names is accepted", () => {
    for (const kind of KINDS) assert.deepEqual(validateManifest({ ...valid(), items: [{ kind, path: "x", outcome: "passed" }] }), [], kind);
    for (const role of ROLES) assert.deepEqual(validateManifest({ ...valid(), items: [{ kind: "screenshot", role, path: "x", outcome: "captured" }] }), [], role);
    for (const outcome of OUTCOMES) assert.deepEqual(validateManifest({ ...valid(), items: [{ kind: "test", path: "x", outcome }] }), [], outcome);
    for (const depth of DEPTHS) assert.deepEqual(validateManifest({ ...valid(), depth }), [], depth);
});

test("an empty item list is a valid run that produced nothing", () => {
    assert.deepEqual(validateManifest({ ...valid(), items: [] }), []);
});

test("claim and role are optional, kind, path, and outcome are not", () => {
    assert.deepEqual(validateManifest({ ...valid(), items: [{ kind: "red-run", path: "red.trx", outcome: "failed" }] }), []);
    const errors = validateManifest({ ...valid(), items: [{ claim: "a.md#b" }] });
    for (const key of ["kind", "path", "outcome"]) assert.ok(errors.includes(`items[0]: missing \`${key}\``), key);
});

test("each missing top-level field is named", () => {
    for (const key of ["version", "branch", "commit", "ranAt", "depth", "items"]) {
        const manifest = valid();
        delete manifest[key];
        assert.ok(validateManifest(manifest).includes(`manifest: missing \`${key}\``), key);
    }
});

test("values outside the fixed sets are rejected", () => {
    const cases = [
        [{ version: 2 }, /^version:/],
        [{ branch: "" }, /^branch:/],
        [{ commit: "HEAD" }, /^commit:/],
        [{ ranAt: "yesterday" }, /^ranAt:/],
        [{ depth: "deep" }, /^depth:/],
        [{ items: {} }, /^items:/],
        [{ items: [{ kind: "trace", path: "x", outcome: "passed" }] }, /^items\[0\]\.kind:/],
        [{ items: [{ kind: "screenshot", role: "during", path: "x", outcome: "captured" }] }, /^items\[0\]\.role:/],
        [{ items: [{ kind: "test", path: "x", outcome: "green" }] }, /^items\[0\]\.outcome:/],
        [{ items: [{ claim: "", kind: "test", path: "x", outcome: "passed" }] }, /^items\[0\]\.claim:/],
    ];
    for (const [patch, pattern] of cases) {
        const errors = validateManifest({ ...valid(), ...patch });
        assert.ok(errors.some((e) => pattern.test(e)), `${JSON.stringify(patch)} → ${errors.join("; ")}`);
    }
});

test("an unknown field is rejected at the top and on an item", () => {
    assert.ok(validateManifest({ ...valid(), runner: "xunit" }).includes("manifest: unknown field `runner`"));
    assert.ok(validateManifest({ ...valid(), items: [{ kind: "test", path: "x", outcome: "passed", level: "unit" }] }).includes("items[0]: unknown field `level`"));
});

test("an item path stays inside the manifest's folder", () => {
    for (const bad of ["/tmp/red.trx", "C:/evidence/red.trx", "../other/red.trx", "tests\\..\\..\\red.trx"]) {
        const errors = validateManifest({ ...valid(), items: [{ kind: "red-run", path: bad, outcome: "failed" }] });
        assert.ok(errors.some((e) => e.startsWith("items[0].path:")), bad);
    }
});

test("a non-object manifest is one error", () => {
    assert.deepEqual(validateManifest([]), ["manifest: must be a JSON object"]);
});

test("the JSON Schema carries the validator's value sets and required fields", () => {
    const item = schema.$defs.item;
    assert.equal(schema.properties.version.const, 1);
    assert.deepEqual(schema.properties.depth.enum, DEPTHS);
    assert.deepEqual(item.properties.kind.enum, KINDS);
    assert.deepEqual(item.properties.role.enum, ROLES);
    assert.deepEqual(item.properties.outcome.enum, OUTCOMES);
    assert.deepEqual(schema.required, ["version", "branch", "commit", "ranAt", "depth", "items"]);
    assert.deepEqual(item.required, ["kind", "path", "outcome"]);
    assert.deepEqual(Object.keys(item.properties), ["claim", "kind", "role", "path", "outcome"]);
    assert.equal(schema.additionalProperties, false);
    assert.equal(item.additionalProperties, false);
});

test("the command line exits 0 on a valid manifest and 1 on an invalid one", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "evidence-manifest-"));
    try {
        const good = path.join(dir, "good.json");
        const bad = path.join(dir, "bad.json");
        writeFileSync(good, JSON.stringify(valid()));
        writeFileSync(bad, JSON.stringify({ ...valid(), depth: "deep" }));
        const cli = path.join(here, "evidence-manifest.mjs");
        assert.equal(spawnSync(process.execPath, [cli, good]).status, 0);
        const run = spawnSync(process.execPath, [cli, bad], { encoding: "utf8" });
        assert.equal(run.status, 1);
        assert.match(run.stderr, /depth:/);
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
});
