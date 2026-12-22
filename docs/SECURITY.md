# Perient Security & Privacy Policy

Security policy, vulnerability disclosure process, threat model, and license boundaries for **Perient** (`https://github.com/eoinforker/ceruden`).

---

## Supported Versions

Security fixes are released on the latest `main` build and the most recent desktop and mobile releases:

| Target                                             | Supported                         |
| -------------------------------------------------- | --------------------------------- |
| Desktop (`v0.x` latest on `eoinforker/ceruden`)    | Yes                               |
| Mobile (`mobile/`, latest TestFlight / Play build) | Yes                               |
| Archived branches (`voveo-omp`, `companion-gui`)   | Security backports not guaranteed |

---

## Reporting a Vulnerability

**Do not open public GitHub issues, discussions, or pull requests for suspected security vulnerabilities.**

Report vulnerabilities privately through **GitHub Private Vulnerability Reporting** on the repository's **Security** tab:

- **Direct advisory form:** <https://github.com/eoinforker/ceruden/security/advisories/new>
- **Security overview:** <https://github.com/eoinforker/ceruden/security>

### What to Include

- Affected Perient version, commit SHA (if built from source), and OS / device architecture.
- Affected subsystem or file path (for example: MCP registry guard, Over-the-Shoulder server, chat import archive parser, Studio CSS bridge, or packaging/updater).
- Step-by-step reproduction instructions or a minimal proof of concept.
- Security impact assessment and any suggested remediation.

### Response & Coordinated Disclosure

- **Acknowledgement:** Target within **3 business days** inside the private GitHub Security Advisory thread.
- **Triage & Fix:** We validate impact, develop a fix privately on the advisory's temporary fork, and prepare a patched release.
- **Disclosure:** Once a fix ships, we publish the GitHub Security Advisory (requesting a CVE when warranted) and credit reporters who wish to be named.

---

## Threat Model & Built-In Defenses

Perient orchestrates local AI coding agents, terminals, embedded browser previews, MCP tools, and optional phone companions. Its security model assumes **untrusted external inputs** (web pages in the browser pane, third-party MCP registry entries, imported chat archives, SARIF reports, and remote share viewers) must never silently escalate to local code execution, secret exfiltration, or lateral network access.

### 1. Local-First Execution & Zero Telemetry by Default

- **Data stays local:** Source workspaces, transcripts, design baselines (`.perient/baseline-scan.json`, with transparent read fallback from legacy `.voveo/baseline-scan.json`), and imported chat stores (`<userData>/imported-chats/`, created with `0o700` directory and `0o600` file permissions) remain strictly on the user's machine.
- **Keychain & process isolation:** Desktop bundle identity `dev.perient.app` isolates OS Keychain / Electron `safeStorage` entries from upstream installations. File imports select files only through the main-process OS picker (`showSingleFlightOpenDialog`), never arbitrary renderer-supplied paths. Atomic JSON writes (`atomicWriteJson`) use `0o600` exclusive temp files (`wx`) and refuse to overwrite symlinks or non-regular files.
- **Zero default telemetry or third-party cloud beacons:**
  - Production builds ship with no analytics write key (`CERUDEN_POSTHOG_WRITE_KEY` unset), blank feedback endpoints (`FEEDBACK_API_URL`, `EXPO_PUBLIC_PERIENT_FEEDBACK_URL`), and unset cloud service origins (`PERIENT_CLOUD_LOGIN_URL`, `PERIENT_CLOUD_RELAY_URL`, `PERIENT_PUSH_GATEWAY_URL`, `PERIENT_ARTIFACTS_API_URL`, `PERIENT_CONNECTOR_URL`, `PERIENT_PLUGIN_STATS_URL`, `PERIENT_PLUGIN_KILL_LIST_URL`).
  - Telemetry consent (`src/main/telemetry/consent.ts`) fails closed and is unconditionally disabled whenever `DO_NOT_TRACK=1`, `CERUDEN_TELEMETRY_DISABLED=1`, CI environment markers, or managed disable policies are present.
  - The mobile app privacy manifest (`mobile/app.json`) declares `NSPrivacyTracking: false`, `NSPrivacyTrackingDomains: []`, and `NSPrivacyCollectedDataTypes: []`.

### 2. Strict MCP `Official` vs `Community` Verification & Execution Guard

