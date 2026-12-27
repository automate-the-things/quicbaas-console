#!/usr/bin/env node
// core-server: starts the core server release the browser tests run against.
//
// The release is the one scripts/core-pins.sh pins, unpacked in
// CORE_SERVER_DIR; `make e2e` puts both in the environment. The server starts
// on an empty data directory, <state>/data, and writes its output to
// <state>/server.log. The state directory must be new, empty or one this
// script made: it refuses any other, so as not to remove files it did not write.
//
// Usage: node scripts/core-server.mjs --state <dir> --port <n> [-- <extra argument>...]
// The extra arguments go to the server unchanged. The command stays in the
// foreground. SIGTERM or SIGINT stops the server and exits 0; a server that
// does not become ready or exits by itself is exit 1, a usage error exit 2.

import { spawn } from 'node:child_process';
import {
  closeSync, existsSync, lstatSync, mkdirSync, openSync, readFileSync, readdirSync, rmSync, writeFileSync,
} from 'node:fs';
import https from 'node:https';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const READY_PATH = '/api/v1/health/ready';

// The file that marks a state directory as one this script made.
const STATE_MARK = '.core-server';

// The wait and the log tail of test/e2e/run-e2e.sh.
const START_DEADLINE_MS = 90_000;
const LOG_TAIL_LINES = 40;

const POLL_INTERVAL_MS = 100;

// Not measured: long enough for a clean shutdown, short enough for a CI job.
const STOP_GRACE_MS = 10_000;

// serverBinary returns the path of the pinned server binary in CORE_SERVER_DIR.
export function serverBinary(env) {
  const { CORE_SERVER_DIR: dir, CORE_SERVER_VERSION: version, CORE_SERVER_ASSET: asset = '' } = env;
  if (!dir) throw new Error('CORE_SERVER_DIR is not set');
  if (!version) throw new Error('CORE_SERVER_VERSION is not set');
  if (asset.endsWith('.tar.gz')) {
    throw new Error(`CORE_SERVER_ASSET '${asset}' is a .tar.gz, not a bare binary`);
  }
  const suffix = `-${version}-linux-amd64`;
  const name = asset.slice(0, -suffix.length);
  if (!asset.endsWith(suffix) || name === '') {
    throw new Error(`CORE_SERVER_ASSET '${asset}' is not <binary>${suffix}`);
  }
  const binary = path.resolve(dir, name);
  if (path.dirname(binary) !== path.resolve(dir)) {
    throw new Error(`CORE_SERVER_ASSET '${asset}' names a binary outside CORE_SERVER_DIR`);
  }
  if (!existsSync(binary)) throw new Error(`the server binary ${binary} does not exist`);
  return binary;
}

// serverArgs returns the start arguments test/e2e/run-e2e.sh passes, then
// extraArgs.
export function serverArgs({ port, dataDir, socket, extraArgs = [] }) {
  return [
    'start',
    '--http-port', String(port), '--grpc-port', '0',
    '--unix-socket', socket,
    '--data-dir', dataDir,
    '--log-level', 'warn',
    '--embedded-fleet-node', '--embedded-fleet-node-backend', 'ollama',
    '--embedded-fleet-node-ollama-url', 'http://ollama:11434',
    ...extraArgs,
  ];
}

// startServer starts the server and resolves to { url, caFile, logFile, stop }
// once it is ready. It rejects with the tail of the log, and no server
// running, when the server exits first or is not ready within deadlineMs.
// stop() ends the server and resolves when it has exited.
export async function startServer({ deadlineMs = START_DEADLINE_MS, ...options }) {
  const server = launch(options);
  await waitUntilReady(server, deadlineMs);
  const { url, caFile, logFile, stop } = server;
  return { url, caFile, logFile, stop };
}

// claimState makes state this script's: it creates the directory, or takes
// one that is empty and marks it, or one that it marked before. It refuses any
// other directory, whose files are not this script's to remove, and a marker
// that is not a regular file.
function claimState(state) {
  mkdirSync(state, { recursive: true });
  const mark = path.join(state, STATE_MARK);
  // lstat: a symbolic link is not followed, so it is no marker of this script's.
  const found = lstatSync(mark, { throwIfNoEntry: false });
  if (found === undefined) {
    if (readdirSync(state).length > 0) {
      throw new Error(`the state directory ${state} is not empty and core-server did not create it`);
    }
    // 'wx' creates the marker or fails; it never follows or truncates anything.
    writeFileSync(mark, '', { flag: 'wx' });
  } else if (!found.isFile()) {
    throw new Error(`${mark} is not a regular file: core-server did not create it`);
  }
}

