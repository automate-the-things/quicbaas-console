# Sign-in architecture

> **Status: NORMATIVE** · Scope: quicbaas-console · Last verified: 2026-12-27
> Conflicts with this document are defects. Fix them here first.

## Problem

An access token expires while the operator is still working, so the session has to renew.
Each renewal replaces the refresh credential.
Several tabs share the same browser storage, and another tab can renew, replace or end the session at any time.

## Shape

| Part | Source | Owns |
|---|---|---|
| Session store | [auth.svelte.ts](../../cmd/quicbaas/frontend/src/stores/auth.svelte.ts) | Status, identity, renewal, ending |
| Request wrapper | [authFetch.ts](../../cmd/quicbaas/frontend/src/stores/authFetch.ts) | Recovery from a 401 |
| Client | [sdkClient.ts](../../cmd/quicbaas/frontend/src/stores/sdkClient.ts) | Asks for a valid token on every request |
| Passkey ceremonies | [webauthn.ts](../../cmd/quicbaas/frontend/src/lib/webauthn.ts) | Conversion between the browser's and the server's formats |
| Application shell | [MainApp.svelte](../../cmd/quicbaas/frontend/src/views/MainApp.svelte) | The check at start, the redirect to the sign-in page, the `storage` listener, **Sign out** |
| Pages | [LoginView.svelte](../../cmd/quicbaas/frontend/src/views/orchestrator/LoginView.svelte), [RegisterView.svelte](../../cmd/quicbaas/frontend/src/views/orchestrator/RegisterView.svelte), [InviteActivateView.svelte](../../cmd/quicbaas/frontend/src/views/security/InviteActivateView.svelte) | The three public routes |

The status is `pending`, `authenticated` or `unauthenticated`.
It starts as `pending`; `validateSession` asks the server.
A refusal and an unreachable server both lead to `unauthenticated`, which removes the stored credentials for every tab of the browser.
At start, a browser shows no protected screen until the server has renewed or validated the session.
The desktop application asks for no sign-in; what it may do is decided in go-quicbaas ([desktop-gui](../desktop-gui/architecture.md)).

## Identity of a session

The session key joins a counter, the user, the tenant and the server's session id (`sid`).
Cached data is tagged with it; see the [console-shell architecture](../console-shell/architecture.md).

The counter, called the generation, moves at every sign-in and every ending.
When another tab has changed the stored token, `reconcileSessionIdentity` decides whether it is still the same login:

- The same `sid`: the other tab renewed this session. Nothing is dropped.
- Another `sid`, or none: a different session. The generation moves and cached data is released.

Comparing the user and tenant was rejected, because a second sign-in by the same person carries the same values.
Comparing the token was rejected, because a renewal changes it within one session.

## Renewal

`getValidAccessToken` renews when 60 seconds or less remain and a refresh credential is held.
A token whose expiry cannot be read is used as it is.

```mermaid
sequenceDiagram
  participant V as View
  participant S as Session store
  participant L as Browser lock
  participant A as Server
  V->>S: request needs a token
  S->>S: adopt what storage holds
  S->>L: take quicbaas-refresh-token
  alt another tab already renewed
    S->>S: use its token
  else
    S->>A: POST /api/v1/iam/refresh
    A-->>S: new access and refresh credentials
  end
  S-->>V: token
```

- Callers in one tab share one renewal for each session.
- Tabs take turns through the Web Locks API. After getting the lock a tab compares the stored refresh credential with the one it meant to use, so it does not send one that another tab has already replaced. A browser without the API renews without the lock.
- The result is written only if the session it began under is still in effect.

| Outcome | Effect |
|---|---|
| No answer from the network | The session stays; the next request tries again |
| Any error status, also a temporary one such as 503 | The session ends; the reason holds the server's text, if any, and the HTTP status |
| Accepted, but unreadable or without a token | The session ends: the frontend treats the old credential as spent |

`authFetch.ts` handles a 401 that arrives anyway.
When a refresh credential is held, it renews and repeats the request once.
Without one, the 401 goes back to the caller.
A second 401 ends the session, because a token issued a moment ago is not stale and another renewal could not help.
This is what stops a renewal loop.
If the renewal got no answer from the network, the repeat carries the old token, and a second 401 ends the session all the same.
The wrapper acts only on requests to `/api/` on the page's own origin, and never on the renewal request.

## Ending a session

`endSession` is the only way to become `unauthenticated`.
It removes the credentials, clears the identity, moves the generation, records the reason, sets the status and tells the stores.
No code path can mark a tab signed out and keep its data.

A failed renewal or repeated request ends the session through `endSessionIfCurrent`, and `validateSession` compares the session key before it applies its answer.
Neither does anything when the user has signed in again meanwhile, in this tab or another.

The other tabs notice through the browser's `storage` event and validate again.
They find no token and end without a reason, so only the tab that ended the session shows one.
When `validateSession` has to renew first and the renewal is refused, no reason shows either: the function then finds no token and ends the session a second time, with an empty reason.

**Sign out** first calls the SDK's `logout` with the access token, then ends the session in the browser whether or not that call succeeded.

## Trust boundaries

- The server decides who the user is and what they may do. The page reads the token's claims only to address the right tenant, to tell sessions apart and to know when to renew.
- The tabs of one browser share one session.
- The passkey's private key and the smartcard's key never reach the page. The browser performs both ceremonies.
- A 401 from another origin never renews, repeats or ends the session.

## What it does not do

- It does not return to the screen that was asked for before sign-in.
- It does not store the reason a session ended; a reload of the sign-in page clears it.
