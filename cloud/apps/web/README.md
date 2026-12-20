# Ceruden Web (`cloud/apps/web`)

Zero-dependency static site for **Ceruden** (`ceruden.com`) and its mascot **Cerufox**: plain HTML, CSS and vanilla JS, self-hosted Geist fonts, and the 20 transparent Cerufox companion WebPs.

## Contents

- `site.css`, `site.js`, the shared shell on every page: theme tokens (Daylight and Obsidian), sticky nav with mobile menu, buttons, footer, Idle Den overlay
- `index.html`, `home.css`, `home.js`, home page: saturated sky hero with halftone halo, floating draggable mascots and a pointer-tilting fan of vivid app cards over a big display headline, self-playing product theatre with pointer and click cues, quiet white agent wall with colour pins, pinned paper-note tool cards with saturated caption blocks, one continuous near-black chapter holding the colour-box toolkit grid, harness diagram, 20-companion den picker, quote cards and pointer-reactive dotted agent marks, vivid plugin chart band, reactive dot-matrix local-first band, pixel-mosaic source cards, FAQ, install card and a starry graphite closing with a giant embossed wordmark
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
