<!-- MIRROR — canonical text in CLAUDE.md. Edit CLAUDE.md first. -->

# Engineering Standards

All coding, testing, error, API, SDK, configuration, observability and
security standards live in the handbook and BIND this project — read
them there; never copy them here. The handbook is the company's standards
repository, checked out beside this one for people and agents to read; no
target, script or build step reads it, so the build stays self-contained
(the templates this repository takes from it, `build/web.mk` and the
`scripts/` pins, are copied in):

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
only what is particular to this repository. CLAUDE.md is canonical and
AGENTS.md mirrors it: change both in one commit.

# quicbaas-console

The web UI and desktop GUI front end of go-quicbaas (Svelte 5, Vite,
TypeScript). The sources are owned here; go-quicbaas will embed and serve the
built `dist/`. The paths are the ones go-quicbaas uses (README.md, Layout).

| Path | What |
|---|---|
| `cmd/quicbaas/frontend/` | the GUI: `src/`, vitest unit tests in `test/*.test.ts`, Playwright suites in `test/e2e/` |
| `test/e2e/` | the dockerized Playwright harness; its Dockerfile copies go-quicbaas's Go module and `sdk/typescript`, so it builds only in a go-quicbaas source tree, not here |
| `scripts/` | repository checks and their tests (`*.test.mjs`, `node --test`), the tool and core server pins (`tool-pins.sh`, `core-pins.sh`), the core server starter (`core-server.mjs`), the toolchain container runner (`in-toolchain-image.sh`) and CI helpers |
| `docs/` | the specification (`SPEC.md`) and one folder per feature: a user guide, and an architecture page where the feature has one |

## Build and test

The root `Makefile` sets the unit and includes `build/web.mk`, the handbook
web template (verbatim; handbook software/conventions/gui-projects.md);
CI runs the same targets.

```bash
make web-check       # the unit list, skips and lock files (no Node)
make web-skips       # each skipped unit and its one reason
make toolchain-image # the image name; make docker-build-toolchain builds it
scripts/in-toolchain-image.sh "$(make -s toolchain-image)" make lint   # or typecheck, test, build
```

The toolchain container works on a copy of the checkout, with no network
unless `IN_IMAGE_NETWORK=bridge`, and nothing it writes comes back. `make deps`,
`make lock` and `make e2e` need the network. CI installs the dependencies
with `IN_IMAGE_NETWORK=bridge` and `make -s deps-tar`, and unpacks that stream
in the checkout.

`make lint` first runs `scripts-lint` (the Makefile's one addition to the
template, a prerequisite of its `lint`): the `scripts/*.test.mjs` tests and
`scripts/check-self-contained.mjs` over the tree, leaving out the manifests
of skipped units, so both run while the frontend is skipped. Per unit, the
targets run the package.json scripts: `lint` is
`scripts/check-self-contained.mjs`;
`typecheck` is svelte-check held to its baseline by
`scripts/svelte-check-baseline.mjs` (the errors the import carried: lower
the number in package.json as they are fixed); `test` is vitest; `e2e` is
Playwright. `make e2e` sets `CORE_SERVER_DIR` to `.core/server`, where CI
unpacks the server release pinned in `scripts/core-pins.sh`.
`scripts/core-server.mjs` starts that server, but `playwright.config.ts` has
no `webServer` and does not call it yet: it expects a running server at
`QUICBAAS_UI_URL`. While the frontend is skipped, only `scripts-lint` does any
work, and `make dist` fails.

Node, npm and Playwright are `scripts/tool-pins.sh`'s (the template's, the
one pin); `make deps` fails when package.json's `engines`,
`packageManager` or `@playwright/test` disagree. A package-lock.json changes
only through `make lock`.

## Dependencies

A unit that builds reaches nothing outside this repository:
`scripts/check-self-contained.mjs` fails on a `file:`/`link:` dependency or
lock entry that resolves outside it, whose real path (symbolic links
followed) is outside it, or that is not a tracked path, and on tracked
build output (`node_modules/`, `dist/`). The frontend's `file:` SDK
dependencies fail that check; they are why it is skipped, and the check
leaves its manifests out only while it is.

The frontend imports `@quicbaas/sdk` and `@quicbaas/svelte-security`, both
from go-quicbaas's `sdk/typescript`. go-quicbaas releases carry the first as
`go-quicbaas-sdk-<version>.tgz`.
No release carries the second, so the frontend is skipped in every target with
the one reason `core-sdk-unpublished` (`WEB_SKIP.quicbaas-console` in the
Makefile). Nothing is vendored.

What go-quicbaas must publish for the skip to go, on the same release as the
SDK (handbook `gui-projects.md` §4):

- `go-quicbaas-svelte-security-<version>.tgz` and its `.sha256`: `npm pack` of
  `@quicbaas/svelte-security`, built, its `version` the release's.
- The Linux server built with the `rest` tag: without it the server has no
  REST API, login or readiness path, so the browser tests cannot run.

Then, in one change:

1. package.json names both packages by release asset URL at that one version,
   with an `overrides` entry for each (`gui-projects.md` §3).
2. `scripts/core-pins.sh` pins the server of the same release.
3. `playwright.config.ts` starts that server from `CORE_SERVER_DIR`, through
   `scripts/core-server.mjs`.
4. The skip goes, then `make lock` rewrites the lock: `make lock` leaves a
   skipped unit alone. It also takes `@playwright/test` 1.66.0, the pin; until
   then the lock holds an older one and `npm ci` would fail on the mismatch.
