# Inference: user guide

> **Status: NORMATIVE** · Scope: quicbaas-console · Last verified: 2026-12-27
> Conflicts with this document are defects. Fix them here first.

**Inference**, at `#/inference`, sends one prompt to one model and shows the answer.
Each prompt stands alone: the model does not see the earlier ones.
For a conversation, use [Sessions](../agent-sessions/user.md).

## Prerequisites

At least one backend that answers single prompts, usually on a [fleet node](../agent-fleet/user.md).
If the server lists no backend at all, the page says "No backends registered." and links to Fleet.

## First run

The page opens on a backend that answered with a list of models, trying Ollama first.
If none did, it still selects one.
Wait until **Backend** shows a name: **Send** already works before that, but the prompt then goes out without a backend.
Then type a prompt and select **Send**.

## Choose the target

1. **Backend**: entries marked "session only" cannot be chosen here.
2. **Host affinity**: leave **Any**, or pick one node. With a node picked,
   **Strict — fail if host offline** refuses to fall back to another node.
   The list covers only the 25 nodes registered last, and offline nodes are in it too.
   It is read when the page opens: after you switch the tenant, open another screen and come back.
3. **Model**: pick from the list, or type a name under **Override (optional)**. The override wins.

Changing the backend or the node reloads the models. Wait for the list and check **Model** before you send.
A picked node stays picked when you change the backend, even if the new backend has no node and the list of nodes
is gone. Set **Host affinity** to **Any** before you change the backend.

## Send a prompt

1. Open **System prompt** if you want to add one. It is marked "set" once it has text.
2. Fill in **Prompt**.
3. Turn **Stream** off if you want to see why a call fails. With it on, a call that fails on the node shows no
   error and no answer. With it on, the answer appears in parts as the server sends them.
4. Select **Send**.

**Cancel** stops waiting for the answer when **Stream** is on.
With **Stream** off, **Cancel** has no effect: the page waits for the answer.
The desktop application always receives the answer in one piece, so **Cancel** has no effect there either.

Below the answer the page shows the elapsed time, and the model and stop reason when the server reports them.
**Copy** copies the answer, and **Clear** empties the panel.
These calls do not appear in [Cost Tracking](../accounts-costs/user.md), and spend limits do not count them.

## Look back at earlier prompts

**Session History** lists the last ten completed calls, newest first.
Select one to see its prompt and answer.
Cancelled and failed calls are not listed, with one exception: a call that failed with **Stream** on appears with an
empty answer.

The list stays when you open another screen and come back. Reloading the page removes it, and so does **Clear all**.
The prompt, the settings and the answer panel do not stay when you open another screen. A call that is still
running then goes on, and is listed when it completes.

## Troubleshooting

| Message | What to do |
|---|---|
| "Failed to load backends: …" | The server refused or did not answer. Reload the page. |
| "No fleet nodes found for this backend." | The backend has no node among the 25 registered last, or the node list could not be read. Deploy a node, or send with no node chosen if the backend does not need one. |
| "Failed to load models: …" | Select **Retry**, or type a model under **Override (optional)**. |
| "No models reachable. The fleet node's backend may not be configured." | Check the backend on the node. |
| "No provider configured for this backend — see Settings → Inference Providers." | The console has no such screen and the link does nothing. Configure the provider on the server. |
| "Prompt is required." | The prompt holds only spaces. Type a prompt. |
| "Request error: …" or "Server error: …" | The reason is also in the Response panel. The prompt is kept; select **Send** to try again. |
| "Response may be incomplete due to stream interruption." | The answer stopped early. The text received is kept. |
| "Failed to copy to clipboard." | The browser refused. Select the text and copy it. |
