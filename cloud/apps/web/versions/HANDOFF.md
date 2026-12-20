# Handoff: Ceruden home page craft pass

You are taking over the home page of Ceruden (`cloud/apps/web/index.html`, `home.css`, `home.js`, plus shared `site.css`, `site.js`, `_headers`). Goal: take it from "lackluster" to a 10/10 designer-crafted marketing site for a hip design-engineering ADE, and keep iterating with the client (Eoin) until signed off.

## Start here

1. Read this file, then `cloud/apps/web/versions/README.md`.
2. Read the two Claude design reviews in `cloud/apps/web/versions/reviews/` (`review1.md`, `review2.md`). They are blunt and specific. Most of `review2.md` has now been implemented in the root page; the gap list below says what remains.
3. Open the gallery at `cloud/apps/web/versions/index.html` and compare the current root page against every previous direction, especially `live/` (the deployed Cloudflare baseline whose nav and footer the client likes).
4. Preview locally from `cloud/apps/web`: `python3 -m http.server 4173 --bind 127.0.0.1`, then open `http://127.0.0.1:4173/index.html`. The gallery is `http://127.0.0.1:4173/versions/index.html`.

## Client taste and hard rules

- The client wants a vivid, saturated, hip designer-ADE marketing site. Cerulean / electric blue is the core colour ("ceru" = cerulean), with hot pink, violet, orange and lime as accents. No pastel wash, no generic AI gradients, no template soup.
- Likes: hoplite.com structure (warm off-white, left-aligned hero, real product theatre + overlapping phone, Input / Task / Output panel, 4 tool cards, den picker, dark secure panel), typesafe.ai (huge tight type, halftone, colour blocks, personality), ghost.ai polish and finishing (grain, boxed mono chips, orange + electric blue, embossed giant wordmark), akai.run pointer-reactive dotted marks, uniswap.org colour boxes and pixel art, remote.com saturation, supermemory.ai editorial rhythm, heyclicky.com playfulness, the live site's clean nav and footer.
- Rejected: heyclicky hero (boring), three-skins switcher (mess), diagonal stripes, boxy nav blocks, footer ticker / colour block, pastel palettes, stacked reference soup, generic slogan copy. Do not pivot direction again; improve execution of the current cerulean halftone + colour-block direction.
- Copy: short, human, specific. No em dashes. No "GPT-gen" slogans.
- Static HTML/CSS/JS only, no framework. Strict CSP: `style-src 'self'`, `img-src 'self' data:`, no inline `style=""` attributes and no `<style>` tags. JS may set CSS custom properties through CSSOM. Keep the theme-bootstrap script sha256 exactly `xtRDhogRFYZoOJeZA+RptylUtg/SFqcYvyPI/WNsf9M=` in `_headers`. Daylight light theme only. Honour `prefers-reduced-motion`. Original code and assets only; do not copy third-party source or assets.
- Repo rules: work on branch `claude/eager-einstein-8rzudn`; commit as `Eóin Forker <eoin@outofhoursldn.com>`; no AI attribution or Claude co-author lines; no em dashes in commit messages or copy; small coherent commits with plain one-line messages; fetch and rebase before pushing.

## What is already in this commit

The root page now has:

- Clean live-style nav (transparent over hero, glass on scroll, fox mark that winks when the hero fox is booped, GitHub icon, electric Download pill) and live-style footer (paper background, giant gradient `ceruden` wordmark, rounded paper foot card, fine print).
- Hero: single announce strip; pill link; H1 "Design on your real app. / Your den of agents builds it." with electric blue second line; one mono reassurance line; primary electric Download button + light GitHub button; dotted pointer-reactive Ceru fox canvas in the right column (idle electric dots, pointer turns them orange then pink, click boops and winks the nav mark).
- Product theatre sitting on a full-bleed cerulean-to-violet grain/dot slab. Phone moved to bottom-left, seated mascot, captions and phone content sync to the active theatre scene.
- Flow section centred with "01 · The loop" kicker, animated wires, sequential ticks and merge chip.
- Tools as four saturated colour blocks (blue, violet, pink, lime) with numbered labels and screenshot artifacts bleeding off the bottom right.
- Den section with "03 · The den" kicker, simplified sub, live status line replacing the old stats row, tinted picker tiles, live-pulse dot.
- Dark secure panel with "04 · Secure" kicker; closing electric slab with "05 · Get it" kicker, title "Ready when you are." and static gradient.
- Material tokens (`--ink`, `--paper`, `--hair`, `--e1/--e2/--e3`), unified 10/12/20 radii, focus-visible rings, selection colour, tabular numerals, reduced-motion handling.

