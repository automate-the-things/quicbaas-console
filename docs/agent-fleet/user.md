# Agent fleet: user guide

> **Status: NORMATIVE** · Scope: fleet nodes and the worker image · Last verified: 2026-12-23
> Conflicts with this document are defects. Fix them here first.

A fleet node is a machine that runs agents for jobs and sessions. The fleet screens register nodes, show
what ran on them, and show the state of the worker image.

## Before you start

- Sign in ([sign-in](../sign-in/user.md)) and select the tenant the nodes belong to.
- To deploy a node over SSH, use the desktop application ([desktop-gui](../desktop-gui/user.md)). The web
  console does not offer it.

## Screens

| Route | What it shows |
|---|---|
| `#/fleet` | All nodes as cards, and the worker image. Menu: **Software factory**, **Fleet** |
| `#/fleet/<node id>` | One node |

Search the cards by name, host, backend, model or status, or use the filters. Choose a card to open the
node.

## First run: register a node

1. Choose **Register node**.
2. Enter **Name** and **Host**. Both are required.
3. Optionally set **Backend**, **Node type**, **Model**, **Tenant ID** and **Metadata** (a JSON object).
4. Choose **Register**.

Registering sends the node's record to the server. The form has no step that installs or starts anything on
the machine. The system dashboard counts a node as online when its status is running or idle and its last
heartbeat is at most 90 seconds old.

## Deploy a node over SSH

This is available in the desktop application only.

1. Choose **Deploy node**.
2. Enter **SSH user**, **SSH host**, **Server URL** and **Tenant**. All are required;
   **Tenant** starts as your own.
3. Choose the authentication method: **Private Key File**, **Stored SSH Key** or **Username + Password**.
   Stored keys are described in [keys-crypto](../keys-crypto/user.md).
4. Make sure **Trust remote host key (insecure)** is not ticked, so that the host's key is checked.
5. Change the remaining fields if needed: **Node bind**, **Backends (CSV)**, **Local binary**, **Install dir
   (remote)**, **Data dir (remote)**, **Supervisor**, **Wait online (s)**. At least one
   backend is required.
6. Choose **Deploy**. The dialog cannot be closed while it runs.

The steps SSH, Upload, Start and Online are not live progress. The dialog waits at Upload until the server
answers for the whole deployment. On success it names the host, and the node ID if the server returned one. On
failure it shows the reason.

## Read a node's page

The page shows the node's identity, its capabilities and metrics if it reports any, and the sessions and jobs
that ran on it. Selecting a session opens it; selecting a job does nothing. **Open in Sessions** and **Open in Jobs** open the full lists filtered to this node. See
[agent-sessions](../agent-sessions/user.md) and [factory-jobs](../factory-jobs/user.md).

## Disable, enable or remove a node

| Button | Where | Effect |
|---|---|---|
| Disable | Node page | Revokes the node's tokens, removes its certificate pins and closes its streams at once. The node must enrol again to return |
| Enable | Node page, when disabled | Allows the node to enrol again. Tokens and pins must be issued again |
| Remove | Card and node page | Deregisters the node. Running jobs may be affected |

Each asks for confirmation. Disabling is the quick way to cut off a node you no longer trust.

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
| "Fleet node not found or not yet loaded." | The node was removed, belongs to another tenant, or the list is still loading or could not be read. Choose **Back to Fleet** |
| "Failed to register node:", "Failed to remove node:", "Remove failed:", "Disable failed:", "Enable failed:" | The request failed. The message gives the reason |
| "Metadata must be valid JSON (object)." | Correct the text in **Metadata** |
| "No stored keys found." | Add a key, or choose another method. The same text appears when the keys cannot be read |
| "Metrics unavailable — no telemetry reported by this node yet." | The node reports no metrics. It can still work |
| "The worker image refresh is not running on this node." | The refresh needs the SDLC module and a container engine on the server |
| "Could not read the worker image status:" | The status request failed. The panel tries again by itself |
| "A check is already running or queued. Its result will appear here." | Wait for it |
| "The check is still running on the daemon. Its result will appear here when it finishes." | The check has run for more than 30 minutes. Wait for it |
| "Your account cannot request a check (it needs worker_images:refresh as a system operator)." | Ask an administrator |
