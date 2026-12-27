# Project administration: user guide

> **Status: NORMATIVE** · Scope: quicbaas-console · Last verified: 2026-12-27
> Conflicts with this document are defects. Fix them here first.

A project groups jobs, tasks and sessions around one workspace and one source repository. Its settings
decide who may work in it, how commits are signed, and whether the software factory takes its issues.

Use a browser for this page. The desktop application does not carry project functions, so there the
page shows an error instead of the projects.

## Before you start

- Sign in ([sign-in](../sign-in/user.md)) and select the tenant that owns the project.
- To bind a project to a repository, store the forge token as a secret first
  ([secrets](../secrets/user.md)). You can also create it from a secret box in the binding: type a new
  name, choose **Create secret**, enter its
  **Value** and choose **Create**.
- To sign commits, create the SSH key first ([keys-crypto](../keys-crypto/user.md)).

## Screen

All of this is on `#/projects`. Menu: **Software factory**, **Projects**. Search by name, ID,
description or repository URL, or filter by **Dispatch** (`autonomous` or `manual`). The page loads the
first 25 projects and the first 25 fleet nodes, and does not say when there are more. Search and filters
look only at those. Use another client of the server for the others. Badges on a project mean:

| Badge | Meaning |
|---|---|
| autonomous | Issues are taken and pull requests submitted without a person |
| parked | No new work starts |
| unscoped | No fleet node has a role yet, so none can take the project's tasks. The hover text and **Agent Permissions** say that every node has access; that is wrong. See [Give fleet nodes roles](#give-fleet-nodes-roles) |
| A number | How many fleet nodes have a role, `denied` included |

## First run: create a project

1. Choose **New Project**.
2. Enter a **Name**. It is the only field that is always required, and it cannot be changed later here.
3. Fill in the other sections as needed.
4. Choose **Create**.

| Section | What it holds |
|---|---|
| Top | **Description**, **Workspace Path** (the working directory of its sessions), **Git Repo URL**, **Git Branch** |
| Git identity & signing | Commit author, the signing key, and the SSH key for an `ssh://` repository. With no SSH key, the signing key is used for access too |
| Autonomous development | Whether issues are taken automatically, **Max Concurrent** jobs, what happens to a session **When a Worker's Account Rotates**, and **Context Repositories** |
| Advanced | **Default Workflow**, **Host Affinity**, **GPU Minutes** and spend limits |

Some fields are required together:

- If **Sign commits made from this workspace** is on, a key name is required.
- A commit author needs both a name and an email address.
- Each context repository needs a directory, a URL and a ref. The directory is a single name without `/`,
  and no two repositories may share it.
- Each spend window needs its own name, a length above zero, and a cap in tokens, dollars or both.

Project spend limits are enforced by the server, although the dialog still says they are not: a project
that has reached a limit gets no new work until the window frees up. Account and tenant limits are described in [accounts-costs](../accounts-costs/user.md).

## Edit a project

Choose the pencil button, change the fields, then choose **Save**.

Only the description, the default workflow, the context repositories and the spend limits can be cleared
here. **Max Concurrent** and **GPU Minutes** accept 0 for no limit. Emptying any other box keeps the
stored value; to replace it, enter a new one. Setting the signing algorithm or a key's scope back to its
default entry also keeps the stored value. **When a Worker's Account Rotates** can be set back to its
default.

The **Issue-driven delivery (SDLC)** section is different: its optional boxes can be emptied, and saving
removes the stored value.

## Bind a project to its repository

The **Issue-driven delivery (SDLC)** section is in the edit dialog, not in the create dialog. It appears
only when the server runs the SDLC module.