- **Main-process registry queries:** Official MCP Registry searches (`https://registry.modelcontextprotocol.io/v0.1/servers`) run solely through main-process RPC (`mcpServers.searchRegistry`).
- **Anti-spoofing domain verification (`src/main/mcp-servers/mcp-registry-trust.ts`):**
  - An entry receives the **`Official`** badge only when registry metadata reports `io.modelcontextprotocol.registry/official.status === 'active'` **and** its reverse-DNS namespace matches **every** declared remote endpoint host (or repository host when no remotes exist), preventing a matching secondary remote or repo URL from masking an unrelated install endpoint.
  - Multi-tenant hosting, code-hosting, aggregator, and tunnel suffixes (`github.io`, `github.com`, `gitlab.io`, `workers.dev`, `pages.dev`, `vercel.app`, `netlify.app`, `fly.dev`, `onrender.com`, `railway.app`, `ngrok.*`, `trycloudflare.com`, `ts.net`, etc. — including `io.github.*`) and bare multi-label public suffixes (`co.uk`, `com.au`, `co.jp`, etc.) are permanently disqualified from `Official` and downgraded to **`Community`**.
- **Explicit local execution confirmation:** Any local `stdio` MCP server (`npx` / `uvx`) requires explicit user confirmation showing the exact command, arguments, registry ID/host, and required environment variables (blocking blank required env submissions) before spawning.

### 3. DNS / SSRF, Archive / ZIP-Bomb, Secret-Scrubbing & Pasted-Key Guards

- **DNS & SSRF protection (`src/main/mcp-servers/mcp-registry-install-guard.ts`):**
  - Enforces `https:` only (`<= 2048` chars), rejects embedded `user:pass@` credentials, control characters, `{template}` placeholders, redirects, non-public IP literals, and private hostnames/suffixes (`.localhost`, `.local`, `.internal`, `.home.arpa`, `.localdomain`).
  - Resolves DNS before installation (10-second timeout) and rejects any host resolving to loopback, link-local, or private IP addresses (skipping local DNS only when strictly routed through an explicit system/env proxy).
  - Local open-weight runner probing (`src/main/perient/open-weight-runners.ts`) is restricted strictly to loopback endpoints (`ollama`, `lmstudio`, `vllm`, `llama-cpp`) and scrubs probed model names against secret patterns.
  - Workspace design and security scanners (`src/main/perient/design/`, `src/main/perient/security/contained-fs.ts`) resolve canonical realpaths and reject out-of-workspace path traversal and symlink escapes.
  - Perient Studio sanitizes injected CSS selectors and declarations, restricts swatch previews to `background-color` (blocking `url()` fetches), and limits inline text editing to safe leaf text nodes.
- **ZIP-bomb & archive intake protection (`src/main/imported-chats/archive.ts`, `src/shared/imported-chats/types.ts`):**
  - Streaming `fflate` decompression with extension allowlisting (`.json`, `.jsonl`, `.md`, `.html`, `.txt`), skipping `__MACOSX/` and `._*` entries.
  - Rejects `..` path traversal, backslashes, absolute paths, Windows drive letters, NUL bytes, and non-regular files.
  - Enforces hard bounds (`IMPORTED_CHAT_LIMITS`): `250 MiB` archive file, `100 MiB` per member, `200 MiB` aggregate uncompressed, `100 MiB` queued buffer, `500` parsed entries (`50,000` raw entries), `5,000` conversations, `4 MiB` per chat, `20,000` messages per chat, and `10 MiB` paste cap.
  - Gemini Takeout HTML parsing uses bounded linear-time tag stripping (ReDoS-safe, zero DOM or script execution).
- **Secret scrubbing & workspace hygiene (`src/main/perient/security/`):**
  - `scrub-and-guards.ts` and `privacy-scrub.ts` strip NUL bytes and surrogate splits before matching credential patterns (PEM private keys, AWS `AKIA`/`ASIA`, GitHub/GitLab/Stripe/Google/Slack/npm/PyPI/HuggingFace tokens, Bearer/Basic auth, URLs with embedded credentials, API-key headers) and guard against prototype pollution (`__proto__`, `constructor`, `prototype`).
  - `hygiene-secrets.ts` performs read-only, zero-network scans for hardcoded credentials and verifies `.gitignore` coverage plus `0600` permissions on `.env`, `.perient/` (`.perient/pairing.json`, `.perient-pairing`, `.perient/security/`), and legacy `.voveo/` state.
  - SARIF 2.1.0 imports (`sarif-import-load.ts`, `sarif-markdown.ts`) contain reads inside the workspace security directory, scrub secrets, and escape Markdown/CR injection.
- **Pasted API-key protection (`src/renderer/src/components/native-chat/composer/pasted-secret-guard.ts`):**
  - Detects high-confidence credentials pasted into the desktop chat composer (Anthropic/OpenAI/Google/GitHub/Slack/PEM keys and `NAME=value` secret assignments while excluding public frontend prefixes `VITE_*`, `NEXT_PUBLIC_*`, `EXPO_PUBLIC_*`, `PUBLIC_*`).
  - Displays a non-blocking inline warning with one-click **`Redact in draft`** (`<REDACTED_KEY_KIND>`) or **`Keep anyway`** (plus `Cmd/Ctrl+Shift+V` paste bypass) so secrets are not accidentally sent to model providers.

