# Ceruden Web (`cloud/apps/web`)

Static site for Ceruden: plain HTML, CSS and JavaScript with no dependencies and self-hosted fonts.

## Contents

- `base.js`, `den.css`, shared by the home page, blog and brand kit: navigation, entrances, the lit wordmark wall (`[data-relief]`) and design tokens
- `index.html`, `den.js`, home page
- `demo.js`, `demo.css`, the interactive copy of the app on the home page. Its workspaces, chats and diffs are made up
- `blog/`, one static page per post. `post.html?post=<slug>` redirects old links
- `brand/`, logos, colors, type and the wall maker
- `tour.js`, `tour.css`, the four steps, feature rows, places and notes on the home page
- `scenes.css`, the six app scenes beside the feature lists
- `dots.js`, `foot.css`, pictures made of dots (`[data-dots]`) and the footer shared by the home page, blog and brand kit
- `plugins.html`, `plugins.js`, `site.css`, `site.js`, `styles.css`, `idle-den.js`, `assets/plugins-catalog.js`, searchable plugin directory
- `assets/screens/app-*.webp`, captures of the real app with demo data
- `assets/mascots/*.webp`, the twenty companions
- `_headers`, strict Content-Security-Policy and cache headers. Inline `style=""` is blocked, so set per-element values with classes or from JS. If you change the inline theme script in `plugins.html`, update its `sha256` in `_headers`. Files in `assets/` are cached for a year, so give changed files a new name
- `index.md`, `llms.txt`, plain text descriptions of the product

## Local preview

```bash
python3 -m http.server 4173 --bind 127.0.0.1 --directory cloud/apps/web
```

## Deployment

Deploy this directory as **Cloudflare Workers Static Assets** (which applies `_headers` automatically). Keep account and project configuration and credentials outside this directory.
