# Cluster and backup: architecture

> **Status: NORMATIVE** · Scope: quicbaas-console · Last verified: 2026-12-27
> Conflicts with this document are defects. Fix them here first.

## Problem

A backup or a restore can run longer than the operator stays on the screen.
Lists are requested again while earlier requests still run, so an old answer can arrive last.
The screens must not show an outdated answer, and must not start a backup while a restore writes data.

## Shape

| Part | Source | Owns |
|---|---|---|
| Cluster screen | [ClusterDashboard.svelte](../../cmd/quicbaas/frontend/src/views/cluster/ClusterDashboard.svelte) | Mode, node ID and shards |
| Nodes screen | [NodesView.svelte](../../cmd/quicbaas/frontend/src/views/cluster/NodesView.svelte) | The member list, tied to the session |
| Backup screen | [BackupView.svelte](../../cmd/quicbaas/frontend/src/views/cluster/BackupView.svelte) | The backup list and the action on each row |
| Operation state | [backupOps.svelte.ts](../../cmd/quicbaas/frontend/src/stores/backupOps.svelte.ts) | The state that must outlive the Backup screen |

Every request follows one path: the screen gets the shared client from `getSDKClient` and calls `client.cluster` or `client.backups`, and `@quicbaas/sdk` sends the request to the server.
Cluster membership, the backups and the restore itself belong to [go-quicbaas](https://github.com/automate-the-things/go-quicbaas).

## Backup operations

`backupOps` holds:

| Field | Meaning |
|---|---|
| `creating` | a create request is running |
| `restoringId` | the backup being restored, or `null` |
| `listVersion` | the number of successful creates since the page loaded |

- A create and a restore never run together from one tab. A backup taken during a restore could capture partly restored data.
- The state is at module level because a request continues after the user leaves the screen. State held in the component was rejected: it would enable the buttons again too early.
- A successful create raises `listVersion`, so the screen that is mounted then lists again, even if another instance started the create.

`BackupView.svelte` keeps the rest:

- Each list request takes a number from `listGen`. Only the newest request writes the list or its error.
- `busy` holds the ID of every backup with a verify or delete in progress, so one row's action does not enable another row's buttons. It lives in the component, so leaving the screen forgets it while the request continues.
- The list has no offset. The screen asks for 100, and asks again with the limit set to `total_count` when that is larger. A list still shorter than `total_count` means that records could not be read, and the screen says how many.

## Nodes and the session

`NodesView.svelte` ties each request to `authStore.sessionKey`.
When the session changes it clears the table and loads again, and it drops any answer to the earlier session.
One user therefore never sees nodes that were loaded for another.

## What it does not do

- It does not prevent an overlap between tabs, users or clients. The guard covers one tab, and a reload clears it.
- It does not show the node's health field, because the server fills it from Raft membership and not from a liveness check.
- It does not add or remove nodes.
