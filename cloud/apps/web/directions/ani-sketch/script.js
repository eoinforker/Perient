;(function () {
  'use strict'

  const root = document.documentElement
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches

  if (!reduce) {
    root.classList.add('sk-js')
    const items = Array.from(document.querySelectorAll('[data-sk-reveal]'))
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

  const nav = document.querySelector('.sk-nav')
  const syncNav = () => {
    if (nav) nav.classList.toggle('is-scrolled', scrollY > 8)
  }
  addEventListener('scroll', syncNav, { passive: true })
  syncNav()

  const menuBtn = document.querySelector('.sk-menu-btn')
  const menu = document.getElementById('sk-menu')
  if (menuBtn && menu) {
    const setOpen = (open) => {
      menu.hidden = !open
      menuBtn.setAttribute('aria-expanded', String(open))
      menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu')
    }
    menuBtn.addEventListener('click', () => setOpen(menu.hidden))
    menu.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setOpen(false)))
  }

  // Quote carousel

  const carousel = document.querySelector('[data-sk-carousel]')
  if (carousel) {
    const slides = Array.from(carousel.querySelectorAll('[data-sk-slide]'))
    const dotsWrap = carousel.querySelector('[data-sk-dots]')
    const prev = carousel.querySelector('[data-sk-prev]')
    const next = carousel.querySelector('[data-sk-next]')
    let current = 0
    let timer = 0

    const dots = slides.map((_, index) => {
      if (!dotsWrap) return null
      const dot = document.createElement('button')
      dot.type = 'button'
      dot.setAttribute('aria-label', 'Show quote ' + (index + 1))
      dot.addEventListener('click', () => {
        show(index)
        restart()
      })
      dotsWrap.appendChild(dot)
      return dot
    })

    const show = (index) => {
      current = (index + slides.length) % slides.length
      slides.forEach((slide, i) => {
        const on = i === current
        slide.classList.toggle('is-active', on)
        slide.setAttribute('aria-hidden', String(!on))
      })
      dots.forEach((dot, i) => {
        if (!dot) return
        dot.classList.toggle('is-on', i === current)
        dot.setAttribute('aria-pressed', String(i === current))
      })
    }

    const restart = () => {
      clearInterval(timer)
      if (reduce) return
      timer = setInterval(() => show(current + 1), 5600)
    }

    if (prev) prev.addEventListener('click', () => { show(current - 1); restart() })
    if (next) next.addEventListener('click', () => { show(current + 1); restart() })
    carousel.addEventListener('pointerenter', () => clearInterval(timer))
    carousel.addEventListener('pointerleave', restart)
    carousel.addEventListener('focusin', () => clearInterval(timer))
    carousel.addEventListener('focusout', restart)

    show(0)
    restart()
  }
})()
