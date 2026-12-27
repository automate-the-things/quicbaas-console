// Tests of ui-front.mjs: run by `make lint` (the Makefile's scripts-lint,
// node --test). The upstream is a TLS server of the test's own, or the server
// testdata/fake-core-server.mjs stands in for, so they need neither a server
// release nor the network.

import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { buffer, text } from 'node:stream/consumers';
import { test as nodeTest } from 'node:test';
import { fileURLToPath } from 'node:url';

import { startServer } from './core-server.mjs';
import { makeCertificates } from './testdata/tls-fixture.mjs';
import { startFront } from './ui-front.mjs';

const SCRIPTS = path.dirname(fileURLToPath(import.meta.url));
const COMMAND = path.join(SCRIPTS, 'ui-front.mjs');
const FAKE_SERVER = path.join(SCRIPTS, 'testdata/fake-core-server.mjs');

const TEST_TIMEOUT_MS = 30_000;
const test = (name, fn) => nodeTest(name, { timeout: TEST_TIMEOUT_MS }, fn);

// Below the test's own timeout, so that startServer has settled by then.
const SERVER_DEADLINE_MS = 20_000;

const INDEX = '<!doctype html><title>the build</title>';

// makeRoot is a temporary directory holding a build in dist. It goes when the
// test ends.
function makeRoot(t) {
  const root = mkdtempSync(path.join(tmpdir(), 'ui-front-'));
  t.after(() => rmSync(root, { recursive: true, force: true, maxRetries: 5 }));
  const dist = path.join(root, 'dist');
  mkdirSync(path.join(dist, 'assets'), { recursive: true });
  writeFileSync(path.join(dist, 'index.html'), INDEX);
  return { root, dist };
}

// startUpstream serves handler over TLS on a free port of localhost, and
// lists the paths it was asked for in `asked` and its TCP connections in
// `sockets`. close() frees the port.
async function startUpstream(t, root, handler) {
  const { caFile, certFile, keyFile } = makeCertificates(path.join(root, 'certs'));
  const asked = [];
  const server = https.createServer(
    { cert: readFileSync(certFile), key: readFileSync(keyFile) },
    (req, res) => {
      asked.push(req.url);
      handler(req, res);
    },
  );
  const sockets = [];
  server.on('connection', (socket) => sockets.push(socket));
  const close = async () => {
    if (!server.listening) return;
    server.close();
    server.closeAllConnections();
    await once(server, 'close');
  };
  t.after(close);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();
  return { url: `https://localhost:${port}`, port, caFile, asked, sockets, close };
}

// serve starts a front that closes when the test ends.
async function serve(t, options) {
  const front = await startFront({ port: 0, ...options });
  t.after(() => front.close());
  return front;
}

// scene is a build, an upstream that answers with handler, and a front of both.
async function scene(t, handler = (req, res) => res.end('the upstream')) {
  const { root, dist } = makeRoot(t);
  const upstream = await startUpstream(t, root, handler);
  const front = await serve(t, { dist, upstream: upstream.url, upstreamCa: upstream.caFile });
  return { root, dist, upstream, front };
}

// ask sends one request and resolves to the response. The path goes out as it
// is written: fetch would resolve its '..'.
function ask(url, requestPath, { method, headers, body, agent = false } = {}) {
  return new Promise((resolve, reject) => {
    const request = http.request(url, { method, headers, agent, path: requestPath }, resolve);
    request.on('error', reject);
    request.end(body);
  });
}

test('/ui/ and /ui/<file> are served from dist with their content types', async (t) => {
  const { dist, upstream, front } = await scene(t);
  const binary = Buffer.from([0, 255, 13, 10, 128]);
  const files = {
    'assets/app.js': 'text/javascript; charset=utf-8',
    'assets/app.css': 'text/css; charset=utf-8',
    'assets/plex.woff2': 'font/woff2',
    'icon.svg': 'image/svg+xml',
    'other.bin': 'application/octet-stream',
  };

  for (const requestPath of ['/ui/', '/ui/?tab=1', '/ui/index.html']) {
    const page = await ask(front.url, requestPath);
    assert.equal(page.statusCode, 200, requestPath);
    assert.equal(page.headers['content-type'], 'text/html; charset=utf-8');
    assert.equal(await text(page), INDEX);
  }
  for (const [name, type] of Object.entries(files)) {
    writeFileSync(path.join(dist, name), binary);
    const response = await ask(front.url, `/ui/${name}?v=1`);
    assert.equal(response.statusCode, 200, name);
    assert.equal(response.headers['content-type'], type);
    assert.deepEqual(await buffer(response), binary);
  }
  writeFileSync(path.join(dist, 'assets/a b.js'), '');
  assert.equal((await ask(front.url, '/ui/assets/a%20b.js')).statusCode, 200);
  assert.deepEqual(upstream.asked, []);
});

