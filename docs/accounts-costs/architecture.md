# Accounts and costs: architecture

> **Status: NORMATIVE** · Scope: how the client treats credentials, spend and limits · Last verified: 2026-12-27
> Conflicts with this document are defects. Fix them here first.

## Problem

Spend figures are used to decide whether work may go on. A missing figure shown as zero, or an unread limit
shown as no limit, leads to a wrong decision. Credentials pass through the same screens and must not come
back out.

## Shape

| Part | Source | Owns |
|---|---|---|
| Accounts screen | [AccountsView.svelte](../../cmd/quicbaas/frontend/src/views/orchestrator/AccountsView.svelte) | Provider accounts and their credentials |
| Account settings | [AccountEditDialog.svelte](../../cmd/quicbaas/frontend/src/components/orchestrator/AccountEditDialog.svelte), [accountEdit.ts](../../cmd/quicbaas/frontend/src/lib/accountEdit.ts) | Name, billing, session cap and limits of an account |
| Setup notice | [AccountSetupBanner.svelte](../../cmd/quicbaas/frontend/src/components/orchestrator/AccountSetupBanner.svelte) | The pointer to accounts that wait for their first credential |
| Cost screen | [CostView.svelte](../../cmd/quicbaas/frontend/src/views/orchestrator/CostView.svelte) | The spend report and the scope on screen |
| Limit editors | [TenantSpendLimitsEditor.svelte](../../cmd/quicbaas/frontend/src/components/orchestrator/TenantSpendLimitsEditor.svelte), [AgentSpendLimitsEditor.svelte](../../cmd/quicbaas/frontend/src/components/orchestrator/AgentSpendLimitsEditor.svelte) | Reading and saving the limits of a tenant or an agent |
| Local model costs | [CostSettingsPanel.svelte](../../cmd/quicbaas/frontend/src/components/orchestrator/CostSettingsPanel.svelte) | The electricity price and the power draw of each engine |
| Spend rules | [cost.ts](../../cmd/quicbaas/frontend/src/lib/cost.ts) | How figures and limit states are shown |
| Limit rules | [spendLimits.ts](../../cmd/quicbaas/frontend/src/lib/spendLimits.ts) | The windows of a limit: their checks and the conversion of units |

The screens reach the server through the client from `getSDKClient`: accounts through `client.accounts`,
an agent's limits through `client.agents`, and the spend report, the tenant's limits and the local model costs
through `client.orchestrator`. [go-quicbaas](https://github.com/automate-the-things/go-quicbaas)
records the spend, stores the limits and decides which work may start.

## Unknown is its own answer

The server reports the state of a limit as `metered`, `none` or `unknown`. The client gives each its own
text and color. A state the client does not know is shown as unknown. The rule is in
[cost.ts](../../cmd/quicbaas/frontend/src/lib/cost.ts).

Money follows the same rule:

- A figure that was not measured is a dash.
- A total that leaves out unpriced turns, or turns with unknown billing, is marked as a lower bound.
- A subscription's fee is shown beside the billed amount, not added to it, because it is not charged per
  turn.

## Trust boundary: credentials

- Credentials go one way, from the form to the server. No screen reads one back. Rotation replaces the
  credential.
- Editing an account's settings and replacing its credential are separate dialogs, so changing a limit
  never needs the credential.
- An account with a static token is never sent a refresh token.

## One report per scope

The cost page asks the server for one report per scope: tenant, project, task, job, session or round,
narrowed by period, host and agent. The server adds up the figures. The client does no sums over partial
data.

An answer is shown only if the tenant, the scope, the period and both filters still match what is on screen.
Checking the scope alone was rejected: after a tenant change at the same level it would show the previous
tenant's spend. A tenant change keeps the scope, so the page can ask the new tenant for a project it does not
have.

The account list and the local model costs check the tenant in the same way. The usage dialog of an account
checks nothing: a late answer can show the usage of the account opened before.

## Changing limits

The editor for a tenant or an agent first reads the stored limits and cannot save until that read succeeds.
The windows in the report are not used as a source, because they show usage and could be incomplete. The
account and project dialogs start from the record last loaded in their list. The local model costs cannot be
saved until they are read either, and a save replaces all of them.

- An agent is read whole and written back whole with only its limits changed.
- An account update carries over the account's circuit-breaker rule, because the server replaces the whole
  spend policy.

The client sends no version with a change, so two operators who edit the same limits at the same time can
overwrite each other.

## What it does not do

- It does not enforce limits. The server admits or holds work.
- The setup notice is only a pointer. If the account list cannot be read, it is not shown.
