#!/usr/bin/env node
// 040-c4-procedures — see MIGRATION.md.
//
//   node migrate.mjs --check   verify only; exit 1 while work remains
//   node migrate.mjs           apply; a second run changes nothing
//   node migrate.mjs --root ../other-repo
//
// Idempotent by construction: the shape that must not be present is a generated C4 level
// — `containers.dsl`, `components.dsl`, or `code.dsl` under `.devbook/arc42/c4/generated/` —
// whose procedure is not in `components.devbook.procedures.adopted` or has no recipe at
// `.agents/skills/c4-<level>.md`. For each, a missing recipe is written naming the
// app-defaults skill of the same name, the recipe is stamped as the repository's own, and
// the level is adopted. A level with no generated file is left for a person to adopt.

import { createHash } from "node:crypto";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const STAMP = ".devbook/config.json";
const GENERATED = ".devbook/arc42/c4/generated";

/** Each level: the file the old generator wrote, and the recipe's Source section. */
export const LEVELS = {
    "c4-containers": {
        file: "containers.dsl",
        source: [
            "Invoke `app-defaults:c4-containers`, which starts its own isolated instance of the Aspire",
            "AppHost, reads its resources and references, and stops it. The mapping it reads is",
            "`.devbook/arc42/c4/aspire-map.json`. When that skill is not in the skill list, skip this level",
            "and say `app-defaults` is not installed.",
        ],
    },
    "c4-components": {
        file: "components.dsl",
        source: [
            "Invoke `app-defaults:c4-components`, which reads every `.csproj` with no build against each",
            "building block's `c4` and `code`; a project's `<Description>` and `<C4Tags>` are its",
            "component's description and tags. When that skill is not in the skill list, skip this level",
            "and say `app-defaults` is not installed.",
        ],
    },
    "c4-code": {
        file: "code.dsl",
        source: [
            "Invoke `app-defaults:c4-code` over the solution, restored first, with the domain markers",
            "`IAggregateRoot`, `IEntity`, `IValueObject`, and `IDomainEvent` unless this repository names",
            "its own. When that skill is not in the skill list, skip this level and say `app-defaults` is",
            "not installed.",
        ],
    },
};

const lf = (text) => text.replace(/\r\n/g, "\n");
export const hash = (text) => `sha256:${createHash("sha256").update(lf(text), "utf8").digest("hex")}`;

async function exists(absPath) {
    try { await stat(absPath); return true; } catch { return false; }
}

/** The seed with its Source section replaced by the app-defaults recipe. */
export async function recipe(name) {
    const seed = lf(await readFile(path.join(HERE, "..", "..", "assets", "procedures", "skills", `${name}.md`), "utf8"));
    const body = `## Source\n\n${LEVELS[name].source.join("\n")}\n\n## Writes`;
    const out = seed.replace(/## Source\n[\s\S]*?\n## Writes/, body);
    if (out === seed) throw new Error(`${name}: the seed has no Source section to replace`);
    return out;
}

/** The span of the value of key `key` directly inside the object opening at `open`. */
function valueSpan(text, open, key) {
    let depth = 0, inString = false, start = -1;
    for (let i = open; i < text.length; i++) {
        const c = text[i];
        if (inString) {
            if (c === "\\") i++;
            else if (c === '"') inString = false;
            continue;
        }
        if (c === '"') {
            if (depth === 1 && text.startsWith(`"${key}"`, i) && /^\s*:/.test(text.slice(i + key.length + 2))) {
                start = text.indexOf(":", i + key.length + 2) + 1;
                while (/\s/.test(text[start])) start++;
                break;
            }
            inString = true;
        } else if (c === "{" || c === "[") depth++;
        else if (c === "}" || c === "]") depth--;
    }
    if (start < 0) return null;
    depth = 0; inString = false;
    for (let i = start; i < text.length; i++) {
        const c = text[i];
        if (inString) { if (c === "\\") i++; else if (c === '"') inString = false; continue; }
        if (c === '"') inString = true;
        else if (c === "{" || c === "[") depth++;
        else if ((c === "}" || c === "]") && --depth === 0) return [start, i + 1];
    }
    return null;
}

/** Replaces `components.devbook` in the stamp text, leaving every other byte alone. */
function replaceDevbook(text, entry) {
    const components = valueSpan(text, text.indexOf("{"), "components");
    const span = components && valueSpan(text, components[0], "devbook");
    if (!span) throw new Error(`${STAMP}: no components.devbook entry`);
    const lineStart = text.lastIndexOf("\n", span[0]) + 1;
    const indent = /^[ \t]*/.exec(text.slice(lineStart))[0];
    const rendered = JSON.stringify(entry, null, 2)
        .replace(/\[\n\s*("[^"\n]*"(?:,\n\s*"[^"\n]*")*)\n\s*\]/g, (_, items) => `[${items.split(/,\n\s*/).join(", ")}]`)
        .split("\n").join(`\n${indent}`);
    return text.slice(0, span[0]) + rendered + text.slice(span[1]);
}

