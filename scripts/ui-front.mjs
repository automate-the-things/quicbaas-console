#!/usr/bin/env node
// ui-front: serves this repository's build in front of the core server the
// browser tests run against, because a released server carries no web console.
//
// /ui/ and /ui/<file> come from the build. Every other request goes to the
// upstream server as it came, over TLS that trusts only the given CA file, and
// the answer comes back as it is sent. It listens on 127.0.0.1 only.
//
// Usage: node scripts/ui-front.mjs --dist <dir> --upstream <url> --upstream-ca <file> --port <n>
// The upstream is an https origin whose CA file exists; port 0 takes a free
// port. The command stays in the foreground until a signal ends it. A front
// that does not start is exit 1, a usage error exit 2.

import { once } from 'node:events';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { readFile, realpath } from 'node:fs/promises';
import http from 'node:http';
import https from 'node:https';
import path from 'node:path';
import { pipeline } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { inside } from './check-self-contained.mjs';

const UI_PATH = '/ui/';

// The types of the files the build holds.
const CONTENT_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};
const OTHER_CONTENT_TYPE = 'application/octet-stream';

// What reading a path that names no file fails with; ERR_INVALID_ARG_VALUE is
// for a NUL byte in it.
const NO_FILE_CODES = new Set([
  'ENOENT', 'ENOTDIR', 'EISDIR', 'ENAMETOOLONG', 'ERR_INVALID_ARG_VALUE',
]);

// startFront serves dist at /ui/ and passes every other request to upstream,
// whose certificate upstreamCa must have signed. It resolves to { url, close }
// once it listens; close() ends every open connection and frees the port.
export async function startFront({ dist, upstream, upstreamCa, port }) {
  const index = path.join(dist, 'index.html');
  if (!existsSync(index)) throw new Error(`${index} does not exist: build the frontend first`);
  const root = realpathSync(dist);
  const target = { origin: parseOrigin(upstream), ca: readFileSync(upstreamCa) };

  const server = http.createServer((req, res) => {
    if (req.url.startsWith(UI_PATH)) serveFile(root, req, res);
    else proxy(target, req, res);
  });
  // Not 'localhost': that can bind ::1, which a client on a host without IPv6 does not try.
  server.listen(port, '127.0.0.1');
  await once(server, 'listening');

  const close = () => new Promise((resolve) => {
    server.close(() => resolve());
    server.closeAllConnections();
  });
  return { url: `http://localhost:${server.address().port}`, close };
}

// parseOrigin returns upstream as a URL, and refuses one that is not https or
// that has a path, which no request would use.
function parseOrigin(upstream) {
  const url = URL.canParse(upstream) ? new URL(upstream) : null;
  if (url?.protocol !== 'https:' || url.href !== `${url.origin}/`) {
    throw new Error(`the upstream '${upstream}' is not an https origin`);
  }
  return url;
}

// serveFile answers with the file of root that the request path names.
async function serveFile(root, req, res) {
  const [requestPath] = req.url.split('?', 1);
  try {
    const name = decodeURIComponent(requestPath.slice(UI_PATH.length)) || 'index.html';
    // Before path.join collapses it: '../dist/x' leaves a root named dist and comes back.
    if (climbsOut(name)) {
      answer(res, 404, 'not found');
      return;
    }
    // The real path resolves symbolic links before the check.
    const file = await realpath(path.join(root, name));
    if (!inside(root, file)) {
      answer(res, 404, 'not found');
      return;
    }
    const body = await readFile(file);
    const type = CONTENT_TYPES[path.extname(file)] ?? OTHER_CONTENT_TYPE;
    res.writeHead(200, { 'content-type': type, 'content-length': body.length }).end(body);
  } catch (err) {
    if (err instanceof URIError || NO_FILE_CODES.has(err.code)) answer(res, 404, 'not found');
    else answer(res, 500, err.message);
  }
}


// climbsOut tells whether the segments of name, in order, go above the
// directory they start in at any point.
function climbsOut(name) {
  let depth = 0;
  for (const segment of name.split('/')) {
    if (segment === '..') depth -= 1;
    else if (segment !== '' && segment !== '.') depth += 1;
    if (depth < 0) return true;
  }
  return false;
}

// proxy sends the request to the upstream and its answer back, neither
// buffered. An upstream that gives no answer is 502; one that fails after its
// headers cuts the response off, so the client sees the failure too.
function proxy({ origin, ca }, req, res) {
  const upstreamRequest = https.request(origin, {
    method: req.method,
    path: req.url,
    headers: req.rawHeaders,
    ca,
    rejectUnauthorized: true,
    agent: false,
  });
  upstreamRequest.on('response', (upstreamResponse) => {
    const { statusCode, statusMessage, rawHeaders } = upstreamResponse;
    res.writeHead(statusCode, statusMessage, rawHeaders);
    // An EventSource opens on the headers, before the first event.
    res.flushHeaders();
    // On a failure of either side pipeline destroys both, which reports it.
    pipeline(upstreamResponse, res, () => {});
  });
  upstreamRequest.on('error', (err) => {
    if (res.headersSent) {
      res.destroy();
      return;
    }
    answer(res, 502, `the upstream did not answer: ${err.message || err.code}`);
    // The rest of the body is read off the connection, which can then be reused.
    req.resume();
  });
  // Also when the client hangs up: an event stream would stay open upstream.
  res.on('close', () => upstreamRequest.destroy());
  req.pipe(upstreamRequest);
}

function answer(res, status, message) {
  res.writeHead(status, { 'content-type': 'text/plain; charset=utf-8' }).end(`ui-front: ${message}\n`);
}

// parseCommand reads --dist <dir> --upstream <url> --upstream-ca <file> --port <n>.
function parseCommand(argv) {
  const { values } = parseArgs({
    args: argv,
    options: {
      dist: { type: 'string' },
      upstream: { type: 'string' },
      'upstream-ca': { type: 'string' },
      port: { type: 'string' },
    },
  });
  if (!values.dist) throw new Error('--dist <dir> is required');
  if (!values.upstream) throw new Error('--upstream <url> is required');
  if (!values['upstream-ca']) throw new Error('--upstream-ca <file> is required');
  const port = Number(values.port);
  if (!/^\d+$/.test(values.port ?? '') || port > 65535) {
    throw new Error('--port <n> is required, from 0 to 65535');
  }
  return { dist: values.dist, upstream: values.upstream, upstreamCa: values['upstream-ca'], port };
}

async function main() {
  let options;
  try {
    options = parseCommand(process.argv.slice(2));
  } catch (err) {
    console.error(`ui-front: ${err.message}`);
    process.exitCode = 2;
    return;
  }
  try {
    const { url } = await startFront(options);
    console.log(`ui-front: ready at ${url}${UI_PATH}`);
  } catch (err) {
    console.error(`ui-front: ${err.message}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
