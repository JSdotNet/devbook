#!/usr/bin/env node
// 039-no-derived-index — see MIGRATION.md.
//
//   node migrate.mjs --check              verify only; exit 1 while work remains
//   node migrate.mjs                      apply; a second run changes nothing
//   node migrate.mjs --remove-workflows   answer the ask: delete the two workflows
//   node migrate.mjs --keep-workflows     answer the ask: leave them for a person
//   node migrate.mjs --root ../other-repo
//
// Idempotent by construction: the one shape that must not be present is the
// `components.derived` stamp. While it is, every copy it lists that hashes to
// what landed or to any release devbook-derived shipped is deleted, a customized
// one is reported and left, the generated `_meta/` folders under `.devbook/`
// are deleted, and the entry goes last. The two workflows were edited on the
// way in, so they never hash to a release: each is an `ask`, and nothing is
// written until it is answered. With no entry left there is nothing to see.

import { createHash } from "node:crypto";
import { readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const STAMP = ".devbook/config.json";
const WORKFLOWS = [".github/workflows/devbook-meta-nightly.yml", ".github/workflows/devbook-meta-drift.yml"];

// Every hash a release of devbook-derived shipped for the copies it never edited on the way
// in, computed over its git history with the reconcile protocol's hash rules. A copy matching
// one is stale whatever its stamp says, since the stamp may predate the last refresh.
const SHIPPED = {
    "build/Update-DevbookIndex.ps1": [
        "sha256:7197737c0876d1d1738f0f26f24208c39d60ce1e73938f26bd3e2b6722cb8dfd",
        "sha256:8aea81ee9538ecea1796388e162625104904d66b9668ee361140ba25c38c1672",
        "sha256:798720ba0a81147bc9b54e5357b805985411a8897d5e9846cfaeeb788fc53711",
        "sha256:d1fbeda27b9b7e1d236fb4d5344603aacd427d53792d0ac195f2bc5d495a4fa6",
        "sha256:abc8292b31ee64a5bfd1664f8df0887b619d4fbe7435b9fd9211e9b69aa4d761",
        "sha256:38febea6ecc7b035d0c253e81323f0ace54832bb23f730711306b9d8bb244140",
        "sha256:d0ae1c38b56dfc076bc27744b6954421aaa378af434fcb15f6c57858ec32e8b1",
    ],
    ".agents/rules/devbook-derived-artifacts.md": [
        "sha256:44f308b664379c40bb408a0d00fe13215274c0c7464398329613d28653ea0f5f",
        "sha256:ead5a518d530eccf49031b73e1d4380c5e12686f14bf18118e97a81f9caf1df6",
        "sha256:f472c5ab7bd2ee1c92672d488c7a66125f4b7c2912b9d128fdcef218355a76a6",
        "sha256:764cb5a50808ff53e11bb6ca55aede7393edbf64e99311f0e77b79e8e71039f7",
        "sha256:72dd9b3019ec42143ce58ce2e660da4acbdc7a4989c1587e041e443d2350abb7",
        "sha256:a9415cb564f6bbfa114c1d426f99ee71db69e5cbe01f82181996a37a8a80dbb0",
        "sha256:2aca9a6ebdc3a441aef8c5f5c2f38efdf5ac0b2ee9a636ce2842dbde29422a7a",
        "sha256:a15c2e35c144bda1ff8cd651dd46d9daa7a7a2f16d5edaab5d003b7eefef030d",
        "sha256:4344c2e9f33ab4e9d953d4dc1db739b223fe6c070152b54f28c9b25b12bb056e",
        "sha256:3c078be754dfb1bbef5344d32bf855d4a71b873eac5478e451ffac826d90569c",
        "sha256:9c293961b06361cd59396ffd261503ce0343ea8f0230bbca0290c8c526fcb628",
        "sha256:e26ecd06566a1e7e102ea7164370f4afc6f28e6617fa380ad98644baeff67bb9",
    ],
    ".devbook/_tools/c4-render": [
        "sha256:204d188610ff3a966f2a1223c66844a1a2edf7b834deadbf1b81ca304eb766ec",
        "sha256:7b3157f2bee4f13ca07d6860c72c45ce70147f569c742835ab760a4788f86894",
        "sha256:b57294b39bba45f7bcbeabd6b5b40dbfe4ba9ad3e35d51243024e4b034bd3cd8",
        "sha256:4d2ea31c6d07ff189d9f065421287ee1ccc4a7adaa9b9c28460ed2da7acae2f7",
        "sha256:ca1c86a71641abc65be6a444e61d4636b3be91506aba853957622c411d95927f",
    ],
};

const SECTION = /^AGENTS\.md#(.+)$/;

const lf = (text) => text.replace(/\r\n/g, "\n");
const sha = (text) => `sha256:${createHash("sha256").update(text, "utf8").digest("hex")}`;

async function exists(absPath) {
    try {
        return await stat(absPath);
    } catch {
        return null;
    }
}

/** Every file under a folder, as sorted POSIX relative paths. */
async function walk(dir, rel = "") {
    const out = [];
    for (const entry of await readdir(path.join(dir, rel), { withFileTypes: true })) {
        const child = rel ? `${rel}/${entry.name}` : entry.name;
        if (entry.isDirectory()) out.push(...(await walk(dir, child)));
        else out.push(child);
    }
    return out;
}

/** The reconcile protocol's hash of a file or a folder. */
export async function hashPath(absPath) {
    const info = await exists(absPath);
    if (!info) return null;
    if (!info.isDirectory()) return sha(lf(await readFile(absPath, "utf8")));
    const files = (await walk(absPath)).sort();
    let joined = "";
    for (const rel of files) joined += `${rel}\n${lf(await readFile(path.join(absPath, rel), "utf8"))}\n`;
    return sha(joined);
}

/** The section's lines, its hash, and AGENTS.md without it; null when the markers are absent. */
export function cutSection(text, name) {
    const lines = lf(text).split("\n");
    const begin = lines.findIndex((l) => l.trim() === `<!-- ${name}:begin -->`);
    const end = lines.findIndex((l, i) => i > begin && l.trim() === `<!-- ${name}:end -->`);
    if (begin === -1 || end === -1) return null;
    const hash = sha(lines.slice(begin + 1, end).join("\n") + "\n");
    const from = begin > 0 && lines[begin - 1] === "" ? begin - 1 : begin;
    return { hash, rest: [...lines.slice(0, from), ...lines.slice(end + 1)].join("\n") };
}

/** Every `_meta/` folder under `.devbook/`, outside `_tools/`. */
async function metaFolders(root) {
    const base = path.join(root, ".devbook");
    if (!(await exists(base))) return [];
    const found = [];
    const visit = async (rel) => {
        for (const entry of await readdir(path.join(base, rel), { withFileTypes: true })) {
            if (!entry.isDirectory()) continue;
            const child = rel ? `${rel}/${entry.name}` : entry.name;
            if (entry.name === "_meta") found.push(`.devbook/${child}`);
            else if (entry.name !== "_tools" && !entry.name.startsWith(".")) await visit(child);
        }
    };
    await visit("");
    return found.sort();
}

/** A materialized key resolved inside the root, or null for one that escapes it. */
function inside(root, key) {
    const abs = path.resolve(root, key);
    const rel = path.relative(root, abs);
    return rel && !rel.startsWith("..") && !path.isAbsolute(rel) ? abs : null;
}

/**
 * What the run would do: `remove`, `left`, `ask`, and `meta` lists, or null when there is no
 * stamp. `workflows` is `"remove"`, `"keep"`, or null for not answered yet.
 */
export async function plan(root, workflows = null) {
    const stampFile = path.join(root, STAMP);
    if (!(await exists(stampFile))) return null;
    const raw = await readFile(stampFile, "utf8");
    const config = JSON.parse(raw);
    const derived = config?.components?.derived;
    if (!derived) return null;
    const remove = [];
    const left = [];
    const ask = [];
    const entries = { ...derived.materialized };
    for (const workflow of WORKFLOWS) entries[workflow] ??= { hash: null };
    // A copy a release landed unstamped is still found by its shipped hash.
    for (const key of Object.keys(SHIPPED)) entries[key] ??= { hash: null };
    for (const [key, entry] of Object.entries(entries)) {
        const section = SECTION.exec(key);
        if (section) {
            const file = path.join(root, "AGENTS.md");
            const cut = (await exists(file)) ? cutSection(await readFile(file, "utf8"), section[1]) : null;
            if (!cut) continue;
            if (entry.managed !== false && cut.hash === entry.hash) remove.push(key);
            else left.push(key);
            continue;
        }
        const abs = inside(root, key);
        if (!abs) {
            left.push(key);
            continue;
        }
        const hash = await hashPath(abs);
        if (hash === null) continue;
        const stale = entry.managed !== false && (hash === entry.hash || (SHIPPED[key] ?? []).includes(hash));
        if (stale) remove.push(key);
        else if (!WORKFLOWS.includes(key)) left.push(key);
        else if (workflows === "remove") remove.push(key);
        else if (workflows === "keep") left.push(key);
        else ask.push(key);
    }
    return { raw, config, remove, left, ask, meta: await metaFolders(root) };
}

export async function apply(root, work) {
    for (const key of work.remove) {
        const section = SECTION.exec(key);
        if (section) {
            const file = path.join(root, "AGENTS.md");
            const raw = await readFile(file, "utf8");
            const eol = raw.includes("\r\n") ? "\r\n" : "\n";
            const { rest } = cutSection(raw, section[1]);
            await writeFile(file, eol === "\n" ? rest : rest.replace(/\n/g, eol), "utf8");
        } else {
            await rm(inside(root, key), { recursive: true, force: true });
        }
    }
    for (const folder of work.meta) await rm(path.join(root, folder), { recursive: true, force: true });
    const eol = work.raw.includes("\r\n") ? "\r\n" : "\n";
    delete work.config.components.derived;
    const text = JSON.stringify(work.config, null, 2) + "\n";
    await writeFile(path.join(root, STAMP), eol === "\n" ? text : text.replace(/\n/g, eol), "utf8");
}

async function main() {
    const args = process.argv.slice(2);
    const rootIndex = args.indexOf("--root");
    const root = path.resolve(rootIndex !== -1 ? args[rootIndex + 1] : process.cwd());
    const workflows = args.includes("--remove-workflows") ? "remove" : args.includes("--keep-workflows") ? "keep" : null;
    const work = await plan(root, workflows);
    if (!work) {
        console.log("039-no-derived-index: no components.derived stamp; nothing to do.");
        return 0;
    }
    for (const key of work.remove) console.log(`remove: ${key}`);
    for (const folder of work.meta) console.log(`remove: ${folder}/`);
    for (const key of work.left) console.log(`left: ${key} — customized since devbook-derived landed it; nothing reads it now, delete it by hand`);
    for (const key of work.ask) {
        console.log(`ask: ${key} was edited when devbook-derived landed it and runs a refresh nothing ships now; delete it? --remove-workflows | --keep-workflows`);
    }
    console.log("remove: components.derived from .devbook/config.json");
    if (args.includes("--check")) return 1;
    if (work.ask.length) {
        console.log("039-no-derived-index: stopped at the ask above; nothing written.");
        return 0;
    }
    await apply(root, work);
    console.log("039-no-derived-index: applied.");
    return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    main().then((code) => process.exit(code), (error) => {
        console.error(error.message);
        process.exit(2);
    });
}
