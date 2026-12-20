# Ceruden home page design review

## 1. Verdict

The page looks lacklustre because it's a collage of reference moves that were never merged into one design. The hero has square mono brutalist buttons with hard offset shadows, the nav has a soft blue pill, panels use 8px radii and the footer card uses 28px. Shadows mix hard offsets and soft blurs, sometimes on the same element (`home.css:3544`). That mix reads as AI-assembled. "Free and open source / 1,303 plugins" appears about seven times (announce bar, pill, orange tab above the CTA, chips, den metrics, closing sub, closing fine print), so the hero is six stacked rows of reassurance. The product only starts about 750px down, and the right half of the hero is just mushy halftone blobs. Those blobs are white-dot knockouts on multiply, which look like screen-door moiré, and they hard-cut at the hero's bottom edge (`desktop-02` at y≈385). The overlapping phone sits right on top of the demo's payoff: it hides the Studio "Apply 2 edits" ring, its label and the toast, all of which you can see clipped behind it. The mascot covers the theatre's traffic lights, so one red dot peeks out. Below the hero, every section uses the same template (46px H2 on the left, grey paragraph on the right, then a box). The tool cards show the hero screenshots again as unreadable thumbnails. The den card is half empty and the closing is a flat blue gradient that repeats the H1. Nothing is broken badly enough to fail, but nothing is decided.

## 2. Top 10 fixes, by impact

**1. Rebuild the hero stack so the product shows above the fold.**
- Remove `.hp-pill`, `.hp-chips` and the `::before` "Free and open source" tab on the CTA (`home.css:3463`).
- Move the emblem out of the column (see fix 3).
- H1: `font-size: clamp(56px, 7.4vw, 116px); font-weight: 600; letter-spacing: -0.055em; line-height: 0.92; text-wrap: balance;`. Make line 2 `color: var(--ink-3)` so line 1 carries the weight, not a second black slab.
- Sub: 19px, `max-width: 30em`, two lines.
- Put one mono line under the CTAs instead of the boxes: `No account · MIT · Local first`, 11px, `letter-spacing: .08em`, ink-3, no borders.
- Hero `padding-top: 48px`, `.hp-hero-shot { margin-top: 44px }`. Target: the top 280px of the product is visible at 1685x900.

**2. Restage the theatre and phone so they work together, not on top of each other.**
- Move the phone to the bottom-left, over the sidebar (the lowest-value area): `left: -40px; right: auto; bottom: -72px; width: 244px; rotate: -3deg`.
- Seat the fox on the phone's top edge instead of the frame (`.hp-sit { top: -38px; left: 22px }` inside `.hp-phone`).
- Sync the phone to the theatre: in `Theatre.render()` set `heroShot.dataset.scene = scene.dataset.scene`, then swap the phone's message and file row with `[data-scene="canvas"] .ph-msg-canvas { display: block }`, and so on. Right now it's a static decoration.
- Remove the double window chrome. Either drop `.shot-dots` from `.theatre-bar` or crop the macOS title bar out of the webp files. A window inside a window looks unfinished.

**3. Replace the blob clouds with one deliberate brand field plus an interactive emblem.**
- Delete `.hc1` to `.hc3`, `.hp-clouds::before` and the drift animation.
- Behind the lower 60% of the product, add a full-bleed cerulean slab. This is the Remote and TypeSafe saturation the client asked for:
  `.hp-hero-shot::before { content: ""; position: absolute; z-index: -1; left: 50%; width: 100vw; translate: -50% 0; top: 38%; bottom: -140px; background: #1648ff; }`, plus grain at 0.14 on that slab only.
- Fill the empty top-right of the hero with a giant dotted Ceru fox drawn on canvas. Reuse your byom dot code: 520px canvas, 10px step, 2.2px dots, idle `rgba(22,72,255,.18)`. Within 140px of the cursor, dots lerp toward `#ff5a1f`, then `#ff2bbd`, and push out 10px. Clicking it boops (squash 1.12/0.9). This one move covers the emblem, the Akai mouse-reactive marks and the hero balance.
- If any gradient stays, mask its bottom edge: `mask-image: linear-gradient(#000 65%, transparent)`.