export async function plan(root) {
    const abs = (rel) => path.join(root, rel);
    if (!(await exists(abs(STAMP)))) return { work: [], stamp: null };
    const raw = await readFile(abs(STAMP), "utf8");
    const entry = JSON.parse(raw).components?.devbook;
    if (!entry || !(entry.adopted ?? []).includes("arc42")) return { work: [], stamp: null };

    const adopted = entry.procedures?.adopted ?? [];
    const work = [];
    for (const [name, level] of Object.entries(LEVELS)) {
        if (!(await exists(abs(`${GENERATED}/${level.file}`)))) continue;
        const body = `.agents/skills/${name}.md`;
        const hasBody = await exists(abs(body));
        if (adopted.includes(name) && hasBody) continue;
        work.push({ name, body, write: !hasBody, adopt: !adopted.includes(name) });
    }
    return { work, stamp: { raw, entry } };
}

async function main() {
    const args = process.argv.slice(2);
    const checkOnly = args.includes("--check");
    const rootIndex = args.indexOf("--root");
    const root = path.resolve(rootIndex !== -1 ? args[rootIndex + 1] : process.cwd());
    const abs = (rel) => path.join(root, rel);

    const { work, stamp } = await plan(root);
    if (!work.length) { console.log("040-c4-procedures: nothing to do."); return 0; }
    for (const w of work) {
        console.log(`- ${w.name}: ${[w.write && `write ${w.body} naming app-defaults:${w.name}`, w.adopt && "adopt it in procedures.adopted"].filter(Boolean).join(", ")}`);
    }
    if (checkOnly) return 1;

    const version = JSON.parse(await readFile(path.join(HERE, "..", "..", ".claude-plugin", "plugin.json"), "utf8")).version;
    const entry = structuredClone(stamp.entry);
    entry.procedures = { ...(entry.procedures ?? {}), adopted: [...(entry.procedures?.adopted ?? [])] };
    entry.materialized = entry.materialized ?? {};
    for (const w of work) {
        if (w.write) {
            await mkdir(path.dirname(abs(w.body)), { recursive: true });
            await writeFile(abs(w.body), await recipe(w.name), "utf8");
        }
        // The recipe is the repository's from the moment it lands, as a run recipe is.
        if (w.write || !entry.materialized[w.body]) {
            entry.materialized[w.body] = { from: version, hash: hash(await readFile(abs(w.body), "utf8")), managed: false };
        }
        if (w.adopt) entry.procedures.adopted.push(w.name);
    }
    const crlf = stamp.raw.includes("\r\n");
    const next = replaceDevbook(lf(stamp.raw), entry);
    await writeFile(abs(STAMP), crlf ? next.replace(/\n/g, "\r\n") : next, "utf8");
    console.log("040-c4-procedures: applied. devbook:update writes each adopted level's two wrappers.");
    return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    process.exit(await main());
}
