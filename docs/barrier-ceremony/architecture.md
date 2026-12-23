# Barrier and ceremony: architecture

> **Status: NORMATIVE** · Scope: quicbaas-console · Last verified: 2026-12-23
> Conflicts with this document are defects. Fix them here first.

This document covers the console's half. The server's barrier, key derivation and share handling belong
to [go-quicbaas](https://github.com/automate-the-things/go-quicbaas).

## Problem

The server has one system barrier, and each tenant may have its own. They differ in who holds the key
material and in how it reaches that person. The console must drive both, and the ceremony that gives out
the system barrier's shares, without mixing them up.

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
| Reloading the status right after a tenant's Shamir initialization | The shares are returned once. They are shown and acknowledged first |
| An error banner for a 503 from the ceremony service | The service is only inactive. The view shows an information state |

## Data flow

1. The view asks its client for the status. In the two barrier views, `adaptStatus` turns the SDK's answer
   into the form the components take.
2. The view shows the controls for that strategy and state.
3. An initialize, unseal or claim goes from the form through the view's client to the SDK and the server.
   Tenant passphrases are encoded as base64 on the way.
4. After a successful unseal, the view loads the status again.

## Two rules for shares

| | System barrier | Tenant barrier |
|---|---|---|
| Who gets a share | the officer it is sealed to | the operator who initializes |
| What the browser receives at initialization | counts only | the shares in plain text, once |
| Where they are shown | nowhere | in `ShamirSharesReveal`, once |

- The console never shows a share of the system barrier. Initialization returns counts only, and after a
  claim the view reports only that it worked.
- Tenant shares live in component state only. They are not written to browser storage, a URL or a log.
- Tenant shares cannot be fetched again. After a Shamir initialization the view does not reload the
  status by itself; dismissing the panel reloads it. The other strategies reload it at once.

## Strategies

`classifyStrategy` in each view maps the server's strategy name to one the screen knows.

- The system barrier supports disabled, software, Shamir, TPM 2.0, PKCS#11 and the AWS, GCP, Azure and
  Vault KMS. The hardware and KMS strategies unseal at boot, so they have no form.
- The console initializes a tenant barrier as none, passphrase or Shamir.
- The strategy of the system barrier is server configuration. The console shows it and cannot change it.

## Transport

- Barrier and Ceremony ask the SDK for the desktop transport in the desktop application and for REST
  elsewhere ([desktop-gui](../desktop-gui/user.md)). The SDK's desktop client provides neither the
  barrier nor the ceremony family, so those calls fail there with an error.
- The officer list is always a direct REST request to the window's origin.
- Tenant Barrier always uses REST, through `RestTenantBarrierClient`, at the window's origin. Its list of
  tenants comes from the shared SDK client.

## Service states

A subsystem that is off is a state, not a failure. An inactive ceremony service answers 503; the view
shows how to start it and disables the claim forms. The enroll form stays enabled and reports the
server's error.

## Trust boundaries

- The server enforces authorization, the threshold and the binding of a share to an officer. The console
  relies on the server for them.
- The browser is trusted with a passphrase or share while the operator enters it, and with tenant shares
  while they are shown.
- The signature for a claim is made outside the console. The officer's private key never enters it.

## What it does not do

- Seal the system barrier.
- Request a claim challenge, or show claimed material.
- Recover, reissue or change the threshold of shares.
