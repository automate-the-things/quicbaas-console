// Tests of core-pins.sh: run by `make lint` (the Makefile's scripts-lint,
// node --test). The pins source cleanly and have the forms the e2e job of
// .github/workflows/ci.yml accepts, so CI downloads the pinned server and
// checks its SHA-256 instead of failing on a template value.

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const PINS = path.join(path.dirname(fileURLToPath(import.meta.url)), 'core-pins.sh');
const NAMES = ['CORE_REPO', 'CORE_SERVER_VERSION', 'CORE_SERVER_ASSET', 'CORE_SERVER_SHA256_X64'];

// pins sources core-pins.sh in a clean sh and returns the values it exports.
function pins() {
  const script = `set -eu; . "$1"; ${NAMES.map((n) => `printf '%s\\n' "$${n}"`).join('; ')}`;
  const out = execFileSync('sh', ['-c', script, 'sh', PINS], { encoding: 'utf8', env: {} });
  const values = out.split('\n').slice(0, NAMES.length);
  return Object.fromEntries(NAMES.map((n, i) => [n, values[i]]));
}

test('core-pins.sh sources cleanly and names no CUSTOMIZE', () => {
  assert.doesNotMatch(readFileSync(PINS, 'utf8').replace(/^#.*$/gm, ''), /CUSTOMIZE/);
  for (const [name, value] of Object.entries(pins())) {
    assert.doesNotMatch(value, /CUSTOMIZE/, `${name} is a template value`);
  }
});

test('the pins have the forms the e2e job accepts', () => {
  const p = pins();
  assert.match(p.CORE_REPO, /^[\w.-]+\/[\w.-]+$/);
  if (p.CORE_SERVER_VERSION === 'none') {
    assert.equal(p.CORE_SERVER_SHA256_X64, '');
    return;
  }
  // ci.yml: no leading v (it adds the v of the release tag itself).
  assert.match(p.CORE_SERVER_VERSION, /^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?$/);
  assert.match(p.CORE_SERVER_SHA256_X64, /^[0-9a-f]{64}$/);
  const suffix = `-${p.CORE_SERVER_VERSION}-linux-amd64`;
  const asset = p.CORE_SERVER_ASSET;
  assert.ok(!asset.includes('/') && asset !== '', `CORE_SERVER_ASSET '${asset}' is not a file name`);
  assert.ok(
    asset.endsWith(`${suffix}.tar.gz`) || (asset.endsWith(suffix) && asset.length > suffix.length),
    `CORE_SERVER_ASSET '${asset}' is neither <name>${suffix}.tar.gz nor <binary>${suffix}`,
  );
});
