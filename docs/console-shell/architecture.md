# Console shell architecture

> **Status: NORMATIVE** · Scope: quicbaas-console · Last verified: 2026-12-27
> Conflicts with this document are defects. Fix them here first.

## Problem

About forty screens share one session and one address bar, and the software factory's screens share one active tenant.
The shell has to keep protected screens out of the page until the session is `authenticated`, keep one operator's or tenant's rows away from the next, and give every list the same controls.

## Shape

| Part | Source | Owns |
|---|---|---|
| Start-up | [main.ts](../../cmd/quicbaas/frontend/src/main.ts), [App.svelte](../../cmd/quicbaas/frontend/src/App.svelte) | Installs the request wrapper before mounting, global error toasts, theme |
| Shell | [MainApp.svelte](../../cmd/quicbaas/frontend/src/views/MainApp.svelte) | Session gate, sidebar, header, footer, which view is mounted, polling |
| Router | [router.svelte.ts](../../cmd/quicbaas/frontend/src/stores/router.svelte.ts) | Address to route name and parameters |
| Navigation | [navigation.svelte.ts](../../cmd/quicbaas/frontend/src/stores/navigation.svelte.ts) | Route name to sidebar entry and back |
| Tenant | [orchestrator.svelte.ts](../../cmd/quicbaas/frontend/src/stores/orchestrator.svelte.ts) | Active tenant and the scope key of cached data |
| Table | [DataTable.svelte](../../cmd/quicbaas/frontend/src/components/core/DataTable.svelte), [dataTable.ts](../../cmd/quicbaas/frontend/src/lib/dataTable.ts) | Paging, sorting, search |
| Filters | [FilterBar.svelte](../../cmd/quicbaas/frontend/src/components/core/FilterBar.svelte), [filters.ts](../../cmd/quicbaas/frontend/src/lib/filters.ts), [filterState.svelte.ts](../../cmd/quicbaas/frontend/src/lib/filterState.svelte.ts) | Selection, counts, address parameters |
| Pickers | [RefPicker.svelte](../../cmd/quicbaas/frontend/src/components/core/RefPicker.svelte), [RefChip.svelte](../../cmd/quicbaas/frontend/src/components/core/RefChip.svelte), [providers.ts](../../cmd/quicbaas/frontend/src/lib/refs/providers.ts) | Editing and showing a reference to another object |

Stores and screens reach the server through the client that `getSDKClient`
([sdkClient.ts](../../cmd/quicbaas/frontend/src/stores/sdkClient.ts)) builds on `@quicbaas/sdk`; see the
[desktop GUI architecture](../desktop-gui/architecture.md).
There are four exceptions:

- [TenantBarrierView.svelte](../../cmd/quicbaas/frontend/src/views/security/TenantBarrierView.svelte) builds its own REST client for the barrier calls.
- [SystemDashboard.svelte](../../cmd/quicbaas/frontend/src/views/SystemDashboard.svelte) calls `fetch` for health and version.
- [CeremonyView.svelte](../../cmd/quicbaas/frontend/src/views/security/CeremonyView.svelte) calls `fetch` for the list of officers.
- [auth.svelte.ts](../../cmd/quicbaas/frontend/src/stores/auth.svelte.ts) calls `fetch` to refresh the session.

## One gate

`showAppShell` in `MainApp.svelte` is true only when the status is `authenticated` and the route is not public.
Sidebar, header and view all depend on it.
Two separate conditions could drift apart and show navigation to a visitor without a session.
How the status is decided is in the [sign-in architecture](../sign-in/architecture.md).

The gate keeps screens from being shown; it is not access control.
What a request may do is decided by the server.

## The address is the state

Routes live in the hash, so the server needs no rule for each screen.
The active sidebar entry is derived from the route and is never stored beside it.

A table with a `urlKey` writes its page, size, sort, search and filters into the hash under that prefix, and leaves every other parameter alone.
It uses `replaceState`: paging is not navigation, so Back leaves the screen instead of walking back through pages.
Values equal to the default are left out.

The router remembers the last hash of each list path from the `hashchange` event, and the back control of the job, task and fleet node pages uses it through `listReturnHash`.
The breadcrumb in the header links to the bare list.
`history.back()` was rejected because a detail page is often reached from a link, where Back would leave the application.

## Scope of cached data

The scope key is the session key plus the active tenant.
The session key separates two people in one tenant; the tenant separates what one administrator switches between.

```mermaid
flowchart LR
  A[sign-in, sign-out, session replaced] --> C[announceSessionScopeChange]
  B[setActiveTenant] --> C
  C --> D[orchestrator store]
  C --> E[fleetStore]
  C --> F[sessionStore]
  C --> G[attentionStore]
```

- `orchestrator.svelte.ts` returns empty lists as soon as its data is out of scope, so old rows are unreachable before they are released.
- A read keeps the scope it was started under, and its answer is dropped when the scope has moved.
- The job, session and task pages, opened from a link, wait for `readyScope()` and ask again when the scope changes, because start-up validation can move it while the first read is under way.
- A tenant selection records the session it was made in and lapses with it. It is not a stored preference.

A new store that caches tenant or user data must subscribe with `onSessionScopeChange`.

## Tables: the answer decides the mode

`DataTable` takes rows, or a loader that receives `limit`, `offset`, `sort`, `q` and the filters.
An answer with a numeric `total` is a page from the server: the component asks again for each page, sort, search or filter.
An answer without `total` is the whole collection, and the component does that work itself.

A setting in each view was rejected: it would have to change when an endpoint begins to page, and would be wrong against a server on the other side of that change.

Facet counts come from the server's `facets`, or are computed over the searched collection.
When neither exists the chips show no numbers.
Reads are numbered, so a late answer never replaces a newer one.

## Pickers: suggest, never block

A provider registered for a kind supplies its search, its status and, for secrets, its creation.
The kinds are secret, KMS key, SSH key, certificate, account, fleet node, project, tenant, user, role, scheduler job and workflow.
Typed text is always kept as the value, because a caller may know an identifier that their account cannot list.

## Polling

The shell refreshes jobs, tasks, sessions, fleet and the inbox every 30 seconds while the status is `authenticated`, and pauses while the tab is hidden.
Live job events are a separate stream; see [factory-jobs](../factory-jobs/user.md).

## What the shell does not do

- It does not monitor the connection: the header badge is set at start and after sign-in or registration, and nothing clears it.
- It does not apply the active tenant to the data, AI/ML, messaging, scheduler, secrets, KMS, crypto and certificate screens, or to the backend, model and inference calls of the Inference screen. `getSDKClient` builds the client without it.
- It does not remember the sidebar's width or the active tenant across a reload.
- It has no separate page for an unknown address; it shows the placeholder view, titled and highlighted as Overview. An address with a damaged percent escape is not handled.
- It does not clear the selected job when the address goes back to `#/jobs`; the back control of the job page does, and so does a change of scope.
