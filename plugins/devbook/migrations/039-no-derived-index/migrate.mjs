#!/usr/bin/env node
// 039-no-derived-index — see MIGRATION.md.
//
//   node migrate.mjs --check   verify only; exit 1 while work remains
//   node migrate.mjs           apply; a second run changes nothing
//   node migrate.mjs --root ../other-repo
//
// Idempotent by construction: the one shape that must not be present is the
// `components.derived` stamp. While it is, every copy it lists that still
// hashes to what landed is deleted, a customized one is reported and left, the
// generated `_meta/` folders under `.devbook/` are deleted, and the entry goes
// last. With no entry left the migration has nothing to see.

import { createHash } from "node:crypto";
import { readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const STAMP = ".devbook/config.json";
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

/** What the run would do: `remove`, `left`, and `meta` lists, or null when there is no stamp. */
export async function plan(root) {
    const stampFile = path.join(root, STAMP);
    if (!(await exists(stampFile))) return null;
    const raw = await readFile(stampFile, "utf8");
    const config = JSON.parse(raw);
    const derived = config?.components?.derived;
    if (!derived) return null;
    const remove = [];
    const left = [];
    for (const [key, entry] of Object.entries(derived.materialized ?? {})) {
        const section = SECTION.exec(key);
        if (section) {
            const file = path.join(root, "AGENTS.md");
            const cut = (await exists(file)) ? cutSection(await readFile(file, "utf8"), section[1]) : null;
            if (!cut) continue;
            if (entry.managed !== false && cut.hash === entry.hash) remove.push(key);
            else left.push(key);
            continue;
        }
        const hash = await hashPath(path.join(root, key));
        if (hash === null) continue;
        if (entry.managed !== false && hash === entry.hash) remove.push(key);
        else left.push(key);
    }
    return { raw, config, remove, left, meta: await metaFolders(root) };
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
            await rm(path.join(root, key), { recursive: true, force: true });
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
    const work = await plan(root);
    if (!work) {
        console.log("039-no-derived-index: no components.derived stamp; nothing to do.");
        return 0;
    }
    for (const key of work.remove) console.log(`remove: ${key}`);
    for (const folder of work.meta) console.log(`remove: ${folder}/`);
    for (const key of work.left) console.log(`left: ${key} — customized since devbook-derived landed it; nothing reads it now, delete it by hand`);
    console.log("remove: components.derived from .devbook/config.json");
    if (args.includes("--check")) return 1;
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
