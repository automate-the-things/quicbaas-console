# IAM: user guide

> **Status: NORMATIVE** · Scope: quicbaas-console · Last verified: 2026-12-27
> Conflicts with this document are defects. Fix them here first.

The IAM screens manage who may use the server and what they may do: users, tenants, roles and
policies. The server decides every permission; a refused action shows the server's message.

## Before you start

- Sign in ([sign-in](../sign-in/user.md)).
- Use the console in a browser. The desktop application's client does not provide these functions, and
  the screens show an error there.
- Table search, paging and the header are described in [console-shell](../console-shell/user.md).

## Screens

Open **IAM** in the Security section of the menu.

| Tab | Route |
|---|---|
| Users | `#/iam/users` (also `#/iam`) |
| Tenants | `#/iam/tenants` |
| Roles | `#/iam/roles` |
| Policies | `#/iam/policies` |

Users, Roles and Policies belong to one tenant. The **Tenant** select chooses it and starts on the
tenant of your session. The tenant selector in the header does not change it. Other tenants are listed
only if you may list tenants; if you may not, the select holds your own tenant and no error appears.

Users, roles and tenants are listed only up to the first 100, also in the selects. The screen does not
say when there are more.

## First run: add a user

1. On **Users**, choose **+ Invite User**.
2. Enter **Username** and **Email**. Both are required. **Display Name** is optional.
3. Choose the **Authentication Method**: FIDO2 / WebAuthn (the default) or PIV Certificate.
4. Choose **Invite Expires In**: 1 hour to 7 days, 24 hours by default.
5. Choose **Send Invite**.

The last step fails today with "at least one role is required": the server wants a role for every new
user, and the dialog has no field for one. Create the user with another client of the server, name at
least one role in the request, and pass the invitation link to the person yourself. The user then
appears in the list. The person opens the link as described in [sign-in](../sign-in/user.md).

## Change a user

| Task | Control |
|---|---|
| Change the email | **Edit user**, **Email**, **Save** |
| Disable or enable | **Edit user**, **Account active**, **Save** |
| Give a role | **Assign role**, choose a **Role**, **Assign** |
| Delete | **Delete user**, then confirm **Delete User?** It cannot be undone |

**Save** sends the email too, unless the field is empty, so disabling or enabling another user also needs
the permission to change emails, `tenants:create`.

**Account active** is selected only for a user whose status is `active`. For any other status, such as
`pending`, the box is clear: selecting it makes the user active, and the screen cannot disable the user
until then.

The screen has no control to take a role away from a user. Use another client of the server for that.

## Manage tenants

- **+ Create Tenant** takes a **Name** (required). Leave **Description** empty, here and when you edit: the
  server does not store it. It drops one on create and refuses an edit that has one.
- Each row has edit and delete. **Delete Tenant?** asks for confirmation. It cannot be undone.

## Manage roles

- **+ Create Role** takes a name (required), a description and **Permissions (comma-separated)**.
- Each row has edit and delete. Editing changes the description and the permissions, not the name.
  They are for custom roles: built-in roles are not meant to be edited or deleted.
- **Delete Role?** asks for confirmation. It cannot be undone.
- A row shows the first four permissions and the number of the others.
- A warning badge marks a retired permission: the server no longer defines it. Choose **Reconcile
  Roles** to bring the built-in roles of the selected tenant up to date. Custom roles are not changed.
- Reconcile reports the number of roles changed, or that the roles are already up to date.

## Manage policies

- **+ Create Policy** takes a **Name** (required), a **Description** and the **Policy YAML**. The server
  refuses a policy without a valid document.
- The list does not work with the current server. It shows at most one policy, without its name, and the
  edit and delete buttons do not reach that policy. List, change and delete policies with another client of
  the server.

## Troubleshooting

| What you see | What to do |
|---|---|
| A red alert with **Retry** | The list could not be loaded; on Users, it can also be the roles, which load with it. The alert holds the reason. The table can still show the rows of the last list that loaded, even those of another tenant: do not change them until the list loads |
| A message inside a dialog | A required field is empty, or the server refused the change. Correct it and submit again |
| A red toast after a delete or **Reconcile Roles** | The action failed. The toast holds the reason. A delete dialog stays open: choose **Delete** again, or **Cancel** |
| "Loading roles…" that does not end | The tenant has no roles, or the list is still loading. If it stays, open **Roles** and choose **+ Create Role** |
| "No roles found in tenant …" in the **Assign role** dialog | The roles could not be loaded; the tenant can still have some. Choose **Cancel** and read the red alert on the page |
| A field you emptied keeps its old value | An emptied field is not sent on edit. Enter a new value instead. A role's **Permissions** are the exception: emptying them removes every permission from the role |