// launch starts the server without waiting for it. `exited` resolves to how
// the process ended.
function launch({ env, port, stateDir, extraArgs }) {
  const binary = serverBinary(env);
  const state = path.resolve(stateDir);
  const dataDir = path.join(state, 'data');
  const socket = path.join(state, 'server.sock');
  const logFile = path.join(state, 'server.log');
  claimState(state);
  rmSync(dataDir, { recursive: true, force: true });
  rmSync(socket, { force: true });
  mkdirSync(dataDir, { recursive: true });

  const log = openSync(logFile, 'w');
  const child = spawn(binary, serverArgs({ port, dataDir, socket, extraArgs }), {
    env,
    stdio: ['ignore', log, log],
  });
  closeSync(log);

  const exited = new Promise((resolve) => {
    child.on('error', (err) => resolve(`could not be run (${err.message})`));
    child.on('exit', (code, signal) => {
      resolve(signal ? `was ended by ${signal}` : `exited with code ${code}`);
    });
  });
  const stop = async () => {
    child.kill('SIGTERM');
    const kill = setTimeout(() => child.kill('SIGKILL'), STOP_GRACE_MS);
    await exited;
    clearTimeout(kill);
  };
  const caFile = path.join(dataDir, 'certs/ca-chain.crt');
  return { url: `https://localhost:${port}`, caFile, logFile, exited, stop };
}

// waitUntilReady resolves when the server is ready. On any failure it stops
// the server before it rejects.
async function waitUntilReady(server, deadlineMs) {
  const polling = new AbortController();
  const deadline = setTimeout(() => polling.abort(), deadlineMs);
  try {
    const failure = await Promise.race([
      pollReadiness(server, polling.signal).then(
        (problem) => problem && `was not ready after ${deadlineMs} ms (${problem})`,
      ),
      server.exited.then((how) => `${how} before it was ready`),
    ]);
    if (failure === null) return;
    await server.stop();
    throw new Error(`the server ${failure}; the end of ${server.logFile}:\n${logTail(server.logFile)}`);
  } finally {
    clearTimeout(deadline);
    polling.abort();
  }
}

// pollReadiness returns null once the server is ready, or the last problem
// when signal aborts.
async function pollReadiness(server, signal) {
  let problem = 'no answer';
  while (!signal.aborted) {
    const found = await readinessProblem(server, signal);
    if (found === null) return null;
    // A request the deadline aborts tells nothing: the last answer stands.
    if (!signal.aborted) problem = found;
    // An aborted delay ends the loop at its condition.
    await delay(POLL_INTERVAL_MS, undefined, { signal }).catch(() => {});
  }
  return problem;
}

// readinessProblem asks the readiness path once, and returns null or why the
// server is not ready. The CA file is absent until the server has written it.
async function readinessProblem({ url, caFile }, signal) {
  try {
    const status = await getStatus(`${url}${READY_PATH}`, { ca: readFileSync(caFile), signal });
    return status === 200 ? null : `${READY_PATH} answered ${status}`;
  } catch (err) {
    return err.message || err.code;
  }
}

// getStatus returns the status of a GET, trusting only the certificates in ca.
function getStatus(url, { ca, signal }) {
  return new Promise((resolve, reject) => {
    const options = { ca, signal, agent: false, rejectUnauthorized: true };
    const request = https.get(url, options, (response) => {
      response.on('error', reject);
      response.on('end', () => resolve(response.statusCode));
      response.resume();
    });
    request.on('error', reject);
  });
}

function logTail(logFile) {
  return readFileSync(logFile, 'utf8').trimEnd().split('\n').slice(-LOG_TAIL_LINES).join('\n');
}

// parseCommand reads --state <dir> --port <n> [-- <extra argument>...].
function parseCommand(argv) {
  const separator = argv.indexOf('--');
  const own = separator === -1 ? argv : argv.slice(0, separator);
  const extraArgs = separator === -1 ? [] : argv.slice(separator + 1);
  const { values } = parseArgs({
    args: own,
    options: { state: { type: 'string' }, port: { type: 'string' } },
  });
  if (!values.state) throw new Error('--state <dir> is required');
  const port = Number(values.port);
  if (!/^\d+$/.test(values.port ?? '') || port < 1 || port > 65535) {
    throw new Error('--port <n> is required, from 1 to 65535');
  }
  return { stateDir: values.state, port, extraArgs };
}

// runUntilStopped runs the server until a signal stops it, and rejects when
// the server ends in any other way.
async function runUntilStopped(options) {
  let stopping = false;
  // Handlers go in before the launch, so no signal can leave a server behind.
  for (const signal of ['SIGTERM', 'SIGINT']) {
    process.on(signal, () => {
      stopping = true;
      server.stop();
    });
  }
  const server = launch(options);
  try {
    await waitUntilReady(server, START_DEADLINE_MS);
    console.log(`core-server: ready at ${server.url}, log in ${server.logFile}`);
    const how = await server.exited;
    throw new Error(`the server ${how}; its log is ${server.logFile}`);
  } catch (err) {
    if (!stopping) throw err;
  }
}

async function main() {
  let options;
  try {
    options = parseCommand(process.argv.slice(2));
  } catch (err) {
    console.error(`core-server: ${err.message}`);
    process.exitCode = 2;
    return;
  }
  try {
    await runUntilStopped({ env: process.env, ...options });
  } catch (err) {
    console.error(`core-server: ${err.message}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
