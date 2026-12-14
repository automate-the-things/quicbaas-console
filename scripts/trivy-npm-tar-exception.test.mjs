// Tests of scripts/trivy-npm-tar-exception.py v2, the pre-push scan's one
// exception (npm's bundled tar in the web toolchain image), offline: the
// trivy report, the exception file and the npm packument are fixtures.
// The checker is Python; the toolchain image (where `make lint` runs) has
// no python3, so there these tests skip with that reason; they run wherever
// python3 is (a developer's machine, the CI runner that runs the checker).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const checker = join(here, 'trivy-npm-tar-exception.py');
const repoException = join(here, 'npm-tar-exception.json');
const python = spawnSync('python3', ['--version']).status === 0;
const skip = python ? false : 'python3 is not on PATH (the toolchain image has none)';

const PATH = 'opt/node/lib/node_modules/npm/node_modules/tar';

function exception(over = {}) {
  return {
    package: 'tar',
    path: PATH,
    installed: '7.5.22',
    max_severity: 'HIGH',
    review_by: '2027-01-14',
    ruling: 'owner ruling (A), automate-the-things/handbook#312',
    findings: [
      { id: 'CVE-2026-0001', alias: 'GHSA-aaaa-aaaa-aaaa' },
      { id: 'CVE-2026-0002' },
    ],
    reason: 'test',
    watch: 'test',
    registry: 'https://registry.invalid/npm',
    ...over,
  };
}

function vuln(over = {}) {
  return {
    VulnerabilityID: 'CVE-2026-0001',
    PkgName: 'tar',
    PkgPath: `${PATH}/package.json`,
    InstalledVersion: '7.5.22',
    FixedVersion: '7.5.24, 8.0.2',
    Severity: 'HIGH',
    ...over,
  };
}

function report(vulns, extra = {}) {
  return { Results: [{ Target: 'Node.js', Vulnerabilities: vulns, ...extra }] };
}

// npm releases whose tar range starts below every fix: the exception holds.
const noFix = { versions: { '11.21.3': { dependencies: { tar: '^7.5.22' } } } };

