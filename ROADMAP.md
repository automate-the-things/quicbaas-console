# quicbaas-console roadmap

> **Status: REFERENCE** · Last verified: 2026-12-27
> Orders the features of [docs/SPEC.md](docs/SPEC.md) in time.

## Mission

Give operators one console, in the browser and on the desktop, to run and administer go-quicbaas.
Build, test and release that console from this repository, apart from the server.

## Milestones

- **Dev complete** — open: every open issue of this repository is in it. It has no projected date yet.

## Complete

None.

## Now

- **standalone-build** — the browser tests start the pinned server, for which `scripts/core-server.mjs` is ready, and serve the built console in front of it — [#1](../../issues/1) — open
- **standalone-build** — the frontend builds, is tested and is released from this repository — [#1](../../issues/1) — blocked: go-quicbaas releases no `@quicbaas/svelte-security` package, and its released Linux server is built without the REST API and UI
- **standalone-build** — a browser test for every flow of the coverage table — [#39](../../issues/39) — blocked: waits on the browser tests in [#1](../../issues/1)
- **docs-match-main** — the documentation describes what main does today — [#10](../../issues/10) — open

## Next

CI builds and tests the frontend only once `standalone-build` is done, so every feature waits on it.
Each feature also has the work that its SPEC row lists under "Still to come", some of it with no issue yet.

- **data-browser** — key-value, vector, time-series and object data — [#16](../../issues/16) — blocked: waits on `standalone-build`
- **factory-jobs** — jobs, tasks, live events and the operator inbox — [#17](../../issues/17) — blocked: waits on `standalone-build`
- **factory-workflows** — workflow definitions and their wizard — [#15](../../issues/15), [#33](../../issues/33) — blocked: waits on `standalone-build`
- **messaging-scheduler** — channels and scheduled jobs — [#18](../../issues/18) — blocked: waits on `standalone-build`
- **agent-fleet** — fleet nodes and the worker image — [#19](../../issues/19) — blocked: waits on `standalone-build`
- **agent-sessions** — live agent sessions with prompts — [#20](../../issues/20), [#32](../../issues/32) — blocked: waits on `standalone-build`
- **desktop-gui** — the desktop window, which becomes the `quicbaas` client's own app and shows the released screens, not this bundle — [#12](../../issues/12), [#37](../../issues/37) — blocked: waits on `standalone-build`, and on go-quicbaas for the missing desktop calls and live events
- **keys-crypto** — managed keys, crypto operations and SSH keys — [#11](../../issues/11), [#34](../../issues/34) — blocked: waits on `standalone-build` and a decision on SSH key scopes
- **console-shell** — navigation, tenant and theme switching, shared tables — no issue yet — blocked: waits on `standalone-build`
- **console-shell** — the corrections of single screens, of every feature — [#34](../../issues/34) — blocked: waits on `standalone-build`
- **sign-in** — passkey and PIV sign-in, registration and invitations — [#44](../../issues/44) — blocked: waits on `standalone-build`
- **system-overview** — health and counts on one landing page — no issue yet — blocked: waits on `standalone-build`
- **project-admin** — projects, repository binding and reviewers — no issue yet — blocked: waits on `standalone-build`
- **accounts-costs** — provider accounts, spend and limits — no issue yet — blocked: waits on `standalone-build`, and on go-quicbaas to record inference calls
- **inference** — single prompts to a chosen backend — [#34](../../issues/34) — blocked: waits on `standalone-build`, and on go-quicbaas to stream the answer as it is written
- **rag-embeddings** — retrieval queries, documents and embedding providers — no issue yet — blocked: waits on `standalone-build`, and on go-quicbaas to clear the cache, to report a provider as disabled, and to take a namespace in the SDK's document calls
- **iam-admin** — users, tenants, roles and policies — [#34](../../issues/34) — blocked: waits on `standalone-build`, and on go-quicbaas to mark built-in roles
- **secrets** — stored and dynamic secrets — no issue yet — blocked: waits on `standalone-build`
- **certificates-trust** — certificates, trust roots and bootstrap — [#34](../../issues/34) — blocked: waits on `standalone-build`
- **barrier-ceremony** — system and tenant barriers and the key ceremony — no issue yet — blocked: waits on `standalone-build`, and on go-quicbaas for a REST route and SDK calls to claim a tenant barrier share, and for a released server with the PKCS#11 and KMS strategies
- **cluster-backup** — cluster status, nodes and backups — no issue yet — blocked: waits on `standalone-build`, and on go-quicbaas to measure cluster health

## Later

None.

## Future

None.

## Dependencies

- Upstream: go-quicbaas `@quicbaas/sdk` — pinned: none — needed: 0.16.24-alpha, published
- Upstream: go-quicbaas `@quicbaas/svelte-security` — pinned: none — needed: a release asset, built and at the SDK's version — tracked in [#1](../../issues/1)
- Upstream: go-quicbaas server release for the end-to-end suites — pinned: 0.16.2-alpha — needed: the SDK's release, 0.16.24-alpha, built with the REST API and UI — tracked in [#1](../../issues/1)
- Downstream: go-quicbaas will take this repository's build output into its server and desktop application