test('a missing file under /ui/ is 404', async (t) => {
  const { upstream, front } = await scene(t);
  const long = 'a'.repeat(300);
  const missing = ['missing.js', 'assets', 'assets/', 'index.html/', 'index.html/x', '%zz', '%00', long];
  for (const name of missing) {
    const response = await ask(front.url, `/ui/${name}`);
    assert.equal(response.statusCode, 404, name);
  }
  assert.deepEqual(upstream.asked, []);
});

test('a path that leaves dist is 404', async (t) => {
  const { root, dist, upstream, front } = await scene(t);
  mkdirSync(path.join(root, 'dist-other'));
  for (const name of ['secret', 'dist-other/secret']) writeFileSync(path.join(root, name), 'secret');
  symlinkSync(path.join(root, 'secret'), path.join(dist, 'link'));

  const leaving = [
    '../secret', '%2e%2e/secret', '..%2fsecret', '%2E%2E%2Fsecret', 'assets/../../secret',
    '../dist-other/secret', 'link',
    // Leave the build directory, named dist, and come back into it.
    '../dist/index.html', '%2e%2e/dist/index.html', '..%2fdist%2findex.html', 'assets/../../dist/index.html',
  ];
  for (const name of leaving) {
    const response = await ask(front.url, `/ui/${name}`);
    assert.equal(response.statusCode, 404, name);
    assert.doesNotMatch(await text(response), /secret/);
  }
  assert.deepEqual(upstream.asked, []);
});

test('any other path is proxied', async (t) => {
  const requestBody = Buffer.from([0, 255, 13, 10, 128]);
  const responseBody = Buffer.from([1, 254, 13, 10, 129]);
  const requestHeaders = [
    'Host', 'front.test:18080', 'X-Twice', 'one', 'X-Twice', 'two', 'Cookie', 'session=1',
    'Content-Length', String(requestBody.length), 'Connection', 'close',
  ];
  const responseHeaders = [
    'Set-Cookie', 'a=1; Path=/', 'Set-Cookie', 'b=2', 'X-Case', 'Kept', 'Content-Length',
    String(responseBody.length), 'Date', 'Thu, 01 Jan 2026 00:00:00 GMT', 'Connection', 'close',
  ];
  let received;
  const { upstream, front } = await scene(t, async (req, res) => {
    received = { method: req.method, rawHeaders: req.rawHeaders, body: await buffer(req) };
    res.writeHead(418, 'Short and stout', responseHeaders).end(responseBody);
  });

  const requestPath = '/api/v1/a%2Fb/../c?q=1&q=two%20words';
  const response = await ask(front.url, requestPath, {
    method: 'PATCH', headers: requestHeaders, body: requestBody,
  });

  assert.deepEqual(received, { method: 'PATCH', rawHeaders: requestHeaders, body: requestBody });
  assert.equal(response.statusCode, 418);
  assert.equal(response.statusMessage, 'Short and stout');
  assert.deepEqual(response.rawHeaders, responseHeaders);
  assert.deepEqual(await buffer(response), responseBody);

  const others = ['/', '/ui', '/ui?x=/ui/', '/uix/', '/api/ui/'];
  for (const other of others) await ask(front.url, other);
  assert.deepEqual(upstream.asked, [requestPath, ...others]);
});

test('a streamed response reaches the client before the upstream ends it', async (t) => {
  let stream;
  const { front } = await scene(t, (req, res) => {
    stream = res;
    res.writeHead(200, { 'content-type': 'text/event-stream' }).flushHeaders();
  });

  // The headers alone open an EventSource: no event has been sent yet.
  const response = await ask(front.url, '/api/v1/events');
  assert.equal(response.headers['content-type'], 'text/event-stream');

  for (const event of ['data: 1\n\n', 'data: 2\n\n']) {
    stream.write(event);
    const [chunk] = await once(response, 'data');
    assert.equal(chunk.toString(), event);
  }
  stream.end();
  await once(response, 'end');
});