1. Open the project with the pencil button.
2. Open **Issue-driven delivery (SDLC)** and tick **Bind this project to a forge repository and an SDLC**.
3. Fill in the required fields:

   | Field | Value |
   |---|---|
   | Source Control | `gitea`, `github` or `gitlab`. One the server lists no adapter for cannot be chosen |
   | SDLC Strategy | `github-flow`, `trunk-based` or `gitflow` |
   | Forge API Root | The address of the forge's API with its version, such as `https://git.example.com/api/v1` for Gitea, `https://gitlab.example.com/api/v4` for GitLab or `https://api.github.com` for GitHub. With the address of the website alone the binding is saved, but the server cannot reach the repository |
   | Owner, Repository | The repository's owner and name |
   | Trigger Label | The label an open issue must carry to be taken, `task:ready` unless you change it. Upper and lower case differ |
   | Token Secret Ref | The name of the secret that holds the forge token |
   | Worker Agent or pool | `agent:<id>` or `pool:<id>`. An ID alone means an agent |
   | Open-PR Cap | The most pull requests that may be open at once, drafts not counted. It starts at 0 and must be at least 1 |

4. Set **SSH Host Key** if the repository is cloned over SSH. The worker refuses an unknown host. Enter one
   line as `ssh-keyscan` prints it, without the host name at its start.
5. Set the merge rules: **Required Approvals** (at least 1), **Refuse a merge until every check on the
   head is green**, and **Refuse approvals from the model family that wrote the code**.
   A new binding starts with one approval and both rules on.
6. Fill in **Verification Commands** if the worker must run checks in its checkout before its work is
   offered for review. The server's configuration must list each command as allowed, and it lists none unless
   the operator adds them.
7. Set the optional fields you need, listed below.
8. Choose **Save**.

| Optional field | Value |
|---|---|
| Webhook Secret Ref | The name of the secret for the repository's webhooks. For `gitea` and `github` its value must be at least 14 bytes long. Empty means that the repository is only polled |
| Append to the worker's prompt, Append to triage's prompt | Text added after the role's own instructions, at most 64 KiB each |
| Checks Settle Window (s) | A time in seconds. 0 means the server's default |
| Max Review Rounds | Starts at 3. 0 means the default, which is 3 |
| Display Labels | The repository labels that show where an issue's work stands. None may be the same as the trigger label |
| Ranking | **Default Priority**, **Dependency Analyzer**, and **Declared Dependents**, a list of project names separated by commas |

The server refuses the binding unless **Sign commits made from this workspace** is on and **Git Repo URL**
points to the same owner and repository, on a host that the server's configuration allows. It also refuses
a context repository with an `http://` URL, or with an SSH URL on another host than the project's own
repository. A binding that names a webhook secret needs a server with a public webhook address in its
configuration.

Set **Workspace Path** too. The worker's checkout is placed there, and without it the first job is refused.
Give an absolute directory under a root that the server's configuration allows.

Saving a binding also changes the repository: the server adds each label it needs that is missing and, with a
webhook secret, its webhook. It does not change or remove existing labels.

