# Ceruden Web (`cloud/apps/web`)

Zero-dependency static site for **Ceruden** (`ceruden.com`) and its mascot **Cerufox**: plain HTML, CSS and vanilla JS, self-hosted Geist fonts, and the 20 transparent Cerufox companion WebPs.

## Contents

- `site.css`, `site.js`, the shared shell on every page: theme tokens (Daylight and Obsidian), sticky nav with mobile menu, buttons, footer, Idle Den overlay
- `index.html`, `home.css`, `home.js`, home page: warm off-white Hoplite-style layout crossed with TypeSafe AI colour blocks and Ghost AI polish. Dark announcement strip, the live site's clean nav (fox mark with pointer-tracking eyes, ink links, GitHub icon, electric blue pill Download), an interactive Ceru fox emblem in the hero, halftone pink, electric blue and violet clouds that drift and follow the pointer, a serif italic accent on the headline, an orange topped electric blue Download block, outlined mono chips, the live product theatre window and an overlapping mobile companion mockup, an Input, Task and Output diagram panel with vivid gradient corners, four saturated tool cards, the interactive 20-companion den picker, a near-black ghost-style secure panel with dotted grid, arcs and the pointer-reactive dotted agent marks, a flat electric blue closing CTA, and the live site's clean footer (giant gradient wordmark, rounded paper footer card, fine print)
- `plugins.html`, `plugins.js`, `styles.css`, `assets/plugins-catalog.js`, searchable plugin directory
- `idle-den.js`, pixel-art Cerufox Den screensaver; opens only from a `[data-open-idle-den]` button or the `I` key
- `assets/screens/*.webp`, real app captures used on the home page
- `assets/mascots/*.webp`, 20 Cerufox companions (`A1`–`T1`) plus dark-mode `-rim.webp` cut-outs
- `_headers`, strict Content-Security-Policy and cache headers. Inline `style=""` attributes are blocked, so set per-element values with classes or from JS. If you change the inline theme bootstrap `<script>` in either page, update its `sha256` in `_headers`.
- `index.md`, `llms.txt`, machine-readable description of the product

## Local preview

```bash
python3 -m http.server 4173 --bind 127.0.0.1 --directory cloud/apps/web
```

## Deployment

Deploy this directory as **Cloudflare Workers Static Assets** (which applies `_headers` automatically). Keep account and project configuration and credentials outside this directory.
