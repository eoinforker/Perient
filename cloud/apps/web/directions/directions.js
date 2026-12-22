;(function () {
  'use strict'

  const $ = (sel, el = document) => el.querySelector(sel)
  const $$ = (sel, el = document) => Array.from(el.querySelectorAll(sel))
  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

  // Mobile menus

  $$('[data-menu-btn]').forEach((btn) => {
    const menu = $('#' + btn.getAttribute('aria-controls'))
    if (!menu) return
    const set = (open) => {
      menu.hidden = !open
      btn.setAttribute('aria-expanded', String(open))
    }
    btn.addEventListener('click', () => {
      const open = menu.hidden
      $$('.d-menu').forEach((m) => { if (m !== menu) m.hidden = true })
      set(open)
    })
    $$('a', menu).forEach((a) => a.addEventListener('click', () => set(false)))
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !menu.hidden) {
        set(false)
        btn.focus()
      }
    })
  })

  // Announcement strips

  $$('[data-announce-close]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const strip = btn.closest('[data-announce]')
      if (strip) strip.remove()
    })
  })

  // Hero scene tabs: switch screenshot and copy

  $$('[data-tabs]').forEach((tabs) => {
    const scope = tabs.closest('[data-scope]') || document
    const buttons = $$('[data-shot]', tabs)
    const imgs = $$('[data-shot-img]', scope)
    const titles = $$('[data-shot-title]', scope)
    const labels = $$('[data-shot-label]', scope)
    const texts = $$('[data-shot-text]', scope)
    const links = $$('[data-shot-link]', scope)
    let timer = 0
    let touched = false

    const apply = (key, focus) => {
      const active = buttons.find((b) => b.dataset.shot === key)
      if (!active) return
      buttons.forEach((b) => {
        const on = b === active
        b.classList.toggle('is-active', on)
        b.setAttribute('aria-pressed', String(on))
        if (on && focus) b.focus()
      })
      imgs.forEach((img) => {
        img.classList.toggle('is-active', img.dataset.shotImg === key)
      })
      titles.forEach((el) => {
        if (active.dataset.title) el.textContent = active.dataset.title
      })
      labels.forEach((el) => {
        if (active.dataset.label) el.textContent = active.dataset.label
      })
      $$('.bh-note-text').forEach((el, i) => {
        const map = active.dataset.notes ? active.dataset.notes.split('|') : null
        if (map && map[i]) el.textContent = map[i]
      })
      texts.forEach((el) => {
        if (active.dataset.text) el.textContent = active.dataset.text
      })
      links.forEach((el) => {
        if (active.dataset.href) el.setAttribute('href', active.dataset.href)
      })
      if (!reducedMotion()) {
        titles.concat(labels, texts).forEach((el) => {
          el.classList.remove('is-swap')
          void el.offsetWidth
          el.classList.add('is-swap')
        })
      }
    }

    buttons.forEach((b) => {
      b.addEventListener('click', () => {
        touched = true
        apply(b.dataset.shot, false)
        if (tabs.hasAttribute('data-auto')) {
          clearInterval(timer)
          timer = setInterval(next, 6200)
        }
      })
      b.addEventListener('keydown', (e) => {
        const i = buttons.indexOf(b)
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault()
          const nextIndex = (i + (e.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length
          apply(buttons[nextIndex].dataset.shot, true)
        }
      })
    })

    const next = () => {
      if (document.hidden) return
      const current = buttons.findIndex((b) => b.classList.contains('is-active'))
      const n = buttons[(current + 1) % buttons.length]
      if (n) apply(n.dataset.shot, false)
    }

    if (tabs.hasAttribute('data-auto') && !reducedMotion()) {
      timer = setInterval(next, 6200)
    }
  })

  // Mascots: boop plus pointer parallax

  const pets = $$('.d-pet')
  const stages = $$('[data-parallax]')
  if (pets.length && !reducedMotion()) {
    stages.forEach((stage) => {
      let raf = 0
      stage.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return
        cancelAnimationFrame(raf)
        raf = requestAnimationFrame(() => {
          const r = stage.getBoundingClientRect()
          const dx = (e.clientX - r.left) / r.width - 0.5
          const dy = (e.clientY - r.top) / r.height - 0.5
          $$('.d-pet', stage).forEach((p) => {
            const depth = Number(p.dataset.depth || 0.5)
            p.style.setProperty('--px', `${(-dx * 24 * depth).toFixed(1)}px`)
            p.style.setProperty('--py', `${(-dy * 16 * depth).toFixed(1)}px`)
          })
        })
      }, { passive: true })
    })
  }

  pets.forEach((p) => {
    p.addEventListener('click', () => {
      p.classList.remove('is-boop')
      void p.offsetWidth
      p.classList.add('is-boop')
    })
    p.addEventListener('animationend', (e) => {
      if (e.animationName === 'd-boop') p.classList.remove('is-boop')
    })
  })

  // Fixed dark-to-paper nav for the blue horizon direction

  const bhNav = $('.bh-nav')
  const bhHero = $('.bh-hero')
  if (bhNav && bhHero) {
    const sync = () => {
      bhNav.classList.toggle('is-scrolled', scrollY > 8)
      bhNav.classList.toggle('is-past', scrollY > bhHero.offsetHeight - 90)
    }
    addEventListener('scroll', sync, { passive: true })
    addEventListener('resize', sync)
    sync()
  }

  // Booking-style slot pickers

  $$('[data-slots]').forEach((group) => {
    const buttons = $$('[data-slot]', group)
    const label = $('[data-slot-label]', group.closest('[data-slots-scope]') || document)
    buttons.forEach((b) => {
      b.addEventListener('click', () => {
        buttons.forEach((x) => {
          x.classList.toggle('is-active', x === b)
          x.setAttribute('aria-pressed', String(x === b))
        })
        if (label) label.textContent = b.dataset.slot
      })
    })
  })
})()
