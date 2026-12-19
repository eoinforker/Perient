# Ceruden

**Design on your real app. Run your army of agents.**

Ceruden (`ceruden.com`, `ceruden://`) is an open-source (MIT) Design Engineering ADE built on Orca, guided by **Cerufox**. Inspect live apps with pixel rulers and Before/After diffs, ideate on zero-folder Blank Canvas artboards, orchestrate multi-model swarms through the Harness HUD, manage 20 transparent Cerufox bot companions in synced folders, and ship from anywhere with E2EE Ceruden Cloud & Mobile.

- MIT open source · Bring any coding agent · Desktop, Cloud & Mobile · Zero telemetry
- Website: https://ceruden.com
- Agent index: [llms.txt](./llms.txt)
- Source: https://github.com/eoinforker/ceruden

---

## Five Workstation Modes

### 01 / Ceruden Studio
Inspect and refine your real running application side by side with your coding agents:
- **Direct Visual Editing:** 36 curated CSS properties, inline text edits, direct CSS/Tailwind source writeback, and non-git turn snapshots.
- **Rulers, Guides & Viewport Auto-Check:** CSS-pixel rulers, draggable alignment guides, and automated `1440 / 820 / 390` layout checks flagging `off-frame`, `clipped`, and `overlap` defects before an agent declares victory.
- **Before / After Visual Slider:** Drag across live visual state diffs and verify W3C DTCG tokens + WCAG AA/AAA contrast ratios.
- **5-Lane Critique Theater:** Coordinated feedback across `Designer`, `Critic`, `Brand`, `A11y`, and `Copy`.

### 02 / Ceruden Blank Canvas
Start designing without creating a git repo, folder, or dev server first:
- Infinite dot-grid multi-artboard ideation for exploring multiple visual directions side by side.
- Export crisp `1x / 2x / 3x` PNG or PDF assets.
- Click **Promote to Vite** to scaffold the winning artboard straight into a real repository connected to Ceruden Studio.

### 03 / Ceruden Harness HUD
Expose deep multi-agent harness transparency graphically:
- **`omp` Agent Hub Tree (`Alt+A`):** Inspect subagent transcripts, steer, revive, or stop individual workers without aborting the parent thread.
- **Advisor Margin Notes:** Second-model reviewer commentary tucked cleanly beside active turns.
- **`Shift`-Click Multi-Model Fan-Out:** Race Claude Code, Codex, and Gemini CLI across parallel worktrees on the same brief.
- **`ast_edit` Accept Cards:** Review staged atomic tree-sitter codemods and apply or revert in one click.

### 04 / Cerufox Bots & Folders
Deploy autonomous teammates with strict safety guardrails:
- **20 Transparent Cerufox Den Companions (`A1`–`T1`):** Thick-outline flat-cel transparent WebP stickers with automatic dark-mode die-cut rims.
- **Synced Desktop & Mobile Folders:** Organize bots (`Design Reviews`, `Release & QA`, `Overnight Sweeps`) consistently on macOS and iPhone.
- **Slack `@Ceruden` Mentions:** Trigger bots directly from Slack threads and receive visually verified pull requests.
- **Built-in Guardrails:** `permissionMode: ask` default, soft-gate daily USD spend budgets, `VisualCheckGate (seenByModel)`, and `nothing_to_do` quiet-run contracts.

### 05 / Ceruden Cloud & Mobile
Stay in flow even when your laptop lid is shut:
- **Ceruden Cloud Sandboxes:** Optional laptop-closed execution speaking the exact same `libsodium` zero-knowledge E2EE protocol as desktop.
- **Ceruden Mobile:** iPhone/Android companion paired over `ceruden://pair` with offline-first `Settle`, `Snooze`, and 5-second `Undo` triage plus `<22h/day` laptop-quiet learning.
- **1-Click Tailscale Serve:** Encrypted tailnet HTTPS access with zero third-party cloud relay required.
- **Over-the-Shoulder Share:** Ephemeral read-only or guided sessions (`15m` / `1h` / `4h` TTL, instant revoke, redacted audit log) with live multiplayer presence.

---

## Honest Comparison

| Capability | Ceruden | Orca | T3 Code | Antigravity | Gui | omp | Paradev / Paseo |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Live App Visual Studio (rulers, 1440/820/390, Before/After, Critique) | Full Studio (36 props, DTCG/AAA, rulers, Before/After) | Grab & markup | Element picker & SnapShots | Browser agent check | Live edit, rulers & Before/After | Headless eval | Preview links only |
| Zero-Folder Blank Canvas + Promote to Vite | Included | Repo required | Scratch chat | Artifact mockups | Blank Canvas | CLI workspace | Repo / task queue |
| Harness HUD (`omp` Tree, Advisor, `Shift`-Fan-Out, `ast_edit`) | Visual HUD | ACP chat | `Shift`-click fan-out | Subagent checklists | External bridge | Native TUI harness | Parallel workers |
| Review Artifacts (Region Comments + Inline GenUI) | Included | Page markup | Inline diff notes | Artifacts & region pins | Frame notes | `/annotate` TUI | PR review view |
| Bots, Synced Folders, Slack & Guardrails | 20 Cerufox Bots + folders + budgets/gates | Bots & folders | None | Scheduled triggers | Single resident agent | Subagent swarms | Async cloud tasks |
| E2EE Mobile + Tailscale + Cloud Sandboxes | All three (E2EE) | E2EE mobile (local host) | Native mobile (broker) | Cloud VM (no mobile) | Desktop / web | SSH / `/collab` | Cloud / mobile web |
| Open Source (MIT) · BYO Model · Zero Telemetry | MIT · Zero telemetry | MIT · BYO | MIT · Multi-harness | Proprietary | Proprietary | Open source | Hosted / proprietary |

---

## Atmospheres & Accessibility

- **Daylight (Default):** Warm stone paper (`#f4f3ef`), crisp `#ffffff` frames, `1px` `#e5e3dc` borders, and WCAG AAA Deep Cerulean (`#0F4F78`, `8.6:1` on white) paired with Fox-Ember accents.
- **Obsidian (Dark):** Deep architectural obsidian (`#0a0b0d`) with warm Hazel undertones (`#141210`) and WCAG AAA Sky Cerulean (`#7CD0FF`, `11.9:1` on ground).

---

## Install

### macOS (Homebrew)
```bash
brew install --cask eoinforker/ceruden/ceruden
open -a Ceruden
```

### Ceruden CLI & Layout Guard
```bash
ceruden inspect --fail-on-problems
ceruden tailscale start --serve
```

### Build from Source (Node 24 + pnpm 12)
```bash
git clone https://github.com/eoinforker/ceruden.git ceruden
cd ceruden
pnpm install
pnpm dev
```

---

## Plugins Directory (1,303+ Compatible)

Browse the live [Ceruden Plugins Directory](./plugins.html) covering all **46 Official** and **1,257 Community** plugins from `stablyai/orca-plugins` and `stablyai/orca-community-plugins`—plus Ceruden's 6 built-in Signature Themes (`Daylight`, `Hazel`, `North`, `Wisteria`, `Paper`, `Moss`). Every plugin supports 1-click installation via `ceruden://plugins/<publisher.id>?catalog=<official|community>` or `ceruden plugin install <publisher.id>`.

---

## Independence & Attribution

Ceruden is an independent, unofficial open-source project built on `stablyai/orca` (MIT). It is not affiliated with, endorsed by, or maintained by Stably Inc., T3 Tools Inc., Google, Gui, Paradev, or Paseo. No trackers, no cookies, MIT License.
