// Tests of core-server.mjs: run by `make lint` (the Makefile's scripts-lint,
// node --test). testdata/fake-core-server.mjs stands in for the released
// binary, so they need neither a server release nor the network.

import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import {
  existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync,
} from 'node:fs';
import net from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test as nodeTest } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

import { serverArgs, serverBinary, startServer } from './core-server.mjs';

const SCRIPTS = path.dirname(fileURLToPath(import.meta.url));
const COMMAND = path.join(SCRIPTS, 'core-server.mjs');
const FAKE_SERVER = path.join(SCRIPTS, 'testdata/fake-core-server.mjs');

const TEST_TIMEOUT_MS = 30_000;
const test = (name, fn) => nodeTest(name, { timeout: TEST_TIMEOUT_MS }, fn);

// pins is the environment `make e2e` takes from core-pins.sh.
function pins() {
  const script = '. "$1"; printf "%s\\n" "$CORE_SERVER_VERSION" "$CORE_SERVER_ASSET"';
  const out = execFileSync('sh', ['-eu', '-c', script, 'sh', path.join(SCRIPTS, 'core-pins.sh')], {
    encoding: 'utf8',
  });
  const [CORE_SERVER_VERSION, CORE_SERVER_ASSET] = out.split('\n');
  return { CORE_SERVER_VERSION, CORE_SERVER_ASSET };
}

// processesNaming lists the live processes with text in their command line.
function processesNaming(text) {
  return readdirSync('/proc')
    .filter((entry) => /^\d+$/.test(entry))
    .map((entry) => ({ pid: Number(entry), command: commandLine(entry) }))
    .filter(({ command }) => command.includes(text));
}

function commandLine(pid) {
  try {
    return readFileSync(`/proc/${pid}/cmdline`, 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT' || err.code === 'ESRCH') return '';
    throw err;
  }
}

async function freePort() {
  const listener = net.createServer().listen(0, '127.0.0.1');
  await once(listener, 'listening');
  const { port } = listener.address();
  listener.close();
  await once(listener, 'close');
  return port;
}

// waitFor polls until condition() is truthy, and returns that value.
async function waitFor(what, condition) {
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    const value = condition();
    if (value) return value;
    await delay(10);
  }
  return assert.fail(`timed out waiting for ${what}`);
}

// scene is a state directory, a free port and an unpacked server release
// holding the fake server in the given mode. When the test ends, whatever its
// result, every process on the state directory is killed and the files go.
async function scene(t, mode = '') {
  const root = mkdtempSync(path.join(tmpdir(), 'core-server-'));
  const stateDir = path.join(root, 'state');
  t.after(() => removeScene(root, processesNaming(stateDir)));
  const releaseDir = path.join(root, 'server');
  mkdirSync(releaseDir);
  symlinkSync(FAKE_SERVER, path.join(releaseDir, 'quicbaasd'));
  const env = {
    ...process.env, ...pins(), CORE_SERVER_DIR: releaseDir, FAKE_CORE_SERVER_MODE: mode,
  };
  return { env, port: await freePort(), stateDir, releaseDir };
}

// removeScene kills the processes and removes root, even when a process has
// already exited.
function removeScene(root, processes) {
  try {
    for (const { pid } of processes) {
      try {
        process.kill(pid, 'SIGKILL');
      } catch (err) {
        if (err.code !== 'ESRCH') throw err;
      }
    }
  } finally {
    rmSync(root, { recursive: true, force: true, maxRetries: 5 });
  }
}

// runCommand starts core-server.mjs as a command, collecting its output.
function runCommand({ env, port, stateDir }, extraArgs = []) {
  const args = [COMMAND, '--state', stateDir, '--port', String(port), ...extraArgs];
  return collect(spawn(process.execPath, args, { env, stdio: ['ignore', 'pipe', 'pipe'] }));
}

function collect(child) {
  const command = { child, stdout: '', stderr: '', closed: once(child, 'close') };
  child.stdout.on('data', (chunk) => { command.stdout += chunk; });
  child.stderr.on('data', (chunk) => { command.stderr += chunk; });
  return command;
}

