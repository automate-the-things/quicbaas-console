#!/usr/bin/env node
// check-self-contained: the repository builds on its own.
//
// It fails when
//   - a tracked package.json or package-lock.json names a local path
//     (file:, link:, or a lock entry's path) that resolves outside the
//     repository root, so a build would read a sibling checkout;
//   - a tracked file is build output (node_modules/, dist/, *.tsbuildinfo).
//
// Usage: node scripts/check-self-contained.mjs [repo-root]
// The file list is `git ls-files` in the root.

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEP_FIELDS = ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies'];
const LOCAL_SPEC = /^(file|link):/;
const BUILD_OUTPUT = /(^|\/)(node_modules|dist)\/|\.tsbuildinfo$/;

function inside(root, p) {
  const rel = path.relative(root, p);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

// checkTree returns the problems found in the tracked files of root.
export function checkTree(root, files) {
  const problems = [];
  const escapes = (file, what, target) => {
    const resolved = path.resolve(root, path.dirname(file), target);
    if (!inside(root, resolved)) {
      problems.push(`${file}: ${what} resolves outside the repository (${target})`);
    }
  };

  for (const file of files) {
    if (BUILD_OUTPUT.test(file)) {
      problems.push(`${file}: build output is tracked`);
      continue;
    }
    const base = path.basename(file);
    if (base !== 'package.json' && base !== 'package-lock.json') continue;
    const doc = JSON.parse(readFileSync(path.join(root, file), 'utf8'));
    const manifests = [doc];
    if (base === 'package-lock.json') {
      for (const [key, entry] of Object.entries(doc.packages ?? {})) {
        if (key !== '') escapes(file, `lock entry "${key}"`, key);
        const resolved = entry?.resolved;
        if (typeof resolved === 'string' && (LOCAL_SPEC.test(resolved) || entry.link === true)) {
          escapes(file, `lock entry "${key}" resolved`, resolved.replace(LOCAL_SPEC, ''));
        }
        manifests.push(entry ?? {});
      }
    }
    for (const m of manifests) {
      for (const field of DEP_FIELDS) {
        for (const [name, spec] of Object.entries(m[field] ?? {})) {
          if (typeof spec === 'string' && LOCAL_SPEC.test(spec)) {
            escapes(file, `${field}.${name}`, spec.replace(LOCAL_SPEC, ''));
          }
        }
      }
    }
  }
  return [...new Set(problems)];
}

function main() {
  const root = path.resolve(process.argv[2] ?? '.');
  const files = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' })
    .split('\0')
    .filter(Boolean);
  const problems = checkTree(root, files);
  for (const p of problems) console.error(`check-self-contained: ${p}`);
  if (problems.length > 0) process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
