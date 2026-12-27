// tls-fixture: a throwaway CA and a localhost certificate, made with openssl
// when a test asks for them. No key is committed.

import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const OPENSSL_CONFIG = `
[req]
distinguished_name = subject
[subject]
[ca]
basicConstraints = critical, CA:TRUE
keyUsage = critical, keyCertSign
[server]
basicConstraints = critical, CA:FALSE
subjectAltName = DNS:localhost
`;

// makeCertificates writes a new CA and a localhost certificate it signed under
// dir, and returns the paths { caFile, certFile, keyFile }.
export function makeCertificates(dir) {
  mkdirSync(dir, { recursive: true });
  const file = (name) => path.join(dir, name);
  const config = file('openssl.cnf');
  writeFileSync(config, OPENSSL_CONFIG);

  const caFile = file('ca-chain.crt');
  const caKey = file('ca.key');
  const certFile = file('server.crt');
  const keyFile = file('server.key');
  const newCertificate = ['req', '-x509', '-config', config, '-days', '1', '-noenc'];
  const newKey = ['-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:P-256'];
  const openssl = (args) => execFileSync('openssl', args, { stdio: 'pipe' });
  openssl([
    ...newCertificate, ...newKey, '-extensions', 'ca', '-subj', '/CN=test CA',
    '-keyout', caKey, '-out', caFile,
  ]);
  openssl([
    ...newCertificate, ...newKey, '-extensions', 'server', '-subj', '/CN=localhost',
    '-CA', caFile, '-CAkey', caKey, '-keyout', keyFile, '-out', certFile,
  ]);
  return { caFile, certFile, keyFile };
}
