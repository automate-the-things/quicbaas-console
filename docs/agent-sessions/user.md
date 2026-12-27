# Agent sessions: user guide

> **Status: NORMATIVE** · Scope: agent sessions · Last verified: 2026-12-27
> Conflicts with this document are defects. Fix them here first.

A session is a conversation with an agent that keeps running between prompts. Jobs start sessions, and
you can start one yourself. For a single prompt without a session, use [inference](../inference/user.md).

## Before you start

- In the web console, sign in ([sign-in](../sign-in/user.md)). The desktop application has no sign-in and sends
  no credential, so the server refuses its calls that need a signed-in user.
- Your account needs these permissions on the server:

  | To | Permission |
  |---|---|
  | See the list | `orchestrator:list` |
  | Open and read a session | `orchestrator:list` and `orchestrator:status` |
  | Choose a backend in the dialog | `orchestrator:backend_list` |
  | Start a session, or move it to another account | `orchestrator:spawn` |
  | Send a prompt | `orchestrator:prompt` |
  | Close a session | `orchestrator:close` |

- At least one backend must be registered. Fleet nodes are described in [agent-fleet](../agent-fleet/user.md).

## Screens

| Route | What it shows |
|---|---|
| `#/sessions` | All sessions. Menu: **Software factory**, **Sessions** |
| `#/sessions/<session id>` | One session |

The list filters by status (active, idle, closed, error), backend, role (worker, reviewer, triage),
project and fleet node. You can also search it by session ID, backend, model and status, and sort it by most
columns. The newest session is first.
The role comes from the job that started the session. A session you start
yourself has no role.

## First run: start a session

1. Open **Sessions** and choose **Spawn**, or open **Overview** and choose **Spawn Session**.
2. Choose a **Backend**. The first one is selected already.
3. Change the optional fields if needed.
4. Choose **Spawn**. The new session opens.

| Field | Effect |
|---|---|
| Project | The session runs in the project's workspace, when the project has one |
| Account | The provider account that pays. "Unset (backend default)" leaves it to the backend. For a backend with its own provider, only that provider's accounts are listed |
| Allow rotation to | Shown when you choose one account. Lists the accounts the session may move to |
| Model | Overrides the backend's model |
| Host affinity | Runs the session on one node |
| Sandbox policy | Server policy, always a container, or a raw process. With "Required (container)" the session does not start when no container can run |
| Attach QuicBaaS MCP endpoint | Gives the agent access to platform tools with its own certificate |
| Append to the system prompt | Standing context for the whole session |
| Initial prompt | Sent as the first turn |

With "Automatic (strategy)" the server picks the account; **Selection strategy** offers "Registry
default", "Static" and "Least usage".

A session on one chosen account with nothing under **Allow rotation to** can never move to another
account.

If you cancel the dialog and open it again on the same page, **Backend** returns to the first one, and **Project**,
**Account** and **Append to the system prompt** are empty again. The other fields keep what you entered. Check
them all before you choose **Spawn**.

If the dialog shows an error after you gave an **Initial prompt**, choose **Refresh** in the session list and
look there before you try again. The session may have started and only the prompt failed.

## Read a session

- The page opens the session again every 30 seconds while its browser tab is visible. It then shows
  **Conversation**, a long one from its oldest turn, whatever you were reading. The text in the prompt box stays.
- **Conversation** shows who said what and which tools ran. A long one opens at its oldest turns: scroll down
  for the newest. **Load more turns** appears at the end when a long one has more to read.
- **Event Log** loads at most 5,000 events and shows the last 50 of them. Scrolling to the top loads another
  page of recorded events, but the log then returns to the last 50, so you cannot read back to the start.
  The log can show some events twice or out of order. It updates while the agent answers.
  The conversation updates when a prompt is recorded and when a turn ends, but not while **Load more turns** is
  shown.
- The server keeps the last 200 turns of a session, unless an administrator changed that number for the
  tenant. When it has dropped older turns, the conversation starts with a note that says so. **Conversation**
  loads up to 1,000 turns at a time, so with 200 it loads them all at once. With a higher number, choose
  **Load more turns** until it is gone to reach the newest. The page keeps the newest 2,000 turns that it loaded.
- The server cuts very long text at 64 KiB and ends it with `[truncated N bytes]`. The turn then shows
  "N bytes were trimmed by the server's storage cap."
- In the desktop application, new answers do not appear as they are written. They appear when the page opens
  the session again.

While the session is open, the badge at the top says what the agent does: Working, Waiting, Idle or
Disconnected. After a server restart or a lost connection the updates stop, and the badge does not always
change. They start again when the page next opens the session. If an answer does not come, reload the page: the
server has kept it.

Next to the badge are the first two letters of the ID of each operator attached to the session, up to five, and
the number of any others. A panel shows the tenant, model, container, job, times, and the number of turns and events loaded. In a
narrow window, **Info** shows or hides a shorter version of it, without the container and the numbers.

## Send a prompt

Type in the box at the bottom and choose **Send**, or press Ctrl+Enter. The box is disabled while the agent is
Working or Waiting, and that includes the commands below. If sending fails, the reason appears above the box
and your text is kept.

**Prompt** at the top opens a second prompt window. It shows no error when sending fails: it stays open
with your text. It does not know the commands below and sends them to the agent as text. Prefer the box at the
bottom.

In the box at the bottom, input that starts with `/` is a command and is not sent to the agent. An unknown
command is refused with the list of valid ones, and so is a prompt that starts with a path such as `/etc`. A
single `/` is sent as a prompt.

| Command | Effect |
|---|---|
| `/help` | Lists the commands |
| `/status` | Shows the session ID, status, backend, model, tenant and the number of events loaded |
| `/model` | Shows the session's model, or says that there is no override |
| `/clear` | Clears the event log on your screen, not the conversation. The server keeps the history, and the log fills again when the page next opens the session |
| `/close` | Closes the session at once, without asking. The page can show it as open for up to 30 seconds more |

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
A closed session has no prompt box. It shows "This session is closed. Spawn a new session to continue."

## Troubleshooting

| What you see | Meaning and remedy |
|---|---|
| "No backends registered." in the dialog | No backend is registered, or the list could not be read. Check **Fleet**, then open the dialog again |
| "Session not found. It may have been closed or the ID is invalid." | No such session in this tenant, or it could not be read. The text can also appear briefly while the session loads |
| "Live updates unavailable — the transcript may be out of date." | The live connection failed. The page tries again when it next opens the session, within 30 seconds. Reload the page to try at once |
| "You are not permitted to read this session's conversation." | Sign in again, or ask an administrator for access |
| "The conversation is not available on this node right now." | The server part is unavailable. Open the session again later; **Event Log** may still load |
| "This session's conversation could not be loaded." | Another error, such as a lost connection. The reason is shown with it. Reload the page |
| "This session's history could not be loaded." | The event log could not be read. The reason is shown below it |
| "Earlier turns are no longer retained — this is the beginning of what remains." | The server has dropped the oldest turns |
| "This session closed without a conversation" | Nothing was said. **Event Log** may show why |
