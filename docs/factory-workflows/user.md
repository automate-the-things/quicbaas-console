# Factory workflows: user guide

> **Status: NORMATIVE** · Scope: quicbaas-console · Last verified: 2026-12-27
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
2. On **Basics**, enter a **Workflow Name**, for example `my-first-workflow`. Change the mode to
   **Constrained**, because the server refuses the default, **Canned**. Choose **Continue**.
3. On **Agents**, choose **Add Lead Agent**. Keep the role `lead` and set the **Backend** and the **Model**.
   Choosing a backend from the list fills in its default model, if it has one. Choose **Continue**.
4. On **Topology**, **Limits** and **Advanced**, keep the values and choose **Continue** each time.
5. On **Review**, check the summary and choose **Create Workflow**.

The wizard closes and the workflow is in the table. If the server refuses it, the wizard stays open and shows
the error.

## The list

The table shows name, description, mode, number of agent roles and maximum iterations. It sorts on name and
mode. The search box matches the name. Filter by mode or project. The wizard sets no project, so a project filter
hides the workflows it creates.

| Row button | Effect |
|---|---|
| Run | Opens **Start Job** with this workflow and the description "Run of `<name>`" filled in |
| Edit | Opens the wizard, but does not work yet; see [Change a workflow](#change-a-workflow) |
| Duplicate | Opens the wizard, but does not work yet, like **Edit** |
| Delete | Asks "Delete workflow?", then deletes. This cannot be undone |

Starting a job is described in [factory-jobs](../factory-jobs/user.md). In that dialog:

- The workflow name cannot be changed.
- Check **Tenant ID** if you switched tenants while this screen was open. The dialog keeps the earlier tenant.
- Leave **Max Iterations** unchanged, because the server refuses the start after an edit.

## Wizard settings

The wizard has six steps. **Continue** stays disabled until the step is valid. To go back, choose **Back** or an
earlier step at the top. **Cancel** on the first step, the cross, Escape or a click outside closes the wizard and
discards what you entered.

| Step | What you set |
|---|---|
| Basics | **Workflow Name** (required, must differ from the names the wizard has read), description, mode |
| Agents | One or more agents: role, backend, model, count, capabilities, MCP scopes |
| Topology | How agents exchange messages, and whether they share a workspace |
| Limits | Iterations (10), parallelism (4), poll interval (`30s`), timeout per item (`5m`), total timeout (`1h`); optional **Cost Controls**, where `0` tokens means no limit |
| Advanced | Verbosity, context size, peer messaging, file locking, vector DB, recovery |
| Review | A summary and the **Generated YAML**; **Create Workflow** saves |

**Mode**

- **Canned**: do not use it. It is the wizard's default, but the server has no such mode and refuses the workflow.
- **Constrained**: the lead agent splits the work within the defined roles. Needs an agent with the role
  `lead`.
- **Autonomous**: the lead agent decides how to split the work and which agents to start. The wizard does not
  check for a lead here, and **Add Lead Agent** adds an agent with the role `worker`. Change the role to `lead`
  yourself.

**Topology**

- **Hub-and-Spoke**: all messages go through the lead agent.
- **Hybrid**: workers may advise each other; assignments still go through the lead.
- **Peer-to-Peer**: any agent may message any other.

**Workspace Isolation**

- **Shared**: all agents use one directory.
- **Worktree**: meant to give each agent its own git worktree, but the server does not create worktrees yet.
  Do not rely on it to keep the changes of two agents apart.

Durations are a whole number and a unit: `ms`, `s`, `m` or `h`, for example `30s`. The wizard
checks the format on the Limits step only.

**Sandbox & advanced** on an agent holds its workspace path, permission mode, host, context size and
environment variables. The container image field appears when `sandboxed (OCI container)` is ticked.
Environment variables are part of the definition, and their values appear in the generated YAML. Do not put
secrets there. `skip_permissions` lets the agent act without permission prompts; combine it with `sandboxed
(OCI container)`.

On **Review**, do not use **Edit YAML directly in Advanced tab**. It closes the wizard and opens the Advanced dialog
with YAML, which that dialog cannot save, and with an empty name.

## Create a workflow from a definition

1. Choose **Advanced**.
2. Enter the **Workflow Name**.
3. Paste the definition, or use **Upload**.
4. Choose **Save Workflow**.

The definition must be JSON. The file picker also accepts YAML files, but saving YAML fails. This dialog
always creates a workflow; it does not change an existing one.

## Change a workflow

The console cannot change or copy a stored workflow yet. **Edit** and **Duplicate** open the wizard with the name
filled in, but it stays on **Basics** and nothing can be saved. Close it with the cross. The stored workflow is not
changed.

To replace a workflow, create a new one under another name, check it, then delete the old one.

## Troubleshooting

| What you see | Meaning and remedy |
|---|---|
| "Failed to read the workflow names:" with **Retry** | The wizard cannot warn about a name in use. The table is not affected |
| `"<name>" is already registered.` | Choose another name. The wizard compares with the first 100 names only |
| "Canned and constrained modes require exactly one agent with role="lead"." | Add an agent with the role `lead`. The wizard accepts more than one |
| **Continue** does nothing after **Edit** or **Duplicate** | These do not work yet; see [Change a workflow](#change-a-workflow) |
| Backends are a text field, not a list | The backends or the fleet nodes could not be read, or no backend exists. Type the name |
| "Definition must be valid JSON. Convert your YAML to JSON first." | Convert the text and save again |
| "Server error:" in the Advanced dialog, or an error on the Review step | The server refused the definition. Your input is kept |
| "Delete failed:" | The workflow still exists. The message gives the reason |
