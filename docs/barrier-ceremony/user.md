# Barrier and ceremony: user guide

> **Status: NORMATIVE** · Scope: quicbaas-console · Last verified: 2026-12-23
> Conflicts with this document are defects. Fix them here first.

The barrier encrypts the server's stored data. While it is sealed, data operations do not run. Each
tenant can have a barrier of its own as well. A ceremony gives the shares of the key to several
officers, so that no single person can unseal the server.

[architecture.md](architecture.md) explains the difference between the two barriers.

## Before you start

- Sign in ([sign-in](../sign-in/user.md)).
- Use the console in a browser. The desktop application's client does not provide most of these
  functions, and the calls fail there.
- The system barrier must be enabled in the server's configuration (`barrier.enabled: true` or
  `QUICBAAS_BARRIER_ENABLED=true`).
- For a Shamir system barrier, enroll the officers first.

## Screens

| Menu entry | Route |
|---|---|
| Barrier | `#/barrier` (also `#/seal`) |
| Tenant Barrier | `#/tenant-barrier` |
| Ceremony | `#/ceremony` |

## Unseal the server

Open **Barrier**. The badge shows the strategy and whether the barrier is sealed.

| Strategy | What to do |
|---|---|
| Software | Enter the password in **Unseal password**. If the server does not accept it, unseal the barrier outside the console |
| Shamir | Each officer enters a share until the threshold is reached |
| TPM 2.0, PKCS#11 or a cloud or Vault KMS | Nothing. The server unseals itself |
| Disabled | Nothing. Data is not encrypted at rest |

This screen has no control to seal the barrier.

## Initialize a Shamir system barrier

1. Set the **Threshold** (2) and the **Total shares** (3). The threshold must not be greater than the
   total.
2. Choose **Initialize Shamir barrier**.

Each share is sealed to one enrolled officer. The screen shows how many shares were made and never shows
a share. Each officer claims their own.

## Protect one tenant

1. Open **Tenant Barrier** and choose the **Tenant**. The first tenant in the list is preselected, so
   check it before you act.
2. If the barrier is not initialized, choose a strategy: none, passphrase or shamir.
3. With shamir, the shares are shown once. From the moment you start until every share is
   saved, stay on the page and do not use another control on it, such as **Tenant** or **Refresh**.
   Then dismiss the panel. The shares cannot be shown again.

To unseal, enter the passphrase, or shares until the threshold is reached. **Seal** seals the tenant's
barrier at once, with no confirmation. It is offered for an initialized, unsealed barrier whose strategy is
not none.

Neither a lost passphrase nor lost shares can be recovered from the console.

## Run a ceremony

- **Pending Officers** lists the officers and their state. **Refresh** reloads it.
- **Enroll External Officer** takes a **Username**, a **Kind** (cert or pubkey), a **Share index**, an
  **Auth factor** and the certificate or public key, pasted or uploaded. All fields are required; the
  form says so when one is missing.
- The claim certificate form and **Claim Share** each take a username, the server's challenge and a
  base64 signature over it.

The claim forms complete a claim; they do not run one from start to finish:

- No control requests the challenge. Obtain it outside the console.
- The console reports only that the claim worked. If the officer needs the claimed certificate or share,
  complete the claim with a client that returns it.

## Troubleshooting

| What you see | What to do |
|---|---|
| "Barrier subsystem is not enabled." | Enable it in the server's configuration |
| "Encryption is disabled." | The strategy is disabled. Data is stored unencrypted |
| `[status] message` with **Retry** | The server refused or failed the status request |
| "No tenants available" | There are no tenants, or the list could not be loaded; then an error with **Retry** is shown too |
| "The ceremony service is not yet active on this server." | Run `quicbaasd init` on the server, then **Refresh**. The claim forms are off until then |
| "username, challenge, and signature are required" | Fill in the three fields |
| A share is refused | Check that it belongs to this barrier and was not already entered |
