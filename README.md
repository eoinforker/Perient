<h1 align="center">
  <a href="https://github.com/eoinforker/ceruden"><img src="resources/build/icon.png" alt="Ceruden" width="72" valign="middle" /></a> Ceruden
</h1>

<p align="center">
  <a href="https://github.com/eoinforker/ceruden"><img src="https://img.shields.io/github/stars/eoinforker/ceruden?style=flat&amp;label=%E2%98%85&amp;color=17A0DF" alt="GitHub stars" /></a>
  <a href="https://github.com/eoinforker/ceruden/releases"><img src="https://img.shields.io/github/v/release/eoinforker/ceruden?include_prereleases&amp;style=flat&amp;color=17A0DF&amp;label=release" alt="Latest release" /></a>
  <img src="https://img.shields.io/badge/license-MIT-17A0DF?style=flat" alt="License: MIT" />
  <img src="https://img.shields.io/badge/macOS%20%7C%20Windows%20%7C%20Linux-0A547C?style=flat" alt="Supported platforms: macOS, Windows and Linux" />
</p>

<h2 align="center">All your coding agents, working at once.</h2>

<p align="center">
  Run Claude Code, Codex, Cursor CLI and 36 more side by side, each in its own copy of your repo. Compare the results, review the diff and ship it, all from one window on your own machine.
</p>

<p align="center">
  <a href="https://ceruden.com/download"><b>Download</b></a>
  &nbsp;·&nbsp;
  <a href="https://ceruden.com"><b>Website and live demo</b></a>
  &nbsp;·&nbsp;
  <a href="https://ceruden.com/plugins/"><b>Plugins</b></a>
  &nbsp;·&nbsp;
  <a href="https://ceruden.com/docs/"><b>Docs</b></a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/agents-dark.webp" />
    <img src="docs/assets/readme/agents.webp" alt="Ceruden with a finished Claude Code chat next to the changes it made, and every task in the sidebar" width="100%" />
  </picture>
</p>

## Run agents side by side

Every task gets its own git worktree, so agents can work on the same repo without overwriting each other. Give one bug to three agents and keep the best fix, or split a big job between them. Each one gets a face in the sidebar, so you can see who is working, who is done and who needs you.

Use a clean chat, or the agent's own terminal. It is the same session either way. **Threads** puts every conversation in one list, with the ones waiting on you first.

<p align="center">
  <picture>
    <img src="docs/assets/readme/terminal.webp" alt="The Threads list next to a terminal showing a one line tax fix" width="100%" />
  </picture>
</p>

## Review it like a colleague's work

Leave notes on any line of the diff and send them all back to the agent in one go. Then stage, commit and open the pull request without leaving the window. Works with GitHub, GitLab, Linear and Jira.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/review-dark.webp" />
    <img src="docs/assets/readme/review.webp" alt="A diff in Ceruden with changed lines highlighted and source control on the right" width="100%" />
  </picture>
</p>

## Point at your real app

Open your app in the built-in browser, click the thing that looks wrong and say what should change. The agent gets the exact element and, from your development server, the file and line that wrote it. Or highlight text on any page, right-click and add it to a chat.

If the page breaks, **Fix this** hands the error and the code to an agent. **Compare sizes** shows the page as a phone, a tablet and a desktop side by side.

Or record yourself. **Show and tell** listens while you click around and talk, then hands the agent your words, your clicks and a picture of each one.

<p align="center">
  <picture>
    <img src="docs/assets/readme/annotate.webp" alt="A checkout page in the Ceruden browser with a button selected and a note asking for it to be green" width="100%" />
  </picture>
</p>

## Give the repeat work to a bot

A bot has a name, a memory and a job. Message it in the app, put it on a schedule, or reach it from Telegram. Bots run on your computer.

<p align="center">
  <picture>
    <img src="docs/assets/readme/bots.webp" alt="A bot called Bug triage reporting three new bugs and asking whether to ship a fix" width="100%" />
  </picture>
</p>

## Make it yours

Every task and bot gets its own face. Pick the animals, the same crew drawn like our logo, or simple shapes with no animals at all.

<p align="center">
  <img src="docs/assets/readme-features/ceruden-den-companions.png" alt="The twenty Ceruden companions as animals" width="720" />