test('a client that hangs up ends the upstream request', async (t) => {
  let onRequest;
  const { front } = await scene(t, (req, res) => onRequest(res));

  for (const answered of [false, true]) {
    const upstreamResponse = new Promise((resolve) => { onRequest = resolve; });
    const request = http.get(`${front.url}/api/v1/events`, { agent: false });
    request.on('error', () => {});
    const stream = await upstreamResponse;
    if (answered) {
      stream.flushHeaders();
      await once(request, 'response');
    }
    const closed = once(stream, 'close');
    request.destroy();
    await closed;
  }
});

test('an upstream that fails after its headers fails the response', async (t) => {
  const { upstream, front } = await scene(t, (req, res) => {
    res.writeHead(200, { 'content-length': '10' }).write('half');
  });
  for (const end of ['destroy', 'resetAndDestroy']) {
    const response = await ask(front.url, '/api/v1/file');
    const failed = assert.rejects(text(response), /aborted/, end);
    upstream.sockets.at(-1)[end]();
    await failed;
  }
  assert.equal((await ask(front.url, '/ui/')).statusCode, 200);
});

test('an upstream certificate that is not from the CA is 502', async (t) => {
  const { root, dist, upstream } = await scene(t);
  const other = makeCertificates(path.join(root, 'other'));
  const untrusted = [
    { upstream: upstream.url, upstreamCa: other.caFile },
    // Signed by the CA, for the name localhost only.
    { upstream: `https://127.0.0.1:${upstream.port}`, upstreamCa: upstream.caFile },
  ];
  for (const options of untrusted) {
    const front = await serve(t, { dist, ...options });
    const response = await ask(front.url, '/api/v1/health/ready');
    assert.equal(response.statusCode, 502);
    assert.match(await text(response), /^ui-front: .*certificate/);
  }
  assert.deepEqual(upstream.asked, []);
});

test('an unreachable upstream is 502', async (t) => {
  const { upstream, front } = await scene(t);
  await upstream.close();
  const agent = new http.Agent({ keepAlive: true, maxSockets: 1 });
  t.after(() => agent.destroy());

  const response = await ask(front.url, '/api/v1/things', {
    method: 'POST', body: Buffer.alloc(4 * 1024 * 1024), agent,
  });
  const { localPort } = response.socket;
  assert.equal(response.statusCode, 502);
  assert.match(await text(response), /^ui-front: .*ECONNREFUSED/);

  // The same connection still serves: the failed request's body was read off it.
  const page = await ask(front.url, '/ui/', { agent });
  assert.equal(page.socket.localPort, localPort);
  assert.equal(await text(page), INDEX);
});

test('startFront fails when dist has no index.html', async (t) => {
  const { dist, upstream } = await scene(t);
  rmSync(path.join(dist, 'index.html'));
  await assert.rejects(
    serve(t, { dist, upstream: upstream.url, upstreamCa: upstream.caFile }),
    new RegExp(`${path.join(dist, 'index.html')} does not exist`),
  );
});

test('startFront refuses an upstream that is not an https origin', async (t) => {
  const { dist, upstream } = await scene(t);
  for (const url of [upstream.url.replace('https', 'http'), `${upstream.url}/api`, 'localhost']) {
    await assert.rejects(
      serve(t, { dist, upstream: url, upstreamCa: upstream.caFile }),
      /the upstream '.*' is not an https origin/,
      url,
    );
  }
});

test('the front listens on 127.0.0.1 only and is named localhost', async (t) => {
  const { front } = await scene(t);
  const { protocol, hostname, port } = new URL(front.url);
  assert.equal(`${protocol}//${hostname}`, 'http://localhost');
  assert.equal((await ask(`http://127.0.0.1:${port}`, '/ui/')).statusCode, 200);

  // Another loopback address, which a listener on every interface answers.
  const socket = net.connect(Number(port), '127.0.0.2');
  await assert.rejects(once(socket, 'connect'), { code: 'ECONNREFUSED' });
});

