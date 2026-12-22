;(function () {
  'use strict'

  const root = document.documentElement
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches

  // Scroll reveals

  if (!reduce) {
    root.classList.add('cur-js')
    const items = Array.from(document.querySelectorAll('[data-reveal]'))
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return
            entry.target.classList.add('is-in')
            io.unobserve(entry.target)
          })
        },
        { threshold: 0.08, rootMargin: '0px 0px -5% 0px' }
      )
      items.forEach((item) => io.observe(item))
    } else {
      items.forEach((item) => item.classList.add('is-in'))
    }
  }

  // Nav border on scroll

  const nav = document.querySelector('.cur-nav')
  const syncNav = () => {
    if (nav) nav.classList.toggle('is-scrolled', scrollY > 8)
  }
  addEventListener('scroll', syncNav, { passive: true })
  syncNav()

  // Mobile menu

  const menuBtn = document.querySelector('.cur-menu-btn')
  const menu = document.getElementById('cur-menu')
  if (menuBtn && menu) {
    const setOpen = (open) => {
      menu.hidden = !open
      menuBtn.setAttribute('aria-expanded', String(open))
      menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu')
    }
    menuBtn.addEventListener('click', () => setOpen(menu.hidden))
    menu.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setOpen(false)))
  }

  // Workflow tabs

  const demo = document.querySelector('[data-cur-demo]')
  if (demo) {
    const buttons = Array.from(demo.querySelectorAll('.cur-demo-btn'))
    const shot = demo.querySelector('[data-cur-shot]')
    const title = demo.querySelector('[data-cur-title]')
    let timer = 0

    const swap = (button) => {
      if (button.classList.contains('is-active')) return
      buttons.forEach((btn) => {
        const on = btn === button
        btn.classList.toggle('is-active', on)
        btn.setAttribute('aria-selected', String(on))
      })
      const apply = () => {
        if (shot) {
          shot.src = button.dataset.curSrc
          shot.alt = button.dataset.curAlt || ''
          shot.classList.remove('is-swapping')
        }
        if (title) title.textContent = button.dataset.curLabel || ''
      }
      if (reduce || !shot) {
        apply()
        return
      }
      shot.classList.add('is-swapping')
      clearTimeout(timer)
      timer = setTimeout(apply, 180)
    }

    buttons.forEach((button) => {
      button.addEventListener('click', () => swap(button))
      button.addEventListener('keydown', (event) => {
        if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return
        event.preventDefault()
        const dir = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : -1
        const index = buttons.indexOf(button)
        const next = buttons[(index + dir + buttons.length) % buttons.length]
        swap(next)
        next.focus()
      })
    })
  }
})()