**4. Pick one material system and apply it everywhere.**
- Radii: 6 for chips and buttons, 12 for cards, 20 for panels and blocks, 999 only for dots and avatars. Today the page has 0, 2, 3, 4, 6, 8, 14, 28, 30 and 999.
- Buttons: 44px tall, radius 10, Geist 15/600 in sentence case. Primary is `#1648ff` with `box-shadow: inset 0 1px 0 rgba(255,255,255,.22), 0 1px 2px rgba(6,12,30,.2), 0 10px 24px -10px rgba(22,72,255,.6)`. The nav and hero buttons must match. Keep mono only for labels and chips (10.5px, `.08em`).
- Elevation tokens:
  - `--e1: 0 0 0 1px rgba(6,12,30,.08), 0 1px 2px rgba(6,12,30,.05)`
  - `--e2: var(--e1), 0 14px 32px -14px rgba(6,12,30,.2)`
  - `--e3: var(--e1), 0 50px 100px -40px rgba(10,30,120,.45)` (hero only)
  - Add `inset 0 1px 0 rgba(255,255,255,.7)` on light cards for the Ghost edge highlight.
- Drop the hard offset shadows completely. They belong to a different site.
- Paper temperature: the brief says warm off-white, but the page is cool `#fbfbfd` while the den tiles, flow chips and footer card still use warm `#f1f0ee` and `#f4f3f0`. That mismatch is part of why it looks cheap. Set `--paper: #f6f5f1; --paper-2: #eeece6` and replace every literal with those tokens.

**5. Give the type a scale and vary the section layouts.**
- Scale: Display 116/0.92, H2 `clamp(40px, 5vw, 72px)`/0.96/-0.05em, H3 22/1.2. Add a numbered mono eyebrow over each H2 (`02 · The loop`) in electric blue.
- Break the repeated "H2 left, paragraph right" pattern:
  - Flow: centred H2.
  - Tools: H2 at 96px spanning the full width.
  - Den: oversized name type (fix 8).
  - Security: H2 inside the dark panel at 64px.
- Serif italic "real": either use one serif italic word in every H2 and the closing, or cut it. On its own it reads as a 2024 template tic.

**6. Make the tool cards real TypeSafe colour blocks.**
- Today the colour is a 45px strip above an unreadable thumbnail of an image the hero already showed.
- Tile: `aspect-ratio: 4/5`, flat saturated fill (`#1648ff`, `#6a2bff`, `#ff2bbd`, `#c8f24e` with ink text), radius 20. Put the title inside the tile at 34px/600 with a mono `01` above it.
- Crop each screenshot to one meaningful detail at about 2x: the inspector panel, two canvas cards, the review pin, the agent tree. Let it bleed off the bottom-right with `--e3`.
- Hover: `translateY(-4px)`, the crop pans 3% via a `object-position` transition (400ms), and the dot overlay brightens.
- Consider a 2+2 bento (Studio and Agents wide) instead of four equal columns.

**7. Make the flow panel tell its story.**
- Wires are `#c4c2bc` at 1.4px and invisible. Use `stroke: rgba(22,72,255,.4); stroke-width: 1.5; stroke-dasharray: 3 5`, animate `stroke-dashoffset` (1.4s linear), and send one 6px orange dot travelling along each path with `offset-path`.
- On reveal, tick the checklist in sequence (280ms per item), fill the progress bar to 71%, then pulse the merge button once.
- Merge button: GitHub green is off-palette, so use ink or electric blue.
- Replace the two blurry sunset blobs with one 140px gradient band along the panel's bottom edge, with grain. Cut the panel padding to `40px 40px 48px`; the top is dead space.