test('close ends open streams and frees the port', async (t) => {
  const { front } = await scene(t, (req, res) => res.flushHeaders());
  const stream = await ask(front.url, '/api/v1/events');
  const ended = assert.rejects(text(stream), /aborted/);

  await front.close();

  await ended;
  await assert.rejects(ask(front.url, '/ui/'), { code: 'ECONNREFUSED' });
});

test('the front serves dist in front of a server that startServer started', async (t) => {
  const { root, dist } = makeRoot(t);
  const spare = await startUpstream(t, root, () => {});
  await spare.close();
  const releaseDir = path.join(root, 'server');
  mkdirSync(releaseDir);
  symlinkSync(FAKE_SERVER, path.join(releaseDir, 'quicbaasd'));
  const env = {
    ...process.env,
    CORE_SERVER_DIR: releaseDir,
    CORE_SERVER_VERSION: '1.0.0',
    CORE_SERVER_ASSET: 'quicbaasd-1.0.0-linux-amd64',
    FAKE_CORE_SERVER_MODE: '',
  };
  const starting = startServer({
    env, port: spare.port, stateDir: path.join(root, 'state'), deadlineMs: SERVER_DEADLINE_MS,
  });
  t.after(async () => (await starting).stop());
  const server = await starting;

  const front = await serve(t, { dist, upstream: server.url, upstreamCa: server.caFile });

  assert.equal(await text(await ask(front.url, '/ui/')), INDEX);
  assert.equal((await ask(front.url, '/api/v1/health/ready')).statusCode, 200);
  assert.equal((await ask(front.url, '/api/v1/other')).statusCode, 404);
});

test('the command serves the front', async (t) => {
  const { dist, upstream } = await scene(t);
  const child = spawn(
    process.execPath,
    [COMMAND, '--dist', dist, '--upstream', upstream.url, '--upstream-ca', upstream.caFile, '--port', '0'],
    { stdio: ['ignore', 'pipe', 'inherit'] },
  );
  const closed = once(child, 'close');
  t.after(async () => {
    child.kill('SIGKILL');
    await closed;
  });

  const [line] = await once(child.stdout, 'data');
  const [, url] = /^ui-front: ready at (http:\/\/localhost:\d+)\/ui\/\n$/.exec(line);

  assert.equal(await text(await ask(url, '/ui/')), INDEX);
  assert.equal(await text(await ask(url, '/api')), 'the upstream');
  child.kill('SIGTERM');
  assert.deepEqual(await closed, [null, 'SIGTERM']);
});

test('the command exits non-zero when the front does not start', async (t) => {
  const { dist, upstream, front } = await scene(t);
  const { port } = new URL(front.url);
  const run = (distDir, caFile) => spawnSync(
    process.execPath,
    [COMMAND, '--dist', distDir, '--upstream', upstream.url, '--upstream-ca', caFile, '--port', port],
    { encoding: 'utf8', timeout: TEST_TIMEOUT_MS },
  );
  const cases = [
    [run(path.join(dist, 'assets'), upstream.caFile), /^ui-front: .*index\.html does not exist/],
    [run(dist, path.join(dist, 'no-ca.crt')), /^ui-front: ENOENT.*no-ca\.crt/],
    [run(dist, upstream.caFile), /^ui-front: .*EADDRINUSE/],
  ];
  for (const [{ status, stderr }, message] of cases) {
    assert.match(stderr, message);
    assert.equal(status, 1);
  }
});

test('the command refuses a missing or malformed option', () => {
  const options = { '--dist': 'dist', '--upstream': 'https://localhost:1', '--upstream-ca': 'ca.crt', '--port': '18080' };
  const cases = [
    ...Object.keys(options).map((name) => [{ ...options, [name]: '' }, new RegExp(`${name} `)]),
    [{ ...options, '--port': '18080x' }, /--port /],
    [{ ...options, '--port': '65536' }, /--port /],
    [{ ...options, '--other': 'x' }, /--other/],
  ];
  for (const [given, message] of cases) {
    const args = Object.entries(given).map(([name, value]) => `${name}=${value}`);
    const { status, stderr } = spawnSync(process.execPath, [COMMAND, ...args], {
      encoding: 'utf8', timeout: TEST_TIMEOUT_MS,
    });
    assert.match(stderr, message);
    assert.equal(status, 2, args.join(' '));
  }
});
