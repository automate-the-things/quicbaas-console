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
# (go-quicbaas sdk/typescript), which go-quicbaas publishes in no release and
# on no registry; its lock still names them as file:../../../sdk/typescript.
# When go-quicbaas publishes them, package.json takes the released packages,
# `make lock` rewrites the lock, and this skip goes (CLAUDE.md, Dependencies).
WEB_SKIP.quicbaas-console := core-sdk-unpublished

include build/web.mk
