# Cerufox Production Release Checklist

Operational launch runbook for shipping **Cerufox** (`eoinforker/Cerufox`) to 10,000+ users across macOS, Windows, Linux, iOS, Android, and Cloudflare Workers.

> **Repository root policy:** Root entries are allowlisted by `.github/scripts/check-root-directory-entries.mjs`. Keep release and security runbooks under `docs/`.

---

## 1. Required Human Credentials & GitHub Secrets

Configure these secrets in **`eoinforker/Cerufox` → Settings → Secrets and variables → Actions** before dispatching a signed build of [`.github/workflows/perient-release.yml`](../.github/workflows/perient-release.yml).

### macOS Signing & Notarization (`build-macos` on `macos-14` arm64 & `macos-15-intel` x64)

| Secret                | Value                                               | Notes                                                                                                                             |
| --------------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `PERIENT_MAC_TEAM_ID` | 10-char Apple Developer Team ID                     | Enforced by `config/electron-builder.config.cjs` (fail-closed unless `PERIENT_ALLOW_UNSIGNED=1`). Also passed as `APPLE_TEAM_ID`. |
| `CSC_LINK`            | Base64-encoded **Developer ID Application** `.p12`  | Export from Keychain Access with private key, then run `base64 -i developer-id-application.p12 \| tr -d '\n'`.                    |
| `CSC_KEY_PASSWORD`    | Password protecting the `.p12` export               | Never echo or commit.                                                                                                             |
| `APPLE_API_KEY`       | App Store Connect API `.p8` key (raw PEM or base64) | Workflow writes `$RUNNER_TEMP/AuthKey.p8` with `umask 077` / `0600` and deletes it in `if: always()`.                             |
| `APPLE_API_KEY_ID`    | 10-char App Store Connect Key ID                    | Key role: `Developer` or `App Manager` (sufficient for `notarytool`).                                                             |
| `APPLE_API_ISSUER`    | App Store Connect Issuer UUID                       | Found under Users and Access → Integrations → App Store Connect API.                                                              |

### Windows Code Signing (`build-windows` on `windows-latest` x64)

- **Direct PKCS#12 CSC path (wired in `.github/workflows/perient-release.yml` today):**
  | Secret                 | Value                                                 | Notes                                                                                                  |
  | ---------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
  | `WIN_CSC_LINK`         | Base64-encoded Authenticode `.pfx`/`.p12` certificate | Prefer EV or established-reputation OV cert; validated before packaging when `allow_unsigned != true`. |
  | `WIN_CSC_KEY_PASSWORD` | Password protecting `WIN_CSC_LINK`                    | Never echo or commit.                                                                                  |
- **Azure Trusted Signing (recommended before scaling past 10,000 Windows downloads):**
  - Eliminates SmartScreen "Unknown publisher" friction without shipping hardware HSM tokens.
  - Provision an Azure Trusted Signing account + **Public Trust** certificate profile, bind a GitHub OIDC federated credential (`AZURE_TENANT_ID`, `AZURE_CLIENT_ID`, `AZURE_SUBSCRIPTION_ID`, Trusted Signing endpoint, account name, and certificate profile name), and gate the signing job behind a protected `windows-signing` GitHub Environment requiring human approval.
  - Sign inner `.exe`/`.dll`/`.node` binaries, the NSIS uninstaller, and `cerufox-windows-setup.exe`, then verify on Windows:
    ```powershell
    signtool verify /pa /v dist\cerufox-windows-setup.exe
    Get-AuthenticodeSignature dist\cerufox-windows-setup.exe | Format-List Status, SignerCertificate, TimeStamperCertificate
    ```

### macOS Gatekeeper & Notarization Verification (Required Before Publishing Draft)

Download both `cerufox-macos-arm64.dmg` and `cerufox-macos-x64.dmg` from the draft release on a clean macOS machine and verify:

