# Barrier and ceremony: user guide

> **Status: NORMATIVE** · Scope: quicbaas-console · Last verified: 2026-12-27
> Conflicts with this document are defects. Fix them here first.

The barrier encrypts the server's stored data. While it is sealed, data operations do not run. Each
tenant can have a barrier of its own as well. A ceremony gives the shares of the key to several
officers, so that no single person can unseal the server.

The system barrier covers the whole server, while a tenant's barrier covers only that tenant and can be
changed only by its own administrators.

## Before you start

- Sign in ([sign-in](../sign-in/user.md)).
- Use the console in a browser. The desktop application's client does not provide most of these
  functions, and the calls fail there.
- Sealing must be enabled in the server's configuration (`seal.enabled: true` or
  `QUICBAAS_SEAL_ENABLED=true`). It is off by default.
- A server that starts sealed does not serve the console and accepts no sign-in until it is unsealed.
  Unseal it on its own command line.
- A Shamir system barrier is created outside the console: see [below](#initialize-a-shamir-system-barrier).

## Screens

| Menu entry | Route |
|---|---|
| Barrier | `#/barrier` (also `#/seal`) |
| Tenant Barrier | `#/tenant-barrier` |
| Ceremony | `#/ceremony` |

## First run: unseal the server

If the console does not open because the server started sealed, start at step 2 and use the server's command
line. `quicbaas barrier status` shows the state there, and **Initialized At** once the barrier is
initialized.

1. Open **Barrier**. The badge shows the strategy and whether the barrier is sealed. If it is not sealed,
   there is nothing to do.
2. Check that the barrier is initialized: **Initialized** shows "Yes". If it is not, initialize a Shamir
   barrier [as described below](#initialize-a-shamir-system-barrier), and a software barrier with
   `quicbaas barrier init --barrier-strategy passphrase --passphrase-stdin`.
3. Find your strategy in the table below and do what it says.
4. Choose **Refresh**, or open the console if it did not open before. The badge now shows the barrier as
   unsealed.

| Strategy | What to do |
|---|---|
| Software | **Unseal password** does not work yet: the server refuses it. Run `quicbaas barrier unseal --passphrase-stdin` on the server's command line, after each restart |
| Shamir | Each officer enters a share until the threshold is reached. If the console does not open, submit the shares with `quicbaas barrier unseal-shares` on the server's command line |
| TPM 2.0 | Nothing. The server unseals itself when it starts |
| PKCS#11 or a cloud or Vault KMS | Nothing on this screen. The server unseals itself if it was built with support for the strategy; the released server is not. Ask the server's operator |
| Disabled | Nothing. Data is not encrypted at rest |

For TPM 2.0, PKCS#11 and the KMS strategies the screen says that no operator action is required, even while
the barrier is sealed. Go by the badge: "Auto-unseal active" appears only when the barrier is unsealed.

This screen has no control to seal the barrier.

## Initialize a Shamir system barrier

Do not use **Initialize Shamir barrier** on this screen: go-quicbaas v0.16.30-alpha and later do not
have the call behind it. Set the barrier up on the server's command line:

1. Run `quicbaasd init --barrier-strategy shamir --shares 5 --threshold 3` with your own numbers. This
   records them and creates no barrier yet.
2. Start the server with `quicbaasd start`. It starts sealed.
3. Register each officer with `quicbaas init officer register`.
4. Run the ceremony with `quicbaas init initialize`. It seals one share to each officer.
5. Each officer claims their certificate and share with `quicbaas init claim-cert` and
   `quicbaas init claim-share`.

Then unseal the server on its command line with `quicbaas barrier unseal-shares`. All
options are in go-quicbaas's `docs/bootstrap/cli.md`.

## Protect one tenant

Sign in as an administrator of that tenant: the server lets you change only the barrier of your own
tenant, although the screen offers the actions for every tenant in the list.

1. Open **Tenant Barrier** and choose the **Tenant**. The first tenant in the list is preselected, so
   check it before you act.
2. If the barrier is not initialized, choose a strategy: none, passphrase or shamir.

Do not choose shamir here unless your officers already have a way to claim their shares outside the
console. The server seals each share to an officer and sends only the counts, and the console has no control
to claim a share of a tenant's barrier. The screen still asks you to store the shares and then shows an error
or an empty panel. The barrier exists at that point: reload the page and choose the tenant again to see its state.

To unseal, enter the passphrase, or shares until the threshold is reached. **Seal** seals the tenant's
barrier at once, with no confirmation. It is offered for an initialized, unsealed barrier whose strategy is
not none.

Neither a lost passphrase nor lost shares can be recovered from the console.

## Run a ceremony

- **Pending Officers** is always empty with the current server, so it does not tell you whether officers
  are enrolled. **Refresh** reloads it.
- **Enroll External Officer** takes a **Username**, a **Kind** (cert or pubkey), a **Share index**, an
  **Auth factor** and the certificate or public key, pasted or uploaded. All fields are required; the
  form says so when one is missing.
- The claim certificate form and **Claim Share** each take a username, the server's challenge in
  hexadecimal and a base64 signature over it.

The claim forms complete a claim; they do not run one from start to finish:

- No control requests the challenge. Obtain it outside the console.
- The console reports only that the claim worked. If the officer needs the claimed certificate or share,
  complete the claim with a client that returns it.

## Troubleshooting

| What you see | What to do |
|---|---|
| "Barrier subsystem is not enabled." | The server's barrier service is not ready. Wait, then choose **Refresh**. To turn sealing on, set `seal.enabled: true` in the server's configuration or `QUICBAAS_SEAL_ENABLED=true`. The message names `barrier.enabled` and `QUICBAAS_BARRIER_ENABLED`, which the server does not read |
| "Encryption is disabled." | The strategy is disabled. Data is stored unencrypted. To turn sealing on, set `seal.enabled: true`, not the `barrier.enabled` that the message names |
| `[status] message` with **Retry** | The server refused or failed the status request |
| "No tenants available" | There are no tenants, or the list could not be loaded; then an error with **Retry** is shown too |
| "The ceremony service is not yet active on this server." | Run `quicbaasd init` on the server, then **Refresh**. The claim forms are off until then |
| "username, challenge, and signature are required" | Fill in the three fields |
| A share is refused | Check that it belongs to this barrier and was not already entered |
