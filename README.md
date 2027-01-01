# quicbaas-console

> **Status: REFERENCE** · Last verified: 2026-12-27
> The web UI and desktop GUI front end of [go-quicbaas](https://github.com/automate-the-things/go-quicbaas), whose sources live here.

[![AGPL-3.0-only License](https://img.shields.io/badge/license-AGPL--3.0--only-blue.svg)](LICENSE)
[![Commercial License](https://img.shields.io/badge/license-Commercial-green.svg)](LICENSE-COMMERCIAL.md)

The console is the graphical front end that operators and users of a go-quicbaas server work in. It is a Svelte 5 and TypeScript application built with Vite. One bundle will serve two shells: the go-quicbaas daemon at `/ui/`, over REST, and the go-quicbaas desktop client, over Wails bindings. go-quicbaas owns the server, the desktop window and its bindings, and the embedding of the built bundle.

## Status

Alpha, with no release, and not buildable from this repository yet. The frontend imports two go-quicbaas packages:

- `@quicbaas/sdk` is released: go-quicbaas releases carry it as `go-quicbaas-sdk-<version>.tgz`.
- `@quicbaas/svelte-security` is not in any go-quicbaas release.

`package.json` still names both by `file:` paths into a go-quicbaas source tree. Every build target therefore skips the frontend: `make deps`, `typecheck`, `test`, `build` and `e2e` succeed without building or testing it, and `make dist` fails because there is nothing to release. `make web-skips` prints the skipped unit. [CLAUDE.md](CLAUDE.md), Dependencies, lists what ends the skip.

## Features

Each line links the feature's user guide.

- [Console shell](docs/console-shell/user.md): navigation, tenant switch, theme and shared tables
- [Sign-in](docs/sign-in/user.md): passkey or PIV sign-in, registration, invites and session renewal
- [System overview](docs/system-overview/user.md): the landing page with health, version and counts
- [Factory jobs](docs/factory-jobs/user.md): jobs, tasks, live events and the operator inbox
- [Factory workflows](docs/factory-workflows/user.md): workflow definitions and the workflow wizard
- [Agent sessions](docs/agent-sessions/user.md): start, follow, prompt and close agent sessions
- [Agent fleet](docs/agent-fleet/user.md): fleet nodes and the worker image
- [Project administration](docs/project-admin/user.md): projects, their source repository and delivery settings
- [Accounts and costs](docs/accounts-costs/user.md): provider accounts, usage, spend and limits
- [Inference](docs/inference/user.md): one prompt to a chosen backend and model
- [Data browser](docs/data-browser/user.md): key-value entries, objects, vectors and time series
- [RAG and embeddings](docs/rag-embeddings/user.md): retrieval queries, indexed documents and embedding providers
- [Messaging and scheduler](docs/messaging-scheduler/user.md): channels, publishing, subscriptions and scheduled jobs
- [IAM](docs/iam-admin/user.md): users, tenants, roles and policies
- [Keys and crypto](docs/keys-crypto/user.md): managed keys, crypto operations and SSH keys
- [Secrets](docs/secrets/user.md): stored secrets, dynamic roles and leases
- [Certificates and trust](docs/certificates-trust/user.md): certificates, the trust pool and trust bootstrap
- [Barrier and ceremony](docs/barrier-ceremony/user.md): barrier state and unseal, tenant barriers, and the key ceremony
- [Cluster and backup](docs/cluster-backup/user.md): cluster status, nodes and backups
- [Desktop GUI](docs/desktop-gui/user.md): what differs between the browser and the desktop client

## Install

There is nothing to install yet: this repository has no release. A pushed version tag will publish `quicbaas-console-<version>.tar.gz`, the build output, with its `.sha256` ([release.yml](.github/workflows/release.yml)). To work on the sources, clone the repository; the commands below need GNU Make, and those in Development that use the toolchain image need Docker.

## Quick start

The frontend cannot be started from this repository yet (Status). These commands run in a clone, without Node:

```bash
make web-check       # validate the unit list, skips and lock files
make web-skips       # list each skipped unit and why
make toolchain-image # print the toolchain image name
```

## Configuration

The application reads no environment variable, at build time or at run time. The inputs below belong to the build, the tests and CI. "Caller" is the shell or workflow step that runs the command.

Build and toolchain:

| Variable | Purpose | Default | Required | Internal source |
|---|---|---|---|---|
| `VERSION` | Version in the release asset names, the tag without its `v` | none, `make dist` fails | for `make dist` | the release tag |
| `APT_PROXY` | apt proxy for `make docker-build-toolchain` | none | no | caller |
| `NPM_REGISTRY` | npm registry for `make docker-build-toolchain` | none | no | caller |
| `IN_IMAGE_NETWORK` | Network of a toolchain container: `none` or `bridge` | `none` | `bridge` for `make deps`, `make lock` and `make e2e` | caller |
| `IN_IMAGE_UID` | Non-root uid the command runs as | `10001` | no | caller |
| `IN_IMAGE_CPUS`, `IN_IMAGE_MEMORY` | CPU and memory limits of the container | the caller's cgroup limits, else all CPUs and `8g` | no | caller |
| `IN_IMAGE_SCRATCH` | Scratch path in the container | `/var/tmp` | no | caller |
| `CI_STACK_PREFIX` | Prefix of the container name | `<checkout directory>-ci-` | no | caller |
| `CI_CACHE`, `CI_CACHE_CLASS` | Cache volumes `on` or `off`, and their class: `pr`, `mq` or `main` | `on`, `pr` | no | caller |
| `CI_GO_CACHE_DIR` | Absolute host directory used in place of the cache volumes | none | no | caller |
| `DEVCACHE_GOPROXY`, `TRIVY_DB_REPOSITORY`, `TRIVY_JAVA_DB_REPOSITORY`, `TRIVY_INSECURE` | Download mirrors passed to a `bridge` container | none | no | runner environment |
| `GOPRIVATE`, `GIT_CONFIG_COUNT`, `GIT_CONFIG_KEY_0`, `GIT_CONFIG_VALUE_0` | Go module and git settings passed to a `bridge` container | none | no | runner environment |
| `CI` | Passed to every toolchain container | none | no | runner environment |

CI image cache ([scripts/ci-image-cache.sh](scripts/ci-image-cache.sh)):

| Variable | Purpose | Default | Required | Internal source |
|---|---|---|---|---|
| `GHCR_TOKEN` | Reads and publishes the toolchain image on GitHub | none, the job builds the image | to publish | the workflow's `GITHUB_TOKEN` |
| `IMAGE_TAR`, `IMAGE_ID`, `IMAGE_REF` | The image an earlier job of the run built or resolved | none | no | workflow |
| `CI_PUBLISH_TRIES`, `CI_PUBLISH_WAIT` | Push attempts, and the seconds between them | `4`, `30` | no | caller |
| `CI_IMAGE_NAMESPACE` | Registry namespace on a forge other than GitHub | none, the step fails | off GitHub | Actions variable |
| `RELEASE_REGISTRY`, `RELEASE_REGISTRY_USER`, `RELEASE_REGISTRY_TOKEN` | Registry and login that publish the image on a forge other than GitHub | the forge's registry; no login, the publish fails | to publish off GitHub, the login | runner environment |

Playwright suites ([coverage matrix](cmd/quicbaas/frontend/test/e2e/README.md)):

| Variable | Purpose | Default | Required | Internal source |
|---|---|---|---|---|
| `QUICBAAS_UI_URL` | Address of the running server's console | `localhost:18080/ui/`, over `http` in `playwright.config.ts` and `https` in the fixtures | set it, so both agree | caller |
| `CORE_SERVER_DIR` | Directory of the pinned core server, read by `scripts/core-server.mjs`; no Playwright config starts the server yet | set by `make e2e` | no | `make e2e` |
| `CORE_SERVER_VERSION`, `CORE_SERVER_ASSET` | Version and asset name of the pinned core server, read by `scripts/core-server.mjs` | the values in `scripts/core-pins.sh` | no | `make e2e` |
| `CI` | Any value forbids `test.only`, retries a failed test twice and adds the GitHub reporter | none | no | caller |
| `QUICBAAS_ADMIN_INVITE_TOKEN` | First-boot admin invite, 64 hex digits | read from the daemon log | no | caller |
| `QUICBAAS_DAEMON_LOG` | Daemon log that holds the invite | `/tmp/quicbaasd-e2e.log` | no | caller |
| `QUICBAAS_E2E_BACKEND` | Set to `acp` for the session lifecycle suite; the suite fails when it is empty | none, that suite fails | for that suite | caller |
| `QUICBAAS_E2E_ACP_BACKEND` | Agent backend that test sessions start on | `opencode` | no | caller |
| `QUICBAAS_E2E_ACP_MODEL` | Model of test sessions | the backend's default | no | caller |
| `QUICBAAS_E2E_SANDBOX` | `1` requires sandboxed sessions | off | no | caller |
| `QUICBAAS_E2E_NO_SANDBOX` | `1` starts Chromium without its sandbox | off | no | caller |
| `QUICBAAS_E2E_TENANT`, `QUICBAAS_E2E_USER_EMAIL`, `QUICBAAS_E2E_ADMIN_CERT`, `QUICBAAS_E2E_ADMIN_KEY`, `QUICBAAS_E2E_CA` | Sign in as an existing tenant user on a running node: tenant, user, admin client certificate and key, and CA bundle | none, the first-boot admin signs in | all five or none | caller |

The container harness in `test/e2e/` runs only in a go-quicbaas source tree; its inputs and defaults are in [docker-compose.e2e.yml](test/e2e/docker-compose.e2e.yml), [docker-compose.e2e-acp.yml](test/e2e/docker-compose.e2e-acp.yml) and [run-e2e.sh](test/e2e/run-e2e.sh).

Code review workflows ([code-review.yml](.github/workflows/code-review.yml), [code-review-claude.yml](.github/workflows/code-review-claude.yml)):

| Variable | Purpose | Default | Required | Internal source |
|---|---|---|---|---|
| `CODEX_REVIEWER` | Account that posts the reviews | none | yes | Actions variable |
| `REVIEW_APPROVERS` | Accounts whose approval counts | the list in `code-review.yml` | no | Actions variable |
| `REVIEW_BLOCKING` | Finding priorities that request changes | `P0 P1` | no | Actions variable |
| `REVIEW_CODEX_DAILY_TOKENS` | Daily Codex token budget | none, no Codex review | for Codex reviews | Actions variable |
| `REVIEW_DEFAULT` | Default reviewer, `codex` or `claude` | `codex` | no | Actions variable |
| `REVIEW_ROUTES`, `REVIEW_ROUTES_REPO` | JSON of the reviewers and models that labels may choose, and this repository's narrowing of it | none | no | Actions variable |
| `REVIEW_GATE` | `status` reports the review as a commit status | off | no | Actions variable |
| `CLAUDE_REVIEW_SOCKET`, `CLAUDE_REVIEW_IMAGE` | Socket of the Claude review executor, and its image pinned by digest | none | for Claude reviews | Actions variable |
| `TRUSTED_AUTHORS`, `REVIEW_LABELERS` | Trusted pull request authors and labelers, read only where `code-review.yml` takes them from variables | the lists in `code-review.yml` | no | Actions variable |
| `OLLAMA_URL` | Ollama address of the opencode review | none, that job fails | for that job | runner environment or Actions variable |

## Layout

| Path | Contents |
|---|---|
| `cmd/quicbaas/frontend/src/` | the application: `views/`, `components/`, `stores/`, `lib/` |
| `cmd/quicbaas/frontend/test/` | vitest unit tests, and the Playwright specs in `e2e/` |
| `test/e2e/` | container harness for the Playwright specs; it needs a go-quicbaas source tree and does not build here |
| `scripts/` | repository checks with their tests, tool and server version pins, the core server starter, the toolchain container runner, CI helpers |
| `build/web.mk` | the make targets, included by `Makefile` |
| `docs/` | the specification, and one folder per feature |

The paths are the ones go-quicbaas uses. Build output is never committed.

## Documentation

- [docs/SPEC.md](docs/SPEC.md): the requirements contract, with the status of each feature it lists
- [ROADMAP.md](ROADMAP.md): the order of the work, and what each feature waits on
- User guides, one per feature: the links under Features
- Architecture: [console shell](docs/console-shell/architecture.md), [sign-in](docs/sign-in/architecture.md), [factory jobs](docs/factory-jobs/architecture.md), [agent sessions](docs/agent-sessions/architecture.md), [accounts and costs](docs/accounts-costs/architecture.md), [barrier and ceremony](docs/barrier-ceremony/architecture.md), [cluster and backup](docs/cluster-backup/architecture.md), [desktop GUI](docs/desktop-gui/architecture.md)
- [Playwright coverage matrix](cmd/quicbaas/frontend/test/e2e/README.md)

This repository serves no API. The server's API and the SDK are documented in [go-quicbaas](https://github.com/automate-the-things/go-quicbaas).

## Development

Lint runs in the toolchain image, which carries the pinned Node:

```bash
make docker-build-toolchain
scripts/in-toolchain-image.sh "$(make -s toolchain-image)" make lint
```

While the frontend is skipped, `make lint` runs only the repository checks: the `scripts/*.test.mjs` tests and `scripts/check-self-contained.mjs`, which rejects dependencies outside the repository and tracked build output. `make typecheck`, `test`, `build` and `e2e` run the same way and do nothing until the skip ends.

[CLAUDE.md](CLAUDE.md) holds the project rules; [AGENTS.md](AGENTS.md) mirrors it.

## License

quicbaas-console is available under a **dual-license model**:

- **GNU Affero General Public License, version 3 only (`AGPL-3.0-only`)**, the open-source license: see [LICENSE](LICENSE). If you modify the software and provide it as a service over a network, you must make your modified source available under the same license.
- **Commercial license**, from Automate The Things, LLC, for use in proprietary software without the source disclosure requirements of AGPL-3.0: see [LICENSE-COMMERCIAL.md](LICENSE-COMMERCIAL.md). Contact: licensing@automatethethings.com.

[NOTICE](NOTICE) lists the third-party components.
