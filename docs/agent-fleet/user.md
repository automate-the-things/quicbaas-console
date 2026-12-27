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
| `#/fleet` | The 25 nodes registered last, as cards, and the worker image. Menu: **Software factory**, **Fleet** |
| `#/fleet/<node id>` | One node |

Search the cards by name, host, backend, model or status, or filter them by **Status** and **Backend**. Choose a
card to open the node. The list refreshes every 30 seconds while the browser tab is visible; the refresh button
reads it at once.

In a fleet of more than 25 nodes, the screen shows the 25 registered last, counts only those, and searches only
those. The fleet count on the **Overview** page has the same limit. The other nodes have no page here. List them
with `quicbaas fleet list` and remove one with `quicbaas fleet remove <node id>`. Name your tenant with `--tenant`;
without it these commands use the `system` tenant. The command line cannot disable a node; use the server's REST API.

## First run: register a node

1. Choose **Register node**.
2. Enter **Name**, **Host** and **Node type**. The form marks only the first two as required, but the server
   refuses a node without a type.
3. Optionally set **Backend**, **Model**, **Tenant ID** and **Metadata** (a JSON object).
   **Tenant ID** starts as the selected tenant. If you changed the tenant while this screen was open, check it: the
   form can still hold the earlier one.
4. Choose **Register**.

Registering sends the node's record to the server. The form has no step that installs or starts anything on
the machine. A node that you [deploy](#deploy-a-node-over-ssh) registers itself, so it does not need this form.
The **Overview** page counts a node as online when its status is running or idle and its last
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
Do not sort the sessions by **Status** or **Last Active**: the server refuses it. If you did, an error shows above
the table; sort by another column to clear it. **Open in Sessions** and **Open in Jobs** open the full lists
filtered to this node. See [agent-sessions](../agent-sessions/user.md) and [factory-jobs](../factory-jobs/user.md).

## Disable, enable or remove a node

| Button | Where | Effect |
|---|---|---|
| Disable | Node page | Revokes the node's tokens, removes its certificate pins and closes its streams at once. The node must enroll again to return |
| Enable | Node page, when disabled | Allows the node to enroll again. Tokens and pins must be issued again |
| Remove | Card and node page | Deletes the node's record. Running jobs may be affected. The node's agent is not stopped |

Each asks for confirmation. On a card, press Space to use **Remove** from the keyboard: Enter opens the node's page
instead. Disabling is the quick way to cut off a node you no longer trust.

To take a deployed node out for good, run `quicbaas fleet undeploy` instead of **Remove**, with the same target
options as the deployment. An agent that still runs sends a heartbeat every 30 seconds, and the server registers the node again when it receives one.

The server refuses to enroll a node while it is disabled, and the node's agent can stop because of that. If a node
does not return after **Enable**, start its agent with
`quicbaas fleet start` and the same target options.

## Check the worker image

The worker image is the container image that sandboxed factory workers run in. Where the refresh runs, the
server checks once a day whether newer versions of Claude Code and Codex exist. The **Worker image** panel shows
the last check, its outcome, the latest versions on npm, and each image that projects use as "Current" or
"Behind". Before the first check since the server started, it says that no check has run.

Choose **Check for updates now** to start a check. If an image in use is behind, the server builds and tests a new
image before any project moves to it. This can take several minutes.

An image is also "Behind" when the server cannot read its versions. If a tenant whose projects need the new image
has nodes on other machines, even disabled ones, the update needs an image registry: set
`sdlc.worker_image.registry` in the server's configuration. Without it the check fails and names those nodes.

| Outcome | Meaning |
|---|---|
| Up to date | No image in use is behind |
| Updated | Every image that was behind was replaced |
| Partly updated | An image in use could not be updated, or a tenant could not be read |
| Failed | The check failed, and every project keeps its image. The reason is shown below when the server gives one |

## Troubleshooting

| What you see | Meaning and remedy |
|---|---|
| "No nodes registered." | No node exists, or the list could not be read; the screen does not tell them apart. Choose the refresh button |
| "No nodes match the current filter." | Clear the search or the filters |
| "Fleet node not found or not yet loaded." | The node was removed, belongs to another tenant, is not among the 25 registered last, or the list is still loading or could not be read. Choose **Back to Fleet** |
| "Failed to register node:", "Failed to remove node:", "Remove failed:", "Disable failed:", "Enable failed:" | The request failed. The message gives the reason |
| "Name is required.", "Host is required." | Fill in the field |
| "Metadata must be valid JSON (object)." | Correct the text in **Metadata** |
| "agent certificate issuer is required" in the desktop application | Deploying from the console does not work yet. Use `quicbaas fleet deploy` on the server's command line |
| "Metrics unavailable — no telemetry reported by this node yet." | The node reports no metrics. It can still work |
| "The worker image refresh is not running on this node." | The refresh needs the SDLC module and a container engine on the server |
| "Could not read the worker image status:" | The status request failed. The panel tries again by itself. Reading the status needs `worker_images:read` as an administrator or operator in the system tenant. Until a read succeeds, the label "Not running on this node" beside the title says nothing about the server |
| "No project binding names a managed worker image." | The last check found no project that uses a worker image the server manages |
| "A check is already running or queued. Its result will appear here." | Wait for it. The message stays until you start another check or reload the page |
| "The check is still running on the daemon. Its result will appear here when it finishes." | The check has not finished 30 minutes after you asked for it. Wait for it. The message stays until you start another check or reload the page |
| "Your account cannot request a check (it needs worker_images:refresh as a system operator)." | Ask an administrator |
