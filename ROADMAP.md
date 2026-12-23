# quicbaas-console roadmap

> **Status: REFERENCE** · Last verified: 2026-12-23
> Orders the features of [docs/SPEC.md](docs/SPEC.md) in time.

## Mission

Give operators one console, in the browser and on the desktop, to run and administer go-quicbaas.
Build, test and release that console from this repository, apart from the server.

## Milestones

None. The first release has no milestone and no projected date yet.

## Complete

None.

## Now

- **standalone-build** — the frontend builds, is tested and is released from this repository — [#1](../../issues/1) — blocked: go-quicbaas publishes no `@quicbaas/svelte-security` package
- **docs-match-main** — the documentation describes what main does today — [#10](../../issues/10) — open

## Next

- **console-shell** — navigation, tenant and theme switching, shared tables — no issue yet — blocked: waits on `standalone-build`
- **sign-in** — passkey and PIV sign-in, registration and invitations — no issue yet — blocked: waits on `standalone-build`
- **system-overview** — health and counts on one landing page — no issue yet — blocked: waits on `standalone-build`
- **factory-jobs** — jobs, tasks, live events and the operator inbox — no issue yet — blocked: waits on `standalone-build`
- **factory-workflows** — workflow definitions and their wizard — no issue yet — blocked: waits on `standalone-build`
- **agent-sessions** — live agent sessions with prompts — no issue yet — blocked: waits on `standalone-build`
- **agent-fleet** — fleet nodes and the worker image — no issue yet — blocked: waits on `standalone-build`
- **project-admin** — projects, repository binding and reviewers — no issue yet — blocked: waits on `standalone-build`
- **accounts-costs** — provider accounts, spend and limits — no issue yet — blocked: waits on `standalone-build`
- **inference** — single prompts to a chosen backend — no issue yet — blocked: waits on `standalone-build`
- **data-browser** — key-value, vector, time-series and object data — no issue yet — blocked: waits on `standalone-build`
- **rag-embeddings** — retrieval queries, documents and embedding providers — no issue yet — blocked: waits on `standalone-build`
- **messaging-scheduler** — channels and scheduled jobs — no issue yet — blocked: waits on `standalone-build`
- **iam-admin** — users, tenants, roles and policies — no issue yet — blocked: waits on `standalone-build`
- **keys-crypto** — managed keys, crypto operations and SSH keys — [#11](../../issues/11) — blocked: waits on `standalone-build`
- **secrets** — stored and dynamic secrets — no issue yet — blocked: waits on `standalone-build`
- **certificates-trust** — certificates, trust roots and bootstrap — no issue yet — blocked: waits on `standalone-build`
- **barrier-ceremony** — system and tenant barriers and the key ceremony — no issue yet — blocked: waits on `standalone-build`
- **cluster-backup** — cluster status, nodes and backups — no issue yet — blocked: waits on `standalone-build`
- **desktop-gui** — the same build output in the desktop application — [#12](../../issues/12) — blocked: waits on `standalone-build`

## Later

None.

## Future

None.

## Dependencies

- Upstream: go-quicbaas `@quicbaas/sdk` — pinned: none — needed: 0.16.14-alpha, published
- Upstream: go-quicbaas `@quicbaas/svelte-security` — pinned: none — needed: a published release asset — tracked in [#1](../../issues/1)
- Upstream: go-quicbaas server release for the end-to-end suites — pinned: 0.16.2-alpha — needed: 0.16.14-alpha, the release of the SDK
- Downstream: go-quicbaas takes this repository's build output into its server and desktop application
