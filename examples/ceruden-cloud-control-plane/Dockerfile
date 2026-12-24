FROM docker.io/cloudflare/sandbox:0.12.14

# Pre-install GitHub CLI and Ceruden headless daemon for instant sandbox boot.
RUN apt-get update && apt-get install -y --no-install-recommends git curl ca-certificates && rm -rf /var/lib/apt/lists/*
RUN npm install -g @ceruden/cli || true

WORKDIR /workspace
