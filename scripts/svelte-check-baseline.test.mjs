// Tests of svelte-check-baseline.mjs: run by `make lint` (the Makefile's
// scripts-lint, node --test).

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { errorCount, verdict } from './svelte-check-baseline.mjs';

const DONE = '1797199919323 COMPLETED 3924 FILES 66 ERRORS 21 WARNINGS 43 FILES_WITH_PROBLEMS';

test('errorCount reads the COMPLETED line', () => {
  assert.equal(errorCount(`1797199919322 ERROR "a.svelte" 1:1 "x"\n${DONE}\n`), 66);
});

test('errorCount is undefined when svelte-check did not complete', () => {
  assert.equal(errorCount('1797199919322 START "/repo"\n'), undefined);
});

test('the baseline count passes', () => {
  assert.equal(verdict(66, 66).fail, false);
});

test('more errors than the baseline fail', () => {
  const v = verdict(67, 66);
  assert.equal(v.fail, true);
  assert.match(v.message, /more than the baseline 66/);
});

test('fewer errors than the baseline fail, asking to lower it', () => {
  const v = verdict(60, 66);
  assert.equal(v.fail, true);
  assert.match(v.message, /lower it to 60/);
});

test('an incomplete run fails', () => {
  assert.equal(verdict(undefined, 66).fail, true);
});
