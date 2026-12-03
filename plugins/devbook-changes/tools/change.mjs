#!/usr/bin/env node
// change.mjs — the change lane's one tool: a pending change to the devbook,
// held as future-state copies of the chapters it touches, kept current with
// main by a three-way merge, and landed the same way.
//
//   node .devbook/_tools/devbook-changes/change.mjs new <name> [--category feature]
//   ... copy <name> <.devbook/path>...   copy live chapters into the change to edit them
//   ... list                             every open change, how far main moved, conflicts
//   ... diff <name>                      each copy against its live chapter
//   ... check [<name>]                   shape, conflict markers, the chapter lint; exit 1 on an error
//   ... rebase <name>                    carry main's edits into the copies, move base to HEAD
//   ... land <name>                      merge every copy into .devbook/, delete the folder
//   ... import-openspec [<name>]         turn an openspec/changes/<name>/ into a change here
//   ... --root <dir>                     the repository, the working directory by default
//
// A change is `.devbook/changes/<name>/`: `change.md` (why, scope, category,
// and `base`, the commit the copies were taken from), `solution.md`, `plan.md`,
// and one copy per devbook file it changes at that file's path below
// `.devbook/`. The shape is the `devbook-change-lane` rule's; this file only
// implements it. The merge is git's own `merge-file`, with the chapter at
// `base` as the common ancestor, so an edit main made since — a rename, a prose
// pass, a migration — flows into the copy and only a true overlap conflicts.
//
// The chapter lint is devbook's: `validateDocument` from the repository's
// vendored `.devbook/_tools/devbook-meta/metadata.mjs`, which reports a copy's
// error only when the live chapter does not already have it.
//
// Dependency-free ESM against node: built-ins, like everything else here.

import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const DEVBOOK = ".devbook";
export const CHANGES = `${DEVBOOK}/changes`;
export const OWN_FILES = ["change.md", "solution.md", "plan.md"];
export const FOLDERS = ["arc42", "domain", "tech", "design", "ai"];
export const CATEGORIES = ["feature", "behaviour-change", "defect"];
const NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MARKER = /^(<{7} |={7}$|>{7} |\|{7} )/m;
const DEMO = /^domain\/[^/]+\/(?:[^/]+\.)?demo\.html$/;

// ---------------------------------------------------------------- git and files

function git(root, args, input) {
    const run = spawnSync("git", args, { cwd: root, encoding: "utf8", input, maxBuffer: 64 * 1024 * 1024 });
    if (run.error) throw run.error;
    return run;
}

export function headSha(root) {
    const run = git(root, ["rev-parse", "HEAD"]);
    if (run.status !== 0) throw new Error("not a git repository with a commit: a change needs a base commit");
    return run.stdout.trim();
}

function commitExists(root, sha) {
    return !!sha && git(root, ["cat-file", "-e", `${sha}^{commit}`]).status === 0;
}

/** A file's text at a commit, LF, or null when the commit does not hold it. */
export function showAt(root, sha, rel) {
    const run = git(root, ["show", `${sha}:${rel}`]);
    return run.status === 0 ? lf(run.stdout) : null;
}

const lf = (text) => text.replace(/\r\n/g, "\n");

function readText(file) {
    try {
        return lf(readFileSync(file, "utf8"));
    } catch {
        return null;
    }
}

/** Write LF text, keeping the line ending the file at that path already uses. */
function writeText(file, text) {
    const old = existsSync(file) ? readFileSync(file, "utf8") : "";
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, old.includes("\r\n") ? text.replace(/\n/g, "\r\n") : text);
}