```bash
for dmg in cerufox-macos-arm64.dmg cerufox-macos-x64.dmg; do
  echo "=== Verifying $dmg ==="
  mount_point="$(mktemp -d /tmp/perient-verify.XXXXXX)"
  hdiutil attach "$dmg" -mountpoint "$mount_point" -nobrowse -readonly
  codesign --verify --deep --strict --verbose=4 "$mount_point/Cerufox.app"
  codesign -dv --verbose=4 "$mount_point/Cerufox.app" 2>&1 \
    | grep -E 'Identifier=|TeamIdentifier=|Authority=|Runtime Version='
  spctl --assess --type execute --verbose=4 "$mount_point/Cerufox.app"
  xcrun stapler validate "$mount_point/Cerufox.app"
  xcrun stapler validate "$dmg"
  hdiutil detach "$mount_point"
  rmdir "$mount_point"
done
```

Pass criteria:

- `Identifier=dev.perient.app`, `TeamIdentifier=<your-10-char-team-id>`, hardened runtime present.
- `spctl --assess` prints `accepted` with `source=Notarized Developer ID`.
- `xcrun stapler validate` prints `The validate action worked!` for both `Cerufox.app` and the `.dmg`.

---

## 2. Cutting `v0.1.0` & Updating Homebrew Cask

### 2.1 Pre-Tag Preflight Gate (Node 24, Clean `main`)

```bash
pnpm install --frozen-lockfile
pnpm tc:node
pnpm tc:cli
pnpm tc:web
pnpm --dir mobile typecheck
pnpm build:mobile-web
pnpm build:cli
pnpm verify:cli-bin
pnpm verify:rpc-params-catalog
pnpm verify:bundled-skill-guides
pnpm verify:skill-bundle-manifest
```

### 2.2 Trigger `.github/workflows/perient-release.yml`

1. Bump `"version"` in `package.json` to `0.1.0` and merge to `main`.
2. Push an annotated tag (always fail-closed signed) or run `workflow_dispatch` with `release_tag=v0.1.0` and `allow_unsigned=false`:
   ```bash
   git tag -a v0.1.0 -m "Release v0.1.0"
   git push origin v0.1.0
   ```
   > Use `allow_unsigned=true` **only** via manual `workflow_dispatch` for internal alpha smoke builds; never publish an unsigned release as `latest`.
3. Confirm all 4 build jobs (`build-macos` arm64, `build-macos` x64, `build-windows` x64, `build-linux` x64) and `publish-draft-release` succeed and attach every expected asset to the **draft** GitHub Release on `eoinforker/Cerufox`:
   - **macOS:** `cerufox-macos-arm64.dmg`, `cerufox-macos-arm64.dmg.blockmap`, `cerufox-macos-arm64.zip`, `cerufox-macos-arm64.zip.blockmap`, `cerufox-macos-x64.dmg`, `cerufox-macos-x64.dmg.blockmap`, `cerufox-macos-x64.zip`, `cerufox-macos-x64.zip.blockmap`, merged `latest-mac.yml`
   - **Windows:** `cerufox-windows-setup.exe`, `cerufox-windows-setup.exe.blockmap`, `latest.yml`
   - **Linux:** `cerufox-linux.AppImage`, `perient_0.1.0_amd64.deb`, `perient-0.1.0.x86_64.rpm`, `latest-linux.yml`
   - **Checksums:** `SHA256SUMS.txt`

### 2.3 Verify Auto-Updater Feed & Publish Release

