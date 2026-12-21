;(function () {
  'use strict'

  const root = document.documentElement
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches

  if (!reduce) {
    root.classList.add('spl-js')
    const items = Array.from(document.querySelectorAll('[data-spl-reveal]'))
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

  const nav = document.querySelector('.spl-nav')
  const syncNav = () => {
    if (nav) nav.classList.toggle('is-scrolled', scrollY > 8)
  }
  addEventListener('scroll', syncNav, { passive: true })
  syncNav()

  const menuBtn = document.querySelector('.spl-menu-btn')
  const menu = document.getElementById('spl-menu')
  if (menuBtn && menu) {
    const setOpen = (open) => {
      menu.hidden = !open
      menuBtn.setAttribute('aria-expanded', String(open))
      menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu')
    }
    menuBtn.addEventListener('click', () => setOpen(menu.hidden))
    menu.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setOpen(false)))
  }

  // Hero scene orbit parallax

  const world = document.querySelector('[data-spl-world]')
  if (world && !reduce) {
    let raf = 0
    let targetX = 0
    let targetY = 0
    let currentX = 0
    let currentY = 0
    const set = () => {
      currentX += (targetX - currentX) * 0.12
      currentY += (targetY - currentY) * 0.12
      world.style.setProperty('--mx', currentX.toFixed(3))
      world.style.setProperty('--my', currentY.toFixed(3))
      if (Math.abs(targetX - currentX) > 0.002 || Math.abs(targetY - currentY) > 0.002) {
        raf = requestAnimationFrame(set)
      } else {
        raf = 0
      }
    }
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(set)
    }
    window.addEventListener(
      'pointermove',
      (event) => {
        const x = event.clientX / innerWidth - 0.5
        const y = event.clientY / innerHeight - 0.5
        targetX = Math.max(-0.7, Math.min(0.7, x * 1.4))
        targetY = Math.max(-0.7, Math.min(0.7, y * 1.4))
        kick()
      },
      { passive: true }
    )
    window.addEventListener('pointerleave', () => {
      targetX = 0
      targetY = 0
      kick()
    })
  }

  // Feature card tilt

  const cards = Array.from(document.querySelectorAll('.spl-tilt'))
  if (cards.length && !reduce) {
    cards.forEach((card) => {
      card.addEventListener(
        'pointermove',
        (event) => {
          const rect = card.getBoundingClientRect()
          const px = (event.clientX - rect.left) / rect.width - 0.5
          const py = (event.clientY - rect.top) / rect.height - 0.5
          card.style.setProperty('--ry', (px * 4.5).toFixed(2) + 'deg')
          card.style.setProperty('--rx', (-py * 4.5).toFixed(2) + 'deg')
        },
        { passive: true }
      )
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--ry', '0deg')
        card.style.setProperty('--rx', '0deg')
      })
    })
  }
})()
