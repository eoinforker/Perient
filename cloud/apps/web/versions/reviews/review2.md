I went through review1, the README, every version's markup and key JS/CSS, and the current screenshots. They match commit `9eb142aa9`.

## A) Foundation

**Keep the current root as the base. Do not pivot again.** The client has turned down every change of direction, but has never turned down the halftone base, the theatre or the dotted agent marks. "Lackluster" is about execution, not direction. The page is still mostly white with two pastel blobs. Saturation shows up only in thin strips. Seven reassurance rows push the product down, and the materials don't agree with each other.

The combination to build:

| Take | From | Why |
|---|---|---|
| Skeleton, theatre, halftone, byom marks, den | root `index.html` | Already approved; best product demo of any version |
| Nav and footer markup, exactly as is | `versions/live/index.html:36-72`, `:331+` | Client called it clean. Skin it, don't restructure it |
| `.hero-pill` "New · 1,303 plugins →" | `versions/live/index.html:90-94` | One link that replaces the badge, the chips and the CTA tab |
| Scroll-scrubbed manifesto words | `versions/live/home.js:294-315`, `index.html:137-146` | The supermemory rhythm in a single move |
| Floater drag physics (drag, toss, boop) | `versions/live/home.js:142-200` | heyclicky playfulness, reused in the den and the closing |
| `.paper-note` HTML artifacts | `versions/saturated-editorial/index.html:361-426`, `home.css:805-870` | Crisp, readable tool art to replace the blurry screenshot thumbnails |
| `.ask-demo` typed prompt, chips and result | `saturated-editorial/index.html:318-345`, `home.js:664+`, `home.css:4143+` | Basis for signature moment 2 |
| `.cbox` colour-block grid | `saturated-editorial/home.css:5297-5340` | The TypeSafe and Uniswap blocks the client asked for |

Take nothing from `hoplite/`, because root already supersedes it. From heyclicky, take only the spirit; its desktop hero was rejected.

## B) Implementation plan

**Step 0, before any visual work:** collapse `home.css` from about 4,400 lines to one pass of roughly 1,500. Delete `.hp-stripes-bg`, `.hp-aurora`, `.hp-snow` and its JS, `.hp-sculpt`, every rule that sets `display:none` on dead sections, and the stacked "final" override blocks. You can't get consistent radii and shadows until the overrides are gone.

**Keep from root:** the theatre and its scenes, the phone, the byom canvas engine (`home.js:379+`), the den picker logic, the announce bar (the one place "1,303" stays), the scroll progress line under the nav, and `reveal`.

### The 8 changes, in priority order

**1. Hero composition: two rows, with the product on colour.**
- Row 1 is a 12-column grid.
  - Columns 1 to 7 hold, in order: the live `.hero-pill`, the H1, the sub, the CTAs, and one mono line (`No account · MIT · Local first`, 11px, `.08em`, ink-3).
  - Columns 8 to 12 hold the dotted fox canvas (change 3).
- Delete `.hp-pill`, `.hp-chips`, the CTA `::before` tab, `.hp-emblem` in the column, and `.hc1` to `.hc3`.
- Row 2 is the theatre, sitting on a full-bleed cerulean slab:
  `.hp-hero-shot::before{content:"";position:absolute;z-index:-1;left:50%;width:100vw;translate:-50% 0;top:34%;bottom:-160px;background:radial-gradient(circle at 1px 1px,rgba(255,255,255,.16) 1px,transparent 1.4px) 0 0/10px 10px,linear-gradient(160deg,#1648ff,#3a2bff 60%,#6a2bff)}`
  This turns the halftone into the slab texture instead of moiré blobs. It gives the "gradient-level saturation" the client liked and ends with a hard, deliberate edge rather than a fade.
- Move the phone to the bottom left with `left:-40px;bottom:-72px;width:244px;rotate:-3deg`. Seat the fox on top of the phone. Drop `.shot-dots` from `.theatre-bar` so there is no window inside a window.
- Target at 1685x900: at least 280px of the product is visible.