/** Three-way merge with git merge-file: `ours` is the change's copy, `theirs` main's chapter. */
export function merge3(root, ours, base, theirs) {
    const dir = mkdtempSync(path.join(os.tmpdir(), "devbook-change-"));
    try {
        const [o, b, t] = ["change", "base", "main"].map((n) => path.join(dir, n));
        writeFileSync(o, ours);
        writeFileSync(b, base);
        writeFileSync(t, theirs);
        const run = git(root, ["merge-file", "-p", "-L", "change", "-L", "base", "-L", "main", o, b, t]);
        if (run.status < 0 || run.status === null) throw new Error(`git merge-file failed: ${run.stderr}`);
        return { text: lf(run.stdout), conflicts: run.status };
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
}

function walk(dir, prefix = "") {
    const out = [];
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
        if (entry.isDirectory()) out.push(...walk(path.join(dir, entry.name), rel));
        else if (entry.isFile()) out.push(rel);
    }
    return out.sort();
}

// ---------------------------------------------------------------- change.md

/** The fields of change.md's first meta block, lists parsed as JSON arrays. */
export function readMeta(text) {
    const match = /^```meta\s*\n([\s\S]*?)\n```/m.exec(text ?? "");
    if (!match) return null;
    const meta = {};
    for (const line of match[1].split("\n")) {
        const idx = line.indexOf(":");
        if (idx === -1) continue;
        const key = line.slice(0, idx).trim();
        let value = line.slice(idx + 1).trim();
        if (value.startsWith("[")) {
            try {
                value = JSON.parse(value);
            } catch {
                value = value.slice(1, -1).split(",").map((v) => v.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
            }
        }
        meta[key] = value;
    }
    return meta;
}

/** Set one field in change.md's first meta block, keeping every other line. */
export function setMetaField(text, key, value) {
    const match = /^```meta\s*\n([\s\S]*?)\n```/m.exec(text);
    if (!match) throw new Error("change.md has no meta block");
    const lines = match[1].split("\n");
    const at = lines.findIndex((l) => l.trim().startsWith(`${key}:`));
    if (at === -1) lines.push(`${key}: ${value}`);
    else lines[at] = `${key}: ${value}`;
    return text.slice(0, match.index) + "```meta\n" + lines.join("\n") + "\n```" + text.slice(match.index + match[0].length);
}

// ---------------------------------------------------------------- reading a change

export function changeNames(root) {
    const dir = path.join(root, CHANGES);
    if (!existsSync(dir)) return [];
    return readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();
}

/** A change's files: its meta, its copies with their targets, and what it removes. */
export function readChange(root, name) {
    const dir = path.join(root, CHANGES, name);
    if (!existsSync(dir) || !statSync(dir).isDirectory()) throw new Error(`no change ${CHANGES}/${name}/`);
    const changeText = readText(path.join(dir, "change.md"));
    const meta = readMeta(changeText) ?? {};
    const copies = [];
    const strays = [];
    for (const rel of walk(dir)) {
        if (OWN_FILES.includes(rel)) continue;
        const folder = rel.split("/")[0];
        const shaped = FOLDERS.includes(folder) && (rel.endsWith(".md") || DEMO.test(rel));
        if (shaped) copies.push({ rel, file: path.join(dir, rel), target: `${DEVBOOK}/${rel}` });
        else strays.push(rel);
    }
    const removes = [].concat(meta.removes ?? []).map((p) => String(p).replace(/\\/g, "/"));
    return { name, dir, changeText, meta, copies, strays, removes };
}

// ---------------------------------------------------------------- the chapter lint

async function loadLint(root, metaDir) {
    const file = path.join(metaDir ?? path.join(root, DEVBOOK, "_tools", "devbook-meta"), "metadata.mjs");
    if (!existsSync(file)) return null;
    const mod = await import(pathToFileURL(file).href);
    return typeof mod.validateDocument === "function" ? mod.validateDocument : null;
}

const unlined = (m) => m.replace(/\(line \d+\)/g, "").replace(/line \d+/g, "");

// ---------------------------------------------------------------- commands

export function newChange(root, name, { category = "feature" } = {}) {
    if (!NAME.test(name)) throw new Error(`"${name}" is not a kebab-case change name`);
    if (!CATEGORIES.includes(category)) throw new Error(`category must be one of ${CATEGORIES.join(", ")}`);
    const dir = path.join(root, CHANGES, name);
    if (existsSync(dir)) throw new Error(`${CHANGES}/${name}/ already exists`);
    const base = headSha(root);
    const title = name.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());
    writeText(path.join(dir, "change.md"),
        `# ${title}\n\n\`\`\`meta\ntype: change\ncategory: ${category}\nbase: ${base}\n\`\`\`\n\n## Why\n\n<!-- The problem or the opportunity, and why now. -->\n\n## Scope\n\n<!-- What changes and what does not. -->\n`);
    writeText(path.join(dir, "solution.md"),
        `# Solution\n\n## Load first\n\n<!-- The chapters a builder loads beyond the copies, by address, and why each matters. -->\n\n## Approach\n\n<!-- Order, structure, and the trade-offs taken. No decision: a decision is a copy of its record. -->\n`);
    writeText(path.join(dir, "plan.md"),
        `# ${title}\n\`plan +${name} devbook:${CHANGES}/${name}/change.md\`\n`);
    return [`created ${CHANGES}/${name}/ at base ${base.slice(0, 12)}`];
}

