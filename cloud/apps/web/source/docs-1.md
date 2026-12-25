=== index | Overview
Ceruden runs your coding agents side by side. Each one gets its own copy of the project, and you see all of them in one window.

You bring the agents you already pay for: Claude Code, Codex, Cursor, Gemini and many more. Ceruden starts them, shows you which ones are working and which are waiting for you, and gives you one place to read what they changed.

![A finished chat next to the changes it made](app-agents)

## Start here

@cards
- [Install Ceruden](install) Get it on your computer and open it for the first time.
- [Run your first agents](first-session) Three agents, one bug, one pull request.
- [Bring your agents](agents) Which ones work, and how to sign them in.
- [Make a bot](bots) An agent with a job, a memory and a schedule.
@end

## What you can do with it

- **Run many agents at once.** Every task gets its own [workspace](workspaces), so agents never edit the same files.
- **Read every change.** See the [diff](review), leave comments on lines, and send them all back in one go.
- **Point at your app.** Open it in the built-in [browser](browser), click what looks wrong and say what should change.
- **Hand off routine work.** [Bots](bots) do jobs when you ask or on a schedule.
- **Work from anywhere.** Run agents on [another computer](remote), or check on them from your [phone](phone).

## How it fits together

| Word | What it means |
| --- | --- |
| Project | A git repository or a plain folder you added to Ceruden. |
| Workspace | One task's own copy of the project, with its own branch, files and tabs. |
| Agent | A coding tool such as Claude Code or Codex, running in a workspace. |
| Bot | An agent with a name, a job and a memory that stays around between tasks. |
| Host | The computer the work runs on: this one, or another you connected. |

=== install | Install
@released
Ceruden runs on macOS, Windows and Linux. Get the installer for your computer from the [download page](/download), which also shows how to open it the first time.
@source
Ceruden is open source and runs on macOS, Windows and Linux. There are no ready-made installers yet, so today you build it from source. It takes a few commands.
@done

> There is no Homebrew package, App Store or Google Play listing yet. If you see one, it isn't ours.

@released
## Install an agent

Ceruden runs agents, it doesn't include one. If you have Claude Code or Codex on this computer and you're signed in, you're ready. If not, install one now. See [Supported agents](agents).

## Build it yourself
@source
## Before you start
@done

You need **git**, **Node 24** and **pnpm 12**. Your system also needs a compiler for a few native parts.

