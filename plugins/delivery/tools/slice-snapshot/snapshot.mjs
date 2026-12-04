#!/usr/bin/env node
// Writes the working tree as it stands to a git tree object through a temporary index, and the
// diff Review reads to a file. Nothing is committed, staged, or changed in the worktree: the
// repository's own index and HEAD stay as they were, so Implement keeps building while Review
// reads the snapshot. Used by the flow-runner when Implement and Review work together.
//
//   node snapshot.mjs --base <ref> --out <run folder> --slice <id> --round <n>
//                     [--previous <tree>] [-- <path>...]
//
// Prints { tree, from, diff }: the snapshot's tree id, what the diff starts from (the merge base
// with --base, or --previous on a fix round), and the diff file's path.

import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const git = (cwd, args, env) =>
    execFileSync('git', args, {
        cwd,
        env: env ? { ...process.env, ...env } : process.env,
        encoding: 'utf8',
        maxBuffer: 256 * 1024 * 1024,
    });

export function snapshot({ cwd = process.cwd(), base, out, slice, round = 1, previous, paths = [] }) {
    if (!base && !previous) throw new Error('snapshot needs --base or --previous');
    if (!out || !slice) throw new Error('snapshot needs --out and --slice');
    const dir = resolve(cwd, out);
    mkdirSync(dir, { recursive: true });
    const index = join(dir, `snapshot-${slice}-${round}.index`);
    const env = { GIT_INDEX_FILE: index };
    // Start from a copy of the real index, so sparse and skip-worktree entries stay as git
    // keeps them and unchanged files are not re-hashed; `:/` takes the whole worktree.
    const real = resolve(cwd, git(cwd, ['rev-parse', '--git-path', 'index']).trim());
    let tree;
    try {
        if (existsSync(real)) copyFileSync(real, index);
        else git(cwd, ['read-tree', 'HEAD'], env);
        git(cwd, ['add', '-A', '--', ':/'], env);
        tree = git(cwd, ['write-tree'], env).trim();
    } finally {
        rmSync(index, { force: true });
    }
    const from = previous ?? git(cwd, ['merge-base', 'HEAD', base]).trim();
    // Slice paths are repository-relative, so the diff runs from the top level.
    const top = git(cwd, ['rev-parse', '--show-toplevel']).trim();
    const text = git(top, ['diff', '--binary', from, tree, '--', ...paths]);
    const diff = join(dir, `review-${slice}-round${round}.diff`);
    writeFileSync(diff, text);
    return { tree, from, diff };
}

function parseArgs(argv) {
    const args = { paths: [] };
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (a === '--') {
            args.paths = argv.slice(i + 1);
            break;
        }
        const key = a.replace(/^--/, '');
        args[key] = argv[++i];
    }
    if (args.round) args.round = Number(args.round);
    return args;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
    try {
        console.log(JSON.stringify(snapshot(parseArgs(process.argv.slice(2)))));
    } catch (err) {
        console.error(err.message);
        process.exit(1);
    }
}
