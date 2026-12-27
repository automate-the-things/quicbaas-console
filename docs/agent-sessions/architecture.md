# Agent sessions: architecture

> **Status: NORMATIVE** · Scope: session transcripts in the client · Last verified: 2026-12-27
> Conflicts with this document are defects. Fix them here first.

## Problem

A session's transcript is long, grows while it is read, and has two readers: one wants the conversation,
the other wants every event. A transcript that cannot be read must not look like an empty one.

## Shape

One store holds the open session (`src/stores/sessionStore.svelte.ts` in the frontend). It keeps two
views of the same transcript:

| View | Source | Bound |
|---|---|---|
| Conversation | The server folds the transcript into turns | 2,000 turns, newest kept |
| Event log | Recorded events, then a live stream | 5,000 events. A live event past the bound drops the first one in the log, a page of recorded events drops the last ones |

The server does the folding. It keeps the last 200 turns of a session by default, and an administrator can change
that bound for each tenant. The bounds in the table are the client's own.

## Component boundaries

Paths are under `src/` in the frontend.

| Component | Holds |
|---|---|
| `views/MainApp.svelte` | The route: it finds the session by ID and gives it to the session page |
| `components/orchestrator/SessionList.svelte` | The paged list and its filters |
| `components/orchestrator/SpawnDialog.svelte` | The dialog that starts a session |
| `components/orchestrator/SessionDetail.svelte` | The session page, closing, and moving to another account |
| `components/orchestrator/SessionConversation.svelte` | The view of the turns |
| `components/orchestrator/EventStream.svelte` | The view of the event log. It draws 50 events at a time |
| `components/orchestrator/PresenceIndicator.svelte`, `SessionActivityIndicator.svelte` | The attached operators and the activity badge |
| `components/orchestrator/PromptComposer.svelte`, `lib/slashCommands.ts` | The input box and its commands |
| `stores/sessionStore.svelte.ts` | The transcript and the live stream. No other part holds them |

All server calls go through the SDK client.

## Rejected alternatives

| Alternative | Why not |
|---|---|
| Lead with the event log | An operator opens a session to read who said what. The page opens on the conversation |
| Read the conversation again for every fragment of an answer | It takes dozens of reads to watch one turn grow. The event log shows the answer live |
| Read the whole conversation at once | The server pages only forward from the start, so a long session means many reads. One pass stops at 1,000 turns and the operator asks for more |
| Work out the activity from answers and tool calls | It is a guess. It is used only for transcripts without turn events |
| Look for a session only in the loaded list | The list is one page, so a session from another page would seem not to exist. The store asks the server by ID |

## Data flow

1. Opening a session reads the first page of events (100) and up to ten pages of turns (100 each). The two
   reads run at the same time and fail independently.
2. When both reads have finished, a live stream starts after the last event read.
3. Events go to the event log as they arrive. A prompt, the end or failure of a turn, and system, closed and
   resumed events make the store read the end of the conversation again. Fragments of an answer do not. There
   is no such read while the conversation has more turns to load.
4. A burst of such events causes one read at a time and one more at the end, not one read each.
5. The session list is read again every 30 seconds while the browser tab is visible. Each successful read
   makes the route find the session again, and the session page opens it again from step 1: the old stream
   stops, the transcript is read from the start, and the page returns to the conversation.

The event log moves to the last 50 events each time its number of events grows. Loading a page of recorded
events therefore moves it back to the end. When no page is left, scrolling to the top does not move it.

Opening another session, leaving the page, signing out or changing tenant stops the stream and drops the
transcript. An answer that belongs to a session or tenant no longer open is discarded. The transcript is kept in
memory only; the client writes none of it to browser storage.

## Prompts

A prompt from the box on the session page appears at once in the event log as a placeholder. The server's own
event replaces it. If sending fails, the placeholder is removed and the text returns to the input box. The
separate prompt window shows no placeholder and does not know the slash commands.

## Activity state

Working, Waiting and Idle come from the turn events the server records, not from timers. Transcripts
without turn events fall back to the tool and answer events. A failed stream gives Disconnected, not
Idle. A stream that ends without an error leaves the last state on the page until the session is opened again.

## Presence

Attached operators are derived from the joined and left events in the loaded log. There is no separate
presence request, so an operator whose joined event is not loaded is not shown.

## Trust boundaries

- The server decides whether a session may be read, prompted, moved or closed. The client does not
  check permissions beforehand. It hides the prompt, move and close controls only for a closed session.
- The session screens name an account by its ID. They do not send a credential.
- The input box handles slash commands in the client. An unknown command is refused there and is not sent
  to the agent. The prompt window sends every text to the agent.

## Not done here

- The desktop transport of the SDK does not move a session to another account. It refuses the call.
- The store does not reopen a stream that fails or ends. The next read of the session list does (Data flow, 5).
- A `closed` event, or `/close`, does not change the status on the open page. The next read of the session
  list does.
- Live events do not reach the client on the desktop.
- `/clear` changes only the view. It deletes nothing on the server. It also stops the loading of older
  events. Both last until the session is opened again, which the next read of the session list does.
