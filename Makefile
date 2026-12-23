# quicbaas-console: the web UI and desktop GUI front end of go-quicbaas.
#
# Every target is the handbook web template's (build/web.mk, verbatim;
# handbook software/conventions/gui-projects.md §2): `make web-check`,
# `web-skips` and `toolchain-image` need no Node; deps, lint, typecheck,
# test, build, e2e and dist run in the toolchain image
# (scripts/in-toolchain-image.sh "$(make -s toolchain-image)" make <target>).
# The Node, npm and Playwright pins are scripts/tool-pins.sh's; the core
# server release the e2e suite runs against is scripts/core-pins.sh's.

WEB_NAME = quicbaas-console

# The one GUI npm project, at the path it has in go-quicbaas. Its Playwright
# suite (test/e2e) lives in it, so there is no test-only unit.
WEB_UNITS = cmd/quicbaas/frontend:quicbaas-console

# The frontend depends on @quicbaas/sdk and @quicbaas/svelte-security
# (go-quicbaas sdk/typescript). go-quicbaas releases carry the first; no
# release carries the second. package.json and the lock still name both by
# file: paths into a go-quicbaas source tree. When a release carries both,
# package.json takes the released packages, this skip goes, and `make lock`
# rewrites the lock (CLAUDE.md, Dependencies).
WEB_SKIP.quicbaas-console := core-sdk-unpublished

include build/web.mk

# `make lint` also runs scripts-lint, whatever units are skipped: the
# repository checks' own tests (scripts/*.test.mjs) and
# scripts/check-self-contained.mjs over the whole tree. The package.json and
# package-lock.json of a skipped unit are left out of the dependency check
# (its file: SDK dependencies are why it is skipped); tracked build output
# fails anywhere. This only adds a prerequisite to the template's lint.
SKIPPED_DIRS = $(foreach u,$(WEB_UNITS) $(WEB_TEST_UNITS),$(if $(call unit_on,$(u)),,$(call unit_dir,$(u))))

.PHONY: scripts-lint
scripts-lint:
	@echo "== scripts: node --test, check-self-contained" >&2
	@node --test scripts/*.test.mjs
	@node scripts/check-self-contained.mjs $(addprefix --skip ,$(SKIPPED_DIRS)) .

lint: scripts-lint