1. Inspect `latest-mac.yml` (must list both `cerufox-macos-arm64.zip` and `cerufox-macos-x64.zip` with matching `version` and `minimumSystemVersion`), `latest.yml` (must reference `cerufox-windows-setup.exe`), and `latest-linux.yml` (must reference `cerufox-linux.AppImage`).
2. Complete the Gatekeeper / Authenticode checks from Section 1, then mark the `v0.1.0` draft release **Published** (and set as **Latest release**) on `eoinforker/Cerufox`.
3. Verify the live updater endpoints (`src/main/updater/releases/updater-latest-stable-release.ts` resolves `/releases/latest` redirect and probes each platform manifest):
   ```bash
   # Must 302 -> https://github.com/eoinforker/Cerufox/releases/tag/v0.1.0
   curl -fsSI https://github.com/eoinforker/Cerufox/releases/latest | grep -i '^location:'

   for manifest in latest-mac.yml latest.yml latest-linux.yml SHA256SUMS.txt; do
     echo "=== $manifest ==="
     curl -fsSL "https://github.com/eoinforker/Cerufox/releases/download/v0.1.0/$manifest" | head -n 25
   done
   ```

### 2.4 Update Homebrew Cask ([`Casks/perient.rb`](../Casks/perient.rb))

`Casks/perient.rb` ships with placeholder `sha256 :no_check` until `v0.1.0` is published. Immediately after publishing `v0.1.0`:

1. Extract the exact SHA-256 digests for `cerufox-macos-arm64.dmg` and `cerufox-macos-x64.dmg` from `SHA256SUMS.txt`:
   ```bash
   curl -fsSL https://github.com/eoinforker/Cerufox/releases/download/v0.1.0/SHA256SUMS.txt \
     | grep 'cerufox-macos-.*\.dmg$'
   ```
2. Replace `sha256 :no_check` in `Casks/perient.rb` with:
   ```ruby
   sha256 arm:   "<arm64-dmg-sha256>",
          intel: "<x64-dmg-sha256>"
   ```
3. Audit and test install on macOS (verifying `Cerufox.app` and the symlinked `perient` CLI binary at `#{appdir}/Cerufox.app/Contents/Resources/bin/perient`):
   ```bash
   brew style Casks/perient.rb
   brew audit --cask --online Casks/perient.rb
   brew install --cask ./Casks/perient.rb
   which perient && perient --version
   ```

### 2.5 Live Auto-Update Rehearsal (`v0.1.0` → `v0.1.1`)

Run this drill on clean hardware **before** public announcement:

1. Install signed `v0.1.0` on macOS arm64, macOS x64, Windows x64, and Linux x64 AppImage.
2. Open a workspace, grant macOS folder access, save a credential in Keychain/`safeStorage`, and note the installed version.
3. Cut and publish signed patch tag `v0.1.1` through `.github/workflows/perient-release.yml`.
4. Trigger **Check for Updates** inside `v0.1.0` on every OS and confirm:
   - Update downloads from `eoinforker/Cerufox`, verifies signature & SHA-512, installs, and relaunches into `v0.1.1`.
   - macOS retains TCC folder grants and Keychain `safeStorage` entries under `dev.perient.app` without re-prompting.
   - Daemon protocol compatibility guard (`PROTOCOL_VERSION`) does not stall or corrupt an active session.

---

## 3. Cloudflare Workers Deployment

### 3.1 API Token Permissions

Create a scoped Cloudflare API Token (store only in CI / local secret manager, never in git):

- **Required for Workers Static Assets upload:** `Account → Workers Scripts: Edit`
  - Read-only tokens fail during upload with `HTTP 403 No access to the specified resource`.
- **Required when binding a custom domain via CLI/Terraform:** `Zone → DNS: Edit`, `Zone → Workers Routes: Edit` (for the target zone).

### 3.2 Static Marketing Site (`perient-site` from [`cloud/apps/web/`](../cloud/apps/web/README.md))

`cloud/apps/web/` is a zero-dependency static bundle (`index.html`, `styles.css`, `app.js`, `favicon.svg`, `assets/*.webp`, `assets/og-perient.png`, `_headers`, `index.md`, `llms.txt`). Keep Cloudflare config files, `node_modules`, and account IDs **outside** `cloud/apps/web/`.