## Known gaps / strongest next moves

Review2.md lists the full plan. Still open or partial, in rough priority:

1. CSS hygiene: `home.css` is still a ~5,200-line stack of base + theatre + overrides. Collapse it into one clean pass (target ~1,500 lines), delete dead rules (`.hp-stripes-bg`, `.hp-aurora`, `.hp-snow`, `.hp-sculpt`, old `.hp-pill`/`.hp-chips`/`.hp-emblem`, dead `display:none` blocks) so materials stay consistent. Verify with screenshots before and after.
2. Signature motion: add the scroll-scrubbed manifesto words between hero and Flow (source exists in `versions/live/home.js` around line 294 and `versions/live/index.html` around line 137), and consider the typed prompt / ask chip flow driving the theatre scenes (see review2 change 6 and `versions/saturated-editorial/`).
3. Tool artifacts: review2 suggested replacing screenshot thumbnails with crisp HTML artifacts (`.paper-note` patterns in `versions/saturated-editorial/index.html` around lines 361-426 and `home.css` around 805-870) for sharper, more original craft. Only if it genuinely looks better than the real captures; keep real app captures where they prove the product.
4. Floater drag physics (drag, toss, boop) from `versions/live/home.js` around lines 142-200 for the den companion / closing delight, if it stays tasteful.
5. Hero entrance choreography (H1 line mask-up, theatre rise, phone spring, nothing looping), and the closing slab and hero slab sharing one material so the page feels bookended, while keeping the client-requested live footer intact.
6. Re-check mobile at 390px: H1 wrapping, overflow, hidden phone/fox, tool card legibility, closing type.
7. Verify after every pass: `node --check home.js`, zero console errors, `document.documentElement.scrollWidth <= innerWidth` at 1685 and 390, no `style="` in HTML, CSP headers unchanged, both motion and reduced-motion.

## Working loop

1. Inspect current page desktop (1685x900) and mobile (390x844) screenshots section by section.
2. Implement one coherent pass at a time, test, commit.
3. Ask Claude for a blunt review of each pass: e.g. run `~/.local/bin/claude -p "$(cat prompt.txt)" --allowedTools "Read,Glob,Grep"` after pointing it at the updated files, `versions/` snapshots and fresh screenshots. Iterate at least one more round until no obvious cheapness remains.
4. Report back to Eoin with what changed, screenshots or live preview, and remaining trade-offs. Do not claim a 10; let the client sign off.

## Files

- `cloud/apps/web/index.html`, `home.css`, `home.js`: root home page.
- `cloud/apps/web/site.css`, `site.js`, `_headers`: shared shell, CSP, nav/footer behaviour.
- `cloud/apps/web/versions/index.html` + `versions.css` + `README.md`: clickable gallery of every direction.
- `cloud/apps/web/versions/live/`: deployed Cloudflare baseline (`149e07ed0`).
- `cloud/apps/web/versions/heyclicky-supermemory/`: heyclicky desktop hero + supermemory editorial (`b1d7cf3db`).
- `cloud/apps/web/versions/saturated-editorial/`: Uniswap / Akai / Gamma pass (`08bdb3410`).
- `cloud/apps/web/versions/hoplite/`: hoplite structure pass (`bf80d80dc`).
- `cloud/apps/web/versions/reviews/`: `review1.md`, `review2.md`.
