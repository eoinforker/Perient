;(function () {
  'use strict'

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const root = document.documentElement
  root.classList.add('an-js')

  const init = () => {
    // Scroll reveals: elements drift up and fade in once, then stay put

    const items = Array.from(document.querySelectorAll('[data-reveal]'))
    if (items.length) {
      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting) return
              entry.target.classList.add('is-revealed')
              io.unobserve(entry.target)
            })
          },
          { threshold: 0.08, rootMargin: '0px 0px -6% 0px' }
        )
        items.forEach((el) => io.observe(el))
      } else {
        items.forEach((el) => el.classList.add('is-revealed'))
      }
    }

    // Hero parallax: wall sinks a little, the workspace rig lifts and tilts

    const hero = document.querySelector('.an-hero, .blog-hero')
    if (!hero) return
    let raf = 0
    const sync = () => {
      raf = 0
      const p = Math.min(1, Math.max(0, scrollY / Math.max(1, hero.offsetHeight)))
      hero.style.setProperty('--hp', p.toFixed(3))
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(sync)
    }
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('resize', onScroll)
    sync()
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true })
  } else {
    init()
  }
})()