1. Stage a minimal deploy config (e.g. outside the asset directory) for `cf` CLI `1.2+`:
   ```ts
   import { defineConfig } from 'cf/config'

   export default defineConfig({
     name: 'perient-site',
     compatibilityDate: '2026-12-18',
     workersDev: true,
     assets: {
       htmlHandling: 'auto-trailing-slash',
       notFoundHandling: 'none'
     },
     observability: { enabled: true, traces: { enabled: true } }
   })
   ```
2. Run a dry-run, then deploy with the positional asset directory:
   ```bash
   cf deploy ./cloud/apps/web --dry-run
   cf deploy ./cloud/apps/web --message "Deploy Cerufox marketing site"
   ```
3. Bind your production custom domain in **Cloudflare Dashboard → Workers & Pages → `perient-site` → Settings → Domains & Routes → Add Custom Domain** (ensure SSL/TLS mode is **Full (strict)**; optionally disable `workersDev` once the custom domain is live).
4. Verify live HTTP status, strict `_headers` CSP, OG card, and agent-readable endpoints:
   ```bash
   SITE_URL="https://<your-domain>"
   curl -fsSI "$SITE_URL/" \
     | grep -iE 'HTTP/|content-security-policy|x-frame-options|x-content-type-options|strict-transport-security'
   curl -fsSI "$SITE_URL/index.md" | grep -iE 'HTTP/|content-type'
   curl -fsSI "$SITE_URL/llms.txt" | grep -iE 'HTTP/|content-type'
   curl -fsSI "$SITE_URL/assets/og-perient.png" | grep -iE 'HTTP/|content-type'
   ```

### 3.3 Optional Interactive Fixture Preview (`perient-preview`) & Access Gating

If deploying a code-split interactive fixture preview Worker (`name: 'perient-preview'`):

- Verify every single asset is `< 25 MiB` (Workers Static Assets per-file limit), strip all `.map` sourcemaps, and run a secret/path hygiene grep before upload.
- Run `cf deploy ./dist --dry-run` before uploading.
- **Gate with Cloudflare Access (recommended for staging/preview):**
  - `workersDev: true` endpoints are publicly reachable by default.
  - Set `workersDev: false` and attach a staging custom domain (e.g. `preview.<your-domain>`), then create a **Cloudflare Zero Trust → Access → Applications (Self-Hosted)** policy restricting access to approved emails or GitHub organization members.

---

## 4. Remote / Mobile Transport Strategy

### 4.1 v1 Launch Default: Zero-Cost LAN + Tailscale Serve (Recommended for 10,000 Users)

Cerufox ships **cloud-decoupled by default** with zero recurring relay bills and zero central bottleneck:

- **Same Wi-Fi / LAN:** Desktop serves the mobile WebSocket RPC endpoint locally on port `6768` (`ws://<desktop-lan-ip>:6768`), paired via QR (`perient://` or `ceruden://` scheme) using X25519 key exchange and per-device tokens.
- **Off-LAN / Cellular / Travel:** Users toggle **Tailscale Serve** in **Settings → Remote & Sharing** (`src/main/perient/tailscale-serve.ts`), exposing their local desktop over end-to-end WireGuard HTTPS (`https://<machine>.<tailnet>.ts.net`) with automatic root-holder conflict detection and cleanup on app quit.
- **Ephemeral Guest Sharing:** **Over-the-Shoulder Share** (`src/main/perient/shoulder/`) binds to `127.0.0.1` by default, provides separate read-only and read-write tokens with instant revoke + TTL, and can be shared over Tailscale only when explicitly opted in.

### 4.2 Optional Self-Hosted `cloud/` Stack (Only If Operating Managed Relay / Push)

All upstream cloud URLs are removed from default Cerufox builds so clients never contact third-party infrastructure unless explicitly configured.

#### Client Override Environment Variables (Desktop & Mobile)