test('serverBinary names the binary from the pins', async (t) => {
  const { env, releaseDir } = await scene(t);
  assert.equal(serverBinary(env), path.join(releaseDir, 'quicbaasd'));
});

test('serverBinary refuses an unset CORE_SERVER_DIR, a .tar.gz asset and a missing binary', async (t) => {
  const { env, releaseDir } = await scene(t);
  assert.throws(() => serverBinary({ ...env, CORE_SERVER_DIR: undefined }), /CORE_SERVER_DIR is not set/);

  const archive = `${env.CORE_SERVER_ASSET}.tar.gz`;
  assert.throws(() => serverBinary({ ...env, CORE_SERVER_ASSET: archive }), /CORE_SERVER_ASSET .* is a \.tar\.gz/);

  rmSync(path.join(releaseDir, 'quicbaasd'));
  assert.throws(() => serverBinary(env), new RegExp(`${path.join(releaseDir, 'quicbaasd')} does not exist`));
});

test('serverBinary refuses an unset CORE_SERVER_VERSION', async (t) => {
  const { env } = await scene(t);
  assert.throws(() => serverBinary({ ...env, CORE_SERVER_VERSION: undefined }), (err) => {
    assert.match(err.message, /CORE_SERVER_VERSION is not set/);
    assert.doesNotMatch(err.message, /undefined/);
    return true;
  });
});

test('serverBinary refuses an asset that names a binary outside CORE_SERVER_DIR', async (t) => {
  const { env, releaseDir } = await scene(t);
  const suffix = `-${env.CORE_SERVER_VERSION}-linux-amd64`;
  // Each would name an existing file or directory outside the release.
  symlinkSync(FAKE_SERVER, path.join(releaseDir, '../quicbaasd'));
  for (const name of ['../quicbaasd', '..', '.', path.join(releaseDir, '../quicbaasd')]) {
    assert.throws(
      () => serverBinary({ ...env, CORE_SERVER_ASSET: `${name}${suffix}` }),
      /CORE_SERVER_ASSET .* names a binary outside CORE_SERVER_DIR/,
      name,
    );
  }
});

test('serverBinary refuses an asset that is not of the pinned version', async (t) => {
  const { env } = await scene(t);
  for (const asset of [undefined, '', 'quicbaasd-0.0.0-linux-amd64', `-${env.CORE_SERVER_VERSION}-linux-amd64`]) {
    assert.throws(() => serverBinary({ ...env, CORE_SERVER_ASSET: asset }), /CORE_SERVER_ASSET .* is not <binary>-/);
  }
});

test('serverArgs gives the start arguments, then the extra arguments', () => {
  const options = { port: 18081, dataDir: '/state/data', socket: '/state/server.sock' };
  const start = [
    'start',
    '--http-port', '18081', '--grpc-port', '0',
    '--unix-socket', '/state/server.sock',
    '--data-dir', '/state/data',
    '--log-level', 'warn',
    '--embedded-fleet-node', '--embedded-fleet-node-backend', 'ollama',
    '--embedded-fleet-node-ollama-url', 'http://ollama:11434',
  ];
  assert.deepEqual(serverArgs(options), start);
  assert.deepEqual(serverArgs({ ...options, extraArgs: ['--a', 'b c'] }), [...start, '--a', 'b c']);
});

test('startServer starts on an empty data directory and resolves when the server is ready', async (t) => {
  const { env, port, stateDir } = await scene(t);
  mkdirSync(stateDir);
  await (await startServer({ env, port, stateDir })).stop();
  const stale = [path.join(stateDir, 'data/stale'), path.join(stateDir, 'server.sock')];
  for (const file of stale) writeFileSync(file, '');

  const server = await startServer({ env, port, stateDir });

  assert.deepEqual(stale.filter((file) => existsSync(file)), []);
  assert.equal(server.url, `https://localhost:${port}`);
  assert.equal(server.caFile, path.join(stateDir, 'data/certs/ca-chain.crt'));
  assert.match(readFileSync(server.caFile, 'utf8'), /BEGIN CERTIFICATE/);
});

