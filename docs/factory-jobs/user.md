# Factory jobs: user guide

> **Status: NORMATIVE** · Scope: factory jobs, tasks, inbox and live events · Last verified: 2026-12-27
> Conflicts with this document are defects. Fix them here first.

A task is a piece of work. A job is one run of the software factory on that work. These screens start
and follow jobs, manage tasks, and collect what only a person can clear.

## Before you start

- Sign in ([sign-in](../sign-in/user.md)).
- Lists, search, filters and paging work as described in [console-shell](../console-shell/user.md).
- Fleet nodes are described in [agent-fleet](../agent-fleet/user.md), provider accounts in
  [accounts-costs](../accounts-costs/user.md).

## Screens

| Menu entry | Route | What it shows |
|---|---|---|
| Needs you | `#/attention` | Everything that waits on a person |
| Dashboard | `#/orchestration` | Counts, job states, fleet status, the last ten events. The job and task figures cover only the newest 25 of each |
| Jobs | `#/jobs` | All jobs |
| (open a job) | `#/jobs/<job id>` | One job |
| Tasks | `#/tasks` | All tasks |
| (open a task) | `#/tasks/<task id>` | One task |
| Live Events | `#/events` | Job events as they arrive |

"Needs you" is in the Overview section of the menu. The others are under "Software factory".
Back from a job or a task returns to the list with its filters and page, if you had opened that list since
the application loaded. Otherwise it opens the plain list.

## First run: start a job

1. Open **Jobs** and choose **Start Job**.
2. Enter a **Description**. It is required.
3. Change the other fields if needed: **Tenant ID**, **Workflow Name**, **Lead Agent**, **Poll Interval**
   (2s), **Append to every session's prompt**. Leave **Max Iterations** at 10: once you edit it, the server
   refuses the start with "invalid JSON body". Cancel the dialog and open it again if you did.
4. Choose **Start Job**. The list shows the jobs of the active tenant only, so a job started for another
   **Tenant ID** does not appear in it. The dialog keeps the **Tenant ID** you chose, even after **Cancel**, until
   you leave the Jobs screen. Check it before the next start.

The dialog has no project field, so a job started here belongs to no project. To start a job from a
workflow, see [factory-workflows](../factory-workflows/user.md).

If the agents cannot be loaded, **Lead Agent** offers only "Project default" and gives no error. If the
start is refused, the message is "Failed to start job:" and the reason.

## Find a job

Search by text, or filter by **State**, **Runner** (worker, reviewer, triage), **Project** and **Fleet node**.
The table sorts on job ID, description, state and start time. An issue number in a row opens the issue at the
forge when the job's record holds the issue's address. The table reads itself again shortly after live events
stop arriving.

## Follow a job

In the desktop application a job's page does not follow the job: live events do not arrive there. Open the page
again to see the current state, or use a browser.

The top of the page shows the job's states in order. The cards below depend on the kind of job:

- A workflow job shows its workflow, lead model, timing and iterations.
- Any other job shows its attempt, agent, stages and delivery (branch, head, pull request, review rounds). Verification
  and the worker's last turn appear when they are recorded.

The **Outcome** card appears when the server gives a reason for the end of the job: Completed, Budget
exhausted, Abandoned, Environment faults bounded, Environment fault held, Needs information, Blocked,
Escalated or Readmitted.

| Tab | Content |
|---|---|
| Overview | Tenant, task, issue, pull request, sessions, appended prompt, error. Task and issue show "—" when the task is not among the newest 25 |
| Dag | The work items as a graph. Workflow jobs only |
| Audit | The audit record |
| Cost | Tokens, list-price equivalent, billed amount, the accounts that paid. The figures are read when the job's page opens. Open the page again for newer ones |
| Events | The job's events that the application holds; older ones may be missing. For a job that is not among the newest 25, it holds only events that arrive while the job's page is open. Use **Audit** then. **Events** at the top of the page opens this tab |

**Raw Job State (debug)** at the bottom of the page shows the whole record as JSON.

When a pull request exists and the job belongs to a project with reviewer profiles, the delivery section
also offers the reviewer. Reviewers are described in [project-admin](../project-admin/user.md).

## Cancel or readmit a job

**Cancel** is offered until the job is completed, failed or in cleanup.

- **Cancel** in the job list asks first: "Cancel Job?", with **Keep Running** and **Cancel Job**.
- **Cancel** on the job's page cancels at once, without asking.
- **Readmit** appears on a job that failed or concluded. It returns the job's task to the queue at once, without
  asking. It is disabled when the server does not allow it, for example when the task has ended for good.

Cancelling cannot be undone. After either action on the job's page, the page can keep showing the old state.
Go back to the list and open the job again to see the new one.

## Work with tasks

Create tasks in a browser: the desktop application cannot create them.

