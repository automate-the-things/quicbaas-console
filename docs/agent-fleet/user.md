# Agent fleet: user guide

> **Status: NORMATIVE** · Scope: fleet nodes and the worker image · Last verified: 2026-12-27
> Conflicts with this document are defects. Fix them here first.

A fleet node is a machine that runs agents for jobs and sessions. The fleet screens register nodes, show
what ran on them, and show the state of the worker image.

## Before you start

- Sign in ([sign-in](../sign-in/user.md)) and select the tenant the nodes belong to.
- Use a browser to register, disable, enable or remove a node. In the desktop application these actions fail; see
  [desktop-gui](../desktop-gui/user.md).
- To deploy a node over SSH, use the server's command line. The console cannot do it yet; see
  [Deploy a node over SSH](#deploy-a-node-over-ssh).

## Screens

| Route | What it shows |
|---|---|
| `#/fleet` | The first 25 nodes as cards, and the worker image. Menu: **Software factory**, **Fleet** |
| `#/fleet/<node id>` | One node |

Search the cards by name, host, backend, model or status, or filter them by **Status** and **Backend**. Choose a
card to open the node. The list refreshes every 30 seconds while the browser tab is visible; the refresh button
reads it at once.

In a fleet of more than 25 nodes, the screen shows 25, counts only those, and searches only those. The other
nodes have no page here, so disable or remove them with another client of the server.

## First run: register a node

1. Choose **Register node**.
2. Enter **Name** and **Host**. Both are required.
3. Optionally set **Backend**, **Node type**, **Model**, **Tenant ID** and **Metadata** (a JSON object).
   **Tenant ID** starts as the selected tenant. If you changed the tenant while this screen was open, check it: the
   form can still hold the earlier one.
4. Choose **Register**.

Registering sends the node's record to the server. The form has no step that installs or starts anything on
the machine. The **Overview** page counts a node as online when its status is running or idle and its last
heartbeat is at most 90 seconds old.

## Deploy a node over SSH

This does not work from the console yet. The web console has no control for it. The desktop application shows
**Deploy node** on the Fleet screen, but every deployment is refused before it connects to the host, with
"agent certificate issuer is required". No field or sign-in method in the dialog changes that.

Deploy with `quicbaas fleet deploy` on the server's command line instead.

## Read a node's page

The page shows the node's identity, its capabilities and metrics if it reports any, and the sessions and jobs
that ran on it. **Raw node state (debug)** at the bottom shows the whole record as JSON.
Selecting a session opens it; selecting a job does nothing.
Do not sort the sessions by **Status** or **Last Active**: the server refuses it. **Open in Sessions** and
**Open in Jobs** open the full lists filtered to this node. See
[agent-sessions](../agent-sessions/user.md) and [factory-jobs](../factory-jobs/user.md).

## Disable, enable or remove a node

| Button | Where | Effect |
|---|---|---|
| Disable | Node page | Revokes the node's tokens, removes its certificate pins and closes its streams at once. The node must enroll again to return |
| Enable | Node page, when disabled | Allows the node to enroll again. Tokens and pins must be issued again |
| Remove | Card and node page | Deregisters the node. Running jobs may be affected |

Each asks for confirmation. On a card, press Space to use **Remove** from the keyboard: Enter opens the node's page
instead. Disabling is the quick way to cut off a node you no longer trust.

## Check the worker image

The worker image is the container image that sandboxed factory workers run in. Where the refresh runs, the
server checks once a day whether newer versions of Claude Code and Codex exist. The **Worker image** panel shows
the last check, its outcome, the latest versions on npm, and each image that projects use as "Current" or
"Behind". Before the first check since the server started, it says that no check has run.

Choose **Check for updates now** to start a check. If newer tools exist, the server builds and tests a new
image before any project moves to it. This can take several minutes.

| Outcome | Meaning |
|---|---|
| Up to date | Nothing newer exists |
| Updated | A new image is in use |
| Partly updated | Some images in use were updated, others were not |
| Failed | The check failed. The reason is shown below when the server gives one |

## Troubleshooting

| What you see | Meaning and remedy |
|---|---|
| "No nodes registered." | No node exists, or the list could not be read; the screen does not tell them apart. Choose the refresh button |
| "No nodes match the current filter." | Clear the search or the filters |
| "Fleet node not found or not yet loaded." | The node was removed, belongs to another tenant, is not among the first 25, or the list is still loading or could not be read. Choose **Back to Fleet** |
| "Failed to register node:", "Failed to remove node:", "Remove failed:", "Disable failed:", "Enable failed:" | The request failed. The message gives the reason |
| "Name is required.", "Host is required." | Fill in the field |
| "Metadata must be valid JSON (object)." | Correct the text in **Metadata** |
| "agent certificate issuer is required" in the desktop application | Deploying from the console does not work yet. Use `quicbaas fleet deploy` on the server's command line |
| "Metrics unavailable — no telemetry reported by this node yet." | The node reports no metrics. It can still work |
| "The worker image refresh is not running on this node." | The refresh needs the SDLC module and a container engine on the server |
| "Could not read the worker image status:" | The status request failed. The panel tries again by itself. Until a read succeeds, the label "Not running on this node" beside the title says nothing about the server |
| "No project binding names a managed worker image." | The last check found no project that uses a worker image the server manages |
| "A check is already running or queued. Its result will appear here." | Wait for it. The message stays until you start another check or reload the page |
| "The check is still running on the daemon. Its result will appear here when it finishes." | The check has not finished 30 minutes after you asked for it. Wait for it. The message stays until you start another check or reload the page |
| "Your account cannot request a check (it needs worker_images:refresh as a system operator)." | Ask an administrator |
