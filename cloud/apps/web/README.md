# Ceruden Web (`cloud/apps/web`)

Zero-dependency static marketing site for **Ceruden** (`ceruden.com`) and mascot **Cerufox** — plain HTML, CSS, and vanilla JS with self-hosted Geist fonts and all 20 transparent Cerufox Den Companion WebP mascots.

## Contents

- `index.html`, `styles.css`, `app.js`, `favicon.svg` — static site bundle (Daylight & Obsidian AAA Cerulean themes, interactive 5-tab workstation, cursor-tracking Cerufox mascot, sticky `Human / Machine` toggle)
- `assets/mascots/*.webp` — 20 transparent Cerufox Den Companions (`A1`–`T1`) plus dark-mode `-rim.webp` die-cut rims
- `assets/fonts/` — self-hosted `Geist-Variable.woff2` and `GeistMono` woff2 fonts (SIL OFL)
- `_headers` — strict Content-Security-Policy (hash-pinned inline theme bootstrap, zero external script/style/font/connect origins) and security headers
- `index.md`, `llms.txt` — machine-readable Markdown site specification

## Local Preview

```bash
python3 -m http.server 4173 --bind 127.0.0.1 --directory cloud/apps/web
```

## Deployment

Deploy this directory as **Cloudflare Workers Static Assets** (which applies `_headers` automatically). Keep account/project configuration and credentials outside this directory.
