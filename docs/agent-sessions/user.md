# Agent sessions: user guide

> **Status: NORMATIVE** · Scope: agent sessions · Last verified: 2026-12-23
> Conflicts with this document are defects. Fix them here first.

A session is a conversation with an agent that keeps running between prompts. Jobs start sessions, and
you can start one yourself. For a single prompt without a session, use [inference](../inference/user.md).

## Before you start

- Sign in ([sign-in](../sign-in/user.md)).
- At least one backend must be registered. Fleet nodes are described in [agent-fleet](../agent-fleet/user.md).

## Screens

| Route | What it shows |
|---|---|
| `#/sessions` | All sessions. Menu: **Software factory**, **Sessions** |
| `#/sessions/<session id>` | One session |

The list filters by status (active, idle, closed, error), backend, role (worker, reviewer, triage),
project and fleet node. The role comes from the job that started the session. A session you start
yourself has no role.

## First run: start a session

1. Open **Sessions** and choose **Spawn**.
2. Choose a **Backend**. The first one is selected already.
3. Change the optional fields if needed.
4. Choose **Spawn**. The new session opens.

| Field | Effect |
|---|---|
| Project | The session runs in the project's workspace, when the project has one |
| Account | The provider account that pays. "Unset (backend default)" leaves it to the backend |
| Allow rotation to | Shown when you choose one account. Lists the accounts the session may move to |
| Model | Overrides the backend's model |
| Host affinity | Runs the session on one node |
| Sandbox policy | Server policy, always a container, or a raw process |
| Attach QuicBaaS MCP endpoint | Gives the agent access to platform tools with its own certificate |
| Append to the system prompt | Standing context for the whole session |
| Initial prompt | Sent as the first turn |

With "Automatic (strategy)" the server picks the account; **Selection strategy** offers "Registry
default", "Static" and "Least usage".

A session on one chosen account with nothing under **Allow rotation to** can never move to another
account.

If the dialog shows an error after you gave an **Initial prompt**, look in the session list before you
try again. The session may have started and only the prompt failed.

## Read a session

- **Conversation** shows who said what and which tools ran. **Load more turns** appears when
  a long one has more to read.
- **Event Log** shows the loaded events, at most 5,000. Scrolling to the top loads another page of recorded
  events. The log can then show some events twice or out of order. It updates while the agent
  answers. The conversation updates when a prompt is recorded and when a turn ends, but not while **Load more
  turns** is shown.
- A very long conversation opens at its oldest turns. Choose **Load more turns** until it is gone to reach the newest.
- In the desktop application, new answers do not appear by themselves. Open the session again to see them.

While the session is open, the badge at the top says what the agent does: Working, Waiting, Idle or
Disconnected. After a server restart or a lost connection the updates stop, and the badge does not always change.
If an answer does not come, reload the page: the server has kept it. Next to it are the initials of the operators attached to the session, up to five, and the number
of any others. A panel shows the tenant, model, container, job and times. In a narrow window, **Info** shows
or hides a shorter version of it, without the container.

## Send a prompt

Type in the box at the bottom and choose **Send**, or press Ctrl+Enter. The box is disabled while the agent is
Working or Waiting, and that includes the commands below. If sending fails, the reason appears above the box
and your text is kept.

**Prompt** at the top opens a second prompt window. It shows no error when sending fails: it stays open
with your text. Prefer the box at the bottom.

Input that starts with `/` and a name is a command and is not sent to the agent. An unknown command is refused
with the list of valid ones. A single `/` is sent as a prompt.

| Command | Effect |
|---|---|
| `/help` | Lists the commands |
| `/status` | Shows the session ID, status, backend, model, tenant and the number of events loaded |
| `/model` | Shows the session's model, or says that there is no override |
| `/clear` | Clears the event log on your screen, not the conversation. The server keeps the history |
| `/close` | Closes the session at once, without asking. The page still shows it as open until you reload |

## Move a session to another account

This works in the web console only. The desktop application shows the same button, but the move is refused
with an error.

1. Choose **Rotate Account**.
2. Optionally give a reason, and mark the outgoing account as limited with **Hold the outgoing account
   (mark it limited)**. You can then also set when the account is available again.
3. Choose **Rotate Account**.

The result names the old account, if there was one, and the new one. In `resume` mode the agent's process was
restarted and the transcript replayed. Only sessions started with automatic account selection, or with
accounts under **Allow rotation to**, can move. Accounts are described in
[accounts-costs](../accounts-costs/user.md).

## Close a session

Choose **Close**, then **Close Session**. This cannot be undone. The transcript stays readable. If closing
fails, the session shows as open again and the reason appears below the header.
A closed session has no prompt box.

## Troubleshooting

| What you see | Meaning and remedy |
|---|---|
| "No backends registered." in the dialog | No backend is registered, or the list could not be read. Check **Fleet**, then open the dialog again |
| "Session not found. It may have been closed or the ID is invalid." | No such session in this tenant, or it could not be read. The text can also appear briefly while the session loads |
| "Live updates unavailable — the transcript may be out of date." | The live connection failed and is not opened again by itself. Reload the page |
| "You are not permitted to read this session's conversation." | Sign in again, or ask an administrator for access |
| "The conversation is not available on this node right now." | The server part is unavailable. Open the session again later; **Event Log** may still load |
| "This session's history could not be loaded." | The event log could not be read. The reason is shown below it |
| "Earlier turns are no longer retained — this is the beginning of what remains." | The server has dropped the oldest turns |
| "This session closed without a conversation" | Nothing was said. **Event Log** may show why |
