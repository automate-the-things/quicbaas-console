# Accounts and costs: user guide

> **Status: NORMATIVE** · Scope: provider accounts, spend and spend limits · Last verified: 2026-12-23
> Conflicts with this document are defects. Fix them here first.

A provider account is a login at a model provider that agents use. The Accounts screen manages them. The
Cost Tracking screen shows what was spent and holds the limits.

## Prerequisites

- Use a browser to manage accounts, agent limits and project limits. The desktop application does not carry
  those functions and shows an error there. The spend report, tenant limits and the cost of local models
  are available in both.
- Sign in ([sign-in](../sign-in/user.md)) and select the tenant.
- Have the provider's credential ready: a long-lived token, or a refresh token with its token endpoint.

## Screens

| Route | What it shows |
|---|---|
| `#/accounts` | Provider accounts. Menu: **Software factory**, **Accounts** |
| `#/cost` | Spend and limits. Menu: **Software factory**, **Cost Tracking** |

## First run

A new tenant can have accounts that wait for their first credential. Every other page then shows "Set up
your provider accounts" with the button **Set up accounts**. On the Accounts page, enter the credential
next to each account and choose **Save**. It is not shown again.

## Add an account

1. Choose **New Account**.
2. Choose the **Provider**: Claude (Anthropic), Codex (OpenAI) or OpenCode.
3. Enter a **Display Name**. Choose a **Project** to limit the account to it, or leave "Tenant-wide".
4. Choose the **Refresh Policy**:
   - "OAuth Refresh" needs a refresh token and a token endpoint. The access token is optional.
   - "Static Token" needs an access token. Nobody renews it for you.
5. Tick **Make this the default account for its provider scope** if new sessions should use it.
6. Choose **Create**.

Under **Advanced** you can set the variable that carries the token, an expiry time, and more environment
variables, one `KEY=VALUE` per line. A line without `=` is ignored without a message.

## Manage an account

The page lists the first 25 accounts and does not say when there are more. Use another client of the server for
the others.

| Button (hover text) | Effect |
|---|---|
| Set as default | Makes an active account the default |
| Edit billing, limits and session cap | Opens the settings below |
| Rotate credential | Replaces the credential. The current one is never shown |
| View usage | Shows tokens used, in total and per agent. "unlimited" there means only that the server gave no budget; see the cost page for limits |
| Revoke | Takes the account out of use at once. There is no confirmation |
| Delete | Asks first, then removes the account and its credential. Running sessions are not affected |

The edit dialog holds:

- **Display name**.
- **Billing**: "Not configured", "Subscription (flat monthly fee)" or "Metered API (billed at list price)".
  It decides what the cost page counts as billed.
- **Monthly fee ($)**: for subscriptions only. Clear the fee before you choose another billing mode;
  otherwise the change is refused.
- **Max concurrent sessions**: blank or 0 means no cap.
- **Spend limits**: when one is used up, the account takes no new work until the window frees.

## Read the cost page

Choose the period under **Range**: all time, or the last 24 hours, 7 days or 30 days.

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
or billing, so the true amount is that or more. Neither means zero.

The breakdown goes from tenant to project, task, job, session and round. Choose a row to go down and a
name under **Scope** to go back up. Choose a row under **By host** or **By Agent** to see only that host or
agent; the cross on its label removes the filter.

## Set limits

A limit is a sliding window with a length in hours and a cap on tokens, on list-price dollars, or on both.
Choose **Add window** and pick `five-hour`, `daily`, `weekly` or `monthly`, or type your own name and
length.

| Limit on | Where | When it is used up |
|---|---|---|
| Account | Accounts, edit button | The account takes no new work |
| Tenant | Cost page at tenant level, **Edit limits** | New work of the whole tenant waits |
| Agent | Cost page, choose the agent under **By Agent**, then **Edit limits** | A pool uses its next agent; work for this agent alone waits |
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
| Metered | A limit is set. The bars show how much is used |
| No spend policy | Nobody set a limit |
| Spend policy unknown | The server could not read the limit. Do not read this as unlimited |

## Set the cost of local models

Under **Local inference cost** set the **Electricity price ($/kWh)** and the power draw in watts of each
engine, then choose **Save**. With an empty price the server uses its configuration or
its default. The panel shows the price in force and where it comes from. A measured value from a node is
used instead of the draw you enter here.

## Troubleshooting

| What you see | Meaning and remedy |
|---|---|
| "Failed to load accounts:" | The message gives the reason. Choose **Refresh** |
| Account status `error` | The reason is shown on the account. If the credential is the cause, use **Rotate credential** |
| Account status `awaiting_credential` | Enter its first credential at the top of the Accounts page |
| **Set as default** is disabled | The account is already the default, or is not active |
| "Create failed:", "Rotate failed:", "Save failed:" | The message gives the reason. Your input is kept |
| "This deployment is not recording provider consumption, so spend cannot be reported." | The server keeps no spend records. Ask an administrator |
| "You do not have permission to view spend: this account lacks orchestrator:status." | Ask an administrator for that permission |
| "No spend recorded" | Nothing was charged in this scope and period |
| "caps nothing: set tokens, dollars or both." | Give the window a cap, or remove it |
