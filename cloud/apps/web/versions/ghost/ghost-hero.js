;(function () {
  'use strict'

  const $ = (sel, el = document) => el.querySelector(sel)
  const $$ = (sel, el = document) => Array.from(el.querySelectorAll(sel))
  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

  const nav = $('.nav.g-nav')
  const announceClose = $('#g-announce-close')
  if (nav && announceClose) {
    announceClose.addEventListener('click', () => {
      nav.classList.add('is-dismissed')
    })
  }

  // Scene-synced Ghost notification rows

  const NOTES = {
    studio: [
      'Click any element in your app.',
      'Nudge spacing to 12px.',
      'Contrast checked in Hazel.'
    ],
    canvas: [
      'Sketch four hero directions.',
      'Compare them side by side.',
      'Promote Quiet Minimal to Vite.'
    ],
    review: [
      'Box the modal at 390px.',
      'Pin a note to the overflow.',
      'Critic opens PR #128.'
    ],
    agents: [
      'Codex takes the token pass.',
      'Gemini runs the checks.',
      'Both still green.'
    ]
  }

  // Scene-synced supermemory review sheet

  const SHEET = {
    studio: {
      title: 'Tune it in place.',
      items: ['Click the button', 'Nudge the radius', 'Check every size']
    },
    canvas: {
      title: 'Four ways. Pick one.',
      items: ['Sketch four directions', 'Compare side by side', 'Promote the quiet one']
    },
    review: {
      title: 'Point at the pixels.',
      items: ['Draw a box', 'Leave a note', 'Critic opens a PR']
    },
    agents: {
      title: 'Let the den run.',
      items: ['Codex takes the tokens', 'Gemini runs the checks', 'Both still green']
    }
  }

  const notes = $('.g-notes')
  const noteTexts = notes ? $$('.g-note-text', notes).slice(0, 3) : []
  const sheetlet = $('.g-sheetlet')
  const sheetTitle = $('[data-sheet-title]')
  const sheetItems = $$('[data-sheet-item]').slice(0, 3)

  const restart = (el, cls) => {
    if (!el || reducedMotion()) return
    el.classList.remove(cls)
    void el.offsetWidth
    el.classList.add(cls)
  }

  const setScene = (scene) => {
    const items = NOTES[scene]
    if (notes && items) {
      noteTexts.forEach((el, i) => {
        if (items[i]) el.textContent = items[i]
      })
      restart(notes, 'is-swap')
    }

    restart($('.theatre-foot'), 'is-swap')

    const sheet = SHEET[scene]
    if (sheet) {
      if (sheetTitle) sheetTitle.textContent = sheet.title
      sheetItems.forEach((el, i) => {
        if (sheet.items[i]) el.textContent = sheet.items[i]
      })
      restart(sheetlet, 'is-swap')
    }
  }

  document.addEventListener('ceruden:scene', (e) => {
    setScene(e.detail && e.detail.scene)
  })

  // Mascots: pointer parallax, drag, boop and a wink from the nav fox

  const hero = $('.g-hero')
  const pets = $$('.g-pet')
  const brandMark = $('.g-brand .nav-mark')

  if (hero && pets.length && !reducedMotion()) {
    let raf = 0
    hero.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType !== 'mouse') return
        cancelAnimationFrame(raf)
        raf = requestAnimationFrame(() => {
          const rect = hero.getBoundingClientRect()
          const dx = (e.clientX - rect.left) / rect.width - 0.5
          const dy = (e.clientY - rect.top) / Math.min(rect.height, 820) - 0.5
          pets.forEach((p) => {
            if (p.dataset.dragged) return
            const depth = Number(p.dataset.depth || 0.5)
            p.style.setProperty('--px', `${(-dx * 22 * depth).toFixed(1)}px`)
            p.style.setProperty('--py', `${(-dy * 16 * depth).toFixed(1)}px`)
          })
        })
      },
      { passive: true }
    )
  }

  pets.forEach((p) => {
    let startX = 0
    let startY = 0
    let baseX = 0
    let baseY = 0
    let moved = false

    p.addEventListener('pointerdown', (e) => {
      e.preventDefault()
      try {
        p.setPointerCapture(e.pointerId)
      } catch (err) {}
      startX = e.clientX
      startY = e.clientY
      baseX = parseFloat(p.style.getPropertyValue('--px')) || 0
      baseY = parseFloat(p.style.getPropertyValue('--py')) || 0
      moved = false
      p.classList.add('is-dragging')
    })

    p.addEventListener('pointermove', (e) => {
      if (!p.classList.contains('is-dragging')) return
      const dx = e.clientX - startX
      const dy = e.clientY - startY
      if (Math.abs(dx) + Math.abs(dy) > 4) {
        moved = true
        p.dataset.dragged = '1'
      }
      p.style.setProperty('--px', `${(baseX + dx).toFixed(1)}px`)
      p.style.setProperty('--py', `${(baseY + dy).toFixed(1)}px`)
    })

    const end = (e) => {
      if (!p.classList.contains('is-dragging')) return
      try {
        if (p.hasPointerCapture(e.pointerId)) p.releasePointerCapture(e.pointerId)
      } catch (err) {}
      p.classList.remove('is-dragging')
      if (!moved) {
        p.classList.remove('is-boop')
        void p.offsetWidth
        p.classList.add('is-boop')
        if (brandMark) {
          brandMark.classList.remove('is-wink')
          void brandMark.offsetWidth
          brandMark.classList.add('is-wink')
        }
      }
    }

    p.addEventListener('pointerup', end)
    p.addEventListener('pointercancel', end)
    p.addEventListener('animationend', (e) => {
      if (e.animationName === 'g-boop') p.classList.remove('is-boop')
    })
  })

  if (brandMark) {
    brandMark.addEventListener('animationend', (e) => {
      if (e.animationName === 'wink') brandMark.classList.remove('is-wink')
    })
  }

  // Beyond the hero, swap the overlay nav for light paper glass

  const heroEl = $('.g-hero')
  if (nav && heroEl) {
    const syncPast = () => {
      const past = scrollY > heroEl.offsetHeight - 90
      nav.classList.toggle('is-past', past)
    }
    addEventListener('scroll', syncPast, { passive: true })
    addEventListener('resize', syncPast)
    syncPast()
  }
})()
