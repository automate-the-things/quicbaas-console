# quicbaas-console specification

> **Status: NORMATIVE** · Scope: quicbaas-console · Last verified: 2026-12-23
> Conflicts with this document are defects. Fix them here first.

## Purpose

quicbaas-console is the web UI and desktop GUI front end of [go-quicbaas](https://github.com/automate-the-things/go-quicbaas).
It is one Svelte 5 and TypeScript application that operators use to run the software factory and to administer data, security and the cluster.
go-quicbaas will take its build output: the server serves it to browsers and the desktop application embeds it.
The source is imported from go-quicbaas; this repository does not build or release the application yet, so no feature below is shipped.

## Boundaries

- Owns the frontend source, its unit tests and Playwright suites, and its build, test and release pipeline.
- Never holds server code, the desktop application's Go code or the SDK source; those are go-quicbaas's.
- Once `standalone-build` is done, never reaches outside this repository to build, except for pinned published packages and the pinned core server release.
- Never vendors the SDK or builds against a stand-in for it.
- Never makes the authorization decision: the server checks every request.

## Features

| Feature | Status | Requirements | Detail |
|---|---|---|---|
| standalone-build | in progress | Still to come: the repository builds, lints, type-checks, tests and releases the frontend on its own, in the handbook web toolchain image, with a green CI Gate (#1), against published SDK packages. The Playwright suites will run against the pinned core server release, and a version tag will publish the build output with its checksum. | none |
| console-shell | in progress | A sidebar groups every screen by area, and each screen has its own URL that can be reloaded and shared. In a browser, the navigation appears only after the server confirms the session. The operator switches between the tenants they may see and between a dark and a light theme. Tables page, sort, search and filter the same way on every screen that uses them, and many fields that name another object offer a picker. | none |
| sign-in | in progress | A user signs in with a passkey or a PIV certificate; no password is used. A new tenant registers itself with a passkey, and an invited user activates the account with whichever of the two methods the invite allows. An expiring session renews without interrupting the user. When the server refuses renewal or the user signs out, the session ends in every open tab. | none |
| system-overview | in progress | One landing page shows server health and version, cluster mode and node count, whether the key service and the scheduler respond, and counts for jobs, workflows, fleet and sessions. A part of the server that is unavailable does not blank the rest of the page. | none |
| factory-jobs | in progress | The operator starts, lists, filters and cancels jobs, and creates, decomposes, claims and completes tasks. A job's page shows its state, tasks, events, cost and review. Live job events stream to the page while a job runs. An inbox lists what only an operator can clear and takes the answer to a parked task. | none |
| factory-workflows | in progress | The operator creates, edits, duplicates and deletes workflow definitions. A step-by-step wizard creates, edits and duplicates them, and a new definition can also be pasted as JSON. A job starts from a chosen workflow. | none |
| agent-sessions | in progress | The operator starts, opens and closes agent sessions. An open session streams its events, shows the conversation and takes further prompts. It shows which operators are attached. In a browser, the session can move to another provider account. | none |
| agent-fleet | in progress | The operator registers, enables, disables and removes fleet nodes. A node's page shows its sessions and jobs. The worker image state is shown and an update check can be started. Deploying a node over SSH is offered in the desktop application only. | none |
| project-admin | in progress | The operator creates, edits, parks and deletes projects, and grants fleet nodes roles in them. A project is bound to its source repository and its delivery settings, with a conformance report. An issue can be filed from the project. Reviewer profiles are edited in the project's binding, and a pull request's reviewer is chosen from them on the job page. | none |
| accounts-costs | in progress | The operator adds, edits, revokes and deletes provider accounts, sets the default and rotates credentials. Each account shows its usage. Spend is reported, and limits are set per tenant and per agent. The cost report shows an account whose spend policy cannot be read as unknown, not as having no spend policy. | none |
| inference | in progress | The operator sends one prompt to a chosen backend and model without opening a session. The answer can stream. The last ten successful calls stay listed until they are cleared or the page is reloaded. | none |
| data-browser | in progress | The operator lists, writes and deletes key-value entries, and lists, uploads, downloads and deletes objects. Vector namespaces are created, deleted and searched by similarity. Time series are queried on a chart, written and deleted, and their retention is set. | none |
| rag-embeddings | in progress | The operator runs a retrieval query and sees the matching passages. Indexed documents are listed, reindexed and deleted. Embedding providers are listed, enabled and made the default. An embedding can be generated, and the cache inspected and cleared. | none |
| messaging-scheduler | in progress | The operator creates and deletes channels, publishes messages, creates and removes subscriptions (received messages are not shown), and reads channel and deduplication statistics. Scheduled jobs are created, edited, paused, resumed, triggered and deleted. | none |
| iam-admin | in progress | The operator creates, edits and deletes users, tenants, roles and policies. Roles are assigned to users. Built-in roles can be reconciled. | none |
| keys-crypto | in progress | The operator creates, rotates and deletes managed keys, sets their status and the default, and sees their versions. A crypto page encrypts, decrypts, signs, verifies, hashes, and generates random bytes and data keys. SSH keys are generated, imported and deleted in a user, tenant or service scope, and known hosts are managed. | none |
| secrets | in progress | The operator stores, reads, rotates and deletes secrets and sees their versions. Dynamic secret roles are created and deleted, and credentials are generated from them. Leases are listed, renewed and revoked. | none |
| certificates-trust | in progress | The operator issues, signs from a request, verifies, lists and revokes certificates, and obtains the CA bundle and the revocation list. The trust page shows the cross-signed root pool, imports issuing CAs and publishes DANE records. A bootstrap page fetches a server's CA bundle by SPKI pin, DANE, Noise or automatically. | none |
| barrier-ceremony | in progress | The barrier page shows the state for the configured strategy and offers to unseal it. Each tenant's own barrier is initialized, unsealed and sealed on its own page. New tenant shares are shown after initialization. A key ceremony enrols officers and submits each officer's signed claim. | none |
| cluster-backup | in progress | The operator sees cluster status and the list of nodes. Backups are listed, created, verified, restored and deleted. | none |
| desktop-gui | in progress | The same build output runs in a browser and in the desktop application. In a browser it calls the server that serves the page; in the desktop application the published SDK (0.16.24-alpha) binds only the connection, authentication, orchestrator and some SSH calls, and tenant barriers and a few direct calls use REST. Screens on the other SDK families, such as projects, accounts, data, messaging, IAM, keys, secrets, certificates and backups, therefore work in a browser only (#12). The connection page shows the active transport and, in a browser, the server address, read-only. | none |
| docs-match-main | in progress | Still to come: the SPEC statuses, every docs/<feature>/ folder, the README, the API and SDK reference and the operator guides describe what main does today (#10). | none |

## Interfaces

- SDK: exposes none; it calls the server through go-quicbaas's TypeScript SDK, and a few REST endpoints directly (health, version, session renewal, ceremony officers).
- CLI: none.
- API: serves none; a browser uses the REST transport and the desktop application uses the SDK's Wails transport, which refuses the SDK families it has no binding for (#12). Tenant barriers and the direct endpoints above use REST in both.
- Build output: a release is `quicbaas-console-<version>.tar.gz` with its `.sha256`, made by [release.yml](../.github/workflows/release.yml).
- Pinned core server release for the end-to-end suites: [scripts/core-pins.sh](../scripts/core-pins.sh).

## Release criteria

- go-quicbaas publishes `@quicbaas/svelte-security` beside `@quicbaas/sdk`, and `package.json` and its lock name both at one exact version.
- `make web-skips` prints nothing: the frontend is skipped in no target.
- Lint, type check, unit tests, build and the Playwright suites run on the frontend in CI and pass, and CI Gate is green.
- A version tag publishes the release archive and its checksum.