@tabs
-- macOS
macOS 13.4 or later, with the Xcode command line tools:
```bash
xcode-select --install
```
-- Windows
Install [Python 3](https://www.python.org/downloads/) and the [Visual Studio Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) with the **Desktop development with C++** workload.
-- Linux
On Ubuntu or Debian:
```bash
sudo apt install build-essential python3 libgtk-3-0 libnss3 libgbm1 libasound2t64
```
@end

If you don't have pnpm, Node can fetch it for you:

```bash
corepack enable
```

## Get the code and run it

```bash
git clone https://github.com/eoinforker/ceruden.git
```

```bash
cd ceruden
```

```bash
pnpm install
```

```bash
pnpm dev
```

The first start takes a few minutes while everything builds. After that it's quick.

@released
@source
## Install an agent

Ceruden runs agents, it doesn't include one. If you have Claude Code or Codex on this computer and you're signed in, you're ready. If not, install one now. See [Supported agents](agents).

@done
## Update a copy you built

Pull the latest code, install, and start it again:

```bash
git pull && pnpm install && pnpm dev
```

Your projects, workspaces and settings stay where they are.

=== first-session | Your first agents
Go from an empty window to three agents working on the same bug, then keep the best answer.

## 1. Add your project

Select **Add project** and pick a folder with a git repository in it. Ceruden notices your main branch and uses it as the starting point for new work.

## 2. Create a workspace

Press the **+** next to your project and give the task a name, such as `login-timeout`. Pick an agent, then select **Create**.

Ceruden makes a separate copy of your project on its own branch. Your own checkout stays as you left it.

## 3. Tell the agent what to do

Write it as you would to a colleague. Say what's wrong, how to see it, and what done looks like.

```text
Login hangs on slow networks. Give up after 8 seconds, retry twice,
and don't retry when the code is wrong. Add a test.
```

## 4. Start two more

Create two more workspaces with the same prompt and different agents. All three now run at once, each on its own branch.

The sidebar shows how each one is doing. A turning ring means it's working. A bell means it's done and you haven't looked yet. An agent that's stuck on a question says so.

![The sidebar shows which agents are working and which are done](app-agents)

## 5. Read the changes

Open **Source Control** in the right sidebar and select a file to see its diff. Hover a line and press **+** to leave a comment. When you've finished, select **Send to agent** and all your comments go back at once.

![A diff in Ceruden](app-diff)

## 6. Keep the best one

Commit, push and open the pull request from the same panel. Delete the other two workspaces. Their branches go with them.

## Next

- [Workspaces](workspaces): share dependencies and secrets between copies.
- [Chat and terminal](chat): two ways to use the same agent.
- [Keyboard shortcuts](shortcuts): the ten worth learning first.

=== workspaces | Workspaces
A workspace is one task's own copy of your project. It has its own branch, files, terminals and browser tabs, so agents can't get in each other's way.

Under the hood it's a [git worktree](https://git-scm.com/docs/git-worktree): a second checkout that shares history with the first. You can open one in any other tool.

## Create one

Press {Mod+N}, choose the project, name the task and pick an agent. You can also start from a GitHub, GitLab, Linear or Jira issue, and the name and link are filled in for you.

**Branch from** decides where the work starts. It's your main branch unless you pick another branch, a remote branch or a commit.

Creating runs in the background. Keep working while it checks out.

## Carry over files git ignores

A new copy has no `node_modules` and no `.env`. There are two ways to bring them along.

**Copy** small files, such as secrets, by listing them in `.worktreeinclude` at the root of your repository:

```text
.env
.env.local
```

**Share** big folders by listing them in `ceruden.yaml`:

```yaml
worktree:
  sharedDirectories:
    - node_modules
    - .cache
```

Both only work for paths that git ignores. See [ceruden.yaml](ceruden-yaml) for the rest.

## Run something in every new workspace

```yaml
scripts:
  setup: |
    pnpm install
```

The setup script runs in its own tab as soon as the workspace is ready.

## Clean up

Delete a workspace from its menu in the sidebar. That removes the folder and its branch. If there are changes you haven't committed, Ceruden asks first.

## Folders that aren't git

You can add a plain folder too. Agents work directly in it, so there are no separate copies and no diffs against a branch.

=== agents | Supported agents
If it runs in a terminal, it runs in Ceruden. The agents below are already set up: pick one and it starts.

Ceruden doesn't sell you a model. Each agent uses the account or key you already have with it, and its usage counts against your own plan.

@agents

## Add your own

Any other command works too: open a terminal tab and run it. If an agent on the list isn't found, open its row in **Settings → Agents** and put the full path in **Command**.

## Decide what agents may do alone

New agents use their own permission settings, so most of them ask before they run a command or edit a file. You can let them work without asking, but a workspace is only a separate copy. **It isn't a sandbox.** An agent can still reach other files and the network.

To change it, open **Settings → Agents → Agent Permissions**:

| Mode | What happens |
| --- | --- |
| Manual | The agent asks before it runs commands or edits. |
| Auto | The agent approves routine steps and asks about the rest, if it supports that. |
| Yolo | The agent never asks. |

Use **Manual** when you don't fully trust the task or the code it will read.

## Instructions and hooks

Your `CLAUDE.md`, `AGENTS.md` and agent hooks work as they do outside Ceruden. They belong to the agent and Ceruden leaves them alone.

=== chat | Chat and terminal
Most agents can run two ways: as a chat, or in their own terminal. The agent is the same. Choose the one you like to read.

![The Threads list beside an open terminal](app-terminal)

## Chat

A chat gives you a clean conversation with collapsible steps, file links, images and a proper box to write in. It works with Claude, Codex, Grok, OpenCode, Gemini, Cursor, Copilot, Pi, Goose and others.

- Type `/` for the agent's commands.
- Type `@` to mention a file, another project or a connected integration, or to bring a [bot](bots) into the conversation.
- Change the model or permission mode under the message box.

## Terminal

The terminal shows the agent exactly as its makers built it. Use it for agents without chat, or when you want a feature the chat doesn't have yet.

## Choose a default

Open **Settings → Agents**. Each installed agent has a **Chat | CLI** switch. Existing sessions keep the form they started in.

## Arrange what you see

- Drag a tab to the edge of a pane to split it.
- Right-click a tab and choose **Move to New Window** to give it its own window.
- Press {Mod+Shift+Enter} to fill the window with one pane, and again to go back.

- Hide **Threads**, **Projects** or **Bots** from the list if you don't use them.

## Make it yours

![A new chat with the faces drawn as marks](app-faces)

Open **Settings → Appearance**.

- **Faces** draws your bots as animals, marks in the style of our logo, or simple shapes. Each one keeps who it is when you switch. Projects are folders with their initials on the front, and each workspace has its own mark in its project's color. To change a folder's letters, icon or color, open the project's menu and pick **Change Project Icon**.
- **App icon** comes in Sky, Deep and Night. Choose **Custom** to use your own picture.
- **Theme** follows your computer, or stays light or dark.
- **Background** puts a picture or video of yours behind chats and terminals. You choose how much shows through.

## Dictate

Press {Mod+E} and talk. The words land where your cursor is. You choose which speech model to use in Settings.

=== sessions | Sessions and restore
Close Ceruden and your agents keep working. Open it again and everything is where you left it.

## Stay awake while agents work

By default, Ceruden keeps your laptop awake while any agent is actively running, then lets it sleep normally as soon as your agents are idle. You can change this under **Settings → General → Keep computer awake**.

## What comes back

- Your workspaces, tabs and splits.
- What each terminal printed, including while Ceruden was closed.
- Agents that were running. A small background process keeps them alive when the window closes.

## Surviving a computer restart

Turn on **Launch at login** (or install the headless service with `ceru serve --install-service` on macOS, Linux or Windows) and Ceruden saves an atomic restart manifest before shutdown. When your machine comes back up, Ceruden launches automatically, resumes the agents that were active, and sends a summary notification to your paired phone.

Without auto-start enabled, your layout and last terminal output still come back when you open Ceruden, and most agents can pick up the conversation again.

## Find an old conversation

Open **Agent Session History** to search past sessions across agents. Resume one in a new tab, or read it without starting anything.

## Let idle agents sleep

Dozens of finished agents use a lot of memory. Turn on **Settings → Experimental → Put idle agents to sleep** and Ceruden stops agents that finished and have been idle for 30 minutes. They resume when you open their tab. It's off until you turn it on.

=== mcp | MCP servers
MCP servers give agents extra tools, such as your issue tracker, a database or current documentation. Add one once and every agent gets it.

## Add a server

Open **Settings → MCP servers → Add a server** and pick one from the list, or choose **Custom server** and paste any of these:

- a web address, such as `https://mcp.example.com/mcp`
- a command, such as `npx -y @modelcontextprotocol/server-postgres`
- an `mcpServers` block copied from another tool
- a `claude mcp add` or `codex mcp add` line

If the server needs you to sign in, your browser opens. You sign in once for all your agents.

## Choose who gets it

Open a server to switch it off for some agents or some projects. New chats get your changes on their next turn. Agents already running in a terminal get them after a restart.

## Move servers you already have

**In your agents** lists servers you set up inside Claude Code, Codex and others. **Move to Ceruden** puts them in one list and keeps a backup of each file it changes.

## Good to know

- Each computer has its own list. When you launch a [cloud computer](cloud-computers), Ceruden automatically hands off your local MCP servers and custom skills (`~/.claude/skills`, `~/.agents/skills`) to the cloud workspace.
- Keys you enter are stored by Ceruden and are not written into an agent's settings file.
- Bots don't get your servers unless you turn on **Your MCP servers** in the bot's **Tools**.

=== usage | Usage and accounts
See how much of each plan you've used before an agent stops halfway through.

## In the status bar

The bottom bar shows your usage for each agent and when it resets. A warning appears when you pass 80% of a limit. Select it for the details.

It works for Claude Code, Codex, Gemini, Cursor, Copilot, Grok, OpenCode, Kimi and several more.

## More than one account

Have two Claude or Codex plans? Add both under **Settings → Accounts** and switch between them when one runs out.

On a server without a screen, use the command line:

```bash
ceru account add --agent claude
```

## Where the numbers come from

Ceruden asks each provider directly, using the sign-in that agent already has on your computer. You can turn off Claude's checks under **Settings → Accounts → Claude**.
