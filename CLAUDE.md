# Agent Identity — load first

**This project's agent is [`.claude/agents/quicbaas-console.md`](.claude/agents/quicbaas-console.md).
Load it before doing anything else.** It is the ONLY identity used in this
repository: every session, teammate, or subagent working here — including
cross-repo visitors — assumes the `agent-quicbaas-console` identity for all git and
Gitea actions, exactly as if started locally in this project. The agent file
states where the signing key, token, and company standards live; the
handbook's conventions are the source of truth and are never duplicated here.

# Engineering Standards

All coding, testing, error, API, SDK, configuration, observability and
security standards live in the handbook and BIND this project — read
them there; never copy them here:

- `../handbook/software/conventions/clean-code.md` — Clean-code principles (all
  languages): KISS/DRY/YAGNI/Boy Scout as bounded here, naming, function
  shape, comments, absence and failure
- `../handbook/software/conventions/testing-guidelines.md` — TDD, coverage, mutation
  verification, race/timing rules
- `../handbook/software/conventions/errors.md`, `api-conventions.md`,
  `sdk-conventions.md`, `configuration.md`, `observability.md`,
  `security-review.md`
- `../handbook/software/conventions/sdlc.md` — GitHub Flow, §2a local review before
  every push, merge + both-sided branch deletion

# Company Standards (AutomateTheThings)

The company standards are the handbook's (`../handbook/`); this file holds
only what is particular to this repository.

# quicbaas-console

The web UI and desktop GUI front end of go-quicbaas (Svelte 5, Vite,
TypeScript), imported at the paths it has in go-quicbaas (README.md,
Provenance), so a change written there applies here unchanged.

| Path | What |
|---|---|
| `cmd/quicbaas/frontend/` | the GUI: `src/`, vitest unit tests in `test/*.test.ts`, Playwright suites in `test/e2e/` |
| `test/e2e/` | the dockerized Playwright harness (needs a go-quicbaas server) |
| `test/integration/gui/` | notes on the GUI integration suite |
| `scripts/` | repository checks and their tests (`*.test.mjs`, `node --test`) |

## Build and test

The root `Makefile` sets the unit and includes `build/web.mk`, the handbook
web template (verbatim; handbook software/conventions/gui-projects.md);
CI runs the same targets.

```bash
make web-check       # the unit list, skips and lock files (no Node)
make web-skips       # each skipped unit and its one reason
make toolchain-image # the image name; make docker-build-toolchain builds it
scripts/in-toolchain-image.sh "$(make -s toolchain-image)" make deps   # then lint, typecheck, test, build, e2e
```

Per unit, the targets run the package.json scripts: `lint` is
`scripts/check-self-contained.mjs` and the `scripts/*.test.mjs` tests;
`typecheck` is svelte-check held to its baseline by
`scripts/svelte-check-baseline.mjs` (the errors the import carried: lower
the number in package.json as they are fixed); `test` is vitest; `e2e` is
Playwright against the core server release pinned in `scripts/core-pins.sh`.

Node, npm and Playwright are `scripts/tool-pins.sh`'s (the template's, the
one pin); `make deps` fails when package.json's `engines`,
`packageManager` or `@playwright/test` disagree. A package-lock.json changes
only through `make lock`.

## Dependencies

The build reaches nothing outside this repository: the frontend's lint
fails on a `file:`/`link:` dependency or lock entry that resolves outside
it, and on tracked build output (`node_modules/`, `dist/`).

The SDK the frontend imports (`@quicbaas/sdk`, `@quicbaas/svelte-security`)
is go-quicbaas's `sdk/typescript`, published in no release and on no
registry. The frontend unit is therefore skipped in every target with the
one reason `core-sdk-unpublished` (`WEB_SKIP.quicbaas-console` in the
Makefile). Nothing is vendored.

What go-quicbaas must publish for the skip to go:

- `@quicbaas/sdk` 0.1.0 (`sdk/typescript`, `dist/` built) and
  `@quicbaas/svelte-security` 0.1.0 (`sdk/typescript/svelte-security`, not
  `private`), on an npm registry CI reads, or as release assets
  `quicbaas-sdk-0.1.0.tgz` and `quicbaas-svelte-security-0.1.0.tgz` (`npm
  pack`) with their `.sha256`.

Then package.json takes those versions, `make lock` rewrites the lock (it
also takes `@playwright/test` 1.66.0, the pin), and the skip goes.
