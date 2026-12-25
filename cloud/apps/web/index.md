# Ceruden

**All your coding agents, working at once.**

Ceruden is a free, open source desktop app for running many coding agents side by side. Each task gets its own git worktree, so agents never overwrite each other. You compare the results, review the diff and open the pull request from one window.

- Platforms: macOS, Windows and Linux, with a mobile app in beta. Installers: https://ceruden.com/download
- License: MIT
- Source: https://github.com/eoinforker/ceruden
- Website: https://ceruden.com
- Docs: https://ceruden.com/docs/

## What it does

- **Runs the agents you already use.** Claude Code, Codex, Cursor CLI, Gemini CLI, OpenCode, GitHub Copilot CLI, Grok and more than thirty others are set up out of the box. Anything else that runs in a terminal works too. You keep your own plans and logins.
- **Chat or terminal.** Use a clean chat view or the agent's own terminal for the same session.
- **Diff review.** Leave notes on lines and send them back to the agent in one go. Undo a turn, files included. Stage, commit and open a pull request without leaving. Works with GitHub, GitLab, Linear and Jira.
- **Built-in browser.** Click an element in your running app and say what should change. The agent gets the exact element, and the file and line that wrote it. See the page as a phone, a tablet and a desktop side by side, or have an agent fix it when it breaks.
- **Bots.** A bot has a name, a memory and a job — including built-in templates like **Chief of Staff**. It runs on your computer or in the cloud, on a schedule or when messaged from the app, your phone or Telegram.
- **Any machine, local or cloud.** Run locally (your laptop stays awake while agents work and resumes active agents after a restart), over SSH, on a self-hosted server (`ceru serve --install-service`), on turnkey **Ceruden Cloud** (1-click GitHub sign-in with $5 free compute credits and live HTTPS previews), or bring your own **InstaBox** ($0 free tier), **Boat**, **exe.dev** or **Cloudflare Sandbox**. Local MCP servers and custom skills hand off to cloud workspaces automatically.
- **Phone.** Pair the mobile app in one scan for automatic Wi-Fi, Tailscale and account-free end-to-end encrypted relay (`relay.ceruden.com`) fallback, with clear offline/sleep status and post-restart summaries.
- **Design.** Shuffle layouts for your words, export one as a PNG, or have an agent build it.
- **Command line.** `ceru` creates workspaces, starts agents and schedules automations.

## Privacy

Repos, chats and terminals stay on your computer. No account is required for local use, self-hosted servers, bring-your-own-cloud providers or the end-to-end encrypted mobile relay. Agents talk to the AI company that makes them. Services you connect talk to your computer directly. Optional Ceruden Cloud accounts use GitHub sign-in and Stripe billing. Full policy: https://ceruden.com/privacy. Terms: https://ceruden.com/terms
