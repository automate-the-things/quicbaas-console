# quicbaas-console documentation

> **Status: REFERENCE** · Last verified: 2026-12-27
> Index of the documents in this folder. It describes this repository's own documents.

- [SPEC.md](SPEC.md): the requirements contract, with the status of each feature it lists.
- [ROADMAP.md](../ROADMAP.md): the order of the work, and what each feature waits on.
- [plans/](plans/): one implementation plan per planned feature, named after its issue number.

## Features

| Feature | Documents | What it covers |
|---|---|---|
| console-shell | [user](console-shell/user.md), [architecture](console-shell/architecture.md) | Everything around a screen: the sidebar, the header, the footer, the tables and the object pickers. |
| sign-in | [user](sign-in/user.md), [architecture](sign-in/architecture.md) | Signing in with a passkey or a PIV smartcard. |
| system-overview | [user](system-overview/user.md) | The first screen after sign-in, which shows whether the server and its main parts work. |
| factory-jobs | [user](factory-jobs/user.md), [architecture](factory-jobs/architecture.md) | Starting and following jobs, managing tasks, and the inbox of what only a person can clear. |
| factory-workflows | [user](factory-workflows/user.md) | Definitions of how agents work together on a job. |
| agent-sessions | [user](agent-sessions/user.md), [architecture](agent-sessions/architecture.md) | Conversations with an agent that keep running between prompts. |
| agent-fleet | [user](agent-fleet/user.md) | The machines that run agents, and the state of the worker image. |
| project-admin | [user](project-admin/user.md) | Projects, which group jobs, tasks and sessions around one workspace and one source repository. |
| accounts-costs | [user](accounts-costs/user.md), [architecture](accounts-costs/architecture.md) | Model provider accounts, what was spent, and the spend limits. |
| inference | [user](inference/user.md) | Sending one prompt to one model and reading the answer. |
| data-browser | [user](data-browser/user.md) | Four screens that read and change stored data. |
| rag-embeddings | [user](rag-embeddings/user.md) | Two screens that work with retrieval and embeddings. |
| messaging-scheduler | [user](messaging-scheduler/user.md) | Message channels and scheduled jobs. |
| iam-admin | [user](iam-admin/user.md) | Who may use the server and what they may do: users, tenants, roles and policies. |
| keys-crypto | [user](keys-crypto/user.md) | Encryption and signing keys held by the server, single cryptographic operations, SSH keys and pinned SSH hosts. |
| secrets | [user](secrets/user.md) | Stored secrets, and short-lived credentials that the server generates. |
| certificates-trust | [user](certificates-trust/user.md) | The server's certificate authority, cross-signed roots, and how a client first obtains the CA bundle. |
| barrier-ceremony | [user](barrier-ceremony/user.md), [architecture](barrier-ceremony/architecture.md) | The barrier that encrypts the server's stored data, and the ceremony that gives out its key shares. |
| cluster-backup | [user](cluster-backup/user.md), [architecture](cluster-backup/architecture.md) | The cluster and its nodes, and creating, verifying, restoring and deleting backups. |
| desktop-gui | [user](desktop-gui/user.md), [architecture](desktop-gui/architecture.md) | What differs between the console in a browser and in the desktop window. |
