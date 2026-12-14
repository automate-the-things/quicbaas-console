#!/usr/bin/env node
// check-self-contained: the repository builds on its own.
//
// It fails when
//   - a tracked package.json or package-lock.json names a local path
//     (file:, link:, or a lock entry's path) that resolves outside the
//     repository root, that no tracked file is at or under (an ignored
//     link to a sibling checkout, say), or whose real path, symbolic links
//     followed, is outside the root; a build would read outside the
//     repository;
//   - a tracked file is build output (node_modules/, dist/, *.tsbuildinfo).
//
// Usage: node scripts/check-self-contained.mjs [--skip <dir>]... [repo-root]
// The file list is `git ls-files` in the root. --skip leaves out the
// package.json and package-lock.json files under <dir> (a unit the Makefile
// skips); build output is checked everywhere.

import { execFileSync } from 'node:child_process';
import { readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEP_FIELDS = ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies'];
const LOCAL_SPEC = /^(file|link):/;
const BUILD_OUTPUT = /(^|\/)(node_modules|dist)\/|\.tsbuildinfo$/;

export function inside(root, p) {
  const rel = path.relative(root, p);
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel));
}

// realpathOrNull is the real path of p, or null when p does not exist.
function realpathOrNull(p) {
  try {
    return realpathSync(p);
  } catch (err) {
    if (err.code === 'ENOENT' || err.code === 'ENOTDIR') return null;
    throw err;
  }
}

// under reports whether the repository-relative path rel is dir or lies under it.
function under(rel, dir) {
  const d = dir.replace(/\/+$/, '');
  return d === '' || d === '.' || rel === d || rel.startsWith(`${d}/`);
}

// checkTree returns the problems found in the tracked files of root,
// leaving out the package manifests under each directory in skip.
export function checkTree(root, files, skip = []) {
  const problems = [];
  const realRoot = realpathOrNull(root) ?? root;
  const tracked = files.map((f) => f.split(path.sep).join('/'));
  const isTracked = (rel) => rel === '' || tracked.some((f) => under(f, rel));
  const escapes = (file, what, target) => {
    const resolved = path.resolve(root, path.dirname(file), target);
    if (!inside(root, resolved)) {
      problems.push(`${file}: ${what} resolves outside the repository (${target})`);
      return;
    }
    const real = realpathOrNull(resolved);
    if (real !== null && !inside(realRoot, real)) {
      problems.push(`${file}: ${what} is a link out of the repository (${target} -> ${real})`);
      return;
    }
    const rel = path.relative(root, resolved).split(path.sep).join('/');
    if (!isTracked(rel)) {
      problems.push(`${file}: ${what} is not a tracked path (${target})`);
    }
  };

  for (const file of files) {
    if (BUILD_OUTPUT.test(file)) {
      problems.push(`${file}: build output is tracked`);
      continue;
    }
    const base = path.basename(file);
    if (base !== 'package.json' && base !== 'package-lock.json') continue;
    if (skip.some((dir) => under(file, dir))) continue;
    const doc = JSON.parse(readFileSync(path.join(root, file), 'utf8'));
    const manifests = [doc];
    if (base === 'package-lock.json') {
      for (const [key, entry] of Object.entries(doc.packages ?? {})) {
        // node_modules/... keys are install locations; any other key is the
        // local path a link entry points at.
        if (key !== '' && !/(^|\/)node_modules\//.test(key)) escapes(file, `lock entry "${key}"`, key);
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

// parseArgs reads [--skip <dir>]... [repo-root].
export function parseArgs(argv) {
  const skip = [];
  let root = '.';
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--skip') {
      if (i + 1 >= argv.length) throw new Error('--skip needs a directory');
      skip.push(argv[++i]);
    } else {
      root = argv[i];
    }
  }
  return { root: path.resolve(root), skip };
}

function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`check-self-contained: ${err.message}`);
    process.exit(2);
  }
  const { root, skip } = args;
  const files = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' })
    .split('\0')
    .filter(Boolean);
  const problems = checkTree(root, files, skip);
  for (const p of problems) console.error(`check-self-contained: ${p}`);
  if (problems.length > 0) process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
