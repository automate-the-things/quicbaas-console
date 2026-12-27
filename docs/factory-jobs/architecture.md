# Factory jobs: architecture

> **Status: NORMATIVE** · Scope: job event streams and the inbox in the client · Last verified: 2026-12-27
> Conflicts with this document are defects. Fix them here first.

## Problem

A job changes many times a minute and several screens show it at once. Each screen must be current
without its own connection, and must not show a stale or failed read as a fact.

## Shape

- The server is the only source of truth. Tables ask it for one page at a time.
- One event stream exists per job, shared by every screen that shows the job
  (`src/stores/job-events.svelte.ts` in the frontend).
- One store holds the operator inbox.

## Component boundaries

Paths are under `src/` in the frontend.

| Component | Holds |
|---|---|
| `views/orchestrator/` | The screens. They draw the data and send the operator's actions |
| `stores/orchestrator.svelte.ts` | The loaded jobs, tasks, sessions and nodes, the open job, the live event list, the poller |
| `stores/job-events.svelte.ts` | The event streams. No other part opens one |
| `stores/attentionStore.svelte.ts` | The inbox |
| `lib/jobDetail.ts`, `lib/tasks.ts`, `lib/attention.ts`, `lib/cost.ts` | Rules for showing a record. They hold no data |

All server calls go through the SDK client.

## Rejected alternatives

| Alternative | Why not |
|---|---|
| One stream for every running job | Browsers limit the connections to one server. A busy tenant would leave none for the rest of the console |
| Reopen a failed stream automatically | It would repeat without end when the server refuses the stream |
| Fetch the inbox again for each filter | The badge, the banner and the dashboard read the same set, so a filter would hide alerts from them |
| Read only the first page of the inbox | Items after the first 100 could not be reached |
| Change an inbox item locally after an action | It could differ from what the server did. The inbox is read again instead |
| One page layout for every job | Only workflow jobs have iterations and a graph. Other jobs would show empty fields |
| Work out from the outcome whether a task can be readmitted | Similar outcomes have different rules. The server says whether it is allowed |

## Event streams

- The shell follows the first 10 jobs that have not ended (`MAX_ACTIVE_JOB_STREAMS`). The open job page
  pins its own stream in addition.
- An event updates the job record in place. When a job ends, the open job is read again, because the
  final record holds more than the last event.
- The job table does not apply events to its rows. It reads its page again once events have been quiet
  for 400 ms. Order, counts and filters are the server's.
- A failed stream stays recorded as failed and is not reopened by itself. The page says that it no longer
  refreshes and offers **Reconnect**. The record is dropped when the job is no longer followed and its page is
  closed.
- On the desktop, live events do not reach the console: the application sends them under another event name than
  the SDK listens for. No notice appears.
- All streams close when the shell unmounts.
- The live event list keeps the newest 500 events.

In addition, a poller reads the jobs, fleet nodes, sessions, tasks and the inbox every 30 seconds, only while
signed in. After its first read it pauses while the page is hidden. It skips jobs, nodes, sessions and tasks
that were read less than 15 seconds ago.

## Inbox

- The store reads the inbox page by page, up to 50 pages of 100 items, and holds the unfiltered set. Filters only change the view,
  so the banner and the screen agree.
- The set belongs to one tenant and one session. It is dropped when either changes.
- The server names the actions each item allows. The client does not derive them from the item's state.
- Dismissed banner items are kept in session storage only.

## Late answers

An answer for a job or tenant that is no longer selected is discarded. A failed read of the task table or of a job's
spend is shown as a failure. The task board and the task page show a failed read only while they have no task to
show. A failed read of one job shows no message: the page keeps the record it has, or says "No job selected". A failed
read of a task's attempts is shown as missing records, not as a failure. A failed read of the inbox gives only a notification; if nothing was read before, the
screen then shows the empty text. A failed background read of the jobs, fleet nodes or sessions shows no
message: the last data stays and the next poll tries again. Spend is never shown as zero because it could not
be read.

## Trust boundaries

- The server decides which jobs, tasks and inbox items an operator may read or change. The client shows a
  refusal; it does not check permissions beforehand.
- Requests for jobs, tasks, events, spend and the inbox name the active tenant. Only the **Start Job** dialog can
  name another one.
- The inbox is tied to the session and the tenant, so the next operator does not see the previous one's items.

## Not done here

- The client does not compute a job's state sequence. It draws the one the server registers for the
  job's runner, or says that it is unknown. It says the same when the list of runners could not be read.
- Events are not stored in the client. The audit record is the server's.
