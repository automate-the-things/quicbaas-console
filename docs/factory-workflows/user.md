# Factory workflows: user guide

> **Status: NORMATIVE** · Scope: quicbaas-console · Last verified: 2026-12-23
> Conflicts with this document are defects. Fix them here first.

A workflow is a named definition of how agents work together on a job: which agents, how they
communicate, and which limits apply. The screen is **Software factory**, then **Workflows** (`#/workflows`).

## Before you start

- Use a browser. The desktop application does not carry workflow functions.
- Sign in ([sign-in](../sign-in/user.md)) and select the tenant that owns the workflows.
- If the workflow ties an agent to a host, register that fleet node first
  ([agent-fleet](../agent-fleet/user.md)).

## First run: create a workflow in the wizard

This creates a workflow with one lead agent. [Wizard settings](#wizard-settings) explains every step.

1. Choose **New Workflow**.
2. On **Basics**, enter a **Workflow Name**, for example `my-first-workflow`. Keep the mode **Canned** and
   choose **Continue**.
3. On **Agents**, choose **Add Lead Agent**. Keep the role `lead`, set the **Backend** and the **Model**, and
   choose **Continue**.
4. On **Topology**, **Limits** and **Advanced**, keep the values and choose **Continue** each time.
5. On **Review**, check the summary and choose **Create Workflow**.

The wizard closes and the workflow is in the table. If the server refuses it, the wizard stays open and shows
the error.

## The list

The table shows name, description, mode, number of agents and maximum iterations. It sorts on name and
mode. The search box matches the name. Filter by mode or project.

| Row button | Effect |
|---|---|
| Run | Opens **Start Job** with this workflow and the description "Run of `<name>`" filled in |
| Edit | Opens the wizard with the stored definition |
| Duplicate | Opens the wizard with a copy named `<name>-copy`, or `<name>-copy-2` and so on if that name is taken |
| Delete | Asks "Delete workflow?", then deletes. This cannot be undone |

Starting a job is described in [factory-jobs](../factory-jobs/user.md). Leave **Max Iterations** in that dialog
unchanged, because the server refuses the start after an edit.

## Wizard settings

The wizard has six steps. **Continue** stays disabled until the step is valid.

| Step | What you set |
|---|---|
| Basics | **Workflow Name** (required, must differ from the names the wizard has read), description, mode |
| Agents | One or more agents: role, backend, model, count, capabilities, MCP scopes |
| Topology | How agents exchange messages, and whether they share a workspace |
| Limits | Iterations, parallelism, poll interval, timeouts; optional **Cost Controls** |
| Advanced | Verbosity, context size, peer messaging, file locking, vector DB, recovery |
| Review | A summary and the **Generated YAML**; **Create Workflow** saves |

**Mode**

- **Canned**: fixed steps. Needs an agent with the role `lead`.
- **Constrained**: the lead agent splits the work within the defined roles. Needs an agent with the role
  `lead`.
- **Autonomous**: the lead agent decides how to split the work and which agents to start.

**Topology**

- **Hub-and-Spoke**: all messages go through the lead agent.
- **Hybrid**: workers may advise each other; assignments still go through the lead.
- **Peer-to-Peer**: any agent may message any other.

**Workspace Isolation**

- **Shared**: all agents use one directory.
- **Worktree**: each agent gets its own git worktree.

Durations are a whole number and a unit: `ms`, `s`, `m` or `h`, for example `30s`. The wizard
checks the format on the Limits step only.

**Sandbox & advanced** on an agent holds its workspace path, permission mode, host, context size and
environment variables. The container image field appears when `sandboxed (OCI container)` is ticked.
Environment variables are part of the definition, and their values appear in the generated YAML. Do not put
secrets there. `skip_permissions` lets the agent act without permission prompts; combine it with `sandboxed
(OCI container)`.

## Create a workflow from a definition

1. Choose **Advanced**.
2. Enter the **Workflow Name**.
3. Paste the definition, or use **Upload**.
4. Choose **Save Workflow**.

The definition must be JSON. The file picker also accepts YAML files, but saving YAML fails. This dialog
always creates a workflow; it does not change an existing one.

## Edit a workflow

Choose **Edit**, go through the steps, and choose **Create Workflow** on the last step. The button has the
same label when it updates.

Know these limits first:

- The wizard does not load every setting of a stored workflow. Saving from it removes the workflow from its
  project, empties the review criteria and the vector DB triggers, sets every agent's host back to "any",
  and drops hooks and the text appended to an agent's prompt. Do not save a workflow from the wizard if it
  belongs to a project or uses any of these, except hosts: those you can set again before you save.
  **Duplicate** loses the same settings in the copy.
- Keep the name. A changed name is refused, or changes another workflow that already has it. To rename, use **Duplicate** with the new name, check the copy, then delete the old
  workflow.
- **Edit YAML directly in Advanced tab** closes the wizard and discards what you entered there. It opens the
  Advanced dialog with YAML, which that dialog cannot save, and with an empty name.
- Escape or a click outside closes the wizard and discards what you entered.

## Troubleshooting

| What you see | Meaning and remedy |
|---|---|
| "Failed to read the workflow names:" with **Retry** | The wizard cannot warn about a name in use. The table is not affected |
| `"<name>" is already registered.` | Choose another name. The wizard compares with the first 100 names only |
| "Canned and constrained modes require exactly one agent with role="lead"." | Add an agent with the role `lead` |
| Backends are a text field, not a list | The backends or the fleet nodes could not be read, or no backend exists. Type the name |
| "Definition must be valid JSON. Convert your YAML to JSON first." | Convert the text and save again |
| "Server error:" in the Advanced dialog, or an error on the Review step | The server refused the definition. Your input is kept |
| "Delete failed:" | The workflow still exists. The message gives the reason |