export function copyIntoChange(root, name, targets) {
    const change = readChange(root, name);
    const out = [];
    for (const raw of targets) {
        const target = raw.replace(/\\/g, "/").replace(/^\.\//, "");
        const rel = target.startsWith(`${DEVBOOK}/`) ? target.slice(DEVBOOK.length + 1) : null;
        if (!rel || !FOLDERS.includes(rel.split("/")[0])) throw new Error(`${raw} is not a chapter under ${DEVBOOK}/<${FOLDERS.join("|")}>/`);
        const text = readText(path.join(root, target));
        if (text === null) throw new Error(`${target} does not exist: write a new chapter straight into the change`);
        const file = path.join(change.dir, rel);
        if (existsSync(file)) throw new Error(`${CHANGES}/${name}/${rel} already exists`);
        writeText(file, text);
        out.push(`copied  ${target}`);
    }
    return out;
}

/** Every finding for one change: { severity, file, message }. */
export async function checkChange(root, name, { metaDir } = {}) {
    const change = readChange(root, name);
    const issues = [];
    const add = (severity, file, message) => issues.push({ severity, file, message });
    const where = `${CHANGES}/${name}`;
    if (!NAME.test(name)) add("error", where, "the folder name is not kebab-case");
    if (change.changeText === null) add("error", `${where}/change.md`, "missing");
    else {
        const m = change.meta;
        if (m.type !== "change") add("error", `${where}/change.md`, "the meta block needs `type: change`");
        if (!CATEGORIES.includes(m.category)) add("error", `${where}/change.md`, `\`category\` must be one of ${CATEGORIES.join(", ")}`);
        if (!commitExists(root, m.base)) add("error", `${where}/change.md`, `\`base\` ${m.base ?? "(none)"} is not a commit here: the three-way merge has no ancestor (fetch the history, or rebase from a full clone)`);
    }
    for (const stray of change.strays) add("error", `${where}/${stray}`, `not a copy of a chapter under ${DEVBOOK}/<${FOLDERS.join("|")}>/ and not one of ${OWN_FILES.join(", ")}`);
    if (!change.copies.length && !change.removes.length) add("warning", where, "changes no chapter yet");

    const lint = await loadLint(root, metaDir);
    if (!lint) add("warning", where, `the chapter lint was skipped: no ${DEVBOOK}/_tools/devbook-meta/metadata.mjs`);
    const base = commitExists(root, change.meta.base) ? change.meta.base : null;
    let moved = 0;
    for (const copy of change.copies) {
        const text = readText(copy.file);
        const shown = `${where}/${copy.rel}`;
        if (MARKER.test(text)) {
            add("error", shown, "holds conflict markers from a rebase: resolve them in the copy");
            continue;
        }
        const live = readText(path.join(root, copy.target));
        if (base && live !== null && showAt(root, base, copy.target) !== live) moved++;
        if (lint && copy.rel.endsWith(".md")) {
            const before = new Set(live === null ? [] : lint(copy.target, live).filter((i) => i.severity === "error").map((i) => unlined(i.message)));
            for (const issue of lint(copy.target, text)) {
                if (issue.severity === "error" && !before.has(unlined(issue.message))) add("error", shown, issue.message);
            }
        }
    }
    for (const target of change.removes) {
        if (!target.startsWith(`${DEVBOOK}/`)) add("error", `${where}/change.md`, `\`removes\` names ${target}, which is not under ${DEVBOOK}/`);
        else if (!existsSync(path.join(root, target))) add("warning", `${where}/change.md`, `\`removes\` names ${target}, which main no longer has`);
        if (change.copies.some((c) => c.target === target)) add("error", `${where}/change.md`, `${target} is both removed and copied`);
    }
    if (moved) add("info", where, `${moved} chapter(s) moved on main since base: run rebase`);
    return issues;
}

/** One copy merged against main: { text, conflicts, structural } — nothing written. */
function mergeCopy(root, base, copy) {
    const ours = readText(copy.file);
    const ancestor = base ? showAt(root, base, copy.target) : null;
    const theirs = readText(path.join(root, copy.target));
    if (ancestor === null && theirs === null) return { text: ours, conflicts: 0 }; // a file the change adds
    if (ancestor !== null && theirs === null) return { text: ours, conflicts: 0, structural: `${copy.target} was removed on main since base` };
    if (ancestor === theirs) return { text: ours, conflicts: 0 };
    return merge3(root, ours, ancestor ?? "", theirs);
}

export function rebaseChange(root, name) {
    const change = readChange(root, name);
    const base = change.meta.base;
    if (!commitExists(root, base)) throw new Error(`base ${base ?? "(none)"} is not a commit here`);
    const head = headSha(root);
    const dirty = change.copies.filter((c) => readText(path.join(root, c.target)) !== showAt(root, head, c.target));
    if (dirty.length) throw new Error(`commit or discard the uncommitted edits to ${dirty.map((c) => c.target).join(", ")} first: base moves to HEAD`);
    const out = [];
    let structural = 0;
    let conflicts = 0;
    for (const copy of change.copies) {
        const result = mergeCopy(root, base, copy);
        if (result.structural) {
            structural++;
            out.push(`conflict ${CHANGES}/${name}/${copy.rel}: ${result.structural}; keep it as a new file or delete the copy`);
            continue;
        }
        if (result.text !== readText(copy.file)) {
            writeText(copy.file, result.text);
            out.push(`${result.conflicts ? "conflict" : "merged "} ${CHANGES}/${name}/${copy.rel}${result.conflicts ? ` — ${result.conflicts} conflict(s), markers written` : ""}`);
        }
        conflicts += result.conflicts;
    }
    if (structural) out.push(`base stays ${base.slice(0, 12)} until the removed chapters are settled`);
    else if (base !== head) {
        writeText(path.join(change.dir, "change.md"), setMetaField(change.changeText, "base", head));
        out.push(`base    ${base.slice(0, 12)} → ${head.slice(0, 12)}`);
    } else out.push("base is HEAD already");
    return { lines: out, conflicts: conflicts + structural };
}

export async function landChange(root, name, opts = {}) {
    const errors = (await checkChange(root, name, opts)).filter((i) => i.severity === "error");
    if (errors.length) return { landed: false, lines: errors.map((i) => `error   ${i.file}: ${i.message}`) };
    const change = readChange(root, name);
    const results = [];
    for (const copy of change.copies) {
        const result = mergeCopy(root, change.meta.base, copy);
        if (result.conflicts || result.structural) {
            return { landed: false, lines: [`refused ${copy.target} conflicts with main: run rebase, resolve, and land again. Nothing was written.`] };
        }
        results.push({ copy, text: result.text });
    }
    const out = [];
    for (const { copy, text } of results) {
        const existed = existsSync(path.join(root, copy.target));
        writeText(path.join(root, copy.target), text);
        out.push(`${existed ? "merged " : "added  "} ${copy.target}`);
    }
    for (const target of change.removes) {
        if (existsSync(path.join(root, target))) {
            rmSync(path.join(root, target), { force: true });
            out.push(`removed ${target}`);
        }
    }
    rmSync(change.dir, { recursive: true, force: true });
    out.push(`deleted ${CHANGES}/${name}/`);
    return { landed: true, lines: out };
}

export function diffChange(root, name) {
    const change = readChange(root, name);
    const parts = [];
    for (const copy of change.copies) {
        const live = path.join(root, copy.target);
        const run = git(root, ["diff", "--no-index", "--no-color", "--", existsSync(live) ? copy.target : "/dev/null", path.relative(root, copy.file).replace(/\\/g, "/")]);
        if (run.stdout.trim()) parts.push(lf(run.stdout).trimEnd());
    }
    for (const target of change.removes) parts.push(`removes ${target}`);
    return parts.join("\n\n");
}

export async function listChanges(root, opts = {}) {
    const rows = [];
    for (const name of changeNames(root)) {
        const change = readChange(root, name);
        const issues = await checkChange(root, name, opts);
        const added = change.copies.filter((c) => !existsSync(path.join(root, c.target))).length;
        rows.push({
            name,
            category: change.meta.category ?? "?",
            base: String(change.meta.base ?? "?").slice(0, 12),
            modified: change.copies.length - added,
            added,
            removed: change.removes.length,
            errors: issues.filter((i) => i.severity === "error").length,
            moved: issues.some((i) => /moved on main/.test(i.message)),
        });
    }
    return rows;
}

/**
 * Turn openspec/changes/<name>/ into .devbook/changes/<name>/ with devbook's own
 * delta merge, from the repository's vendored delta.mjs: each delta's merged
 * result becomes a copy, a removed file a `removes` entry, a demo a copy.
 * proposal.md becomes change.md with `base` set to HEAD, solution.md and
 * tasks.md are carried as they are — tasks.md is the plan to rewrite. The
 * openspec folder is left alone.
 */
export async function importOpenspec(root, name, { metaDir } = {}) {
    const file = path.join(metaDir ?? path.join(root, DEVBOOK, "_tools", "devbook-meta"), "delta.mjs");
    if (!existsSync(file)) throw new Error(`no ${DEVBOOK}/_tools/devbook-meta/delta.mjs to merge the deltas with: run devbook:update first`);
    const { checkDelta } = await import(pathToFileURL(file).href);
    const src = `openspec/changes/${name}`;
    const from = path.join(root, src);
    if (!existsSync(from)) throw new Error(`no ${src}/`);
    const dir = path.join(root, CHANGES, name);
    if (existsSync(dir)) throw new Error(`${CHANGES}/${name}/ already exists`);
    const base = headSha(root);
    const writes = [];
    const removes = [];
    const out = [];
    const deltaDir = path.join(from, "devbook-delta");
    for (const rel of existsSync(deltaDir) ? walk(deltaDir) : []) {
        const text = readFileSync(path.join(deltaDir, rel), "utf8");
        if (rel.endsWith(".html")) {
            writes.push([rel, lf(text)]);
            continue;
        }
        const result = await checkDelta(root, `${src}/devbook-delta/${rel}`, text);
        const errors = result.issues.filter((i) => i.severity === "error");
        if (errors.length) throw new Error(`${src}/devbook-delta/${rel} does not merge: ${errors.map((e) => e.message).join("; ")}`);
        if (result.placeholder) continue;
        if (result.removesFile) removes.push(`${DEVBOOK}/${rel}`);
        else writes.push([rel, lf(result.merged)]);
    }
    let proposal = readText(path.join(from, "proposal.md")) ?? `# ${name}\n\n\`\`\`meta\ntype: change\ncategory: feature\n\`\`\`\n`;
    proposal = setMetaField(proposal, "base", base);
    if (removes.length) proposal = setMetaField(proposal, "removes", JSON.stringify(removes));
    writeText(path.join(dir, "change.md"), proposal);
    for (const own of ["solution.md", "tasks.md"]) {
        const text = readText(path.join(from, own));
        if (text !== null) writeText(path.join(dir, own), text);
    }
    for (const [rel, text] of writes) {
        writeText(path.join(dir, rel), text);
        out.push(`copy    ${CHANGES}/${name}/${rel}`);
    }
    for (const target of removes) out.push(`removes ${target}`);
    out.unshift(`imported ${src}/ as ${CHANGES}/${name}/ at base ${base.slice(0, 12)}`);
    if (existsSync(path.join(dir, "tasks.md"))) out.push(`tasks.md carried as it is: rewrite it as plan.md, then delete it`);
    return out;
}

export function openspecNames(root) {
    const dir = path.join(root, "openspec", "changes");
    if (!existsSync(dir)) return [];
    return readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory() && e.name !== "archive").map((e) => e.name).sort();
}

