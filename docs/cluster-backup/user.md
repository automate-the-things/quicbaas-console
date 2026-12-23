# Cluster and backup: user guide

> **Status: NORMATIVE** · Scope: quicbaas-console · Last verified: 2026-12-23
> Conflicts with this document are defects. Fix them here first.

Three screens, in the **Cluster** section of the sidebar, show the cluster and manage its backups.

| Screen | Address | Use it to |
|---|---|---|
| Cluster | `#/cluster` | see the mode, a node ID and the shards |
| Nodes | `#/nodes` | see the members of the cluster |
| Backup | `#/backup` | create, verify, restore and delete backups |

**Cluster** and **Nodes** are read-only: nodes cannot be added or removed there.
Sorting and paging in tables are described in the [console guide](../console-shell/user.md).

## Prerequisites

- A browser. The desktop application does not carry these functions, so there the screens show an error instead.
- A session: [sign in](../sign-in/user.md) first.

## First run

1. Open **Cluster** and read the badge: `standalone` or `raft`.
2. Open **Backup** and press **Create**.
3. When the new backup is in the table, press **Verify** in its row.

## Cluster

The badge shows `standalone` when the server reports no shards, and `raft` when it reports any.
The icon beside it is named "Cluster healthy" as soon as the server reports a shard. It is not a health check, and
neither is the **State** of a shard. In an outage, look at the **Leader** of each shard and at the server's log.

In `raft` mode a table lists each **Shard**, its **Leader** and its **State**.
In `standalone` mode a note gives the node count and the time of the report.
The screen loads once. Open it again to see newer values.

## Nodes

**Total** counts the members, and **Shard leaders** counts the nodes that lead at least one shard; several can.
The table shows each node's **Node ID**, **Address**, **Raft address**, **Role**, **Version** and **Uptime**.

A version or uptime that the server does not send shows as "not reported".
The screen does not show whether a node is alive: membership is not a health check.

## Backup

The table shows each backup's ID, type, creation time, size, status and number of shards.
A backup marked "no shard data" holds nothing to restore, and its **Restore** button is off.

### Create a backup

Press **Create**. It takes a full backup of this node's data; there are no options to choose.
**Create** is off while the list loads or shows an error, and while a backup or a restore runs.

### Verify a backup

Press **Verify** in its row. "Valid", the problems found, or "Invalid" appears beside the buttons.
The result is not kept when you leave the screen. If a second verify fails, the earlier result stays, so do not rely on it then.

### Restore a backup

1. Press **Verify** first, and make sure the result is "Valid". The screen does not require this.
2. Press **Restore** in the row and read the "Restore this backup?" dialog.
3. Press **Restore backup**.

The restore writes every key in the backup over its current value in the live data. Keys created after the backup was taken are kept.
It cannot be undone, so create a new backup first if you may need the current data.
While it runs, **Create** and every **Restore** button are off, and so are **Verify** and **Delete** for the backup being restored, even if you leave the screen and return. Reloading the page forgets this, so wait for the notification.

### Delete a backup

Press **Delete** in the row and confirm. This cannot be undone.

## Troubleshooting

| What you see | Meaning | What to do |
|---|---|---|
| An error with **Retry** on any of the three screens | The server refused or could not be read. | Read the reason, then press **Retry**. |
| An error that contains "transport does not carry" | The current connection does not offer this area. | Open the console in a browser. |
| "No nodes reported" | The server answered with no members. | Check the server's cluster configuration. |
| "… could not be read" beside the number of backups | The server stores more backups than it could list. | Check the server's log; the missing ones cannot be managed here. |
| A red notification after an action | The action failed. The notification usually shows only the HTTP status and is gone after a few seconds. | Look for the reason in the server's log, then try again. A failed restore may already have written some keys. |