</p>

<p align="center">
  <img src="docs/assets/readme/faces.webp" alt="The same twenty companions drawn as marks in the style of the Ceruden logo" width="720" />
</p>

<p align="center">
  <img src="docs/assets/readme/shapes.webp" alt="The same twenty drawn as simple shapes" width="720" />
</p>

<p align="center">
  <picture>
    <img src="docs/assets/readme/make-it-yours.webp" alt="A new chat in Ceruden with every workspace and bot shown as a mark" width="100%" />
  </picture>
</p>

The app icon comes in Sky, Deep and Night, or you can use your own picture.

<p align="center">
  <img src="docs/assets/readme/app-icons.webp" alt="The Sky, Deep and Night app icons" width="320" />
</p>

## Design it before you build it

Type a headline and press space. Every press deals a new layout, and anything you like can be locked while the rest keeps changing. See twelve at once, borrow the colors of the page you have open, then export a PNG or have an agent build it.

<p align="center">
  <img src="docs/assets/readme/design.webp" alt="Twelve layouts of the same words on the Design board" width="800" />
</p>

## Change your mind

- **Undo a turn.** Every turn that changed files has an Undo button. It puts the chat and the files back to where they were before it.
- **Flip through versions.** Pick a part of the page you are building and ask for three takes on it. They arrive as real code. Flip through them in the preview and keep one.
- **See every frame.** Your agent can stop an animation at each step and see them all in one picture, so it can check the motion and not only where it ends.

## And the rest

- **Any machine.** Add a box over SSH, run `ceru serve` on a server that stays on, or start a cloud computer with your own Boat key and put it to sleep when you are done. They share one sidebar.
- **Your phone.** The mobile app (beta) pairs with your computer over an end to end encrypted link. It is not in the app stores yet, so you [build it yourself](https://ceruden.com/docs/phone), and it needs the same Wi-Fi or Tailscale.
- **Usage.** See how much of each plan you have used, at the bottom of the window.
- **Approvals.** Choose what an agent can do alone and what has to ask you first. Full access is off until you turn it on.
- **Automations and the `ceru` command.** Script workspaces, agents and schedules. Your agents can use it too.
- **Plugins.** Themes, editors, panels and languages. Moth, Dracula and three icon packs come built in.

## What stays on your machine

Your repos, chats and terminals live on your computer, and agents use the logins you already have. You do not need an account to start.

Agents talk to the AI company that makes them, as they do in your terminal. The app checks GitHub for updates. This release sends no usage data.

## Install

|                        |                                                                                                                                                                                                                    |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Mac, Apple silicon** | [ceruden-macos-arm64.dmg](https://github.com/eoinforker/ceruden/releases/latest/download/ceruden-macos-arm64.dmg)                                                                                                  |
| **Mac, Intel**         | [ceruden-macos-x64.dmg](https://github.com/eoinforker/ceruden/releases/latest/download/ceruden-macos-x64.dmg)                                                                                                      |
| **Windows**            | [ceruden-windows-setup.exe](https://github.com/eoinforker/ceruden/releases/latest/download/ceruden-windows-setup.exe)                                                                                              |
| **Linux**              | [ceruden-linux.AppImage](https://github.com/eoinforker/ceruden/releases/latest/download/ceruden-linux.AppImage), or a .deb or .rpm from the [releases page](https://github.com/eoinforker/ceruden/releases/latest) |

These first builds are not signed with Apple or Microsoft yet, so your computer warns you once. [How to open it](https://ceruden.com/download).

To build it yourself, you need Node.js 24 and pnpm 12:

```bash
git clone https://github.com/eoinforker/ceruden.git
cd ceruden
pnpm install
pnpm dev
```

## Contributing

See [`.github/CONTRIBUTING.md`](.github/CONTRIBUTING.md) to get set up, and [`docs/architecture.md`](docs/architecture.md) for how Ceruden fits together. Before you push, run:

```bash
pnpm check:changed
```

## License

Ceruden is free and open source under the [MIT License](LICENSE).

Some code comes from other MIT-licensed projects; see the [original notice](resources/licenses/lovecast/LICENSE) and the others beside it.
