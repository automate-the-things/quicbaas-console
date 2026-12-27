# Console shell user guide

> **Status: NORMATIVE** · Scope: quicbaas-console · Last verified: 2026-12-27
> Conflicts with this document are defects. Fix them here first.

The shell is everything around a screen: the sidebar, the header, the footer, the tables and the object pickers.

## Prerequisites

You need a signed-in session; see [sign-in](../sign-in/user.md).
In a browser, until the server confirms the session the page shows only the brand and "Checking session…".
Without a session, every address except the sign-in, registration and invitation pages leads to the sign-in page.

## First run

After sign-in you land on [Overview](../system-overview/user.md).
The theme starts from your system preference until you choose one.

## Move between screens

The sidebar groups the screens:

| Group | Entries |
|---|---|
| Overview | Overview, Needs you |
| Software factory | Dashboard, Jobs, Fleet, Sessions, Tasks, Workflows, Live Events, Cost Tracking, Inference, Projects, Accounts |
| Data | KV Store, Vectors, Time-Series, Objects |
| AI/ML | RAG, Embeddings |
| Async | Messaging, Scheduler |
| Security | IAM, KMS, Secrets, Certificates, Trust, Crypto Console, Dynamic Secrets, Barrier, Tenant Barrier, Ceremony, Bootstrap, SSH Keys |
| Cluster | Cluster, Nodes, Backup |
| Settings | Connection |

A red number beside **Needs you** counts what is waiting for an operator. It is hidden when nothing waits and when the sidebar shows only icons; see [factory-jobs](../factory-jobs/user.md).

**Toggle sidebar** in the header reduces the sidebar to icons.
On a narrow screen the sidebar is a drawer: it starts closed, and closes when you pick an entry or select outside it.

The header also shows a connection badge and, except on narrow screens, where you are.
On the page of one job, node, session or task, the list's name there is a link. It opens the list without your search, filters or page.
The footer shows the server's address, the transport and a version. For the **Connection** screen, see [desktop GUI](../desktop-gui/user.md).

Two notices can appear above the screen:

- An alert that needs attention, with **View** and a cross that hides it; see [factory-jobs](../factory-jobs/user.md). It appears above every screen.
- "Set up your provider accounts", with **Set up accounts**; see [accounts-costs](../accounts-costs/user.md). It appears above every screen except Accounts.

## Use addresses

Every screen has its own address after the `#`, so you can reload it, bookmark it or send it to someone who may see it.
Someone who is not signed in arrives at Overview after signing in, and has to open the address again.

After you have opened a job, **Jobs** in the sidebar or the header and the browser's Back button still show that job.
Use the back control on the job's page, or reload `#/jobs`, to see the list. Switching tenant also returns `#/jobs` to the list.

| Screen | Address |
|---|---|
| Overview | `#/` or `#/dashboard` |
| Needs you | `#/attention` |
| Software factory dashboard | `#/orchestration` |
| Jobs, one job | `#/jobs`, `#/jobs/<id>` |
| Fleet, one node | `#/fleet`, `#/fleet/<id>` |
| Sessions, one session | `#/sessions`, `#/sessions/<id>` |
| Tasks, one task | `#/tasks`, `#/tasks/<id>` |
| Workflows, Inference, Projects, Accounts | `#/workflows`, `#/inference`, `#/projects`, `#/accounts` |
| Live Events | `#/events` or `#/live-events` |
| Cost Tracking | `#/cost` or `#/cost-tracking` |
| KV Store, Vectors, Time-Series, Objects | `#/kv`, `#/vectors`, `#/timeseries`, `#/objects` |
| RAG, Embeddings | `#/rag`, `#/embeddings` |
| Messaging, Scheduler | `#/messaging`, `#/scheduler` |
| IAM and its tabs | `#/iam`, `#/iam/users`, `#/iam/tenants`, `#/iam/roles`, `#/iam/policies` |
| KMS, Crypto Console, SSH Keys | `#/kms`, `#/crypto`, `#/ssh-keys` or `#/sshkeys` |
| Secrets, Dynamic Secrets | `#/secrets`, `#/dynamic-secrets` |
| Certificates, Trust, Bootstrap | `#/certificates`, `#/trust`, `#/bootstrap` |
| Barrier, Tenant Barrier, Ceremony | `#/barrier` or `#/seal`, `#/tenant-barrier`, `#/ceremony` |
| Cluster, Nodes, Backup | `#/cluster`, `#/nodes`, `#/backup` |
| Connection | `#/connection` |

