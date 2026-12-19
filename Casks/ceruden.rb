cask "ceruden" do
  arch arm: "arm64", intel: "x64"

  version "0.1.0"
  # Replace with exact arm/intel SHA-256 digests from SHA256SUMS.txt once v0.1.0 is published:
  #   sha256 arm:   "<arm64-sha256>",
  #          intel: "<x64-sha256>"
  sha256 :no_check

  url "https://github.com/eoinforker/ceruden/releases/download/v#{version}/ceruden-macos-#{arch}.dmg"
  name "Ceruden"
  desc "Design-forward agentic development environment with Cerufox mascot and Ceruden Studio"
  homepage "https://github.com/eoinforker/ceruden"

  livecheck do
    url :url
    strategy :github_latest
  end

  # Let the in-app updater own updates between brew upgrades.
  auto_updates true
  depends_on macos: :ventura

  app "Ceruden.app"

  # Expose the bundled CLI launcher on PATH for headless and terminal workflows.
  binary "#{appdir}/Ceruden.app/Contents/Resources/bin/ceruden"

  # depends_on can't express 13.4, and Homebrew upgrades auto_updates casks past the in-app updater's macOS gate.
  preflight_steps do
    run "/bin/sh", args: [
      "-c",
      'case "$(/usr/bin/sw_vers -productVersion)" in 13|13.[0-3]|13.[0-3].*) ' \
      'echo "Ceruden needs macOS 13.4 or later. Update macOS to upgrade Ceruden." >&2; exit 1;; esac',
    ]
  end

  # Zap Ceruden state and Electron userData for a clean uninstall.
  zap trash: [
    "~/.ceruden",
    "~/Library/Application Support/Ceruden",
    "~/Library/Caches/com.ceruden.app",
    "~/Library/Caches/com.ceruden.app.ShipIt",
    "~/Library/HTTPStorages/com.ceruden.app",
    "~/Library/Preferences/com.ceruden.app.plist",
    "~/Library/Saved Application State/com.ceruden.app.savedState",
  ]
end
