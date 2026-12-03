import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
    checkChange,
    copyIntoChange,
    diffChange,
    importOpenspec,
    landChange,
    listChanges,
    newChange,
    readChange,
    readMeta,
    rebaseChange,
} from "./change.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const metaDir = path.resolve(here, "../../devbook/tools/devbook-meta");

const CHAPTER = `# Storage

\`\`\`meta
\`\`\`

Where the data lives.

## Engine

\`\`\`meta
\`\`\`

The engine is SQLite.

## Backups

\`\`\`meta
\`\`\`

Backups run nightly.
`;

function repo() {
    const root = mkdtempSync(path.join(os.tmpdir(), "change-test-"));
    const git = (...args) => {
        const run = spawnSync("git", args, { cwd: root, encoding: "utf8" });
        assert.equal(run.status, 0, run.stderr);
        return run.stdout;
    };
    git("init", "-q");
    git("config", "user.email", "t@example.test");
    git("config", "user.name", "t");
    git("config", "core.autocrlf", "false");
    const write = (rel, text) => {
        mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
        writeFileSync(path.join(root, rel), text);
    };
    const read = (rel) => readFileSync(path.join(root, rel), "utf8");
    const commit = (msg) => {
        git("add", "-A");
        git("commit", "-q", "-m", msg);
    };
    write(".devbook/arc42/adr/storage.md", CHAPTER);
    commit("init");
    return { root, git, write, read, commit, done: () => rmSync(root, { recursive: true, force: true }) };
}