| Variable                           | Target Service                                                                                                                                                                                                                                                                                                                                                                                           | v1 Default                   |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| `PERIENT_CLOUD_LOGIN_URL`          | Cloud sign-in / auth API base origin (also supports fine-grained `PERIENT_CLOUD_AUTH_URL`, `PERIENT_CLOUD_AUTHORIZE_URL`, `PERIENT_CLOUD_SESSION_URL`, `PERIENT_CLOUD_REFRESH_URL`, `PERIENT_CLOUD_CAPABILITIES_URL`, `PERIENT_CLOUD_PROFILE_URL`, `PERIENT_CLOUD_ORG_URL`, `PERIENT_CLOUD_LOGOUT_URL`, `PERIENT_CLOUD_RELAY_TOKEN_URL`, `PERIENT_CLOUD_CONNECTOR_TOKEN_URL`, `PERIENT_CLOUD_CLIENT_ID`) | Unset (fail-closed)          |
| `PERIENT_CLOUD_RELAY_URL`          | Self-hosted WebSocket relay director origin                                                                                                                                                                                                                                                                                                                                                              | Unset (LAN / Tailscale only) |
| `PERIENT_PUSH_GATEWAY_URL`         | Self-hosted mobile push gateway origin (`cloud/apps/push`)                                                                                                                                                                                                                                                                                                                                               | Unset (disabled)             |
| `PERIENT_ARTIFACTS_API_URL`        | Self-hosted artifact share API origin                                                                                                                                                                                                                                                                                                                                                                    | Unset (disabled)             |
| `PERIENT_EVAL_SHARE_URL`           | Self-hosted bot eval artifact share origin                                                                                                                                                                                                                                                                                                                                                               | Unset (disabled)             |
| `PERIENT_CONNECTOR_URL`            | Self-hosted Slack/Linear/GitHub connector origin                                                                                                                                                                                                                                                                                                                                                         | Unset (disabled)             |
| `PERIENT_PLUGIN_STATS_URL`         | Plugin install stats JSON endpoint                                                                                                                                                                                                                                                                                                                                                                       | Unset (skipped cleanly)      |
| `PERIENT_PLUGIN_KILL_LIST_URL`     | Plugin revocation kill-list JSON endpoint                                                                                                                                                                                                                                                                                                                                                                | Unset (skipped cleanly)      |
| `EXPO_PUBLIC_PERIENT_FEEDBACK_URL` | Mobile diagnostics/feedback submission URL                                                                                                                                                                                                                                                                                                                                                               | Unset (disabled)             |

> Packaged desktop builds reject plain HTTP for cloud auth endpoints and ignore local env overrides when device-managed.

#### Self-Hosted `cloud/apps/relay` & `cloud/apps/push` Server Configuration

- **Relay (`cloud/apps/relay/src/config.ts`):**
  - Core: `CERUDEN_RELAY_ROLE` (`director` | `cell` | `combined`), `CERUDEN_RELAY_PUBLIC_URL`, `CERUDEN_RELAY_CELL_URL`, `CERUDEN_RELAY_AUTH_ISSUER`, `CERUDEN_RELAY_JWKS_URL`, `CERUDEN_RELAY_ASSIGNMENT_SIGNING_KEY` (`>= 32` random bytes), `CERUDEN_RELAY_ADMIN_AUDIENCE`, `CERUDEN_RELAY_DEPLOY_SERVICE_ACCOUNT`, `DATABASE_URL` (PostgreSQL 16/17), `CERUDEN_RELAY_CELL_CAPACITY` (default `900`), `CERUDEN_RELAY_CELLS_JSON`.
- **Push Gateway (`cloud/apps/push/src/config.ts`):**
  - Core: `CERUDEN_PUSH_PUBLIC_URL` (HTTPS origin), `CERUDEN_PUSH_DATABASE_URL` (PostgreSQL), `CERUDEN_PUSH_TRUSTED_PROXY_HOPS`.
  - **iOS APNs** (all three must be set together or all omitted): `CERUDEN_PUSH_APNS_KEY` (PEM `.p8`), `CERUDEN_PUSH_APNS_KEY_ID` (10-char), `CERUDEN_PUSH_APPLE_TEAM_ID` (10-char), plus `CERUDEN_PUSH_APNS_TOPIC` (`dev.perient.mobile`).
  - **Android FCM:** `CERUDEN_PUSH_FCM_PROJECT_ID` (Firebase project ID matching `mobile/google-services.json`); runtime GCP service account supplies OAuth credentials (no static JSON key file required on Cloud Run).

