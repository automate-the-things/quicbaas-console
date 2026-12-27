# Keys and crypto: user guide

> **Status: NORMATIVE** · Scope: quicbaas-console · Last verified: 2026-12-27
> Conflicts with this document are defects. Fix them here first.

These screens manage encryption and signing keys held by the server, run single cryptographic
operations with them, and manage SSH keys and pinned SSH hosts.

## Before you start

- Sign in ([sign-in](../sign-in/user.md)).
- Use the console in a browser. The desktop application's client does not provide most of these
  functions, and the calls fail there.
- Table search and paging are described in [console-shell](../console-shell/user.md).
- **KMS** and **Crypto Console** do not follow the tenant selected in the header. **SSH Keys** does.
- SSH keys need XKMS to be configured on the server.

## Screens

| Entry under **Security** | Route |
|---|---|
| KMS | `#/kms` |
| Crypto Console | `#/crypto` |
| SSH Keys | `#/ssh-keys` (also `#/sshkeys`) |

## First run: create a key

1. On **KMS**, choose **+ Create Key**.
2. Enter a **Name**. The form calls it optional, but the server refuses a key without one.
3. Choose the **Algorithm**: AES-256-GCM (the default), AES-128-GCM, RSA-2048, RSA-4096, ECDSA-P256,
   ECDSA-P384 or ED25519.
4. Choose the **Key Usage**: encrypt, decrypt, sign, verify. Encrypt and decrypt are preset. For
   a signing key, clear them and choose sign and verify.
5. Choose **Create**. The dialog closes, "Key created" appears, and the key is in the list. If the server
   refuses the key, the dialog stays open and shows the reason.

## Manage keys

The row actions are icons. Point at one to see its name.

| Row action | Effect |
|---|---|
| **Set as default** | Reports success but has no effect with the current server. Name the key in each operation instead |
| **View versions** | Lists each version with its status. The creation time is the key's own, not the version's, and the destruction time is always empty |
| **Rotate key** | Creates a new version at once, with no confirmation |
| **Disable key** / **Enable key** | Stops or resumes use of the key |
| **Delete key** | Asks **Delete Key?** Data encrypted with the key can no longer be recovered |

The list reads up to 200 keys and does not say when there are more. It leaves out keys that have neither an
algorithm nor a creation time, but they count toward the 200.

## Run a cryptographic operation

**Crypto Console** has one card for each operation. Text you enter is read as UTF-8. Results are
base64, except decrypted text; ciphertext and signatures are entered as base64. The copy icon beside a
result copies it. Encrypt, Decrypt and Sign also show the key version used.

A key field suggests keys from the first 100. You can type the full name of any other key; see
[Choose an object by name](../console-shell/user.md#choose-an-object-by-name).

| Card | Input | Result |
|---|---|---|
| Encrypt | key name, text | ciphertext |
| Decrypt | key name, ciphertext | text |
| Sign | key name, text, hash algorithm (SHA256 by default) | signature |
| Verify | key name, text, signature, the same hash algorithm | "Signature is valid." or "Signature is NOT valid." |
| Hash | algorithm, text | digest |
| Random Bytes | a count from 1 to 1048576, 32 by default | random bytes |
| Generate Data Key | **KEK name**, size in bits from 8 to 2048, 256 by default | the plaintext key, shown once, and the wrapped key |

For Sign, Verify and Hash, choose SHA256, SHA384 or SHA512. The SHA3 and BLAKE2B choices are refused by the
current server.

Decrypt shows text only. Binary plaintext is not shown correctly; use the API for it. HMAC, rewrap and
batch operations are not on this screen.

## Manage SSH keys

The tabs **My Keys**, **Tenant Keys** and **Service Keys** list keys by scope. The server decides which
keys you may read or change.

**My Keys** and **Tenant Keys** both send the ID of the tenant selected in the header as the owner. After you
switch tenant, the key list does not reload: open another tab and come back.

**Service Keys** lists keys, and its rows have the same actions as the other tabs. Generating or importing a key there, and adding or removing a
pinned host, is refused, because the console does not send the name of the service. Use another client of the
server for these.

- **+ Generate Key**: enter a **Name** (lowercase letters, digits and hyphens, starting with a letter or
  digit) and choose the **Algorithm**, ed25519 by default. Do not choose
  rsa-2048 or rsa-4096: the server does not accept these names yet. **Scope** and **Owner** are
  read-only and follow the open tab.
- **Import Key**: enter a **Name**, paste the **Private Key (PEM)** or choose **Upload file**, and add
  the **Passphrase** if the key has one. Use a passphrase of ASCII characters only: others are not sent
  correctly. **Scope** and **Owner** are read-only here too. A missing name or PEM is reported in the
  dialog. Once the request is sent, the dialog closes whether the import worked or not; only a success
  shows a toast. Check that the key is in the list.
- **View** shows the public key, **Copy** copies it. The icon beside a fingerprint copies the full fingerprint.
- **Delete** asks for confirmation and destroys the private key permanently.

## Pin SSH hosts

Open the **Known Hosts** panel on the SSH Keys screen. A pin fixes the host key a host must present.

1. Choose **+ Add Pin**. The dialog shows an `ssh-keyscan` command that obtains the host's Ed25519 key.
2. Compare the key's fingerprint with one the host's operator gave you: the command does not prove who
   answered. The dialog does not show the fingerprint. Save the key to a file and run
   `ssh-keygen -lf <file>` to see it.
3. Enter the **Host** and the **Host key**. The pin belongs to the scope of the open tab,
   which must be **My Keys** or **Tenant Keys**.
4. Choose **Add Pin**.

The list shows each pin's fingerprint, algorithm, source and date. **Remove** asks for confirmation.

## Troubleshooting

| What you see | What to do |
|---|---|
| "Key list timed out. Retry to reload." | The server did not answer in 10 seconds. Choose **Retry** |
| A red toast after a key action | The action failed. The toast holds the reason |
| An error in a Crypto Console card | A field is missing or the server refused the operation |
| "SSH is not configured for this QuicBaaS instance" | Ask the server's operator to configure XKMS. Until then the Known Hosts panel says that there are no pins |
| Another error above the SSH keys | The list could not be read. Choose **Retry** |
| **Import** stays on "Importing…" | The passphrase may have a character that the console cannot send. Choose **Cancel**; nothing was imported in that case |
| "A key with this name already exists in this scope" | Choose another name |
