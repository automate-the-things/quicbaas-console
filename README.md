# quicbaas-console

> **Status: REFERENCE** · Last verified: 2026-12-23
> The web UI and desktop GUI front end of [go-quicbaas](https://github.com/automate-the-things/go-quicbaas), whose sources live here.

A Svelte 5 and TypeScript application built with Vite. One bundle serves two shells: the go-quicbaas daemon at `/ui/`, over REST, and the go-quicbaas desktop client, over Wails bindings. go-quicbaas owns the server, the desktop window and its bindings, and the embedding of the built bundle.

## Status

Alpha, and not buildable from this repository yet. The frontend imports two go-quicbaas packages:

- `@quicbaas/sdk` is released: version 0.16.14-alpha is the asset `go-quicbaas-sdk-0.16.14-alpha.tgz` of go-quicbaas release `v0.16.14-alpha`.
- `@quicbaas/svelte-security` is not in any go-quicbaas release.

`package.json` still names both by `file:` paths into a go-quicbaas source tree. Every build target therefore skips the frontend: `make deps`, `typecheck`, `test`, `build` and `e2e` succeed without building or testing it, and `make dist` fails because there is nothing to release. `make web-skips` prints the reason. [CLAUDE.md](CLAUDE.md), Dependencies, lists what ends the skip.

## Layout

| Path | Contents |
|---|---|
| `cmd/quicbaas/frontend/src/` | the application: `views/`, `components/`, `stores/`, `lib/` |
| `cmd/quicbaas/frontend/test/` | vitest unit tests, and the Playwright specs in `e2e/` with their [coverage matrix](cmd/quicbaas/frontend/test/e2e/README.md) |
| `test/e2e/` | container harness for the Playwright specs; it needs a go-quicbaas source tree and does not build here |
| `scripts/` | repository checks with their tests, tool and server version pins, CI helpers |
| `build/web.mk` | the make targets, included by `Makefile` |
| `docs/SPEC.md` | features and requirements |

Build output is never committed.

## Commands that work today

Without Node:

```bash
make web-check       # validate the unit list, skips and lock files
make web-skips       # list each skipped unit and why
make toolchain-image # print the toolchain image name
```

With Docker, in the toolchain image, which carries the pinned Node:

```bash
make docker-build-toolchain
scripts/in-toolchain-image.sh "$(make -s toolchain-image)" make lint
```

While the frontend is skipped, `make lint` runs only the repository checks: the `scripts/*.test.mjs` tests and `scripts/check-self-contained.mjs`, which rejects dependencies outside the repository and tracked build output.

## Provenance

The sources came from go-quicbaas and keep the paths they had there. Their earlier history is in that repository.

## Contributing

[CLAUDE.md](CLAUDE.md) holds the project rules; [AGENTS.md](AGENTS.md) mirrors it.

## License

See [LICENSE](LICENSE).