**2. Type scale and one accent rule.**
- Fonts: Geist only, plus Geist Mono for labels.
- Scale:
  - Display: `clamp(56px,7.4vw,116px)/0.92`, weight 600, `-0.055em`, `text-wrap:balance`.
  - H2: `clamp(40px,5vw,72px)/0.96`, `-0.05em`.
  - H3: 22/1.2.
  - Body: 19 in the hero, 17 elsewhere, `text-wrap:pretty`.
  - Mono labels: 10.5px, `.08em`, uppercase.
- Cut the serif italic "real". Set H1 line 2 in `#1648ff` instead of grey or black. That puts saturation in the type, TypeSafe style.
- Put a numbered mono eyebrow in electric blue over every H2: `02 · The loop`.
- Vary section layouts: Flow centred, Tools H2 at 96px full width, Den with oversized name type, Security H2 inside the dark panel.

**3. Material system as tokens, applied everywhere.**
- Paper: `--paper:#f6f5f1; --paper-2:#eeece6; --ink:#0b0d12; --ink-3:#6b6a66; --hair:rgba(11,13,18,.08)`. Replace every `#fbfbfd`, `#f1f0ee` and `#f4f3f0` literal.
- Radii: 6 for chips and inputs, 10 for buttons, 12 for cards, 20 for blocks and panels, 28 for slabs, 999 for dots and avatars only.
- Elevation:
  - `--e1:0 0 0 1px var(--hair),0 1px 2px rgba(6,12,30,.05)`
  - `--e2:var(--e1),0 14px 32px -14px rgba(6,12,30,.2)`
  - `--e3:var(--e1),0 50px 100px -40px rgba(10,30,120,.45)` (theatre only)
  - Light cards also get `inset 0 1px 0 rgba(255,255,255,.7)`.
- Remove every hard offset shadow, including the 4px black drop on the CTA.
- Buttons: 44px tall, Geist 15/600, sentence case. The primary is shared by the nav and the hero: `#1648ff` with `inset 0 1px 0 rgba(255,255,255,.22),0 1px 2px rgba(6,12,30,.2),0 10px 24px -10px rgba(22,72,255,.6)`. On `:active`, use `translateY(1px)` with a smaller shadow.

**4. Live nav and footer without the generic feel.**
- Nav:
  - Transparent at the top of the page. After 8px of scroll, add `.is-stuck`: `background:color-mix(in srgb,var(--paper) 78%,transparent);backdrop-filter:blur(14px) saturate(1.4);box-shadow:0 1px 0 var(--hair)`. Set the class from JS; no inline styles needed.
  - Keep the progress line, at 2px, running orange to blue.
  - The logo's `.nav-eyes` wink whenever the hero fox is booped.
  - Fix the Download label baseline: `display:inline-flex;align-items:center;line-height:1` on `.nav-cta`.
  - Remove the theme toggle.
- Footer: merge the closing and the footer into one electric slab, using the same gradient and dot texture as the hero slab, so the page starts and ends on the same material.
  - The bigword `ceruden` uses a tonal emboss in place of the WordArt gradient: `color:#2a5cff;text-shadow:0 1px 0 rgba(255,255,255,.22),0 -1px 0 rgba(0,8,60,.35)`.
  - Live footer links in white at 0.8, fine print in mono at 0.6. Delete `.hp-footcard`.

**5. Signature moment 1: the dotted Ceru fox.**
- Fuse the emblem and the blobs into one 480px canvas in hero columns 8 to 12, reusing the byom offscreen-mask engine (`home.js:496-520`). Draw the fox path from the nav SVG on a 10px grid with 2.2px dots.
- Idle colour is `rgba(22,72,255,.22)`. Within 140px of the pointer, dots grow to 3.4px, lerp through `#ff5a1f` to `#ff2bbd`, and push out 10px.
- Click: squash 1.12/0.9, the eyes close, the nav logo winks, and a random mascot hops up from behind the theatre's top edge for 900ms.
- The fox canvas is `aria-hidden`; the boop is a `<button>` overlaid on it.
- Reduced motion: draw the fox once in the idle colour, no listeners.

