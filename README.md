# quicbaas-console

The web UI and desktop GUI front end of [go-quicbaas](https://github.com/automate-the-things/go-quicbaas).

| Path |
|---|
| `cmd/quicbaas/frontend/` |
| `test/e2e/` |
| `test/integration/gui/` |

The paths are the ones these directories have in go-quicbaas, so a change written there applies here unchanged. Build output is not kept in this repository.

## Provenance

Imported from go-quicbaas at commit `0b36fea17a592e015363f70d7dfcd07a73e83d14`. The history of these files before the import is in that repository.

## Status

Alpha. It builds with the handbook web template (`build/web.mk`): `make
web-check` without Node, `make deps lint typecheck test build` in the
toolchain image. The frontend is skipped (`make web-skips`) until
go-quicbaas publishes the TypeScript SDK it imports; `make lint` still
runs the repository checks in `scripts/`. See CLAUDE.md.
