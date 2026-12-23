# Messaging and scheduler: user guide

> **Status: NORMATIVE** · Scope: quicbaas-console · Last verified: 2026-12-23
> Conflicts with this document are defects. Fix them here first.

Two screens, in the **Async** section of the sidebar, manage message channels and scheduled jobs.

| Screen | Address | Use it to |
|---|---|---|
| Messaging | `#/messaging` | create and delete channels, publish, manage subscriptions and read statistics |
| Scheduler | `#/scheduler` | create, edit, pause, resume, run and delete scheduled jobs |

Each screen loads at most 100 channels or jobs, with no control to load more.

## Before you start

- Use a browser for these screens. The desktop application does not carry their functions, so there they show an error instead.
- Sign in ([sign-in](../sign-in/user.md)).
- Paging, sorting and searching in tables are described in the [console guide](../console-shell/user.md).

## First run

1. Open **Messaging** and press **Create Channel**. Enter a **Channel Name**, then press **Create**.
2. Press **Publish** in the channel's row, enter a payload, then press **Publish**.
3. The message appears under **Recently Published**.

## Messaging

The top of the screen shows totals for the whole service: **Channels**, **Subscriptions**, **Published**, **Delivered**, **Dedup hits**, **Dropped** and **Buffer utilization**.
**Refresh** loads the totals and the channel list again; they do not update by themselves.

### Work with channels

- **Create a channel:** press **Create Channel**, fill in **Channel Name** and **Buffer Size** (256 unless you change it), and tick **Persistent (retain messages)** if messages must be kept. Press **Create**.
- **Publish:** press **Publish** in the channel's row, fill in **Payload (JSON or plain text)**, then press **Publish**. The payload is not checked as JSON.
- **Read statistics:** press **Stats** in the row. The dialog shows subscribers and messages published. **Deduplication** shows total messages, total duplicates and the most repeated message IDs.
- **Delete a channel:** press the bin button, then **Delete** in the "Delete Channel?" dialog. All its subscribers are disconnected, and this cannot be undone.

**Recently Published** lists the last 50 messages you sent since you opened the screen, each cut to 120 characters. It does not show messages from others.

### Subscribe

1. Under **Subscribe**, choose a **Channel**.
2. Optionally fill in **Key prefix (optional)**, tick **PUT** or **DELETE** under **Event types**, and tick **Delta mode**.
3. Press **Subscribe**.

This creates a subscription on the server. The screen does not receive or show the channel's messages.

To remove one, press **Unsubscribe** in **Active Subscriptions**, then **Unsubscribe** in the dialog.
That table lists only subscriptions made since you opened the screen. It is empty again when you leave the screen or reload the page, and a subscription you did not remove can then no longer be removed here.

## Scheduler

The table shows each job's name, type, schedule, handler, status, next run and number of runs, with failed runs in brackets.
**Refresh** loads it again. The screen has no history of single runs.

### Create a job

1. Press **Create Job**.
2. Fill in **Job Name** and choose a **Job Type**.
3. For **Cron (recurring)**, fill in **Cron Expression**, for example `0 0 * * *`.
4. Fill in **Handler**, the name of the server's handler to run.
5. Optionally fill in **Action Payload (JSON, optional)**, then press **Create**.

**One-time** and **Delayed** jobs can be chosen, but the dialog has no field for the run time or the delay.
If you typed a cron expression before choosing one of them, it is still sent. Cancel and open the dialog again to start clean.

### Manage a job

Each row has these buttons, each named with the job:

- **Run job … now** asks the server to run the job at once.
- **Pause job …** stops further runs; it becomes **Resume job …** while the job is paused.
- **Edit job …** changes **Job Name**, **Cron Schedule**, **Handler** and **Payload (JSON, optional)**. Press **Save**. The type cannot be changed.
- **Delete job …** asks "Delete Job?" before it deletes.

Emptying a field in the edit dialog does not clear it: an empty field is not sent.

## Troubleshooting

| What you see | Meaning | What to do |
|---|---|---|
| "Failed to load channels: …" or "Failed to load jobs: …" | The list could not be read. A server without messaging or scheduling also shows this. | Read the reason in the message, then press **Retry**. |
| "Stats unavailable" | The service totals could not be read. The channel list still works. | Press **Refresh**. |
| "Dedup not enabled for this channel." | The server keeps no duplicate counts for the channel. | Nothing to do on this screen. |
| "Failed to load channel stats: …" or "Failed to load dedup stats: …" | One part of the **Stats** dialog failed; the other can still show. | Close the dialog and open it again. |
| "Channel name is required.", "Payload is required.", "Job name is required." or "Handler is required." | A field is empty. | Fill it in. |
| "Subscribe failed: …" | The request failed. | Read the reason under the form. |
| "Cron schedule is required for cron jobs." | A cron job has no expression. | Fill in **Cron Expression**. |
| "Payload must be valid JSON." | The job's payload is not JSON. | Correct it, or leave it empty. |
| "Trigger failed: …" or "Failed: …" | The request to run, or to pause or resume, the job failed. | Read the reason in the notification. |
| "Delete failed: …" or "Unsubscribe failed: …" | The request failed. | Read the reason in the notification. |

An error while creating, editing or publishing stays in its dialog and keeps what you typed.
