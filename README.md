<h1 align="center">
  <a href="https://github.com/eoinforker/ceruden"><img src="resources/build/icon.png" alt="Ceruden" width="72" valign="middle" /></a> Ceruden
</h1>

<p align="center">
  <a href="https://github.com/eoinforker/ceruden"><img src="https://img.shields.io/github/stars/eoinforker/ceruden?style=flat&amp;label=%E2%98%85&amp;color=0A8CFF" alt="GitHub stars" /></a>
  <a href="https://github.com/eoinforker/ceruden/releases"><img src="https://img.shields.io/github/v/release/eoinforker/ceruden?include_prereleases&amp;style=flat&amp;color=0A8CFF&amp;label=release" alt="Latest release" /></a>
  <img src="https://img.shields.io/badge/license-MIT-0A8CFF?style=flat" alt="License: MIT" />
  <img src="https://img.shields.io/badge/macOS%20%7C%20Windows%20%7C%20Linux%20%7C%20iOS%20%7C%20Android-0050D8?style=flat" alt="Supported platforms: macOS, Windows, Linux, iOS and Android" />
</p>

<h2 align="center">Design on your <em>real</em> app. Your den of agents builds it.</h2>

<p align="center">
  Ceruden is a free, open-source workspace for design engineers. Point at anything in your running app, say what should change, and a pack of coding agents makes it real, side by side, on your own machine.
</p>

<p align="center">
  <a href="https://ceruden.eoinfr7.workers.dev"><b>Website</b></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/eoinforker/ceruden/releases/latest"><b>Download</b></a>
  &nbsp;·&nbsp;
  <a href="https://ceruden.eoinfr7.workers.dev/plugins.html"><b>Plugins</b></a>
  &nbsp;·&nbsp;
  <a href="docs/PERIENT.md"><b>Docs</b></a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/ceruden-hero-obsidian.png" />
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/ceruden-hero-daylight.png" />
    <img src="docs/assets/ceruden-hero-daylight.png" alt="The Ceruden workspace with several agents working in parallel and a phone companion" width="960" />
  </picture>
</p>

## Four tools, one calm window

<table>
<tr>
<td width="44%" valign="middle">

### Studio

Click any element in your live app. Nudge spacing, swap colors and check every screen size, with a before and after for each change. When it looks right, hand it to an agent to write into your source.

</td>
<td width="56%">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme-features/ceruden-studio-dark.png" />
    <img src="docs/assets/readme-features/ceruden-studio.png" alt="Ceruden Studio inspecting a live app with spacing and color controls" width="100%" />
  </picture>
</td>
</tr>
<tr>
<td width="44%" valign="middle">

### Canvas

Sketch four directions side by side before there is a repo, a folder or a dev server. Compare them at real screen sizes, then promote the winner into a real project.

</td>
<td width="56%">
  <img src="docs/assets/readme-features/ceruden-blank-canvas.png" alt="Ceruden Canvas showing four layout directions side by side" width="100%" />
</td>
</tr>
<tr>
<td width="44%" valign="middle">

### Review

Draw a box on a screenshot, a diff or a plan and leave a note. The agent gets exactly the pixels you mean, so feedback lands the first time.

</td>
<td width="56%">
  <img src="docs/assets/readme-features/ceruden-artifacts-genui.png" alt="A screenshot with numbered review notes pinned to regions" width="100%" />
</td>
</tr>
<tr>
<td width="44%" valign="middle">

### Agents

Run several coding agents in parallel, each in its own worktree. See every step, steer any one of them, and send the same brief to more than one to compare results.

</td>
<td width="56%">
  <img src="docs/assets/readme-features/ceruden-harness-hud.png" alt="The agents panel with a tree of workers, a reviewer note and an accept or reject change card" width="100%" />
</td>
</tr>
</table>

## Wherever you are

- **Start from Slack.** Mention a companion in any thread. It reads the conversation and replies with a pull request.
- **Approve from your phone.** The mobile app pairs end to end encrypted with your laptop, so you can review on the train and merge from the couch.
- **Keep going while you sleep.** Hand a big job to the den before you log off. It splits the work up and checks the result at every screen size.

## Meet the den

Every agent gets a face. Twenty companions, one per bot, so you can tell who is doing what at a glance, on desktop and on your phone.

<p align="center">
  <img src="docs/assets/readme-features/ceruden-den-companions.png" alt="The twenty Ceruden companions" width="720" />
</p>

## Yours, locally

- **Your code stays on your machine.** Bring your own agents and keys. Nothing is collected, and nothing trains on your work.
- **Encrypted phone link.** Your phone and laptop talk end to end, so no one in the middle can read it.
- **Secret catcher.** Paste an API key by accident and Ceruden spots it before it goes anywhere.
- **No telemetry.** No account, no tracking and no cookies, in the app or on the website.

Ceruden works with any coding agent that runs in a terminal or speaks ACP, including models you run yourself.

## Install

**Homebrew (macOS)**

```bash
brew install --cask eoinforker/ceruden/ceruden
```

**Direct download**

[macOS Apple Silicon](https://github.com/eoinforker/ceruden/releases/latest/download/ceruden-macos-arm64.dmg) · [macOS Intel](https://github.com/eoinforker/ceruden/releases/latest/download/ceruden-macos-x64.dmg) · [Windows](https://github.com/eoinforker/ceruden/releases/latest/download/ceruden-windows-setup.exe) · [Linux AppImage](https://github.com/eoinforker/ceruden/releases/latest/download/ceruden-linux.AppImage)

Once installed, the `ceru` command drives Ceruden from any terminal. Run `ceru --help` to see what it can do.

**Build from source**

Requires Node.js 24 and pnpm 12.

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
