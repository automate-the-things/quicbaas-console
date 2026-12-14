#!/usr/bin/env node
// svelte-check-baseline: run svelte-check in the current npm project and hold
// its error count to a baseline: the errors the frontend carried when it was
// imported from go-quicbaas, which never ran svelte-check on it. It fails on
// any error past the baseline, and when the count falls, so a fix lowers the
// baseline in the same change.
//
// Usage (a unit's "typecheck" script):
//   node <repo>/scripts/svelte-check-baseline.mjs <baseline> [svelte-check args...]

import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// errorCount reads the error count from svelte-check's machine output, or
// returns undefined when the run did not complete.
export function errorCount(output) {
  const m = /^\d+ COMPLETED \d+ FILES (\d+) ERRORS/m.exec(output);
  return m ? Number(m[1]) : undefined;
}

// verdict returns the message for a count against the baseline, and whether
// it fails.
export function verdict(errors, baseline) {
  if (errors === undefined) return { fail: true, message: 'svelte-check did not complete' };
  if (errors > baseline) {
    return { fail: true, message: `svelte-check: ${errors} errors, more than the baseline ${baseline}` };
  }
  if (errors < baseline) {
    return { fail: true, message: `svelte-check: ${errors} errors, fewer than the baseline: lower it to ${errors}` };
  }
  return { fail: false, message: `svelte-check: ${errors} errors (baseline ${baseline})` };
}

function main() {
  const [baseline, ...args] = process.argv.slice(2);
  if (!/^\d+$/.test(baseline ?? '')) {
    console.error('usage: svelte-check-baseline.mjs <baseline> [svelte-check args...]');
    process.exit(2);
  }
  const run = spawnSync('npx', ['--no-install', 'svelte-check', '--output', 'machine', ...args], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  const output = `${run.stdout ?? ''}${run.stderr ?? ''}`;
  const errors = errorCount(output);
  const v = verdict(errors, Number(baseline));
  if (v.fail) {
    for (const line of output.split('\n')) if (/^\d+ ERROR /.test(line)) console.error(line);
    if (errors === undefined) console.error(output);
  }
  (v.fail ? console.error : console.log)(v.message);
  process.exit(v.fail ? 1 : 0);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
