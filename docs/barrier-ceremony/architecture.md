# Barrier and ceremony: architecture

> **Status: NORMATIVE** · Scope: quicbaas-console · Last verified: 2026-12-27
> Conflicts with this document are defects. Fix them here first.

This document covers the console's half. The server's barrier, key derivation and share handling belong
to [go-quicbaas](https://github.com/automate-the-things/go-quicbaas).

## Problem

The server has one system barrier, and each tenant may have its own. They are reached through
different calls, and a tenant's barrier can be changed only from that tenant. The console must drive both,
and the ceremony that gives out the system barrier's shares, without mixing them up.

## Shape

| View | Source | Acts on |
|---|---|---|
| Barrier | `cmd/quicbaas/frontend/src/views/security/BarrierView.svelte` | the system barrier |
| Tenant Barrier | `cmd/quicbaas/frontend/src/views/security/TenantBarrierView.svelte` | one selected tenant |
| Ceremony | `cmd/quicbaas/frontend/src/views/security/CeremonyView.svelte` | officers and claims |

- The forms, badges and share panel come from `@quicbaas/svelte-security`. The views own the data and the
  calls.
- The HTTP calls go through `@quicbaas/sdk`, except the officer list, which `CeremonyView.svelte` fetches
  itself because the SDK has no method for it. It treats a 503 as an inactive service.
- The components take a small structural client. `makeClient` in `BarrierView.svelte` and
  `CeremonyView.svelte`, and `makeStructuralClient` in `TenantBarrierView.svelte`, adapt the SDK client
  to it.

## Alternatives rejected

| Alternative | Why not |
|---|---|
| Components that call the SDK or build URLs themselves | With the adapter, URL routing stays in the SDK and the components know nothing of the transport |
| The shared SDK client for tenant barriers | In the desktop application that client does not provide the tenant barrier. The view builds a REST client |
| Encoding a passphrase in each form | Initialize and unseal must encode the same text the same way. `lib/barrierCredential.ts` does it for both |
| An error banner for a 503 from the ceremony service | The service is only inactive. The view shows an information state |

## Data flow

1. The view asks its client for the status. In the two barrier views, `adaptStatus` turns the SDK's answer
   into the form the components take.
2. The view shows the controls for that strategy and state.
3. An initialize, unseal or claim goes from the form through the view's client to the SDK and the server.
   Tenant passphrases are encoded as base64 on the way.
4. After each accepted unseal or share, even if the barrier is still sealed, the view loads the status
   again. The Ceremony view loads the officer list again after a claim or an enrollment.

The Barrier view sends every unseal to the route for Shamir shares. The server refuses that for a software
barrier, so the software form does not work yet.

## Shares

The key ceremony creates a Shamir system barrier. Initializing a tenant's Shamir barrier returns only
counts. In both cases each share is sealed to one officer, who claims it. The console never shows a share:
after a claim, the Ceremony view reports only that it worked. The server releases each share of the system
barrier only once, so a share claimed in this view is lost to the officer.

The Tenant Barrier view does not match this yet. It still expects the shares in the reply and opens
`ShamirSharesReveal` without any, and it does not reload the status after a Shamir initialization. It has no
call to claim a tenant's share, because the SDK's tenant barrier client has none.

## Strategies

`classifyStrategy` in each barrier view maps the server's strategy name to one the screen knows.

- The Barrier screen knows disabled, software, Shamir, TPM 2.0, PKCS#11 and the AWS, GCP, Azure and Vault
  KMS. The hardware and KMS strategies need no operator action, so they have no form. Which ones a server
  supports is decided in go-quicbaas.
- The console initializes a tenant barrier as none, passphrase or Shamir.
- A name the screen does not know is shown as Shamir on the Barrier screen and as disabled on the Tenant
  Barrier screen.
- The strategy of the system barrier is server configuration. The console shows it and cannot change it.

## Transport

- Barrier and Ceremony ask the SDK for the desktop transport in the desktop application and for REST
  elsewhere ([desktop-gui](../desktop-gui/user.md)). The SDK's desktop client provides neither the
  barrier nor the ceremony family, so those calls fail there with an error.
- The officer list is always a direct REST request to the window's origin.
- The views pass no access token to the barrier, ceremony and tenant barrier clients, and the officer list
  request carries none. If the server answers 401 and the session can be renewed, the wrapper around `fetch` in `cmd/quicbaas/frontend/src/stores/authFetch.ts` renews
  the session and repeats the request with a new token.
- Tenant Barrier always uses REST, through `RestTenantBarrierClient`, at the window's origin. Its list of
  tenants comes from the shared SDK client.

## Service states

A subsystem that is off is a state, not a failure. The Barrier view shows an information state for a 500 or
503 whose message contains "not available". An inactive ceremony service answers 503; the view
shows how to start it and disables the claim forms. The enroll form stays enabled and reports the
server's error.

## Trust boundaries

- The server enforces authorization, the threshold and the binding of a share to an officer. The console
  relies on the server for them.
- The browser is trusted with a passphrase or share while the operator enters it.
- The signature for a claim is made outside the console. The officer's private key never enters it.

## What it does not do

- Initialize or seal the system barrier. The Barrier view still has a form to initialize a Shamir barrier,
  but go-quicbaas v0.16.30-alpha and later have no route for it.
- Request a claim challenge, claim a share of a tenant's barrier, or show claimed material.
- Recover, reissue or change the threshold of shares.
