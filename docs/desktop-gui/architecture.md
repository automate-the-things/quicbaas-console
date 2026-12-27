# Desktop GUI architecture

> **Status: NORMATIVE** · Scope: quicbaas-console · Last verified: 2026-12-27
> Conflicts with this document are defects. Fix them here first.

This document covers the frontend's half.
It describes the console as it is today. The desktop app becomes a program of the `quicbaas` client with a frame of its own, which mounts the released screens and does not load this console's build output; the console then serves a browser only ([SPEC](../SPEC.md), rows `desktop-gui` and `browser-only`).
The Go window, its bindings and the embedding of the build output belong to [go-quicbaas](https://github.com/automate-the-things/go-quicbaas), in its `docs/desktop-gui/` folder.

## Problem

The same screens must run in a browser, where the server is reached over HTTP, and in a desktop window, where it is reached through bindings in the same process.
Two builds would drift apart.

## Shape

Today there is one build output, and the choice is made at run time. For the client that most views share, one function makes it: `getSDKClient` in [sdkClient.ts](../../cmd/quicbaas/frontend/src/stores/sdkClient.ts).

| | Browser | Desktop |
|---|---|---|
| `isWailsRuntime()` of `@quicbaas/sdk` | false | true |
| Client transport | `rest` | `wails` |
| Server | `window.location.origin` | The application's own bindings |
| Sign-in at start | Required when there is no valid session | Not asked for |

Most views call the client's methods and do not know the transport.
The exceptions are the Connection page, which shows it, [MainApp.svelte](../../cmd/quicbaas/frontend/src/views/MainApp.svelte), which skips the session check on the desktop, and [FleetList.svelte](../../cmd/quicbaas/frontend/src/components/orchestrator/FleetList.svelte), which offers **Deploy node** only on `wails`.
[BarrierView.svelte](../../cmd/quicbaas/frontend/src/views/security/BarrierView.svelte) and [CeremonyView.svelte](../../cmd/quicbaas/frontend/src/views/security/CeremonyView.svelte) create their own smaller clients and make the same choice. [BootstrapView.svelte](../../cmd/quicbaas/frontend/src/views/security/BootstrapView.svelte) passes the same choice, but the SDK always uses REST for bootstrap: its `createBootstrapClient` takes no transport.
[TenantBarrierView.svelte](../../cmd/quicbaas/frontend/src/views/security/TenantBarrierView.svelte) always uses REST against the page's origin.

A build flag was not used, because it would need two outputs.
A transport selector was not offered either: a browser page can use only REST, and only to the server that served it. The Connection page therefore reports and does not configure.

## Asset paths

[vite.config.ts](../../cmd/quicbaas/frontend/vite.config.ts) sets `base` to `./`.
The server serves the page under `/ui/` and the desktop application at `/`.
Relative asset paths work in both; an absolute `/ui/` base would leave the desktop window blank.
Routes live in the hash for the same reason: neither host needs a rule for them.

## Trust boundary

In a browser, the server decides what a request may do; see the [sign-in architecture](../sign-in/architecture.md).

On the desktop the frontend sets the session to `authenticated` at start without asking the server, and does not watch other tabs.
**Sign out** still ends that session and opens the sign-in page. Only a completed sign-in or a new page load sets it back.
What a binding permits is decided in go-quicbaas, not here.

## Requests outside the client

These use `fetch` directly instead of the client:

- the liveness, readiness and version checks in [SystemDashboard.svelte](../../cmd/quicbaas/frontend/src/views/SystemDashboard.svelte);
- the officer list in `CeremonyView.svelte`;
- session renewal in [auth.svelte.ts](../../cmd/quicbaas/frontend/src/stores/auth.svelte.ts).

These, the tenant barrier requests and the bootstrap requests do not go through the bindings.
The `SystemDashboard.svelte` checks go to the address that the client's `connection.getAddress()` returns. The others go to the page's origin, so on the desktop they depend on what the window's own origin answers.
New code uses the client.

## What it does not do

- In a browser, it does not connect to a server other than the one that serves the page.
- It does not hide screens whose functions the bindings lack; the call fails and the screen shows the error.
- It does not report the transport consistently: [App.svelte](../../cmd/quicbaas/frontend/src/App.svelte) records `rest` at start in both cases, and the footer and Overview show that value. The Connection page reads `activeConnection()` instead.
