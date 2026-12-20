# Ceruden design snapshots

Static copies of every home page direction, kept in the repo so Claude or a designer can open and compare them side by side.

- `../index.html` (site root) is the current working version: Hoplite structure, vivid cerulean halftone hero, TypeSafe-style type and blocks, Ghost.ai polish, interactive Ceru fox and pointer-following hero clouds, live-style clean nav and footer.
- `live/index.html` (commit `149e07ed0`): the version deployed at https://ceruden.eoinfr7.workers.dev. Keep this as the baseline for "clean nav" and the live feel.
- `heyclicky-supermemory/index.html` (commit `b1d7cf3db`): Heyclicky dotted desktop hero with draggable app windows over a Supermemory-style editorial body.
- `saturated-editorial/index.html` (commit `08bdb3410`): the Uniswap colour boxes / Akai dotted field / Gamma personality pass.
- `hoplite/index.html` (commit `bf80d80dc`): Hoplite.com structure with Remote-level saturation.

Open `index.html` in this folder for a clickable gallery. Read `HANDOFF.md` before taking over, and the Claude design reviews in `reviews/`. All snapshots are self-contained (they load shared assets from `../../assets/`) and obey the same CSP as the live site (no inline styles).

References the client likes, for context: hoplite.com (structure), typesafe.ai (oversized type, halftone clouds, colour blocks, boxed nav personality), ghost.ai (grain, chips, orange + electric blue accents, polished finish), akai.run (pointer-reactive dotted marks), uniswap.org and blog.uniswap.org (colour boxes, pixel mosaics), remote.com (saturation), supermemory.ai (editorial rhythm), heyclicky.com (playful desktop hero).
