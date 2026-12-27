# Messaging and scheduler: user guide

> **Status: NORMATIVE** · Scope: quicbaas-console · Last verified: 2026-12-27
> Conflicts with this document are defects. Fix them here first.

Two screens, in the **Async** section of the sidebar, manage message channels and scheduled jobs.

| Screen | Address | Use it to |
|---|---|---|
| Messaging | `#/messaging` | create and delete channels, publish, manage subscriptions and read statistics |
| Scheduler | `#/scheduler` | edit, pause, resume, run and delete scheduled jobs |

**Messaging** and **Scheduler** each list the first 100 entries (channels, jobs), with no control to load more and
no sign when more exist. Searching and sorting cover only the entries listed.

## Before you start

- Use a browser for these screens. The desktop application does not carry their functions, so there they show an error instead.
- Sign in ([sign-in](../sign-in/user.md)).
- Paging, sorting and searching in tables are described in the [console guide](../console-shell/user.md).
- These screens do not follow the tenant selected in the header; see [Switch tenant](../console-shell/user.md#switch-tenant).

## First run

1. Open **Messaging** and press **Create Channel**. Enter a **Channel Name**, then press **Create**.
2. Press **Publish** in the channel's row, enter a payload, then press **Publish**.
3. The message appears under **Recently Published**.

## Messaging

The top of the screen shows totals for the whole service: **Channels**, **Subscriptions**, **Published**, **Delivered**, **Dedup hits**, **Dropped** and **Buffer utilization**.
**Refresh** loads the totals and the channel list again; they do not update by themselves.

### Work with channels

The table shows each channel's name, subscribers, buffer size, whether it is persistent, and when it was created.

- **Create a channel:** press **Create Channel**, fill in **Channel Name** and **Buffer Size** (256 unless you change it), and tick **Persistent (retain messages)** if messages must be kept. Press **Create**. The arrows of **Buffer Size** stop at 1 and 65536, but the screen does not check a number that you type.
- **Publish:** press **Publish** in the channel's row, fill in **Payload (JSON or plain text)**, then press **Publish**. The payload is always sent as text: if you type a JSON object, subscribers receive a string that contains it, not an object. To send an object, use another client.
- **Read statistics:** press **Stats** in the row. The dialog shows subscribers and messages published. **Deduplication** shows total messages, total duplicates and the most repeated message IDs.
- **Delete a channel:** press the bin button, then **Delete** in the "Delete Channel?" dialog. All its subscribers are disconnected, and this cannot be undone.

**Recently Published** lists the last 50 messages you sent since you opened the screen, each cut to 120 characters. It does not show messages from others.

### Subscribe

1. Under **Subscribe**, choose a **Channel**. Only the channels in the table are offered.
2. Optionally fill in **Key prefix (optional)**, tick **PUT** or **DELETE** under **Event types**, and tick **Delta mode**.
3. Press **Subscribe**.

This creates a subscription on the server. The screen does not receive or show the channel's messages.

To remove one, press **Unsubscribe** in **Active Subscriptions**, then **Unsubscribe** in the dialog.
That table lists only subscriptions made since you opened the screen. It is empty again when you leave the screen or reload the page, and a subscription you did not remove can then no longer be removed here.

## Scheduler

The table shows each job's name, type, schedule, handler, status, next run and number of runs, with failed runs in brackets.
**Refresh** loads it again. The screen has no history of single runs.

### Create a job

Creating a job does not work from this screen yet. The dialog sends job types that the server does not know
(**Cron (recurring)**, **One-time**), or no delay (**Delayed**), so the server refuses every request and the
dialog shows the error. Create jobs with another client of the server. They then appear in this table.

### Manage a job

Each row has these buttons, each named with the job. The server runs only a pending or paused job, and pauses only
a pending one; for other jobs you get an error.

- **Run job … now** asks the server to run the job at once.
- **Pause job …** stops further runs; it becomes **Resume job …** while the job is paused.
- **Edit job …** changes **Job Name**, **Cron Schedule**, **Handler** and **Payload (JSON, optional)**. Press **Save**. The type cannot be changed.
- **Delete job …** asks "Delete Job?" before it deletes. This cannot be undone.

**Cron Schedule** has an effect only on a recurring job. For a one-time or delayed job the page reports the change,
but the job still runs at its old time.

Emptying a field in the edit dialog does not clear it: an empty field is not sent.

## Troubleshooting

| What you see | Meaning | What to do |
|---|---|---|
| "Failed to load channels: …" or "Failed to load jobs: …" | The list could not be read. A server without messaging or scheduling also shows this. | Read the reason in the message, then press **Retry**. |
| "Stats unavailable" | The service totals could not be read. The channel list still works. | Press **Refresh**. |
| "Dedup not enabled for this channel." | The server keeps no duplicate counts for the channel. | Nothing to do on this screen. |
| "Failed to load channel stats: …" or "Failed to load dedup stats: …" | One part of the **Stats** dialog failed; the other can still show. | Close the dialog and open it again. |
| "Channel name is required.", "Payload is required.", "Job name is required.", "Handler is required." or "Cron schedule is required for cron jobs." | A field is empty. | Fill it in. |
| "Failed to create channel: …", "Publish failed: …" or "Update failed: …" | The request to create the channel, publish the message or save the job failed. | Read the reason in the dialog. |
| "Subscribe failed: …" | The request failed. | Read the reason under the form. |
| "Failed to create job: …" | Creating a job does not work from this screen yet. | Use another client; see [Create a job](#create-a-job). |
| "Payload must be valid JSON." | The job's payload is not JSON. | Correct it, or leave it empty. |
| "Trigger failed: …" or "Failed: …" | The request to run, or to pause or resume, the job failed. | Read the reason in the notification. |
| "Delete failed: …" or "Unsubscribe failed: …" | The request failed. | Read the reason in the notification. |

An error while creating, editing or publishing stays in its dialog and keeps what you typed.