**8. Fill the den's empty card.**
- Stamp 220px, name at 64px/600, role at 17px.
- Delete the metrics row (it repeats 1,303 again). Put a live mono status line in its place: `Critic · reviewing CheckoutCard.tsx · 2m`, with a blinking caret.
- Picker tiles: give each companion its own tint at 14% alpha instead of beige.
  - Selected: solid colour with `box-shadow: 0 0 0 2px var(--ink)`.
  - Hover: the mascot hops (`translateY(-5px) rotate(-5deg)`, spring) and a name tooltip appears.
- Personality detail: the chosen companion becomes the avatar on the hero phone and in the flow task card (store it in `localStorage`).

**9. Promote the dotted agent marks; they're the best idea on the page.**
- They currently sit idle in grey at 0.62 white. Idle each mark in its own `data-color` at 0.55 alpha, scale them 1.4x and give them a full row.
- Use one canvas across the whole field so moving the pointer across the row ripples every mark (true Akai behaviour), instead of six separate tiles.
- Security list: drop the icon boxes and use 20px titles with mono `01` to `04` numerals in electric blue. Raise the arcs to 0.7 opacity or delete them.

**10. Turn the closing and footer into one climax.**
- Merge them into one continuous electric block: `#1648ff` plus grain at 0.14.
- Headline at `clamp(56px, 8vw, 140px)` in white. Use new copy, not the repeated H1 (for example "Your den is waiting.").
- Reuse the dotted fox from fix 3 at 640px behind it, still pointer-reactive. A mascot peeks over the primary CTA.
- Footer bigword: replace the blue-to-yellow-to-orange WordArt gradient with Ghost-style tonal emboss on the same blue: `color: #2a5cff; text-shadow: 0 1px 0 rgba(255,255,255,.22), 0 -1px 0 rgba(0,8,60,.35)`.
- Links in white at 0.8, fine print in mono at 0.6. Drop the warm grey `.hp-footcard` pill.
- Stop the 16s background pan (`closing-pan`); ambient motion on a CTA block reads as a screensaver.

**Also fix these bugs:**
- The nav "Download" label sits high in the pill. Check `line-height` and `align-items` coming from `site.css`.
- The grain layer (`body::after`, `z-index: 80`, multiply) sits over the screenshots and text. Move it under the content or apply it only to background slabs.
- The mobile H1 orphans "app." (`text-wrap: balance` fixes it).
- Retake the screenshots without the browser-extension "IM" bubble.

**Motion choreography:**
- H1 lines rise from a mask (`translateY(105%)` to 0, 700ms `cubic-bezier(.2,.8,.2,1)`, 70ms stagger).
- The product rises 900ms after a 180ms delay.
- The phone lands 250ms later, rotating from 4deg to -3deg with a spring.
- Everything else stays still.

## 3. Remove or simplify

- Every repeat of "free / open source / 1,303 plugins" except the announce bar and one line in the closing.
- `.hp-pill`, `.hp-chips`, the CTA `::before` tab, the den metrics, and the theatre footer caption (it repeats the tab labels). Shrink the "LIVE" indicator to just a dot.
- The `.hp-sit` fox on the frame (move it to the phone) and the inner traffic lights.
- Dead DOM and JS: `.hp-stripes-bg`, `.hp-aurora`, `.hp-snow` (JS still creates 20 flakes for a hidden node), and the 26-path `.hp-sculpt` SVG.
- `home.css` is 4,422 lines of stacked "final direction" overrides, including ribbons, ticker, wave and footer-cols that are all `display: none`. Collapse it to one pass of about 1,500 lines. The override layering is why radii and shadows disagree.
- Ambient loops: the cloud drift, the closing pan and the den autoplay. Let the den autoplay stop after the first hover, not only after a click.

## 4. North star

Use one material system and one bold idea per section, and make the product the hero rather than the decoration around it. If a detail exists only because a reference site had it, cut it.
