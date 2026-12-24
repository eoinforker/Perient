FROM docker.io/cloudflare/sandbox:latest

RUN apt-get update && apt-get install -y --no-install-recommends git curl ca-certificates gh \
  && rm -rf /var/lib/apt/lists/* \
  && mkdir -p /workspace

WORKDIR /workspace