#### 10,000-Socket Load Test Targets (Gate Before Enabling Hosted Relay)

`CERUDEN_RELAY_CELL_CAPACITY` defaults to `900` active connections per cell. Plan **12–16 cells** (`>= 1.3×` headroom for rolling drains/rehoming) plus pooled PostgreSQL (`CERUDEN_RELAY_DATABASE_POOL_MAX`), and pass all SLOs in staging before opening to 10k users:

| Metric                                              | Target                                                                   |
| --------------------------------------------------- | ------------------------------------------------------------------------ |
| Sustained concurrent TLS WebSockets                 | `10,000` active sockets for `>= 30 min`, `< 0.1%` unexpected drops       |
| Pair / splice handshake latency                     | `p95 < 150 ms`, `p99 < 400 ms`                                           |
| Terminal stream relay overhead (50 frames/s bursts) | `p95 < 35 ms` added latency                                              |
| Cell drain & rehome failover (20% cell kill)        | `100%` clean reconnect `<= 15 s`, zero 5xx storm (`Retry-After` honored) |
| Cell memory stability (2h soak at 900 sockets/cell) | RSS `< 70%` container limit, zero monotonic heap growth                  |

---

## 5. iOS App Store / TestFlight & Google Play Submission

### 5.1 Pre-Submission Audit (`mobile/app.json`)

- **App identity & schemes:** `expo.name` = `"Cerufox"`, `expo.slug` = `"perient-mobile"`, `expo.scheme` = `["perient", "ceruden"]`, iOS `bundleIdentifier` = `"dev.perient.mobile"` (deployment target `16.4`), Android `package` = `"dev.perient.app"` (`allowBackup: false`).
- **Store icon hygiene:**
  - `mobile/assets/icon.png`: `1024×1024` **opaque RGB (zero alpha channel)** — App Store Connect rejects transparent icons.
  - `mobile/assets/adaptive-icon.png`: `1024×1024` foreground centered inside Android's 66% safe zone.
  - `mobile/assets/notification-icon.png`: `96×96` monochrome white silhouette on transparent background.
- **Permission strings:** Verify every `infoPlist` prompt (`NSLocalNetworkUsageDescription`, `NSMicrophoneUsageDescription`, `NSPhotoLibraryUsageDescription`, `NSPhotoLibraryAddUsageDescription`), `expo-camera` / `expo-image-picker` plugin copy, and `mobile/locales/*.json` reference **Cerufox** cleanly.
- **iOS Privacy Manifest (`expo.ios.privacyManifests`):**
  - `NSPrivacyTracking: false`, `NSPrivacyTrackingDomains: []`, `NSPrivacyCollectedDataTypes: []`, `ITSAppUsesNonExemptEncryption: false`.
  - Declared Required Reason APIs: `NSPrivacyAccessedAPICategoryUserDefaults` (`CA92.1`), `NSPrivacyAccessedAPICategoryFileTimestamp` (`C617.1`), `NSPrivacyAccessedAPICategorySystemBootTime` (`35F9.1`).
  - Keep App Store Connect App Privacy disclosures aligned ("Data Not Collected" in default LAN/Tailscale mode; update if enabling self-hosted push/diagnostics).
- **Android version & integrity:** Increment `expo.android.versionCode` strictly on every upload, supply your own `mobile/google-services.json` for `dev.perient.app` if enabling FCM, and keep **Automatic protection OFF** in Google Play Console (**Test and release → App integrity**) so `com.pairip` is never injected into universal APKs.