### 4. Over-the-Shoulder Share Guarantees (`src/main/perient/shoulder/`)

Perient's clean-room MIT ephemeral share server enforces defense in depth:

- **Loopback-only default:** Binds strictly to `127.0.0.1` (`DEFAULT_SHOULDER_HOST`) on an ephemeral port and refuses non-loopback bind addresses unless `allowNonLoopback: true` is explicitly configured.
- **Scoped tokens & constant-time auth:** Generates separate 18-byte (24-char base64url) cryptographically random `read` and `write` tokens per session, stores only per-registry keyed HMAC digests, verifies with constant-time comparison, and re-checks session liveness before mutations (TOCTOU defense).
- **Host & CSRF protection (`request-guards.ts`):** Strict `Host` header allowlist (bound host/port plus explicit `allowedHosts` for Tailscale MagicDNS), `Sec-Fetch-Site` check (`same-origin` or `none` only), strict `Origin` matching (rejects `null`, userinfo, and cross-origin mutations), origin-form request-target validation, `Content-Type` enforcement, and bounded request bodies (`256 KiB` default, `16 MiB` hard ceiling).
- **Hardened headers (`http-codec.ts`):** Every response sets `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, and `Referrer-Policy: no-referrer`, and strips prototype-pollution keys from JSON payloads.
- **TTL, instant revoke & owned-target isolation (`session-registry.ts`):** Default `30 min` TTL (`24 h` hard max), instant revocation, `15 min` orphan grace sweep, and strict owned-target accounting so a guest can close only targets opened by their own session (and orphaned targets are cleaned up automatically on expiry/quit).
- **Bounded redacted audit ring (`audit-ring.ts`):** Fixed-size ring buffer (`200` default, `10,000` hard cap) with a separate `50`-entry ring for read-only `403` denials so denied-write floods cannot evict authorized audit history. Active literal, URL-encoded, and HMAC-matched scrubbing replaces any leaked token with `<token>`.

### 5. Bot Governance & Permission Boundaries

- `design-review` bot defaults to `permissionMode: 'ask'` (the strictest `AgentChatPermissionMode`), requiring explicit human approval before shell execution.
- Capability-locked per-run overrides (`src/shared/perient/bots/`) prevent callers or child runs from widening tools, connectors, memory, or budget caps; daily USD soft-gate accounting uses overflow-safe `BigInt` micro-dollars; and `QuietOutcomeGuard` fails closed whenever side-effecting tool calls occur.

### 6. Copyleft SPDX Scanning & Third-Party License Boundaries

- **Automated copyleft scanner (`src/main/perient/security/hygiene-licenses.ts`):** Parses `package.json` SPDX expressions during workspace hygiene audits:
  - **`fail`:** Strong copyleft declarations (`AGPL-*`, `GPL-*`, including conjunctive `AND` terms or `OR` expressions where every branch is strong copyleft).
  - **`warn`:** Weak copyleft (`LGPL-*`) or disjunctive dual licenses containing a permissive `OR` branch (`MIT OR GPL-3.0-only`, `Apache-2.0 OR AGPL-3.0-only`) until permissive election is confirmed.
  - **`pass`:** Permissive licenses (`MIT`, `Apache-2.0`, `BSD-3-Clause`, `MPL-2.0`, etc.).
- **Repository license & clean-room boundaries:**
  - Perient `main` is **MIT** ([`LICENSE`](../LICENSE)) with verbatim third-party license notices retained under `resources/licenses/`.
  - **Apache-2.0** adaptations (Studio, craft rulebooks, design-system schema, and Paper/Moss theme presets) retain Apache-2.0 terms, carry prominent change notices, and strip upstream trademarks per Apache-2.0 §6.
  - **BSD-3-Clause** and **CC0 1.0 Universal** (Notionists avatar portraits) retain their original license terms.
  - **MIT source-only** adaptations exclude all upstream trademarks, wordmarks, logos, icons, and official domains.
  - **Concepts-only exclusions (zero code, prompts, skills, schemas, or assets copied):** Strong-copyleft (`AGPL-3.0-only`, `GPL-*`) projects, `MPL-2.0` design tools, and unlicensed / all-rights-reserved references are never bundled into Perient (`src/main/perient/shoulder/` is a 100% original clean-room MIT implementation, and hosted remote MCP entries are user-initiated HTTPS endpoints with zero copied assets or affiliation).
  - See [`docs/PERIENT.md`](./PERIENT.md#credits--licenses) for the complete third-party attribution table.