test('startServer refuses a non-empty state directory it did not create', async (t) => {
  const { env, port, stateDir } = await scene(t);
  const kept = path.join(stateDir, 'data/kept');
  mkdirSync(path.dirname(kept), { recursive: true });
  writeFileSync(kept, '');

  await assert.rejects(startServer({ env, port, stateDir }), /state directory .* is not empty/);

  assert.equal(existsSync(kept), true);
  assert.deepEqual(readdirSync(stateDir), ['data']);
  assert.deepEqual(processesNaming(stateDir), []);
});

test('startServer refuses a marker that is a symbolic link', async (t) => {
  const { env, port, stateDir } = await scene(t);
  const target = path.join(stateDir, '../outside');
  const kept = path.join(stateDir, 'data/kept');
  mkdirSync(path.dirname(kept), { recursive: true });
  writeFileSync(target, 'outside');
  writeFileSync(kept, 'kept');
  symlinkSync(target, path.join(stateDir, '.core-server'));

  await assert.rejects(startServer({ env, port, stateDir }), /\.core-server is not a regular file/);

  assert.equal(readFileSync(target, 'utf8'), 'outside');
  assert.equal(readFileSync(kept, 'utf8'), 'kept');
  assert.deepEqual(processesNaming(stateDir), []);
});

test('startServer keeps the marker of a state directory it made before', async (t) => {
  const { env, port, stateDir } = await scene(t);
  await (await startServer({ env, port, stateDir })).stop();
  const mark = path.join(stateDir, '.core-server');
  writeFileSync(mark, 'kept');

  await (await startServer({ env, port, stateDir })).stop();

  assert.equal(readFileSync(mark, 'utf8'), 'kept');
});

test('startServer does not trust a server whose certificate its CA file did not sign', async (t) => {
  const { env, port, stateDir } = await scene(t, 'foreign-ca');
  await assert.rejects(startServer({ env, port, stateDir }), /exited with code 1 before it was ready/);
});

test("startServer writes the server's output to the log", async (t) => {
  const { env, port, stateDir } = await scene(t);
  const extraArgs = ['--config', 'e2e.yaml'];

  const server = await startServer({ env, port, stateDir, extraArgs });

  assert.equal(server.logFile, path.join(stateDir, 'server.log'));
  const args = serverArgs({
    port, dataDir: path.join(stateDir, 'data'), socket: path.join(stateDir, 'server.sock'), extraArgs,
  });
  assert.ok(readFileSync(server.logFile, 'utf8').includes(JSON.stringify(args)));
});

test('startServer fails with the log tail when the server exits before it is ready', async (t) => {
  const { env, port, stateDir } = await scene(t, 'exit');
  await assert.rejects(startServer({ env, port, stateDir }), (err) => {
    assert.match(err.message, /exited with code 3 before it was ready/);
    assert.match(err.message, /line 50 of 50/);
    assert.doesNotMatch(err.message, /line 1 of 50/);
    return true;
  });
});

test('startServer fails when the server is not ready by the deadline', async (t) => {
  const { env, port, stateDir } = await scene(t, 'never-ready');
  await assert.rejects(startServer({ env, port, stateDir, deadlineMs: 1000 }), (err) => {
    assert.match(err.message, /was not ready after 1000 ms/);
    assert.ok(err.message.includes(readFileSync(path.join(stateDir, 'server.log'), 'utf8').trim()));
    return true;
  });
  assert.deepEqual(processesNaming(stateDir), []);
});

test('startServer reports the last problem, not the aborted request, at the deadline', async (t) => {
  const { env, port, stateDir } = await scene(t, 'stall');
  await assert.rejects(
    startServer({ env, port, stateDir, deadlineMs: 1000 }),
    /was not ready after 1000 ms \(\/api\/v1\/health\/ready answered 503\)/,
  );
});

