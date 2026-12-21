# Ceruden

**All your coding agents, working at once.**

Ceruden is a free, open source desktop app for running many coding agents side by side. Each task gets its own git worktree, so agents never overwrite each other. You compare the results, review the diff and open the pull request from one window.

- Platforms: macOS, Windows and Linux, with a mobile app in beta
- License: MIT
- Source: https://github.com/eoinforker/ceruden
- Website: https://ceruden.eoinfr7.workers.dev

## What it does

- **Runs the agents you already use.** Claude Code, Codex, Cursor CLI, Gemini CLI, OpenCode, GitHub Copilot CLI, Grok and more than twenty others are set up out of the box. Anything else that runs in a terminal works too. You keep your own plans and logins.
- **Chat or terminal.** Use a clean chat view or the agent's own terminal for the same session.
- **Diff review.** Leave notes on lines and send them back to the agent in one go. Stage, commit and open a pull request without leaving. Works with GitHub, GitLab, Linear and Jira.
- **Built-in browser.** Click an element in your running app and say what should change. The agent gets the exact element.
- **Bots.** A bot has a name, a memory and a job. It runs on your computer, on a schedule or when messaged from the app, Slack, Discord, Telegram, GitHub or Linear.
- **Any machine.** Local, over SSH, on a self-hosted server (`ceru serve`) or on a cloud VM you own.
- **Phone.** Pair the mobile app with your computer over an end to end encrypted link.
- **Canvas.** Lay out several directions before there is a repo.
- **Command line.** `ceru` creates workspaces, starts agents and schedules automations.

## Privacy

Repos, chats and terminals stay on your computer. No account is needed to start. Agents talk to the AI company that makes them. Connecting a bot to an outside service needs a sign-in, and those messages pass through Ceruden's servers. Release builds can send anonymous usage data, which can be turned off in Settings.