Saving a binding also turns on **Pull issues and submit pull requests on their own** under **Autonomous
development**, even if you cleared it, and does so each time you save a bound project. To stop new work,
[park the project](#park-and-resume-a-project). Also give
[a role](#give-fleet-nodes-roles) to each fleet node that is to work in the project.

To remove the binding, clear the tick and save. The project's issues are then no longer taken.

If the section shows "Failed to read the SDLC binding:", close the dialog and open it again before you
change anything there. The form is empty in that state. Saving without the tick changes no binding, but
ticking the box, filling in the form and saving could replace an existing one.

### Choose reviewers

**Reviewer profiles** says which agents review the project's pull requests. With none, no agent reviews
them. Choose **Add profile**, then give each profile an agent, its own forge login and its own token
secret. Every profile after the first also needs a name. A name has at most 64 characters: lowercase
letters, digits, `.`, `_` and `-`, with a letter or digit first. Two profiles cannot share a name, a login
or a token.

- The first profile reviews a pull request unless another is chosen for it. **Make default** moves another
  profile to the first place.
- **Counts toward merge** lets the profile approve or hold back a change. Without it the profile is
  "Advisory": its verdict is posted but does not count. The first profile you add starts as counting, later
  ones as advisory. **Make default** does not change this setting.
- **Model server** is the address of the local model server, for an `opencode` agent on an `ollama/` model
  only.
- **Append to the reviewer's prompt** adds text after the reviewer's own instructions, at most 64 KiB.
- **Status context** is the name the verdict is published under. Leave it empty for the default. The name in
  use is shown after "Publishes". While the first profile counts toward merge, later profiles that count
  use its name, and advisory profiles must use another.

To use another profile for one pull request, choose it on the job's page
([factory-jobs](../factory-jobs/user.md)).

**Reviewer model families** states the model family behind a forge login outright. Without an entry the
family is derived from the profile's backend and model.

### Choose rulers

**Rulers** lists the people whose comment on a parked issue lets work on it continue. The repository's
owner and the rulers set in the server's configuration always may. Others are chosen from the
repository's collaborators, so bind and save the project first.

### Check the repository

For a bound project the edit dialog shows whether the repository is set up correctly, as "conformant" or
"not conformant", with each finding. While the text beside the badge says "Not checked", "not conformant" is
not a result yet.

- **Re-check** reads the state again. It changes nothing.
- **Provision** changes the repository: it adds missing webhooks and labels, and repairs webhooks that are
  inactive or miss events. It is offered only when it can fix a finding. A finding marked "manual" must be
  fixed by hand, as its "Fix:" text says. Most are fixed in the repository. `hooks_unset`, which only a
  project with the `ai-native` profile can get, is fixed in the binding: this form has no fields for the
  hook settings, so set them with another client of the server.

### File an issue

1. In the edit dialog of a bound project choose **File issue**.
2. Enter a title of one line, at most 255 characters, and optionally a description and a parent issue
   number.
3. Tick **Hand to the factory** to add the trigger label, so the issue is taken as work. It is disabled
   while the binding has no trigger label.
4. Choose **File**. The dialog shows the number of the new issue.

## Park and resume a project

Choose the pause button to park. New work stops; work already started finishes. There is no confirmation.
The play button resumes the project. Hover over the "parked" badge to see since when and by whom.

## Give fleet nodes roles

1. Choose the arrow at the left of the project to open **Agent Permissions**.
2. Choose a role for a node under **Change Role**: `lead`, `worker`, `observer` or `denied`.

The change is saved at once. Give `worker` or `lead` to each node that is to take the project's jobs. The button under **Revoke** sets a node to `denied`.

## Delete a project

Choose the bin button, then **Delete**. The project and its roles are removed for good.
The server refuses to delete a bound project, so [remove the binding](#bind-a-project-to-its-repository) first.

## Troubleshooting

| What you see | Meaning and remedy |
|---|---|
| "Failed to load projects:" | Projects or fleet nodes could not be read. The message gives the reason. "No projects yet" beside it does not mean that there are none. Choose **Refresh** |
| No **Issue-driven delivery (SDLC)** section | The server does not run the SDLC module, or has not answered yet |
| "Create failed:" | The project was not created. The message gives the reason. Correct it and choose **Create** again |
| "Update failed:" | The settings are saved in two steps, first the project, then the binding. The project part may already be saved. Correct the cause and save again |
| "Failed to read onboarding conformance:" | The forge or the server did not answer. Choose **Re-check** |
| "Provisioning failed:" | The message gives the reason. Choose **Re-check** to see the current state |
| "Failed to read the repository's collaborators:" | No ruler can be added now. Existing ones are kept |
| "… is no longer a collaborator; saving will be refused." (hover text on a ruler) | Remove that ruler |
| "Park failed:", "Resume failed:", "Role change failed:", "Revoke failed:", "Delete failed:" | The request failed. The message gives the reason |