### 5.2 Mandatory 107-Chunk Mobile-Web Budget Check

Run from the repository root before every mobile or desktop build:

```bash
pnpm build:mobile-web
```

`config/scripts/build/mobile-web-app/verify-mobile-web-app-bundle.mjs` enforces:

- **Chunk ceiling:** `<= 107` JS chunks (currently `107/107` — zero headroom for unbudgeted dynamic `import()`).
- **Eager startup bytes:** `<= 12 MiB + 528 KiB`.
- **On-demand asset bytes:** `<= 1 MiB` total, `<= 128 KiB` per file.
- **Locale catalog chunks:** `<= 10` chunks, `<= 4.5 MiB` total.

### 5.3 Build & Submit (EAS or Fastlane CI)

- **iOS (TestFlight → App Store):**
  - **EAS:** `cd mobile && eas build --platform ios --profile production --auto-submit` (requires Apple Team ID + App Store Connect API key configured in EAS).
  - **Fastlane CI (`.github/workflows/mobile-ios-release.yml`):** Update `mobile/fastlane/Appfile` for `dev.perient.mobile` and configure GitHub Secrets `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_API_KEY_P8`, `APPLE_TEAM_ID`, `IOS_DIST_CERT_P12`, and `IOS_DIST_CERT_PASSWORD`.
  - Run a `>= 48h` TestFlight soak with external/internal testers before App Store submission. Include clear App Review notes explaining LAN / Tailscale desktop pairing.
- **Android (Google Play Internal → Production):**
  - **EAS:** `cd mobile && eas build --platform android --profile production` followed by `eas submit --platform android`.
  - **Fastlane CI (`.github/workflows/mobile-android-release.yml`):** Configure `CERUDEN_ANDROID_KEYSTORE_BASE64`, `CERUDEN_ANDROID_KEYSTORE_PASSWORD`, `CERUDEN_ANDROID_KEY_ALIAS`, `CERUDEN_ANDROID_KEY_PASSWORD`, and `CERUDEN_PLAY_SERVICE_ACCOUNT_JSON`. Roll out staged production (`5% → 25% → 100%`).

### 5.4 Physical Device Verification (iOS & Android)

Verify on real iOS (16.4+ and latest) and Android (12+) devices before promoting out of TestFlight / Internal Testing:

- Cold start splash & icon rendering; Daylight / Hazel theme parity.
- QR camera scan for both `perient://` and `ceruden://` pairing URLs.
- LAN (`ws://<ip>:6768`) and Tailscale Serve (`https://<machine>.<tailnet>.ts.net`) connection stability.
- Live terminal streaming + ANSI color retention across tab switches (`A → B → A`).
- Offline triage (`Settle`, `Snooze` presets, 5-second `Undo`, offline outbox drain on reconnect, `<22h/day` laptop-quiet banner).
- Voice dictation microphone prompt, photo attachment, and background/foreground resume without hung sockets.

---

## 6. Real-Hardware Pre-Launch Smoke Matrix

Execute every row on physical hardware against signed release builds prior to promoting `v0.1.0` to 10,000 users.

