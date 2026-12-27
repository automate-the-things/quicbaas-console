# Accounts and costs: user guide

> **Status: NORMATIVE** · Scope: provider accounts, spend and spend limits · Last verified: 2026-12-27
> Conflicts with this document are defects. Fix them here first.

A provider account is a login at a model provider that agents use. The Accounts screen manages them. The
Cost Tracking screen shows what was spent and holds the limits.

## Prerequisites

- Use a browser to manage accounts, agent limits and project limits. The desktop application does not carry
  those functions and shows an error there. The spend report, tenant limits and the cost of local models
  are available in both.
- Sign in ([sign-in](../sign-in/user.md)) and select the tenant.
- To add or change an account you need the tenant administrator role. An operator can view the accounts and
  the spend report.
- Have the provider's credential ready: a long-lived token, or a refresh token with its token endpoint.

## Screens

| Route | What it shows |
|---|---|
| `#/accounts` | Provider accounts. Menu: **Software factory**, **Accounts** |
| `#/cost` or `#/cost-tracking` | Spend and limits. Menu: **Software factory**, **Cost Tracking** |

## First run

A new tenant can have accounts that wait for their first credential. Every other page then shows "Set up
your provider accounts" with the button **Set up accounts**. On the Accounts page, enter the credential
next to each account and choose **Save**. It is not shown again. This form takes an access token only. For a
refresh token, use **Rotate credential** on an account with the policy "OAuth Refresh".

## Add an account

1. Choose **New Account**.
2. Choose the **Provider**: Claude (Anthropic), Codex (OpenAI) or OpenCode.
3. Enter a **Display Name**. Choose a **Project** to limit the account to it, or leave "Tenant-wide".
4. Choose the **Refresh Policy**:
   - "OAuth Refresh" needs a refresh token and a token endpoint. The client ID, the scopes and
     the access token are optional. Separate scopes with commas.
   - "Static Token" needs an access token. Nobody renews it for you.
5. Tick **Make this the default account for its provider scope** if new sessions should use it.
   The first account in a scope becomes the default even without the tick.
6. Choose **Create**.

Under **Advanced** you can set the variable that carries the token, an expiry time, and more environment
variables, one `KEY=VALUE` per line. A line without `=` is ignored without a message.

## Find an account

Type in **Search accounts...** to match the name, ID, provider or status. The **Status** and **Provider**
buttons narrow the list further. Each shows how many accounts it matches. **Clear all** removes these filters
but not the search text.

The page lists the first 25 accounts and does not say when there are more. The search, the filters and the
count cover only those. Use another client of the server for the others.

## Manage an account

Each account shows its status, project, refresh policy, last use, billing, session cap and number of spend
limits.

| Button (hover text) | Effect |
|---|---|
| Set as default | Makes an active account the default |
| Edit billing, limits and session cap | Opens the settings below |
| Rotate credential | Replaces the credential, including the values under **Advanced**: enter those again. The current one is never shown. The server refuses this for an account that takes its credential from a tenant secret |
| View usage | Shows tokens used, in total and per agent. "unlimited" there means only that the server gave no budget; see the cost page for limits. Let the figures load before you open another account: a late answer can appear under the wrong name |
| Revoke | Stops new use of the account at once, for good: to use the login again, add a new account. A session that already runs on it is not ended. There is no confirmation |
| Delete | Asks first, then removes the account and its credential. Running sessions are not affected. If it was the default, no other account takes its place: choose a new default |

The edit dialog holds:

- **Display name**: required.
- **Billing**: "Not configured", "Subscription (flat monthly fee)" or "Metered API (billed at list price)".
  It decides what the cost page counts as billed.
- **Monthly fee ($)**: for subscriptions only. Clear the fee before you choose another billing mode;
  otherwise the change is refused.
- **Max concurrent sessions**: blank or 0 means no cap.
- **Spend limits**: when one is used up, the account takes no new work, and a running session on it gets
  no further turn, until the window frees.

## Read the cost page

Choose the period under **Range**: all time, or the last 24 hours, 7 days or 30 days. The page starts with all time.

| Figure | Meaning |
|---|---|
| List-price equivalent | What the tokens would cost at the provider's list price |
| Billed | What they added to the bill. Subscription fees are shown beside it when the server reports them |
| Local energy | Energy used by models on your own machines, measured or estimated |

The money figures include electricity for turns on local models when the server could cost it from a measurement
or from a configured power draw. A model with token prices uses those prices instead. A turn that the server
could not price is counted as unpriced. On a subscription account, the electricity is not part of **Billed**.

Calls from the [Inference](../inference/user.md) page are not recorded. They are missing from these figures and
from an account's usage, and no limit counts them.

