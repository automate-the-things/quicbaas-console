# Secrets: user guide

> **Status: NORMATIVE** · Scope: quicbaas-console · Last verified: 2026-12-23
> Conflicts with this document are defects. Fix them here first.

**Secrets** stores values you supply, encrypted and versioned. **Dynamic Secrets** has the server
generate short-lived credentials from a role and tracks each one as a lease.

## Before you start

- Sign in ([sign-in](../sign-in/user.md)).
- Use the console in a browser. The desktop application's client does not provide these functions, and
  the screens show an error there.
- If the server's encryption barrier is enabled, it must be unsealed
  ([barrier-ceremony](../barrier-ceremony/user.md)).
- Table search and paging are described in [console-shell](../console-shell/user.md).

## Screens

| Menu entry | Route |
|---|---|
| Secrets | `#/secrets` |
| Dynamic Secrets | `#/dynamic-secrets` |

## Store and read a secret

1. On **Secrets**, choose **+ Store Secret**.
2. Enter a **Path** and the **Data (JSON)**. Both are checked before anything is sent.
3. Choose **Store**.

| Row action | Effect |
|---|---|
| **Fetch** | Shows the current value as JSON in **Secret Value** |
| **Versions** | Lists the versions with their creation, creator and expiry. It cannot show an old value |
| **Rotate** | Asks **Rotate Secret?** and creates a new version. It does not ask for a new value |
| **Delete** | Asks for confirmation and removes all versions |

The list shows up to 200 secrets.

## Create a role for dynamic secrets

1. On **Dynamic Secrets**, choose **Create Role**.
2. Enter a **Name** and a **Generator Type**, for example `postgres` or `api-key`. The type is free
   text; the console does not check it.
3. Set **Default TTL** (1h) and **Max TTL** (24h).
4. Enter the **Config** as one `KEY=VALUE` per line. A line in another form is skipped without a
   message, so check each line.
5. Choose **Create**.

A role cannot be edited. Delete it and create it again. Deleting a role leaves its leases in place.

**Filter by name prefix** with **Apply** asks the server for matching roles.

## Generate a credential

1. In the role's row, choose **Generate Credential**.
2. Enter a TTL such as `30m` to override the default.
3. Choose **Generate**.
4. Save the credential before you close the dialog. It is shown once and cannot be retrieved. A click
   outside the dialog also closes it. The username and the password have a **Copy** button; the
   **Secret** JSON has none.

## Manage leases

**Active Leases** lists each lease with its path, TTL, expiry and renewals.

- **Renew** extends the lease, with an optional increment. It is disabled for a lease that cannot be
  renewed.
- **Revoke** asks **Revoke Lease?** The credential stops working and the lease cannot be restored.

## Troubleshooting

| What you see | What to do |
|---|---|
| A red alert with **Retry** | That list could not be loaded. Roles and leases load separately |
| An error in **Secret Value** | The secret could not be read. The version shown there is not real |
| "Invalid JSON — please fix the data field" | Correct the JSON. Nothing was sent |
| "Role name is required." or "Generator type is required." | Fill in the field |
| "Barrier sealed" at the top of the console | Unseal the barrier first |