function run({ rep, exc = exception(), packument = noFix, today = '2026-12-14', excFile }) {
  const dir = mkdtempSync(join(tmpdir(), 'npm-tar-exc-'));
  try {
    const r = join(dir, 'trivy.json');
    const e = excFile ?? join(dir, 'exception.json');
    const p = join(dir, 'packument.json');
    writeFileSync(r, JSON.stringify(rep));
    if (!excFile) writeFileSync(e, JSON.stringify(exc));
    if (packument !== null) writeFileSync(p, JSON.stringify(packument));
    const out = spawnSync('python3', ['-I', checker, r, e, '--packument', p, '--today', today], { encoding: 'utf8' });
    return { code: out.status, text: out.stdout + out.stderr };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('accepts listed tar findings, by id or alias, at the excepted path and version', { skip }, () => {
  const r = run({ rep: report([vuln(), vuln({ VulnerabilityID: 'GHSA-aaaa-aaaa-aaaa' }), vuln({ VulnerabilityID: 'CVE-2026-0002', PkgPath: PATH })]) });
  assert.equal(r.code, 0, r.text);
  assert.match(r.text, /3 finding\(s\) in npm's bundled tar excepted/);
});

test('refuses a tar finding that is not listed (a new advisory)', { skip }, () => {
  const r = run({ rep: report([vuln(), vuln({ VulnerabilityID: 'CVE-2026-9999' })]) });
  assert.equal(r.code, 1, r.text);
  assert.match(r.text, /refused: .*CVE-2026-9999.*not a listed finding/);
});

test('refuses a listed finding above max_severity (a CRITICAL)', { skip }, () => {
  const r = run({ rep: report([vuln({ Severity: 'CRITICAL' })]) });
  assert.equal(r.code, 1, r.text);
  assert.match(r.text, /severity above the excepted maximum/);
});

test('refuses a finding with no known severity', { skip }, () => {
  const r = run({ rep: report([vuln({ Severity: 'UNKNOWN' })]) });
  assert.equal(r.code, 1, r.text);
});

test('refuses a listed finding in another installed tar version', { skip }, () => {
  const r = run({ rep: report([vuln({ InstalledVersion: '7.5.23' })]) });
  assert.equal(r.code, 1, r.text);
  assert.match(r.text, /installed version is not the excepted 7\.5\.22/);
});

test('refuses a tar nested below the excepted path', { skip }, () => {
  const r = run({ rep: report([vuln({ PkgPath: `${PATH}/node_modules/tar/package.json` })]) });
  assert.equal(r.code, 1, r.text);
  assert.match(r.text, /another path/);
});

test('refuses a tar at a sibling path sharing the prefix', { skip }, () => {
  const r = run({ rep: report([vuln({ PkgPath: `${PATH}-x/package.json` })]) });
  assert.equal(r.code, 1, r.text);
});

test('refuses a finding in another package', { skip }, () => {
  const r = run({ rep: report([vuln({ PkgName: 'minimatch' })]) });
  assert.equal(r.code, 1, r.text);
  assert.match(r.text, /another package/);
});

test('refuses secrets, misconfigurations and licenses', { skip }, () => {
  for (const kind of ['Secrets', 'Misconfigurations', 'Licenses']) {
    const r = run({ rep: report([vuln()], { [kind]: [{ RuleID: 'x' }] }) });
    assert.equal(r.code, 1, `${kind}: ${r.text}`);
  }
});

test('refuses every push after review_by, findings or not', { skip }, () => {
  assert.equal(run({ rep: report([vuln()]), today: '2027-01-14' }).code, 0);
  for (const rep of [report([vuln()]), report([])]) {
    const r = run({ rep, today: '2027-01-15' });
    assert.equal(r.code, 1, r.text);
    assert.match(r.text, /passed its review_by date 2027-01-14/);
  }
});

test('refuses an exception file without a findings list, installed version, severity cap, review date or ruling', { skip }, () => {
  for (const over of [
    { findings: [] },
    { findings: undefined },
    { findings: [{ alias: 'GHSA-x' }] },
    { installed: undefined },
    { installed: 'latest' },
    { max_severity: 'SEVERE' },
    { review_by: undefined },
    { review_by: 'soon' },
    { ruling: '' },
  ]) {
    const r = run({ rep: report([vuln()]), exc: exception(over) });
    assert.equal(r.code, 1, `${JSON.stringify(over)}: ${r.text}`);
  }
});

test('expires once an npm release declares a tar range that fixes a finding', { skip }, () => {
  const packument = { versions: { ...noFix.versions, '11.22.0': { dependencies: { tar: '^7.5.24' } }, '12.0.0-pre.1': { dependencies: { tar: '^9.0.0' } } } };
  const r = run({ rep: report([vuln()]), packument });
  assert.equal(r.code, 1, r.text);
  assert.match(r.text, /npm 11\.22\.0 declares tar \^7\.5\.24.*expired/);
});

test('ignores a prerelease that declares a fixed tar', { skip }, () => {
  const packument = { versions: { ...noFix.versions, '12.0.0-pre.1': { dependencies: { tar: '^8.0.2' } } } };
  assert.equal(run({ rep: report([vuln()]), packument }).code, 0);
});

test('fails closed when the registry cannot be read', { skip }, () => {
  const r = run({ rep: report([vuln()]), packument: null });
  assert.equal(r.code, 1, r.text);
  assert.match(r.text, /cannot read npm's releases/);
});

test("the repository's exception file is valid and accepts exactly its listed findings", { skip }, () => {
  const exc = JSON.parse(readFileSync(repoException, 'utf8'));
  assert.ok(exc.findings.length > 0);
  const listed = exc.findings.map((f) => vuln({ VulnerabilityID: f.id, InstalledVersion: exc.installed, PkgPath: `${exc.path}/package.json` }));
  assert.equal(run({ rep: report(listed), excFile: repoException, today: exc.review_by }).code, 0);
  assert.equal(run({ rep: report([...listed, vuln({ VulnerabilityID: 'CVE-2099-0001', InstalledVersion: exc.installed })]), excFile: repoException, today: exc.review_by }).code, 1);
});