**6. Signature moment 2: point and ask drives the theatre.**
- Replace `.theatre-foot` and its caption with the saturated-editorial `.ask-bubble` (typed prompt, caret, chips for element, agent and model, send button).
- On each scene change, the flow is:
  1. Type that scene's prompt at 28ms per character.
  2. Animate the `.ask-cursor` to the target element in the scene.
  3. Add `.is-applied`, which reveals the ring and the toast (for example "Studio applied 2 edits").
  4. Sync `heroShot.dataset.scene` so the phone's message swaps too.
- The theatre tabs become the `.ask-idea` chips, so there is one control row instead of two.
- Reduced motion: show the full prompt and the applied state at once.

**7. Tools as TypeSafe colour blocks with paper-note art.**
- Use a 2+2 bento with Studio and Agents wide, built on the `.cbox` grid.
- Fills: `#1648ff`, `#6a2bff`, `#ff2bbd`, `#c8f24e` (ink text on the lime). Radius 20, grain at .14 on the blocks only.
- Each block contains a mono `01`, an H3 at 34/600, one line of copy, and a `.paper-note` artifact (inspector, artboards, pins, agent tree) bleeding off the bottom right with `--e3`. Delete the screenshot thumbnails.
- Hover: lift 4px, and the paper-note rotates from -2deg to 0 and moves 6px. Use the "Built for all the ways you ship" header pattern.

**8. Ghost finishing pass, applied last and everywhere.**
- Move grain off `body::after` and onto colour slabs only.
- Focus states: `:focus-visible{outline:2px solid #1648ff;outline-offset:3px}`.
- `::selection{background:#1648ff;color:#fff}`.
- `font-variant-numeric:tabular-nums` on all numbers.
- Links: `text-underline-offset:.2em`.
- Spacing: a 4px grid, with sections on a 160 / 120 / 80 rhythm.
- Flow panel: dashed blue wires with a travelling orange dot on `offset-path`; the checklist ticks in sequence; the merge button in ink, not green.
- Den: a 220px stamp; delete the metrics row; add a live status line with a caret; tile tints at 14% alpha; live floater drag on the chosen companion.
- Byom: the marks idle in their own colour at .55, one shared canvas, so the whole row ripples.
- Motion: the H1 masks up (700ms, 70ms stagger), the theatre rises after 180ms, the phone springs in 250ms later. Nothing loops.
- Insert the live manifesto (word scrub) between the hero and Flow.

## C) Copy

- Announce bar: `1,303 plugins, one click each →`. Drop "Free and open source" here.
- Hero pill: `New · Browse 1,303 plugins →`
- H1: keep `Design on your real app.` / `Your den of agents builds it.`
- Sub: `Point at anything in your running app and say what should change. Your agents make it real, side by side, on your machine.`
- Mono line: `No account · MIT · Local first`
- Flow H2: `Days of polish, done overnight.`
- Tools H2: `Four tools. One calm window.` (keep)
- Den H2: `Every agent gets a face.` Sub: `Twenty companions. Pick yours.`
- Security H2: keep. Sub: `Your agents, your keys. Nothing collected, nothing trained on.`
- Closing H2: `Your den is waiting.` Sub: `Free and open source. Bring the agent you already use.`
- Footer tagline: `Made with care, and a fox called Ceru.`
- Theatre prompts:
  - `Make the checkout button a full pill with a lock icon.`
  - `Sketch four hero ideas and promote the quiet one.`
  - `Pin the clipped modal at 390px and open a PR.`
  - `Race Codex and Gemini on the token pass.`

## D) Verdicts

- **Interactive fox emblem: merge.** Fold it into the dotted fox canvas (change 5). The small SVG stays only in the nav, where it winks on boop.
- **Pointer-following blobs: cut.** They are the moiré mush that makes the page look washed out. The cerulean dot slab replaces them as the colour, and the fox canvas replaces them as the interaction.
- **Meta chips: cut.** All four repeat the announce bar. Replace them with the single mono line.
- **Theatre tabs: merge** into the ask chips (change 6). Keep the numerals, reduce LIVE to a dot, delete the foot caption.

Two things to fix outside the page: retake the screenshots without the browser extension's "IM" bubble, and run the mobile H1 with `text-wrap:balance` so "app." stops being orphaned.
