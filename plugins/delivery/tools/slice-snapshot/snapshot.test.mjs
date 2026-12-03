import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import test from 'node:test';

import { snapshot } from './snapshot.mjs';

const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8' });

function repo() {
    const cwd = mkdtempSync(join(tmpdir(), 'slice-snapshot-'));
    git(cwd, 'init', '-q', '-b', 'main');
    git(cwd, 'config', 'user.email', 'test@example.invalid');
    git(cwd, 'config', 'user.name', 'test');
    git(cwd, 'config', 'core.autocrlf', 'false');
    writeFileSync(join(cwd, 'a.txt'), 'one\n');
    writeFileSync(join(cwd, '.gitignore'), 'ignored.txt\n');
    git(cwd, 'add', '-A');
    git(cwd, 'commit', '-q', '-m', 'base');
    return cwd;
}

test('a snapshot holds changed and untracked files and leaves the index and worktree alone', () => {
    const cwd = repo();
    const out = mkdtempSync(join(tmpdir(), 'slice-run-'));
    writeFileSync(join(cwd, 'a.txt'), 'two\n');
    writeFileSync(join(cwd, 'b.txt'), 'new\n');
    writeFileSync(join(cwd, 'ignored.txt'), 'secret\n');
    const before = git(cwd, 'status', '--porcelain');

    const { tree, from, diff } = snapshot({ cwd, base: 'main', out, slice: 's1' });

    assert.equal(git(cwd, 'show', `${tree}:a.txt`), 'two\n');
    assert.equal(git(cwd, 'show', `${tree}:b.txt`), 'new\n');
    assert.throws(() => git(cwd, 'show', `${tree}:ignored.txt`));
    assert.equal(from, git(cwd, 'rev-parse', 'HEAD').trim());
    assert.equal(git(cwd, 'status', '--porcelain'), before);
    assert.equal(git(cwd, 'diff', '--cached', '--name-only'), '');
    const text = readFileSync(diff, 'utf8');
    assert.match(text, /b\/a\.txt/);
    assert.match(text, /b\/b\.txt/);
    assert.doesNotMatch(text, /ignored/);
});

test('a later edit does not reach a snapshot already written', () => {
    const cwd = repo();
    const out = mkdtempSync(join(tmpdir(), 'slice-run-'));
    writeFileSync(join(cwd, 'a.txt'), 'two\n');
    const first = snapshot({ cwd, base: 'main', out, slice: 's1' });
    writeFileSync(join(cwd, 'a.txt'), 'three\n');
    assert.equal(git(cwd, 'show', `${first.tree}:a.txt`), 'two\n');
});

test('a fix round diffs from the previous snapshot, limited to the slice paths', () => {
    const cwd = repo();
    const out = mkdtempSync(join(tmpdir(), 'slice-run-'));
    writeFileSync(join(cwd, 'a.txt'), 'two\n');
    const first = snapshot({ cwd, base: 'main', out, slice: 's1', paths: ['a.txt'] });
    writeFileSync(join(cwd, 'a.txt'), 'fixed\n');
    writeFileSync(join(cwd, 'c.txt'), 'next slice\n');

    const second = snapshot({ cwd, out, slice: 's1', round: 2, previous: first.tree, paths: ['a.txt'] });

    assert.equal(second.from, first.tree);
    const text = readFileSync(second.diff, 'utf8');
    assert.match(text, /-two\n\+fixed/);
    assert.doesNotMatch(text, /c\.txt/);
    assert.match(second.diff, /review-s1-round2\.diff$/);
});

test('run from a subdirectory, a snapshot still holds the whole worktree', () => {
    const cwd = repo();
    const out = mkdtempSync(join(tmpdir(), 'slice-run-'));
    mkdirSync(join(cwd, 'sub'));
    writeFileSync(join(cwd, 'sub', 'd.txt'), 'deep\n');
    writeFileSync(join(cwd, 'a.txt'), 'two\n');

    const { tree, diff } = snapshot({ cwd: join(cwd, 'sub'), base: 'main', out, slice: 's1', paths: ['a.txt'] });

    assert.equal(git(cwd, 'show', `${tree}:a.txt`), 'two\n');
    assert.equal(git(cwd, 'show', `${tree}:sub/d.txt`), 'deep\n');
    assert.match(readFileSync(diff, 'utf8'), /\+two/);
});

test('it refuses to run without a starting point', () => {
    assert.throws(() => snapshot({ cwd: repo(), out: tmpdir(), slice: 's1' }), /--base or --previous/);
});
