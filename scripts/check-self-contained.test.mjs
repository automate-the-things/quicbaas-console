// Tests of check-self-contained.mjs: run by `make lint` (the Makefile's
// scripts-test, node --test).

import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';

import { checkTree, inside, parseArgs } from './check-self-contained.mjs';

const roots = [];
after(() => roots.forEach((r) => rmSync(r, { recursive: true, force: true })));

// tree writes files ({relative path: JSON value}) under a new root.
function tree(files) {
  const root = mkdtempSync(path.join(tmpdir(), 'self-contained-'));
  roots.push(root);
  for (const [rel, value] of Object.entries(files)) {
    mkdirSync(path.join(root, path.dirname(rel)), { recursive: true });
    writeFileSync(path.join(root, rel), JSON.stringify(value));
  }
  return [root, Object.keys(files)];
}

const FRONTEND = 'cmd/quicbaas/frontend';

const SDK_DEP = { dependencies: { '@quicbaas/sdk': 'file:../../../sdk/typescript' } };

test('a file: dependency on a tracked path inside the repository passes', () => {
  const [root, files] = tree({
    [`${FRONTEND}/package.json`]: SDK_DEP,
    'sdk/typescript/package.json': { name: '@quicbaas/sdk' },
  });
  assert.deepEqual(checkTree(root, files), []);
});

test('a file: dependency on a path no tracked file is under fails', () => {
  const [root, files] = tree({ [`${FRONTEND}/package.json`]: SDK_DEP });
  mkdirSync(path.join(root, 'sdk/typescript'), { recursive: true });
  const problems = checkTree(root, files);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /dependencies\.@quicbaas\/sdk is not a tracked path/);
});

test('a file: dependency through a link out of the repository fails', () => {
  const [outside] = tree({ 'typescript/package.json': { name: '@quicbaas/sdk' } });
  const [root, files] = tree({ [`${FRONTEND}/package.json`]: SDK_DEP });
  symlinkSync(outside, path.join(root, 'sdk'));
  const problems = checkTree(root, files);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /dependencies\.@quicbaas\/sdk is a link out of the repository/);
});

test('a link: dependency through a tracked link inside the repository passes', () => {
  const [root, files] = tree({
    [`${FRONTEND}/package.json`]: { dependencies: { sdk: 'link:../../../vendor/sdk' } },
    'lib/sdk/package.json': { name: 'sdk' },
  });
  mkdirSync(path.join(root, 'vendor'));
  symlinkSync(path.join(root, 'lib/sdk'), path.join(root, 'vendor/sdk'));
  assert.deepEqual(checkTree(root, [...files, 'vendor/sdk']), []);
});

test('a path whose first segment begins with .. is inside the repository', () => {
  assert.equal(inside('/repo', '/repo/..cache/x'), true);
  assert.equal(inside('/repo', '/repo'), true);
  assert.equal(inside('/repo', '/'), false);
  assert.equal(inside('/repo', '/repo-other/x'), false);
});

test('a lock entry for an installed package is not a link target', () => {
  const [root, files] = tree({
    [`${FRONTEND}/package-lock.json`]: {
      packages: { '': {}, 'node_modules/vite': { version: '6.0.0', resolved: 'https://example.invalid/vite.tgz' } },
    },
  });
  assert.deepEqual(checkTree(root, files), []);
});

test('--skip leaves out the manifests of a skipped unit, not its build output', () => {
  const [root, files] = tree({
    [`${FRONTEND}/package.json`]: SDK_DEP,
    'other/package.json': { dependencies: { x: 'file:../../x' } },
  });
  const problems = checkTree(root, [...files, `${FRONTEND}/dist/index.html`], [FRONTEND]);
  assert.equal(problems.length, 2);
  assert.ok(problems.some((p) => p.startsWith('other/package.json: dependencies.x resolves outside')));
  assert.ok(problems.some((p) => p === `${FRONTEND}/dist/index.html: build output is tracked`));
});

test('parseArgs reads --skip directories and the root', () => {
  assert.deepEqual(parseArgs(['--skip', 'a', '--skip', 'b/c', '/r']), { root: '/r', skip: ['a', 'b/c'] });
  assert.deepEqual(parseArgs([]), { root: path.resolve('.'), skip: [] });
  assert.throws(() => parseArgs(['--skip']), /--skip needs a directory/);
});

test('a file: dependency on a sibling checkout fails', () => {
  const [root, files] = tree({
    [`${FRONTEND}/package.json`]: { dependencies: { '@quicbaas/sdk': 'file:../../../../go-quicbaas/sdk/typescript' } },
  });
  const problems = checkTree(root, files);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /dependencies\.@quicbaas\/sdk resolves outside the repository/);
});

test('a lock entry outside the repository fails', () => {
  const [root, files] = tree({
    [`${FRONTEND}/package-lock.json`]: {
      packages: {
        '': { dependencies: { x: 'file:../../../../x' } },
        '../../../../x': { version: '1.0.0' },
        'node_modules/x': { resolved: '../../../../x', link: true },
      },
    },
  });
  const problems = checkTree(root, files);
  assert.ok(problems.some((p) => p.includes('lock entry "../../../../x" resolves outside')));
  assert.ok(problems.some((p) => p.includes('lock entry "node_modules/x" resolved resolves outside')));
  assert.ok(problems.some((p) => p.includes('dependencies.x resolves outside')));
});

test('registry and tarball-URL dependencies pass', () => {
  const [root, files] = tree({
    [`${FRONTEND}/package.json`]: {
      dependencies: { vite: '^6.0.0', sdk: 'https://example.invalid/quicbaas-sdk-0.1.0.tgz' },
    },
  });
  assert.deepEqual(checkTree(root, files), []);
});

test('tracked build output fails', () => {
  const problems = checkTree('/nonexistent', [
    `${FRONTEND}/dist/index.html`,
    `${FRONTEND}/node_modules/vite/package.json`,
    'tsconfig.tsbuildinfo',
    `${FRONTEND}/src/lib/distance.ts`,
  ]);
  assert.equal(problems.length, 3);
  assert.ok(problems.every((p) => p.endsWith('build output is tracked')));
});
