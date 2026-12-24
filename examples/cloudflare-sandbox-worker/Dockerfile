FROM docker.io/cloudflare/sandbox:0.12.14

RUN apt-get update && apt-get install -y --no-install-recommends git curl ca-certificates gh \
  && rm -rf /var/lib/apt/lists/* \
  && mkdir -p /workspace

WORKDIR /workspace