## Switch tenant

The tenant selector in the header ("Active tenant") is hidden on narrow screens.
It always offers your session's own tenant, and the others when your account may list tenants.
If the listing is refused, only your own tenant is offered and no error is shown.

Selecting a tenant reloads the jobs, tasks, sessions, fleet and inbox for it.
Workflows, Projects, Accounts, Cost Tracking and SSH Keys use it too.
The screens under Data, AI/ML and Async do not follow the selection, and neither do Secrets, Dynamic Secrets, KMS, Crypto Console, Certificates and Trust.
On Inference only the list of fleet nodes follows it; the backends, the models and the requests you send do not.
They do not say so: before you change something there, do not rely on the tenant named in the header.
IAM and Tenant Barrier have a tenant selector of their own, which the header does not change.
The selection lasts for this session in this tab; a reload returns to your own tenant.

## Change theme

**Toggle theme** switches between dark and light.
The browser remembers the choice.

## Work with a table

These controls are the same in every table that offers them.

- **Search** runs shortly after you stop typing. It appears only where the table can be searched.
- **Sort** by selecting a column header with an arrow icon: ascending, then descending, then unsorted.
- **Filter** with the chips or lists above the table. "Filtered by" repeats what is active; remove one filter with its cross, or all with **Clear all**. A field with many values shows the first eight and an "N more" button. A number on a chip is how many rows have that value.
- **Page** with the buttons above and below the table. "Rows" sets 25, 50 or 100 per page. The controls appear only when there is more than one page or after you have changed the size.

Most main lists keep the page, size, sort, search and filters in the address, so a copied link opens the same narrowed list.
Changing them does not add entries to the browser's Back history.
The list reads them from the address only when it opens: if you edit the address or paste a link while the same list is shown, reload the page.
The back control on the page of a job, a task or a fleet node returns to the list as you left it.

Fleet, Projects and Accounts are not tables but use the same filters.

## Choose an object by name

A field that names another object, such as a secret or a KMS key, opens a list as you focus it.

1. Type part of the name.
2. Move with the arrow keys, Home and End, and choose with Enter, or select a row.

Enter takes the highlighted row, which is the first match until you move. Press Tab to keep the text you typed.
Escape closes the list, and the cross empties the field.

A colored dot shows the state: Exists, Missing, Expired, Disabled or Unknown.
Missing means only that the picker did not find it: a secret reads Missing when it cannot be read for any reason, and the other kinds when the object is not in the list the picker reads. For all kinds except SSH keys, tenants, users and roles, that list holds the first 100.
For a secret, type a path that is not in the list: **Create secret** then asks for its value and stores it without leaving the form.
**Create secret** is the last row. Reach it with End or the arrow keys, or select it: Enter alone takes the first match, and does nothing when nothing matches.
The list holds only the first 100 secrets, so **Create secret** can also appear for one that exists. Check on [Secrets](../secrets/user.md) first.
On a path that exists, **Create secret** does not fail: it stores a new version with only the field `value`, and that version becomes the current one.

The list only suggests: a name or identifier that you type is kept even when nothing matches.

## Sign out

**Sign out** in the header signs you out in this browser and returns to the sign-in page.

## Troubleshooting

| What you see | What it means |
|---|---|
| "This feature is under development" under the title Overview | The address matches no screen. Pick an entry in the sidebar. |
| **Jobs** shows one job instead of the list | That job was opened before. Use the back control on its page, or reload `#/jobs`. |
| Overview is highlighted while a job is open | The sidebar has no highlight for a job's own page. The page is the right one. |
| "Connected" although the server does not answer | The badge is set when the page loads and does not follow the server afterwards. Use the Service Health panel on [Overview](../system-overview/user.md). |
| A version in the footer that differs from the server's | The footer's version is fixed text. Overview shows the server's version. |
| An error above a table and "Nothing loaded." | The list could not be read. It does not mean the list is empty. |
| "No rows match the current filter." or similar | Clear the search or the filters. |
| "Nothing matches" or "No secret yet." in a picker | No object has that name, none exists, or the list could not be read: a picker does not tell these apart. Secrets and KMS keys are searched only among the first 100 listed; type the full name of any other. |
| A colored message at the lower right | The result of an action, a failed background refresh, or an error the page did not expect ("Unexpected error" when it has no text). It disappears after a few seconds or when you select its cross, and at most three are shown. |
| "Connection Error" with **Retry** | The page could not start. Select **Retry**. |