A dash means that the figure was not measured. "at least" or `≥` means that some turns have no known price
or billing, so the true amount is that or more. Neither means zero. `<$0.01` is an amount below one cent.

Below the money figures the page shows:

| Section | What it shows |
|---|---|
| Limits | The limits of the tenant or project on screen, and of the agent you chose |
| Volume | Total, input and output tokens, tokens read from and written to the cache, and turns with their successes and failures |
| Accounts that paid | Tokens, billing and money of each account, the use of its limits, and its circuit breaker when the server reports one |
| By model | Tokens and money of each model |

The breakdown goes from tenant to project, task, job, session and round. Choose a row to go down and a
name under **Scope** to go back up. Choose a row under **By host** or **By Agent** to see only that host or
agent; the cross on its label removes the filter.

## Set limits

A limit is a sliding window with a length in hours and a cap on tokens, on list-price dollars, or on both.
Choose **Add window**. A new window is `daily`, 24 hours, with no cap. Under **Window** pick `five-hour`,
`daily`, `weekly` or `monthly`, which also sets the hours, or type your own name and length. Then set **Max
tokens**, **Max $ (list price)** or both; 0 means not capped. Each window needs its own name.

| Limit on | Where | When it is used up |
|---|---|---|
| Account | Accounts, edit button | The account takes no new work, and its running sessions get no further turn |
| Tenant | Cost page at tenant level, **Edit limits** | New work of the whole tenant waits |
| Agent | Cost page, choose the agent under **By Agent**, then **Edit limits** | A pool uses its next agent; a task for this agent alone waits, and a new session on it alone is refused |
| Project | The project's dialog ([project-admin](../project-admin/user.md)) | See that page |

For a tenant or an agent, choose **Save limits**. For an account or a project, choose **Save** in its
dialog. Saving with no windows removes the limits.

An agent appears under **By Agent** only after it has spent something in the chosen scope and period, so you cannot
set its limit here before its first run. The tenant's limit still applies.

**Edit limits** is missing for an agent whose limit state is unknown, and for a tenant when the server does
not report its limits.

## Read a limit's state

| Label | Meaning |
|---|---|
| Metered | A limit is set. The bars show how much is used. With two caps, the bar follows the one that is closer to its end |
| No spend policy | Nobody set a limit |
| Spend policy unknown | The server could not read the limit. Do not read this as unlimited |

A window of a tenant or a project that is used up shows "spent — admission deferred". A window of an agent shows
"spent — passed over until it frees".

## Set the cost of local models

Under **Local inference cost** set the **Electricity price ($/kWh)**. Choose **Engine** to add an engine, and
enter its name and its power draw in watts. Then choose **Save**. With an empty price the server uses its
configuration or its default. The panel shows the price in force and where it comes from. "Inherited:" lists the
engine draws that you did not set here. A draw of 0 turns off electricity costing for that engine. A measured
value from a node is used instead of the draw you enter here.

## Troubleshooting

| What you see | Meaning and remedy |
|---|---|
| "Failed to load accounts:" | The message gives the reason. Choose **Refresh**. Until the list loads, the page can say "No accounts yet" or still show the accounts of the tenant you left. Do not act on them |
| "No accounts match the current filter." | Clear the search text and the filters |
| An account shows part of an ID instead of its project's name | The page could not load that project's name. The account is not affected |
| Account status `error` | The reason is shown on the account. If the credential is the cause, use **Rotate credential** |
| Account status `limited` | The provider's usage limit is reached. The account returns to use by itself when that limit resets |
| Account status `awaiting_credential` | Enter its first credential at the top of the Accounts page |
| **Set as default** is disabled | The account is already the default, or is not active |
| "Create failed:", "Rotate failed:", "Save failed:", "Saving the credential failed:" | The message gives the reason. Your input is kept |
| "Set default failed:", "Revoke failed:", "Delete failed:", "Failed to load usage:" | The message gives the reason. Try again |
| "This deployment is not recording provider consumption, so spend cannot be reported." | The server keeps no spend records. Ask an administrator |
| "You do not have permission to view spend: this account lacks orchestrator:status." | Ask an administrator for access. The message always names `orchestrator:status`, but the spend report needs `spend_report:read`, saving the tenant's limits needs `spend_policy:write`, and saving the local model costs needs `cost_settings:write` |
| "Could not load spend:", "Could not read spend:" | The message gives the reason. If you changed the tenant, choose **Tenant** under **Scope**: the page keeps the scope of the tenant you left |
| "No spend recorded" | Nothing was charged in this scope and period |
| "caps nothing: set tokens, dollars or both." | Give the window a cap, or remove it |