test("new writes change.md at base HEAD, solution.md, and a plan entry", () => {
    const r = repo();
    newChange(r.root, "move-to-postgres");
    const change = readChange(r.root, "move-to-postgres");
    assert.equal(change.meta.type, "change");
    assert.equal(change.meta.category, "feature");
    assert.equal(change.meta.base, r.git("rev-parse", "HEAD").trim());
    assert.ok(existsSync(path.join(change.dir, "solution.md")));
    assert.match(r.read(".devbook/changes/move-to-postgres/plan.md"), /`plan \+move-to-postgres devbook:/);
    assert.throws(() => newChange(r.root, "Bad Name"));
    r.done();
});

test("an edit on main since base merges into the copy, and base moves to HEAD", async () => {
    const r = repo();
    newChange(r.root, "pg");
    copyIntoChange(r.root, "pg", [".devbook/arc42/adr/storage.md"]);
    r.write(".devbook/changes/pg/arc42/adr/storage.md", CHAPTER.replace("The engine is SQLite.", "The engine is PostgreSQL."));
    r.commit("propose");
    // main renames a word in another section
    r.write(".devbook/arc42/adr/storage.md", CHAPTER.replace("Backups run nightly.", "Snapshots run nightly."));
    r.commit("rename on main");
    const listed = await listChanges(r.root, { metaDir });
    assert.equal(listed[0].moved, true);
    const { conflicts } = rebaseChange(r.root, "pg");
    assert.equal(conflicts, 0);
    const copy = r.read(".devbook/changes/pg/arc42/adr/storage.md");
    assert.match(copy, /PostgreSQL/);
    assert.match(copy, /Snapshots run nightly/);
    assert.equal(readMeta(r.read(".devbook/changes/pg/change.md")).base, r.git("rev-parse", "HEAD").trim());
    r.done();
});

test("an overlap leaves conflict markers that check reports and land refuses", async () => {
    const r = repo();
    newChange(r.root, "pg");
    copyIntoChange(r.root, "pg", [".devbook/arc42/adr/storage.md"]);
    r.write(".devbook/changes/pg/arc42/adr/storage.md", CHAPTER.replace("The engine is SQLite.", "The engine is PostgreSQL."));
    r.commit("propose");
    r.write(".devbook/arc42/adr/storage.md", CHAPTER.replace("The engine is SQLite.", "The engine is DuckDB."));
    r.commit("main edits the same line");
    // land merges in memory and refuses before writing anything
    const before = r.read(".devbook/arc42/adr/storage.md");
    const refused = await landChange(r.root, "pg", { metaDir });
    assert.equal(refused.landed, false);
    assert.equal(r.read(".devbook/arc42/adr/storage.md"), before);
    assert.equal(rebaseChange(r.root, "pg").conflicts, 1);
    const issues = await checkChange(r.root, "pg", { metaDir });
    assert.ok(issues.some((i) => i.severity === "error" && /conflict markers/.test(i.message)));
    r.done();
});

test("land merges copies, adds new chapters, removes listed ones, and deletes the folder", async () => {
    const r = repo();
    r.write(".devbook/arc42/adr/old.md", "# Old\n\n```meta\n```\n\nGone soon.\n");
    r.commit("old");
    newChange(r.root, "pg");
    copyIntoChange(r.root, "pg", [".devbook/arc42/adr/storage.md"]);
    r.write(".devbook/changes/pg/arc42/adr/storage.md", CHAPTER.replace("SQLite", "PostgreSQL"));
    r.write(".devbook/changes/pg/arc42/adr/hosting.md", "# Hosting\n\n```meta\n```\n\nIn the cloud.\n");
    const changeMd = path.join(r.root, ".devbook/changes/pg/change.md");
    writeFileSync(changeMd, readFileSync(changeMd, "utf8").replace("category: feature", 'category: feature\nremoves: [".devbook/arc42/adr/old.md"]'));
    r.commit("propose");
    r.write(".devbook/arc42/adr/storage.md", CHAPTER.replace("Backups run nightly.", "Snapshots run nightly."));
    r.commit("main moves on");
    assert.match(diffChange(r.root, "pg"), /PostgreSQL/);
    const { landed, lines } = await landChange(r.root, "pg", { metaDir });
    assert.equal(landed, true, lines.join("\n"));
    const live = r.read(".devbook/arc42/adr/storage.md");
    assert.match(live, /PostgreSQL/);
    assert.match(live, /Snapshots/);
    assert.ok(existsSync(path.join(r.root, ".devbook/arc42/adr/hosting.md")));
    assert.ok(!existsSync(path.join(r.root, ".devbook/arc42/adr/old.md")));
    assert.ok(!existsSync(path.join(r.root, ".devbook/changes/pg")));
    r.done();
});

test("check reports a stray file, a bad category, and a lint error the live chapter lacks", async () => {
    const r = repo();
    newChange(r.root, "pg");
    copyIntoChange(r.root, "pg", [".devbook/arc42/adr/storage.md"]);
    r.write(".devbook/changes/pg/notes.txt", "scratch");
    r.write(".devbook/changes/pg/arc42/adr/storage.md", CHAPTER.replace("## Engine\n\n```meta\n", "## Engine\n\n```meta\nstatus: draft\n"));
    const changeMd = path.join(r.root, ".devbook/changes/pg/change.md");
    writeFileSync(changeMd, readFileSync(changeMd, "utf8").replace("category: feature", "category: chore"));
    const issues = await checkChange(r.root, "pg", { metaDir });
    const errors = issues.filter((i) => i.severity === "error");
    assert.ok(errors.some((i) => i.file.endsWith("notes.txt")));
    assert.ok(errors.some((i) => /category/.test(i.message)));
    assert.ok(errors.some((i) => i.file.endsWith("storage.md")), JSON.stringify(issues));
    r.done();
});

test("rebase refuses while a target has uncommitted edits", () => {
    const r = repo();
    newChange(r.root, "pg");
    copyIntoChange(r.root, "pg", [".devbook/arc42/adr/storage.md"]);
    r.commit("propose");
    r.write(".devbook/arc42/adr/storage.md", CHAPTER + "\nMore.\n");
    assert.throws(() => rebaseChange(r.root, "pg"), /uncommitted/);
    r.done();
});

test("import-openspec writes each delta's merged result as a copy and carries the rest", async () => {
    const r = repo();
    r.write("openspec/changes/pg/proposal.md", "# Move to PostgreSQL\n\n```meta\ntype: change\ncategory: feature\n```\n\n## Why\n\nScale.\n\n## Scope\n\nStorage.\n");
    r.write("openspec/changes/pg/solution.md", "# Solution\n\n## Approach\n\nMigrate.\n");
    r.write("openspec/changes/pg/tasks.md", "# Tasks\n\n## Step 1 — Migrate\n\ndelivers: devbook-delta/arc42/adr/storage.md\n\n- [ ] 1.1 Migrate\n");
    r.write(
        "openspec/changes/pg/devbook-delta/arc42/adr/storage.md",
        "```meta\nchange: pg\ndelta: modified\n```\n\n# Storage\n\n## MODIFIED\n\n### Engine\n\n```meta\n```\n\nThe engine is PostgreSQL.\n",
    );
    r.commit("openspec change");
    const lines = await importOpenspec(r.root, "pg", { metaDir });
    assert.match(lines.join("\n"), /tasks\.md carried/);
    const change = readChange(r.root, "pg");
    assert.equal(change.meta.base, r.git("rev-parse", "HEAD").trim());
    assert.equal(change.meta.category, "feature");
    const copy = r.read(".devbook/changes/pg/arc42/adr/storage.md");
    assert.match(copy, /The engine is PostgreSQL\./);
    assert.match(copy, /Backups run nightly/);
    assert.doesNotMatch(copy, /SQLite/);
    assert.ok(existsSync(path.join(r.root, ".devbook/changes/pg/tasks.md")));
    assert.ok(existsSync(path.join(r.root, "openspec/changes/pg/proposal.md")), "the openspec folder is left alone");
    r.done();
});
