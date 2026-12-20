;(function () {
  'use strict'

  const $ = (sel, el = document) => el.querySelector(sel)
  const $$ = (sel, el = document) => Array.from(el.querySelectorAll(sel))
  const A = '../../../assets'

  const POSTS = {
    'design-on-your-real-app': {
      title: 'Design on your real app',
      category: 'Launch',
      badge: 'sky',
      date: 'December 18, 2026',
      read: '6 min read',
      byline: 'Team Ceruden',
      excerpt: 'Why the fastest way to ship a change is to point at the live element and let the den make it real.',
      coverClass: 'cover-launch',
      coverInner:
        '<span class="cover-pixels" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>' +
        '<span class="cover-word">Design on<br>your real app</span>' +
        '<img class="cover-shot" src="' + A + '/screens/studio-daylight.webp" width="1440" height="873" alt="" draggable="false" />' +
        '<img class="cover-pet" src="' + A + '/mascots/F1.webp" width="512" height="512" alt="" draggable="false" />',
      body:
        '<p class="blog-lead">Most design tools ask you to imagine the product somewhere else. Ceruden starts where the product actually lives: your running app.</p>' +
        '<h2>Point at the thing</h2>' +
        '<p>Click any element in your preview and Ceruden frames it. The layer tree, styles, code and breakpoint come along for the ride. Type a note in plain language and the den gets a task with real context instead of a screenshot and a guess.</p>' +
        '<p>There is no export step. No redlines. No ticket that says make it pop three days later.</p>' +
        '<figure class="blog-figure"><img src="' + A + '/screens/studio-daylight.webp" width="1440" height="873" alt="The Ceruden Studio workspace with Critic reviewing a checkout CTA beside the live app" loading="lazy" draggable="false" /><figcaption>Critic reviewing the checkout CTA beside the live app in Ceruden Studio.</figcaption></figure>' +
        '<h2>A den, not a single chat</h2>' +
        '<p>Critic looks for contrast, clipped states and missing affordances. Builder writes the change. Motion tunes how it moves. They work in parallel on your machine while you keep reviewing.</p>' +
        '<blockquote><p>Click it. Say it. Watch it ship.</p></blockquote>' +
        '<p>When a pass is ready, you see the diff, the checks and a preview. Merge on your terms, or send it back with another note.</p>' +
        '<h2>Free, local and yours</h2>' +
        '<p>Ceruden is MIT licensed, runs on macOS and brings Claude Code, Codex, Gemini CLI or OpenCode. Your code, keys and sessions stay local. Download it from GitHub and meet the den.</p>',
      more: ['critic-never-blinks', 'the-den-is-the-product', 'a-logo-that-barks-in-pixels']
    },
    'critic-never-blinks': {
      title: 'Critic never blinks',
      category: 'Process',
      badge: 'pink',
      date: 'December 11, 2026',
      read: '4 min read',
      byline: 'Team Ceruden',
      excerpt: 'How one very picky companion checks every pixel, breakpoint and focus ring while you keep clicking.',
      coverClass: 'cover-critic',
      coverInner:
        '<span class="cover-pixels" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>' +
        '<span class="cover-word">Critic<br>never<br>blinks</span>' +
        '<img class="cover-shot" src="' + A + '/screens/artifacts-genui.webp" width="1280" height="778" alt="" draggable="false" />' +
        '<img class="cover-pet" src="' + A + '/mascots/A1.webp" width="512" height="512" alt="" draggable="false" />',
      body:
        '<p class="blog-lead">Every den needs someone who will say the button is two pixels off. Ours is Critic.</p>' +
        '<h2>It starts with the pixels</h2>' +
        '<p>Critic reads the live DOM, the computed styles and the tokens behind them. It checks spacing, contrast, focus rings and every breakpoint you care about, then writes notes that point to the exact element.</p>' +
        '<p>Nothing gets lost in translation. A note includes the file, the selector, the viewport and a short reason.</p>' +
        '<figure class="blog-figure"><img src="' + A + '/screens/artifacts-genui.webp" width="1280" height="778" alt="Two open review pins on a checkout mockup ready to send to an agent" loading="lazy" draggable="false" /><figcaption>Two open review pins ready to send to the den as one task.</figcaption></figure>' +
        '<h2>Opinionated, not arbitrary</h2>' +
        '<p>Critic has taste, but it shows its work. When it flags a missing focus style or a modal that clips at 390, you can inspect the finding and decide.</p>' +
        '<div class="blog-callout"><p>Every note is measured. Every fix is checked again.</p></div>' +
        '<p>When you send notes to the den, they arrive as one structured task. Builder and Motion pick it up, and Critic reviews the result before you ever see it.</p>' +
        '<p>It is the most patient reviewer we have ever worked with. It also has the strongest opinions about rounded corners.</p>',
      more: ['design-on-your-real-app', 'the-den-is-the-product', 'local-first-is-a-feature']
    },
    'the-den-is-the-product': {
      title: 'The den is the product',
      category: 'Agents',
      badge: 'lime',
      date: 'December 4, 2026',
      read: '5 min read',
      byline: 'Team Ceruden',
      excerpt: 'Twenty companions, one shared workspace. Why we gave every agent a name, a face and a point of view.',
      coverClass: 'cover-den',
      coverInner:
        '<span class="cover-pixels" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>' +
        '<span class="cover-word">The den<br>is the<br>product</span>' +
        '<span class="cover-pets" aria-hidden="true"><img src="' + A + '/mascots/A1.webp" width="512" height="512" alt="" loading="lazy" draggable="false" /><img src="' + A + '/mascots/B1.webp" width="512" height="512" alt="" loading="lazy" draggable="false" /><img src="' + A + '/mascots/F1.webp" width="512" height="512" alt="" loading="lazy" draggable="false" /><img src="' + A + '/mascots/R3.webp" width="512" height="512" alt="" loading="lazy" draggable="false" /></span>',
      body:
        '<p class="blog-lead">A single chat box is a lonely way to build software. Ceruden gives you a den.</p>' +
        '<h2>Companions, not tabs</h2>' +
        '<p>Critic, Builder, Motion, Scout and the rest of the crew each have a face and a job. You can see who is working, what they are checking and when one of them needs a decision.</p>' +
        '<p>The den runs on your machine. Pick a model for each worker, keep a thread beside the live preview, and steer anyone mid-task without losing their context.</p>' +
        '<figure class="blog-figure"><img src="' + A + '/screens/harness-hud.webp" width="1440" height="875" alt="The Ceruden Harness HUD showing parallel workers, an advisor concern and multi-model fan-out" loading="lazy" draggable="false" /><figcaption>The Harness HUD: parallel workers, advisor concerns and a fan-out you can read at a glance.</figcaption></figure>' +
        '<h2>Playful on the surface, serious underneath</h2>' +
        '<p>Ceru keeps spirits up, but the work is measured. Tests rerun as edits land. Screenshots verify 1440, 820 and 390. Small notes roll up into one reviewed pull request.</p>' +
        '<div class="blog-callout"><p>Twenty companions. One workspace. One den.</p></div>' +
        '<p>You stay in charge. The den just makes the next step feel lighter.</p>',
      more: ['design-on-your-real-app', 'critic-never-blinks', 'local-first-is-a-feature']
    },
    'a-logo-that-barks-in-pixels': {
      title: 'A logo that barks in pixels',
      category: 'Craft',
      badge: 'pink',
      date: 'November 27, 2026',
      read: '3 min read',
      byline: 'Team Ceruden',
      excerpt: 'Why Ceruden\'s new wordmark, Ceru\'s face and a very rounded display face finally feel like one family.',
      coverClass: 'cover-logo',
      coverInner:
        '<span class="cover-word">A logo<br>that barks<br>in pixels</span>' +
        '<span class="cover-mark" aria-hidden="true"><svg viewBox="-2 -2 68 68"><path d="M27.5 19.5L18 3L6.5 31L25.5 50.5M36.5 19.5L46 3L57.5 31L38.5 50.5" fill="none" stroke="currentColor" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M28.4 56.4H35.6L32 61Z" fill="#ff6f2a" stroke="#ff6f2a" stroke-width="2.2" stroke-linejoin="round"/><path d="M20 30.5q3.5 3 7 0M37 30.5q3.5 3 7 0" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/></svg></span>' +
        '<span class="cover-swatches" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>',
      body:
        '<p class="blog-lead">We loved Anidachi\'s voice so much that we asked an honest question: what would our own wordmark look like in that rounded, pixel-blocked face?</p>' +
        '<h2>One face, a whole family</h2>' +
        '<p>The new ceruden wordmark is set in our display face, paired with Ceru\'s line-drawn fox. Squared letterforms, soft corners and one orange nose. The mark and the type finally speak the same language.</p>' +
        '<p>It also works at every scale: a black chip on the light header, a giant masthead on the homepage, and the pale outline fox behind the footer.</p>' +
        '<blockquote><p>Cerulean for Ceru. Electric blue for the work. Acid lime and hot pink for the play.</p></blockquote>' +
        '<h2>Build the brand, not a costume</h2>' +
        '<p>We kept the system strict. One display face for headlines, one rounded face for reading, five core colors and plenty of air. Then we let the type be loud.</p>' +
        '<p>The result feels less like a template and more like a place. Come in, meet Ceru, and point at something.</p>',
      more: ['design-on-your-real-app', 'the-phone-in-your-pocket', 'the-den-is-the-product']
    },
    'the-phone-in-your-pocket': {
      title: 'The phone in your pocket',
      category: 'Releases',
      badge: 'ink',
      date: 'November 20, 2026',
      read: '4 min read',
      byline: 'Team Ceruden',
      excerpt: 'How the Ceruden phone companion keeps you close to the den, end to end encrypted, without a cloud queue.',
      coverClass: 'cover-pocket',
      coverInner:
        '<span class="cover-pixels" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>' +
        '<span class="cover-word">The phone<br>in your<br>pocket</span>' +
        '<img class="cover-shot" src="' + A + '/screens/hero-daylight.webp" width="1440" height="873" alt="" draggable="false" />' +
        '<img class="cover-pet" src="' + A + '/mascots/F1.webp" width="512" height="512" alt="" draggable="false" />',
      body:
        '<p class="blog-lead">The best part of a big screen is walking away from it. The second best part is checking in without heading back to your desk.</p>' +
        '<h2>In step, end to end</h2>' +
        '<p>The Ceruden phone companion stays connected to your Mac over an encrypted link. See what Critic found, approve a fix or send a note back while the kettle boils.</p>' +
        '<figure class="blog-figure"><img src="' + A + '/screens/hero-daylight.webp" width="1440" height="873" alt="The Ceruden workspace with a live checkout preview and the phone companion in step" loading="lazy" draggable="false" /><figcaption>The live checkout preview and the phone companion share one thread.</figcaption></figure>' +
        '<p>Nothing queues in the cloud. Your laptop and phone talk directly, and the den keeps its state on your machine.</p>' +
        '<h2>Small screen, full picture</h2>' +
        '<p>The phone view is not a shrunken dashboard. It shows the task, the change and the checks that matter, with one thumb-sized action at the bottom.</p>' +
        '<div class="blog-callout"><p>Open the den from your pocket, approve the change, and get back to your evening.</p></div>',
      more: ['design-on-your-real-app', 'local-first-is-a-feature', 'critic-never-blinks']
    },
    'local-first-is-a-feature': {
      title: 'Local-first is a feature',
      category: 'Craft',
      badge: 'pink',
      date: 'November 13, 2026',
      read: '4 min read',
      byline: 'Team Ceruden',
      excerpt: 'Your code, keys and sessions stay on your Mac. Here is why that makes the whole den faster and calmer.',
      coverClass: 'cover-local',
      coverInner:
        '<span class="cover-pixels" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>' +
        '<span class="cover-word">Local<br>first is<br>a feature</span>' +
        '<img class="cover-shot" src="' + A + '/screens/harness-hud.webp" width="1440" height="875" alt="" draggable="false" />' +
        '<img class="cover-pet" src="' + A + '/mascots/A1.webp" width="512" height="512" alt="" draggable="false" />',
      body:
        '<p class="blog-lead">Every tool says it is fast. Few tell you where your code goes. Ours stays on your Mac.</p>' +
        '<h2>Local by default</h2>' +
        '<p>Your app runs on your machine. So does Ceruden. Sessions, notes, keys and screenshots live beside your project, not in a queue you cannot see.</p>' +
        '<p>Bring your own agents and API keys. Nothing is collected, nothing trains on your work, and the whole thing is MIT licensed.</p>' +
        '<div class="blog-callout"><p>No account. No cloud queue. No telemetry.</p></div>' +
        '<h2>Why it feels faster</h2>' +
        '<p>Local means no upload wait and no round trip to a remote browser. Clicking an element frames it instantly. Tests run where the code already is.</p>' +
        '<figure class="blog-figure"><img src="' + A + '/screens/harness-hud.webp" width="1440" height="875" alt="The Harness HUD running locally with plan, edits, verification and a pull request" loading="lazy" draggable="false" /><figcaption>The Harness HUD running locally: plan, edits, verification and the pull request.</figcaption></figure>' +
        '<p>That is not a compromise for privacy. It is simply the better way to build.</p>',
      more: ['design-on-your-real-app', 'the-den-is-the-product', 'the-phone-in-your-pocket']
    }
  }

  const ORDER = Object.keys(POSTS)

  // Index filters

  const grid = $('[data-blog-grid]')
  if (grid) {
    const buttons = $$('[data-filter]')
    const cards = $$('.blog-card', grid)
    const empty = $('[data-blog-empty]')
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.dataset.filter
        buttons.forEach((b) => {
          const on = b === btn
          b.classList.toggle('is-active', on)
          b.setAttribute('aria-pressed', String(on))
        })
        let shown = 0
        cards.forEach((card) => {
          const match = filter === 'all' || card.dataset.category === filter
          card.hidden = !match
          if (match) {
            shown += 1
            card.classList.add('is-revealed')
          }
        })
        if (empty) empty.hidden = shown !== 0
      })
    })
  }

  // Article rendering from the post slug

  const article = $('[data-article]')
  if (article) {
    const params = new URLSearchParams(location.search)
    let slug = params.get('post') || ORDER[0]
    if (!POSTS[slug]) slug = ORDER[0]
    const post = POSTS[slug]

    document.title = post.title + ' | Den Notes'
    const meta = $('meta[name="description"]')
    if (meta) meta.setAttribute('content', post.excerpt)

    const text = (sel, value) => {
      const el = $(sel)
      if (el) el.textContent = value
    }
    text('[data-post-title]', post.title)
    text('[data-post-excerpt]', post.excerpt)
    text('[data-post-date]', post.date)
    text('[data-post-read]', post.read)
    text('[data-post-byline]', post.byline)

    const badge = $('[data-post-badge]')
    if (badge) {
      badge.textContent = post.category
      badge.className = 'blog-badge blog-badge--' + post.badge
    }

    const cover = $('[data-post-cover]')
    if (cover) {
      cover.innerHTML = '<div class="blog-cover ' + post.coverClass + '">' + post.coverInner + '</div>'
    }

    const body = $('[data-post-body]')
    if (body) body.innerHTML = post.body

    const more = $('[data-post-more]')
    if (more) {
      const picks = (post.more || ORDER.filter((s) => s !== slug).slice(0, 3)).filter((s) => POSTS[s])
      more.innerHTML = picks
        .map((s) => {
          const p = POSTS[s]
          return (
            '<article class="blog-card">' +
            '<a class="blog-cover ' +
            p.coverClass +
            '" href="./post.html?post=' +
            s +
            '" aria-label="Read ' +
            p.title +
            '">' +
            p.coverInner +
            '</a>' +
            '<div class="blog-card-body">' +
            '<p class="blog-meta"><span>' +
            p.date +
            '</span><span aria-hidden="true">·</span><span>' +
            p.read +
            '</span></p>' +
            '<h3 class="blog-title"><a href="./post.html?post=' +
            s +
            '">' +
            p.title +
            '</a></h3>' +
            '<div class="blog-byline"><span class="blog-author"><img src="' +
            A +
            '/mascots/F1.webp" width="26" height="26" alt="" loading="lazy" draggable="false" />' +
            p.byline +
            '</span><span class="blog-badge blog-badge--' +
            p.badge +
            '">' +
            p.category +
            '</span></div>' +
            '</div>' +
            '</article>'
          )
        })
        .join('')
    }
  }
})()