test('startServer fails when the binary cannot be run', async (t) => {
  const { env, port, stateDir, releaseDir } = await scene(t);
  rmSync(path.join(releaseDir, 'quicbaasd'));
  writeFileSync(path.join(releaseDir, 'quicbaasd'), '', { mode: 0o644 });
  await assert.rejects(startServer({ env, port, stateDir }), /could not be run \(.*EACCES\)/);
});

test('stop ends the server process', async (t) => {
  const { env, port, stateDir } = await scene(t);
  const server = await startServer({ env, port, stateDir });
  assert.equal(processesNaming(stateDir).length, 1);

  await server.stop();

  assert.deepEqual(processesNaming(stateDir), []);
  assert.match(readFileSync(server.logFile, 'utf8'), /ended on SIGTERM/);
});

test('stop kills a server that does not end on SIGTERM', async (t) => {
  const { env, port, stateDir } = await scene(t, 'ignore-term');
  const server = await startServer({ env, port, stateDir });

  t.mock.timers.enable({ apis: ['setTimeout'] });
  const stopped = server.stop();
  t.mock.timers.tick(TEST_TIMEOUT_MS);
  await stopped;

  assert.deepEqual(processesNaming(stateDir), []);
});

for (const signal of ['SIGTERM', 'SIGINT']) {
  test(`the command stops the server on ${signal}`, async (t) => {
    const options = await scene(t);
    const command = runCommand(options, ['--', '--config', 'e2e.yaml']);
    await waitFor('the ready line', () => command.stdout.includes('\n'));
    assert.match(command.stdout, new RegExp(`ready at https://localhost:${options.port}`));
    assert.match(readFileSync(path.join(options.stateDir, 'server.log'), 'utf8'), /"--config","e2e.yaml"\]/);

    command.child.kill(signal);

    assert.deepEqual(await command.closed, [0, null], command.stderr);
    assert.deepEqual(processesNaming(options.stateDir), []);
  });
}

test('the command stops a server that is not ready yet on SIGTERM', async (t) => {
  const options = await scene(t, 'never-ready');
  const command = runCommand(options);
  await waitFor('the server process', () => processesNaming(options.stateDir).length === 2);

  command.child.kill('SIGTERM');

  assert.deepEqual(await command.closed, [0, null], command.stderr);
  assert.deepEqual(processesNaming(options.stateDir), []);
});

test('the command exits non-zero when the server exits by itself', async (t) => {
  const options = await scene(t);
  const command = runCommand(options);
  await waitFor('the ready line', () => command.stdout.includes('\n'));

  const server = processesNaming(options.stateDir).find(({ pid }) => pid !== command.child.pid);
  process.kill(server.pid, 'SIGKILL');

  assert.deepEqual(await command.closed, [1, null]);
  assert.match(command.stderr, /^core-server: the server was ended by SIGKILL/);
});

test('the command exits non-zero when the server does not start', async (t) => {
  const command = runCommand(await scene(t, 'exit'));
  assert.deepEqual(await command.closed, [1, null]);
  assert.match(command.stderr, /exited with code 3 before it was ready[^]*line 50 of 50/);
});

test('removeScene removes the files when a process has already exited', async () => {
  const root = mkdtempSync(path.join(tmpdir(), 'core-server-'));
  const gone = spawn(process.execPath, ['-e', '']);
  await once(gone, 'close');

  removeScene(root, [{ pid: gone.pid }]);

  assert.equal(existsSync(root), false);
});

test('the command refuses a missing or malformed option', async (t) => {
  const { env, stateDir } = await scene(t);
  const cases = [
    [['--port', '18081'], /--state/],
    [['--state', stateDir], /--port/],
    [['--state', stateDir, '--port', '18081x'], /--port/],
    [['--state', stateDir, '--port', '65536'], /--port/],
    [['--state', stateDir, '--port', '18081', '--config'], /--config/],
  ];
  for (const [args, message] of cases) {
    const command = collect(spawn(process.execPath, [COMMAND, ...args], { env, stdio: ['ignore', 'pipe', 'pipe'] }));
    assert.deepEqual(await command.closed, [2, null], args.join(' '));
    assert.match(command.stderr, message);
  }
  assert.equal(existsSync(stateDir), false);
});