// ---------------------------------------------------------------- CLI

function usage() {
    return "usage: change.mjs new <name> [--category <c>] | copy <name> <path>... | list | diff <name> | check [<name>] | rebase <name> | land <name> | import-openspec [<name>]  [--root <dir>]";
}

async function main(argv) {
    const args = [...argv];
    const take = (flag) => {
        const at = args.indexOf(flag);
        if (at === -1) return null;
        const value = args[at + 1];
        args.splice(at, 2);
        return value;
    };
    const root = path.resolve(take("--root") ?? process.cwd());
    const category = take("--category") ?? undefined;
    const [command, name, ...rest] = args;
    const print = (lines) => lines.forEach((l) => console.log(l));
    switch (command) {
        case "new":
            print(newChange(root, name, { category }));
            return 0;
        case "copy":
            print(copyIntoChange(root, name, rest));
            return 0;
        case "list": {
            const rows = await listChanges(root);
            if (!rows.length) console.log(`no open change under ${CHANGES}/`);
            for (const r of rows) {
                console.log(`${r.name}  ${r.category}  base ${r.base}  ${r.modified} modified, ${r.added} added, ${r.removed} removed${r.moved ? "  main moved: rebase" : ""}${r.errors ? `  ${r.errors} error(s)` : ""}`);
            }
            return rows.some((r) => r.errors) ? 1 : 0;
        }
        case "diff":
            console.log(diffChange(root, name));
            return 0;
        case "check": {
            let failed = false;
            for (const each of name ? [name] : changeNames(root)) {
                const issues = await checkChange(root, each);
                for (const i of issues) console.log(`${i.severity.padEnd(7)} ${i.file}: ${i.message}`);
                if (!issues.length) console.log(`ok      ${CHANGES}/${each}/`);
                failed ||= issues.some((i) => i.severity === "error");
            }
            return failed ? 1 : 0;
        }
        case "rebase": {
            const { lines, conflicts } = rebaseChange(root, name);
            print(lines);
            return conflicts ? 1 : 0;
        }
        case "land": {
            const { landed, lines } = await landChange(root, name);
            print(lines);
            return landed ? 0 : 1;
        }
        case "import-openspec":
            for (const each of name ? [name] : openspecNames(root)) print(await importOpenspec(root, each));
            return 0;
        default:
            console.error(usage());
            return 2;
    }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    main(process.argv.slice(2)).then(
        (code) => process.exit(code),
        (error) => {
            console.error(`error: ${error.message}`);
            process.exit(1);
        },
    );
}