| Area                                                            | macOS arm64                                                                                                                                                                                                                        | macOS x64                  | Windows x64                                               | Linux x64 (AppImage / `.deb`)                                     | iOS & Android (Real Devices)                                             |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- | --------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------ |
| **Install, Signing & Identity**                                 | DMG Gatekeeper `spctl` + `stapler`, Homebrew cask, `perient` CLI, Keychain isolation (`dev.perient.app`)                                                                                                                           | Same as arm64 on Intel Mac | Signed NSIS setup, SmartScreen clean, uninstall/reinstall | AppImage executable + `.deb` install, desktop icon, `perient` CLI | TestFlight + Play Internal install, opaque icon, notification silhouette |
| **Auto-Update (`v0.1.0 → v0.1.1`)**                             | `latest-mac.yml` + Squirrel.Mac restart, TCC grants kept                                                                                                                                                                           | Same                       | `latest.yml` + NSIS update                                | `latest-linux.yml` AppImage replace                               | Play Store / TestFlight upgrade preserves paired host                    |
| **Live Agents: `claude`, `codex`, `gemini`, `agy`, `opencode`** | Stream turn, tool approval, interrupt, resume, `/usage`, `agy` fork, `gemini --list-models` + `/compress`                                                                                                                          | Same                       | Same (+ WSL path check)                                   | Same                                                              | View live turns, approve tools, send follow-ups, switch `agy` accounts   |
| **OAuth MCP & Official Registry**                               | OAuth DCR connect (e.g. hosted remote MCP), Registry search (`Official` vs `Community` badge), `npx`/`uvx` confirm modal                                                                                                           | Same                       | Same                                                      | Same                                                              | Browse marketplace, verify trust cues & local-CLI warnings               |
| **Cerufox Studio & Design Engine**                              | Toggle Studio, `ManualEditPanel` live override + undo + screenshot send, `AnchoredCommentsPanel`, `StudioDesignAuditCard` (DTCG/WCAG), `ceru inspect --fail-on-problems`, `.perient/baseline-scan.json` write + `.voveo/` fallback | Same                       | Same                                                      | Same                                                              | N/A (desktop browser pane)                                               |
| **Chat Import**                                                 | Import ChatGPT / Claude / Gemini Takeout ZIP into `<userData>/imported-chats/`, SHA-256 dedup, read-only open, handoff                                                                                                             | Same                       | Same (+ Windows path checks)                              | Same                                                              | N/A (desktop intake)                                                     |
| **Composer Safety & Desktop Triage**                            | Paste synthetic API key → banner + `Redact in draft` / `Keep anyway` + `Cmd+Shift+V` bypass; prompt stash; sidebar `Settle` + 5s `Undo`                                                                                            | Same                       | Same (`Ctrl+Shift+V`, `Ctrl+Z`)                           | Same                                                              | Offline `Settle` / `Snooze` / 5s `Undo` shelves                          |
| **Tailscale Serve & Over-the-Shoulder Share**                   | Settings → Remote & Sharing: start/stop Tailscale Serve, connect phone; start Read-only & Guided Share, verify `403` on read-only mutation, redacted audit log, instant `Revoke`, quit cleanup                                     | Same                       | Same                                                      | Same                                                              | Pair and reconnect over LAN and Tailscale Serve HTTPS                    |
| **Atmospheres & Polish**                                        | Switch `Daylight`, `Hazel`, `Split`, `North`, `Wisteria`, `Paper`, `Moss` + `Match system`; zero-flash launch; paired ANSI terminal sync                                                                                           | Same                       | Same                                                      | Same                                                              | Daylight / Hazel parity, Dynamic Type / rotation                         |

### Crash Reporting & Diagnostics Hookup (Pre-GA Decision)

- **Default shipping posture:** Zero telemetry and zero feedback uploads (`CERUDEN_POSTHOG_WRITE_KEY` unset, `FEEDBACK_API_URL` blank, `EXPO_PUBLIC_PERIENT_FEEDBACK_URL` unset, `DO_NOT_TRACK=1` enforced).
- **If enabling opt-in crash reporting for GA:**
  1. Wire Electron `crashReporter` or a self-hosted Sentry/GlitchTip DSN strictly behind explicit user opt-in consent (disabled by default and always disabled when `DO_NOT_TRACK=1` or `CERUDEN_TELEMETRY_DISABLED=1`).
  2. Upload hidden main/renderer sourcemaps (`sourcemap: 'hidden'` in `config/electron-builder.config.cjs`) privately to your symbol server during CI — never bundle `.map` files into shipped installers.
  3. Scrub file paths, workspace names, tokens, and environment variables in `beforeSend`, then trigger one controlled test crash per OS and confirm symbolicated stack traces arrive cleanly without PII before GA.
