;(function () {
  'use strict'

  const $ = (sel, el = document) => el.querySelector(sel)
  const $$ = (sel, el = document) => Array.from(el.querySelectorAll(sel))
  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

  // Dismiss announcement

  const nav = $('.nav.g-nav')
  const announceClose = $('#g-announce-close')
  if (nav && announceClose) {
    announceClose.addEventListener('click', () => {
      nav.classList.add('is-dismissed')
    })
  }

  // Scene-synced ghost notification cards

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

  const notes = $('.g-notes')
  const noteTexts = $$('.g-note-text', notes || document).slice(0, 3)
  const noteCards = $$('.g-note', notes || document).slice(0, 3)
  const setNotes = (scene) => {
    const items = NOTES[scene]
    if (!notes || !items) return
    noteTexts.forEach((el, i) => {
      if (items[i]) el.textContent = items[i]
    })
    noteCards.forEach((el, i) => el.classList.toggle('is-hot', i === noteCards.length - 1))
    if (!reducedMotion()) {
      notes.classList.remove('is-swap')
      void notes.offsetWidth
      notes.classList.add('is-swap')
    }
  }

  document.addEventListener('ceruden:scene', (e) => {
    setNotes(e.detail && e.detail.scene)
  })

  // Mascots: pointer parallax, drag, boop and a wink from the fox mark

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
      p.setPointerCapture(e.pointerId)
      startX = e.clientX
      startY = e.clientY
      baseX = parseFloat(p.style.getPropertyValue('--px')) || 0
      baseY = parseFloat(p.style.getPropertyValue('--py')) || 0
      moved = false
      p.classList.add('is-dragging')
    })

    p.addEventListener('pointermove', (e) => {
      if (!p.hasPointerCapture(e.pointerId)) return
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
      if (!p.hasPointerCapture(e.pointerId)) return
      p.releasePointerCapture(e.pointerId)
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

  // Once the hero has scrolled away, swap the dark overlay nav for a light glass bar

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
