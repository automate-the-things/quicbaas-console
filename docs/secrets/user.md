# Secrets: user guide

> **Status: NORMATIVE** · Scope: quicbaas-console · Last verified: 2026-12-27
> Conflicts with this document are defects. Fix them here first.

**Secrets** stores values you supply, encrypted and versioned. **Dynamic Secrets** has the server
generate short-lived credentials from a role and tracks each one as a lease.

## Before you start

- Sign in ([sign-in](../sign-in/user.md)).
- Use the console in a browser. The desktop application's client does not provide these functions, and
  the screens show an error there.
- If the server's encryption barrier is enabled, it must be unsealed
  ([barrier-ceremony](../barrier-ceremony/user.md)).
- Both screens ignore the tenant chosen in the header
  ([switch tenant](../console-shell/user.md#switch-tenant)).
- Table search and paging are described in [console-shell](../console-shell/user.md).

## Screens

| Menu entry | Route |
|---|---|
| Secrets | `#/secrets` |
| Dynamic Secrets | `#/dynamic-secrets` |

## First run: store and read a secret

1. On **Secrets**, choose **+ Store Secret**.
2. Enter a **Path**, for example `app/database/password`.
3. Enter the **Data (JSON)**, for example `{"value": "my-secret"}`. The path and the JSON are checked before
   anything is sent.
4. Choose **Store**. The dialog closes and the secret appears in the list. If you choose **Cancel** instead,
   the dialog keeps what you typed until you leave the screen.
5. In its row, choose **Fetch**. **Secret Value** shows the data you stored.
6. Choose **Close**.

## Manage secrets

| Row action | Effect |
|---|---|
| **Fetch** | Shows the current value as JSON in **Secret Value** |
| **Versions** | Lists each version with its creation time and creator. **Expires** always shows a dash, because the server does not send the expiry. An old value cannot be shown |
| **Rotate** | Does not work today: after you confirm, it sends no new value, so the server refuses it. To make a new version, choose **+ Store Secret** and store the new value under the same path |
| **Delete** | Asks for confirmation, then deletes the secret and all its versions |

The list shows up to 200 secrets and does not say when there are more.

## Create a role for dynamic secrets

1. On **Dynamic Secrets**, choose **Create Role**.
2. Enter a **Name**, and `credential` as the **Generator Type**. It is the only type the current server
   accepts, and only when its credential service is available. The examples in the field, `postgres` and
   `api-key`, are refused.
3. Set **Default TTL** (1h) and **Max TTL** (24h).
4. Enter the **Config** as one `KEY=VALUE` per line. A line in another form is skipped without a
   message, so check each line. The type `credential` takes `length` (16 to 1024, 32 by default) and
   `encoding` (`base64` or `hex`).
5. Choose **Create**.

A role cannot be edited. Delete it and create it again. **Delete** asks **Delete Role?** Deleting a role
leaves its leases in place.

**Filter by name prefix** with **Apply** asks the server for matching roles. To see all roles again, clear
the field and choose **Apply**.

## Generate a credential

1. In the role's row, choose **Generate Credential**.
2. Enter a TTL such as `30m` to override the default.
3. Choose **Generate**, and wait for the result. A click outside the dialog while it says **Generating…**
   closes it, and the credential is not shown although its lease can exist. Revoke that lease.
4. Save the credential before you close the dialog. It is shown once and cannot be retrieved. A click
   outside the dialog also closes it. The username and the password have a **Copy** button; the
   **Secret** JSON has none. The last line shows the lease, its expiry and whether it can be renewed.
5. Choose **Done**.

## Manage leases

**Active Leases** lists each lease with its ID, path, TTL, expiry and number of renewals. **Refresh** at the
top of the screen reads the roles and the leases again.

- **Renew** extends the lease, with an optional increment such as `30m`, up to the role's maximum TTL and
  ten times. It is disabled for a lease that cannot be renewed.
- **Revoke** asks **Revoke Lease?** The credential stops working and the lease cannot be restored.

## Troubleshooting

| What you see | What to do |
|---|---|
| A red alert with **Retry** | That list could not be loaded. Choose **Retry**. Roles and leases load separately. The table below can say that there are no secrets, roles or leases: do not rely on it |
| An error in **Secret Value** | The secret could not be read. The version shown there is not real |
| "Invalid JSON — please fix the data field" | Correct the JSON. Nothing was sent |
| "Role name is required." or "Generator type is required." | Fill in the field |
| "Barrier sealed" at the top of the console | Unseal the barrier first |
