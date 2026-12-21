<h1 align="center">
  <a href="https://github.com/eoinforker/ceruden"><img src="resources/build/icon.png" alt="Ceruden" width="72" valign="middle" /></a> Ceruden
</h1>

<p align="center">
  <a href="https://github.com/eoinforker/ceruden"><img src="https://img.shields.io/github/stars/eoinforker/ceruden?style=flat&amp;label=%E2%98%85&amp;color=17A0DF" alt="GitHub stars" /></a>
  <a href="https://github.com/eoinforker/ceruden/releases"><img src="https://img.shields.io/github/v/release/eoinforker/ceruden?include_prereleases&amp;style=flat&amp;color=17A0DF&amp;label=release" alt="Latest release" /></a>
  <img src="https://img.shields.io/badge/license-MIT-17A0DF?style=flat" alt="License: MIT" />
  <img src="https://img.shields.io/badge/macOS%20%7C%20Windows%20%7C%20Linux%20%7C%20iOS%20%7C%20Android-0A547C?style=flat" alt="Supported platforms: macOS, Windows, Linux, iOS and Android" />
</p>

<h2 align="center">All your coding agents, working at once.</h2>

<p align="center">
  Run Claude Code, Codex, Cursor CLI and 30 more side by side, each in its own copy of your repo. Compare the results, review the diff and ship it, all from one window on your own machine.
</p>

<p align="center">
  <a href="https://ceruden.eoinfr7.workers.dev"><b>Website and live demo</b></a>
  &nbsp;·&nbsp;
  <a href="#install"><b>Install</b></a>
  &nbsp;·&nbsp;
  <a href="https://ceruden.eoinfr7.workers.dev/plugins.html"><b>Plugins</b></a>
  &nbsp;·&nbsp;
  <a href="docs/PERIENT.md"><b>Docs</b></a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/agents-dark.webp" />
    <img src="docs/assets/readme/agents.webp" alt="Ceruden with three tasks running in the sidebar and a finished Claude Code chat open in the middle" width="100%" />
  </picture>
</p>

## Run agents side by side

Every task gets its own git worktree, so agents can work on the same repo without overwriting each other. Give one bug to three agents and keep the best fix, or split a big job between them. The sidebar shows who is working, who is done and who needs you.

Use a clean chat, or the agent's own terminal. It is the same session either way.

<p align="center">
  <picture>
    <img src="docs/assets/readme/terminal.webp" alt="A terminal in Ceruden next to the list of changed files" width="100%" />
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

Open your app in the built-in browser, click the thing that looks wrong and say what should change. The agent gets the exact element, not a screenshot and a guess.

<p align="center">
  <picture>
    <img src="docs/assets/readme/annotate.webp" alt="A checkout page in the Ceruden browser with a button selected and a note asking for it to be green" width="100%" />
  </picture>
</p>

## Give the repeat work to a bot

A bot has a name, a memory and a job. Message it in the app, put it on a schedule, or reach it from Slack, Discord, Telegram, GitHub or Linear. Bots run on your computer.

<p align="center">
  <picture>
    <img src="docs/assets/readme/bots.webp" alt="A bot called Bug triage reporting three new bugs and asking whether to ship a fix" width="100%" />
  </picture>
</p>

<p align="center">
  <img src="docs/assets/readme-features/ceruden-den-companions.png" alt="The twenty Ceruden companions" width="720" />
</p>

## And the rest

- **Any machine.** Add a box over SSH, run `ceru serve` on a server that stays on, or use a cloud VM you own. They share one sidebar.
- **Your phone.** The mobile app (beta) pairs with your computer over an end to end encrypted link, so you can answer an agent from the sofa.
- **Canvas.** Lay out a few directions side by side before there is a repo, then turn one into a project.
- **Automations and the `ceru` command.** Script workspaces, agents and schedules. Your agents can use it too.
- **Plugins.** Themes, editors, panels and languages.

## What stays on your machine

Your repos, chats and terminals live on your computer, and agents use the logins you already have. You do not need an account to start.

Agents talk to the AI company that makes them, as they do in your terminal. Connecting a bot to a service such as Slack or GitHub needs a sign-in, and those messages pass through our servers. Release builds can send anonymous usage data, which you can turn off in Settings under Privacy.

## Install

There is no packaged release yet. When there is, downloads for macOS, Windows and Linux will be on the [releases page](https://github.com/eoinforker/ceruden/releases). Until then, build it from source with Node.js 24 and pnpm 12:

```bash
git clone https://github.com/eoinforker/ceruden.git
cd ceruden
pnpm install
pnpm dev
```

## Contributing

See [`.github/CONTRIBUTING.md`](.github/CONTRIBUTING.md) to get set up, and [`docs/PERIENT.md`](docs/PERIENT.md) for how Ceruden fits together. Before you push, run:

```bash
pnpm check:changed
```

## License

Ceruden is free and open source under the [MIT License](LICENSE).
