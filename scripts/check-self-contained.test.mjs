// Tests of check-self-contained.mjs: run by `make test`.

import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';

import { checkTree } from './check-self-contained.mjs';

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

test('a file: dependency inside the repository passes', () => {
  const [root, files] = tree({
    [`${FRONTEND}/package.json`]: { dependencies: { '@quicbaas/sdk': 'file:../../../sdk/typescript' } },
  });
  assert.deepEqual(checkTree(root, files), []);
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
