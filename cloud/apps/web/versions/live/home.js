;(function () {
  'use strict'

  const root = document.documentElement
  root.classList.add('js')
  const $ = (sel, el = document) => el.querySelector(sel)
  const $$ = (sel, el = document) => Array.from(el.querySelectorAll(sel))
  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

  const SHOTS = {
    workspace: {
      light: '../../assets/screens/hero-daylight.webp',
      dark: '../../assets/screens/hero-obsidian.webp',
      alt: 'Ceruden workspace with several agents working in parallel and a phone companion showing a checkout flow',
      caption: 'Every agent gets its own worktree. Watch them all at once.'
    },
    studio: {
      light: '../../assets/screens/studio-daylight.webp',
      dark: '../../assets/screens/studio-obsidian.webp',
      alt: 'Ceruden Studio inspecting a checkout form, with spacing and color controls beside the live app',
      caption: 'Click any element in your live app and tune it by hand.'
    },
    canvas: {
      light: '../../assets/screens/blank-canvas.webp',
      dark: '../../assets/screens/blank-canvas.webp',
      alt: 'Ceruden Canvas showing four hero layout directions side by side',
      caption: 'Four directions side by side, before there is a repo.'
    },
    review: {
      light: '../../assets/screens/artifacts-genui.webp',
      dark: '../../assets/screens/artifacts-genui.webp',
      alt: 'A screenshot with boxed review notes pinned to specific regions',
      caption: 'Draw a box, leave a note. The agent knows exactly where.'
    },
    agents: {
      light: '../../assets/screens/harness-hud.webp',
      dark: '../../assets/screens/harness-hud.webp',
      alt: 'The agents panel showing a tree of workers, a reviewer note and an accept or reject change card',
      caption: 'See every step. Steer, pause or restart any agent.'
    }
  }

  const DEN = [
    ['A1', 'Critic', 'Reviews every change before it merges and catches colors that drift.'],
    ['E1', 'Wave', 'Says hello, shows you around and handles quick questions.'],
    ['K2', 'Arctic', 'Checks text is easy to read and buttons are easy to hit.'],
    ['B1', 'Builder', 'Runs the big refactors and keeps the tests green.'],
    ['D1', 'Motion', 'Makes sure animations feel smooth and respect reduced motion.'],
    ['F1', 'Beret', 'Sketches new directions on the canvas.'],
    ['G1', 'Coffee', 'Works the night shift and briefs you in the morning.'],
    ['H1', 'Explorer', 'Finds the right tools and connectors for the job.'],
    ['H2', 'Beanie', 'Looks after models running on your own machine.'],
    ['I1', 'Owl', 'Runs scheduled checks and only wakes you when it matters.'],
    ['J1', 'Otter', 'Keeps dependencies fresh and pull requests tidy.'],
    ['L2', 'Bunny', 'Tries your layout on phones and tablets.'],
    ['M1', 'Cat', 'Watches for leaked secrets and odd licenses.'],
    ['N1', 'Capybara', 'Calms flaky tests and keeps spending in check.'],
    ['O1', 'Shiba', 'Keeps review notes pinned to the right place.'],
    ['P3', 'Kitsune', 'Races several models on the same task and picks the best.'],
    ['Q1', 'Panda', 'Brings your old AI chats in, without duplicates.'],
    ['R3', 'Frog', 'Spots anything clipped, overlapping or off the edge.'],
    ['S2', 'Penguin', 'Keeps your phone connected to your laptop.'],
    ['T1', 'Red Panda', 'Turns repeated feedback into house rules.']
  ]

  const INSTALL = {
    brew: 'brew install --cask eoinforker/ceruden/ceruden',
    source: 'git clone https://github.com/eoinforker/ceruden.git\ncd ceruden && pnpm install && pnpm dev'
  }

  // Theme

  const themeBtn = $('#theme-toggle-btn')
  let activeShot = 'workspace'

  function applyTheme(theme, persist) {
    root.dataset.theme = theme
    if (persist) {
      try {
        localStorage.setItem('ceruden-site-theme', theme)
      } catch (e) {}
    }
    if (themeBtn) {
      themeBtn.setAttribute('aria-label', theme === 'obsidian' ? 'Switch to light theme' : 'Switch to dark theme')
    }
    setShot(activeShot, false)
  }

  function toggleTheme() {
    applyTheme(root.dataset.theme === 'obsidian' ? 'daylight' : 'obsidian', true)
  }

  if (themeBtn) themeBtn.addEventListener('click', toggleTheme)

  // Product shot

  const shotImg = $('#shot-img')
  const shotCaption = $('#shot-caption')

  function setShot(key, animate) {
    const spec = SHOTS[key]
    if (!spec || !shotImg) return
    activeShot = key
    $$('.shot-tab').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.shot === key)))
    const src = root.dataset.theme === 'obsidian' ? spec.dark : spec.light
    if (shotImg.getAttribute('src') === src) return
    const swap = () => {
      shotImg.src = src
      shotImg.alt = spec.alt
      if (shotCaption) shotCaption.textContent = spec.caption
    }
    if (!animate || reducedMotion()) return swap()
    const next = new Image()
    next.src = src
    shotImg.classList.add('is-swapping')
    const done = () => {
      swap()
      requestAnimationFrame(() => shotImg.classList.remove('is-swapping'))
    }
    Promise.all([next.decode().catch(() => {}), new Promise((r) => setTimeout(r, 200))]).then(done)
  }

  $$('.shot-tab').forEach((tab) => {
    tab.addEventListener('click', () => setShot(tab.dataset.shot, true))
    tab.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
      const tabs = $$('.shot-tab')
      const i = tabs.indexOf(tab) + (e.key === 'ArrowRight' ? 1 : -1)
      const nextTab = tabs[(i + tabs.length) % tabs.length]
      nextTab.focus()
      nextTab.click()
    })
  })

  $$('.tile').forEach((tile) => {
    tile.addEventListener('click', () => {
      setShot(tile.dataset.tile, true)
      $('#product').scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'center' })
    })
  })

  // Floating companions: pointer parallax, drag, and a boop on click

  const floaters = $$('.floater')
  const hero = $('.hero')
  if (hero && floaters.length && !reducedMotion()) {
    let raf = 0
    hero.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const rect = hero.getBoundingClientRect()
        const dx = (e.clientX - rect.left) / rect.width - 0.5
        const dy = (e.clientY - rect.top) / Math.min(rect.height, 700) - 0.5
        floaters.forEach((f) => {
          if (f.dataset.dragged) return
          const depth = Number(f.dataset.depth || 0.5)
          f.style.setProperty('--px', `${(-dx * 26 * depth).toFixed(1)}px`)
          f.style.setProperty('--py', `${(-dy * 18 * depth).toFixed(1)}px`)
        })
      })
    })
  }

  floaters.forEach((f) => {
    let startX = 0
    let startY = 0
    let baseX = 0
    let baseY = 0
    let moved = false

    f.addEventListener('pointerdown', (e) => {
      e.preventDefault()
      f.setPointerCapture(e.pointerId)
      startX = e.clientX
      startY = e.clientY
      baseX = parseFloat(f.style.getPropertyValue('--px')) || 0
      baseY = parseFloat(f.style.getPropertyValue('--py')) || 0
      moved = false
      f.classList.add('is-dragging')
    })

    f.addEventListener('pointermove', (e) => {
      if (!f.hasPointerCapture(e.pointerId)) return
      const dx = e.clientX - startX
      const dy = e.clientY - startY
      if (Math.abs(dx) + Math.abs(dy) > 4) moved = true
      f.dataset.dragged = '1'
      f.style.setProperty('--px', `${baseX + dx}px`)
      f.style.setProperty('--py', `${baseY + dy}px`)
    })

    const end = (e) => {
      if (!f.hasPointerCapture(e.pointerId)) return
      f.releasePointerCapture(e.pointerId)
      f.classList.remove('is-dragging')
      if (!moved) {
        f.classList.remove('is-boop')
        void f.offsetWidth
        f.classList.add('is-boop')
      }
    }
    f.addEventListener('pointerup', end)
    f.addEventListener('pointercancel', end)
    f.addEventListener('animationend', (e) => {
      if (e.animationName === 'boop') f.classList.remove('is-boop')
    })
  })

  // The den

  const grid = $('#den-grid')
  const cardImg = $('#den-card-img')
  const cardName = $('#den-card-name')
  const cardRole = $('#den-card-role')

  if (grid) {
    DEN.forEach(([id, name, role], i) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.className = 'den-pick'
      b.setAttribute('aria-pressed', String(i === 0))
      b.setAttribute('aria-label', name)
      const img = document.createElement('img')
      img.src = `../../assets/mascots/${id}.webp`
      img.alt = ''
      img.loading = 'lazy'
      img.width = 96
      img.height = 96
      b.appendChild(img)
      b.addEventListener('click', () => {
        $$('.den-pick', grid).forEach((p) => p.setAttribute('aria-pressed', String(p === b)))
        cardImg.src = img.src
        cardName.textContent = name
        cardRole.textContent = role
        cardImg.classList.remove('is-pop')
        void cardImg.offsetWidth
        cardImg.classList.add('is-pop')
      })
      grid.appendChild(b)
    })
  }

  // Install

  const code = $('#install-code')
  const copyBtn = $('#install-copy-btn')
  let activeInstall = 'brew'

  $$('.get-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      activeInstall = tab.dataset.install
      $$('.get-tab').forEach((t) => t.setAttribute('aria-selected', String(t === tab)))
      code.textContent = INSTALL[activeInstall]
    })
  })

  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(INSTALL[activeInstall])
        copyBtn.textContent = 'Copied'
      } catch (e) {
        copyBtn.textContent = 'Select and copy'
      }
      setTimeout(() => (copyBtn.textContent = 'Copy'), 1600)
    })
  }

  // Reveal on scroll

  const reveals = $$('.reveal')
  if ('IntersectionObserver' in window && !reducedMotion()) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          entry.target.classList.add('is-in')
          io.unobserve(entry.target)
        })
      },
      { rootMargin: '0px 0px -8% 0px' }
    )
    reveals.forEach((el, i) => {
      el.style.transitionDelay = `${(i % 4) * 70}ms`
      io.observe(el)
    })
  } else {
    reveals.forEach((el) => el.classList.add('is-in'))
  }

  // Manifesto: words settle from grey into ink as the paragraph scrolls past

  const manifesto = $('#manifesto-text')
  if (manifesto && !reducedMotion()) {
    const words = manifesto.textContent.trim().split(/\s+/)
    manifesto.textContent = ''
    const spans = words.map((word, i) => {
      const s = document.createElement('span')
      s.className = 'w'
      s.textContent = word
      manifesto.appendChild(s)
      if (i < words.length - 1) manifesto.appendChild(document.createTextNode(' '))
      return s
    })
    let ticking = false
    const paint = () => {
      ticking = false
      const r = manifesto.getBoundingClientRect()
      const start = innerHeight * 0.85
      const end = innerHeight * 0.35
      const p = Math.min(1, Math.max(0, (start - r.top) / (start - end + r.height * 0.6)))
      const lit = Math.round(p * spans.length)
      spans.forEach((s, i) => s.classList.toggle('is-on', i < lit))
    }
    addEventListener('scroll', () => {
      if (!ticking) {
        ticking = true
        requestAnimationFrame(paint)
      }
    }, { passive: true })
    paint()
  }

  // Scroll-linked motion: clouds drift, the product shot tilts up and settles

  const shotEl = $('.shot-frame')
  if (!reducedMotion()) {
    let pending = false
    const tick = () => {
      pending = false
      root.style.setProperty('--scroll', String(Math.round(scrollY)))
      if (shotEl) {
        const r = shotEl.getBoundingClientRect()
        const p = Math.min(1, Math.max(0, 1 - (r.top - innerHeight * 0.25) / (innerHeight * 0.6)))
        shotEl.style.setProperty('--shot-p', p.toFixed(3))
      }
    }
    addEventListener('scroll', () => {
      if (!pending) {
        pending = true
        requestAnimationFrame(tick)
      }
    }, { passive: true })
    tick()
  }

  // Keyboard: T toggles theme

  addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) || ''
    if (/INPUT|TEXTAREA|SELECT/.test(tag) || e.metaKey || e.ctrlKey || e.altKey) return
    if (e.key === 't' || e.key === 'T') toggleTheme()
  })

  applyTheme(root.dataset.theme === 'obsidian' ? 'obsidian' : 'daylight', false)
})()
