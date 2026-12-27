#!/usr/bin/env node
// fake-core-server: stands in for the core server binary in the tests of
// core-server.mjs. It takes the same arguments, prints them, writes its CA to
// <data-dir>/certs/ca-chain.crt and answers the readiness path over TLS.
//
// FAKE_CORE_SERVER_MODE makes it misbehave:
//   exit         print 50 numbered lines and exit with code 3
//   never-ready  answer the readiness path with 503
//   stall        answer the first request with 503 and never answer another
//   foreign-ca   serve a certificate its CA file did not sign, and exit when
//                a client hangs up
//   ignore-term  do not end on SIGTERM

import { readFileSync } from 'node:fs';
import https from 'node:https';
import path from 'node:path';
import { parseArgs } from 'node:util';

import { makeCertificates } from './tls-fixture.mjs';

const READY_PATH = '/api/v1/health/ready';

const mode = process.env.FAKE_CORE_SERVER_MODE ?? '';
const args = process.argv.slice(2);
console.log(`fake-core-server: ${JSON.stringify(args)}`);

if (mode === 'exit') {
  for (let i = 1; i <= 50; i++) console.log(`line ${i} of 50`);
  process.exit(3);
}

process.on('SIGTERM', () => {
  if (mode === 'ignore-term') return;
  console.log('ended on SIGTERM');
  process.exit(0);
});

const { values } = parseArgs({
  args,
  strict: false,
  options: { 'http-port': { type: 'string' }, 'data-dir': { type: 'string' } },
});

const certs = path.join(values['data-dir'], 'certs');
const own = makeCertificates(certs);
const served = mode === 'foreign-ca' ? makeCertificates(path.join(certs, 'foreign')) : own;

let requests = 0;
const server = https.createServer(
  { cert: readFileSync(served.certFile), key: readFileSync(served.keyFile) },
  (req, res) => {
    if (mode === 'stall' && requests++ > 0) return;
    const status = mode === 'never-ready' || mode === 'stall' ? 503 : 200;
    res.writeHead(req.url === READY_PATH ? status : 404).end();
  },
);
if (mode === 'foreign-ca') {
  server.on('connection', (socket) => socket.on('close', () => process.exit(1)));
}
// Not 'localhost': that can bind ::1, which a client on a host without IPv6 does not try.
server.listen(Number(values['http-port']), '127.0.0.1');