Choose **New Task** on the Tasks screen. **Subject** is required. **Team Name**, **Description** and **Append to
the agent's prompt** are optional. The appended text goes to the sessions of every attempt. **GPU Required** limits
the task to nodes that advertise a GPU. **Host Affinity** ties the task to a
node; with **Strict — fail if host offline**, which appears once a node is chosen, the task fails instead
of moving to another node when that node is offline. **Run immediately** creates the task and asks for a job
at once, and shows the optional **Backend** field. Finish with **Create Task**, or **Create & Run Now** when **Run
immediately** is on. The dialog has no project field.

Filter the list by **Status**, **Dispatch** (auto-spawned, queued), **Project** and **Fleet node**. The table can
also be searched.

| Row action | Available when | Effect |
|---|---|---|
| Claim | pending | Claims the task by hand, under the name `manual` |
| Complete | claimed or in progress | Marks the task complete |
| Decompose | always | Asks the server to split the task into sub-tasks. Does not work yet. The request does not carry the task's text, so the server refuses it with "task description is required" |

**Attempts** reads "charged / budget". The number dispatched is added when it differs from the number charged,
and the number refunded when the environment failed. A badge says why a task stopped: "Environment fault", "Failed on
the work", "Node lost", "Awaiting owner ruling", "Held" or "Escalated". A blocked task always has one. Any other task
has one only when the server recorded the kind of fault.

The list can be a table or a board. The board has no column for cancelled tasks, shows only the tasks
already loaded, and its cards offer only **Decompose**, which does not work yet. It keeps the filters set in the
table but not the search, and has no filter controls of its own. Cards cannot be dragged. Use the table for everything
else.

The link in the **Assigned** column opens a page that says "This feature is under development". Find the agent
under **Fleet** instead.

The task's page opens only for the newest 25 tasks. It is for reading. It shows state, attempts, jobs, pull requests,
the task's text and the raw record. The box "Waiting on a person" appears on a blocked or failed task. Answer a blocked task under **Needs you**.
For a failed one, open its job and read the **Outcome** card. **Readmit** works there only if the server allows
it. A task whose attempt budget is spent needs a larger budget and must be adopted again.

## Clear what needs you

**Needs you** lists five kinds of item: Parked task, Agent offline, Credential error, Barrier sealed and
Project idle. Filter by project or kind. A banner above every screen reports the same items except
parked tasks. Dismissing an alert there lasts until you close the browser tab; the alert stays in this list.

A parked task shows how long it has waited, and, when there are any, its issue, what it waits for, the question and
the recommendation. **View task** opens the task's page, which works only for the newest 25 tasks. The server decides
which of these actions the item offers:

| Action | Effect |
|---|---|
| Approve recommendation | Posts the recommendation as the answer and readmits the task |
| Answer | Opens a text box; **Post answer** posts your text and readmits the task |
| Allow another round | Grants this task one review round beyond the project's limit and readmits it |
| Close as done | Closes the forge issue and completes the task. No further work runs |
| Readmit | Posts a short comment and readmits the task. Use it when the cause is already cleared |
| Add note | Opens a text box; **Post note** posts your text. The task stays parked |

Answers, notes and comments are posted on the task's forge issue, where everyone who can read the issue sees them.
A readmitted task returns to the queue.

The other kinds have no action here. Clear them this way:

- Agent offline: [agent-fleet](../agent-fleet/user.md).
- Credential error: [accounts-costs](../accounts-costs/user.md).
- Barrier sealed: unseal the barrier ([barrier-ceremony](../barrier-ceremony/user.md)).
- Project idle: the project has parked tasks and nothing pending or in progress. Clear its parked tasks in this list.

## Watch live events

Use a browser: in the desktop application new events do not arrive.

**Live Events** follows up to ten jobs that have not ended, and the job whose page is open. Filter by type, switch **Auto-scroll**, or clear
the list. It keeps the last 500 events in memory. When the application loads, the list is filled from the audit
records of the loaded jobs. Those entries come back after you clear the list, the next time the jobs are read.

## Troubleshooting

| What you see | Meaning and remedy |
|---|---|
| "Live updates unavailable. This page no longer refreshes on its own." | The job's event stream ended with an error. Choose **Reconnect**. In the desktop application live updates never arrive, and no message says so |
| "No job selected" | The job is still loading, does not exist in this tenant, or could not be read. Open it from **Jobs** |
| `No runner named "…" is registered on this node, so its state sequence is unknown.` | The server does not know the job's runner, or the list of runners is still loading or could not be read. The rest of the page still works |
| "No pooled account has been charged for this job." | No account is recorded as charged. If spend cannot be read, the tab shows an error, not zero |
| "You do not have permission to view tasks: this account lacks orchestrator:status." | Ask an administrator for that permission |
| "Task not found or not yet loaded." | The task is not among the newest 25, or the list is still loading. **Reload** does not help for an older task. Choose **Back to Tasks** and find it in the table |
| "Nothing needs you right now", after the message "Could not load the attention inbox:" | The inbox was not read. It may not be empty. Choose **Refresh** |
