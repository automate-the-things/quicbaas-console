# System overview user guide

> **Status: NORMATIVE** · Scope: quicbaas-console · Last verified: 2026-12-27
> Conflicts with this document are defects. Fix them here first.

**Overview** is the first screen after sign-in, at `#/` or `#/dashboard`.
Its title is "System Status".
It shows whether the server and its main parts work, and what is going on.

## Prerequisites

A signed-in session. The desktop application does not ask you to sign in.
What you see depends on what your account may read.

## First run

Read the banner at the top first:

| Banner | Meaning |
|---|---|
| "All systems operational" | At least one part answered, and no part checked so far reports a problem. Others may still be `unknown`. |
| "Partial visibility" | Nothing seen is failing, but your account may not see every part. The parts are named. |
| "Partially degraded" | The named parts report issues, and none is `down`. |
| "Degraded" | At least one part did not answer or answered with an error. Every part with issues is named as "down", even one that is only `degraded`: see **Service Health** for the state of each. |
| "Checking system health…" | No part has been checked yet. |

Cluster status refreshes every 60 seconds, everything else every 30, except the version: once read, it stays until you leave the screen and return.
While the browser tab is hidden, only health, uptime, cluster status and the workflow count refresh.

## Read the counts

Each tile opens its screen.
The numbers for fleet nodes, sessions, workflows and jobs cover only the first 25 records of each kind: the server sends no more unless asked.
These are the 25 oldest sessions, the 25 jobs started last, the 25 fleet nodes registered last, and the first 25 workflows by name.
So with more than 25 sessions, new ones are missing from **Active Sessions** and **Recent Sessions**: open the Sessions screen to see them.
When the sessions, workflows or jobs tile shows 25, open its screen for the full number.
The Fleet screen also stops at 25 nodes.

| Tile | Shows |
|---|---|
| Needs you | Items waiting for an operator, and how long the oldest has waited |
| Fleet nodes | Registered nodes, and how many are online: started, with a heartbeat in the last 90 seconds |
| Active Sessions | Live sessions, and the total |
| Workflows | Registered workflows |
| Total Jobs | Jobs, and how many have neither completed nor failed |

There is no tile for keys or scheduled jobs; those parts appear under **Service Health** only.

## Read the panels

- **Project Health** appears when a project has parked work. "Parked" is the count. Choose a row to open **Needs you**. "Merged PRs (24h)" and "Worker success rate" always show a dash: they are not computed.
- **Cluster Status** shows the mode (`standalone` or `raft`), nodes, version and uptime. See [cluster-backup](../cluster-backup/user.md) for more.
- **Service Health** shows Daemon, Software Factory, Storage (PebbleDB), KMS and Scheduler, each as `ok`, `degraded`, `down`, `not permitted` or `unknown`. The arrow beside Software Factory, KMS and Scheduler opens the screen of that part.
- **Connection** shows the server's address, transport, version and uptime. **Transport** always reads `rest`, in the desktop application too.
- **Recent Jobs** and **Recent Sessions** list the newest five of each, taken from the same 25 records. **View all** opens the full list.

## Start something

Under **Quick Actions**:

- **Start Job** opens the dialog described in [factory-jobs](../factory-jobs/user.md).
- **Spawn Session** opens the dialog described in [agent-sessions](../agent-sessions/user.md).
- **New Workflow** opens the Workflows screen, where you create one; see [factory-workflows](../factory-workflows/user.md).

## Troubleshooting

One part that fails does not blank the others, except that Storage is derived from the Software Factory's answer.
A part that never answers is different: the parts checked after it stay `unknown`, or keep their last state, until it does.

| What you see | What it means |
|---|---|
| Software Factory and Storage are `not permitted` | The server answered, but your account may not read their health. Their state is unknown. |
| Software Factory is `down` and Storage `unknown` | Storage health is derived from the Software Factory's answer, so without it nothing is known. |
| KMS or Scheduler is `ok`, but its screen refuses you | A refusal counts as working here: the part answered. |
| Dashes for mode, nodes, version or uptime | The server has not given the value. No error is shown. |
| Daemon is `down`, but mode, version or uptime still show values | They are the last values read. They do not clear when the server stops answering. |
| Workflows shows 0 or stays at its last number | The count could not be read, or you have just switched tenants: the number then follows within 30 seconds. No error is shown. |
| The header says "Connected", but Daemon is `down` | The header does not follow the server after the console has started. Trust **Service Health**. |
| Fleet nodes, Active Sessions or Total Jobs shows 0 or stays at its last number | There are none, nothing has changed, or the list could not be read. No error is shown. Open the screen to check. |
| "Could not load the attention inbox: …" | The **Needs you** count could not be read. The tile keeps its last number, or 0. |
