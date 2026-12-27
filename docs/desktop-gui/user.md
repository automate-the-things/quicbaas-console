# Desktop GUI user guide

> **Status: NORMATIVE** · Scope: quicbaas-console · Last verified: 2026-12-27
> Conflicts with this document are defects. Fix them here first.

The console is one application that runs in a browser and in a desktop window.
The menu is the same, but many screens work in a browser only. This guide covers what differs.

## Prerequisites

- In a browser: a go-quicbaas server that serves the console.
- On the desktop: the go-quicbaas desktop application. [go-quicbaas](https://github.com/automate-the-things/go-quicbaas) documents the window, how to start it and its options.

This repository does not publish a build of the console yet.

## First run

In a browser, open the address of your server and [sign in](../sign-in/user.md).

The desktop application opens on [Overview](../system-overview/user.md) without asking you to sign in.

## See how the console is connected

Open **Connection** under Settings, at `#/connection`.
"Current" shows:

| Field | Browser | Desktop |
|---|---|---|
| Transport | `rest` | `wails` |
| Address | The address the page came from | A dash |
| Status | `connected` | `connected` |

The page is read-only.
The transport list below it is disabled: it names what exists and cannot be changed.
In a browser it also lists `grpc-web`, `quic` and `mcp`, each marked "(not available in the browser yet)".

To use another server from a browser, open that server's address.
On the desktop, the console has no screen to connect to a server or to change it.

## What differs on the desktop

- The Fleet screen shows **Deploy node** only there, but deploying does not work yet; see [agent-fleet](../agent-fleet/user.md).
- There is no sign-in at start. **Sign out** is still in the header: it opens the sign-in page. To go on without signing in, close the application and start it again.
- The tenant list in the header offers only `system`.
- Live events of jobs and sessions do not arrive there. An open session loads again every 30 seconds. An open job does not: open its page again to see the current state.
- These screens show an error there, because the desktop application does not provide their functions: Workflows, Projects, Accounts, KV Store, Vectors, Time-Series, Objects, Embeddings, Messaging, Scheduler, IAM, KMS, Secrets, Certificates, Trust, Dynamic Secrets, SSH Keys, Barrier, Ceremony, Cluster, Nodes and Backup. Use a browser for them.
- RAG and Crypto Console open there without an error, but each action on them fails. Use a browser for them too.
- Fleet and Tasks open there, but creating, claiming, completing and decomposing tasks fail, and so
  do registering, removing, disabling and enabling fleet nodes.
- On Sessions, **Rotate Account** fails there, and the form for a new session lists no projects and no accounts; see [agent-sessions](../agent-sessions/user.md).
- On Overview, KMS and Scheduler read `down`, so the banner says "Degraded". Workflows shows 0, and the cluster mode and nodes show a dash. This does not mean that the server has a fault.
- Tenant Barrier lists no tenant there. Bootstrap, and the Daemon check and version on Overview, may be unavailable. Use a browser for them too.

## Troubleshooting

| What you see | What it means |
|---|---|
| The footer and Overview show `rest` in the desktop application | Those two places always show `rest`. The Connection page is right. |
| Status is `connected` although nothing loads | The status is set at start and not checked again. Use Service Health on [Overview](../system-overview/user.md). |
| One screen reports an error on the desktop but works in a browser | The desktop application may not provide that function. Use a browser. |
