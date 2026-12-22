;(function () {
  'use strict'

  const header = document.querySelector('[data-ha-header]')
  if (header) {
    const sync = () => header.classList.toggle('is-scrolled', scrollY > 8)
    addEventListener('scroll', sync, { passive: true })
    sync()
  }

  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

  // Tiny entrance reveal for the flow cards, tiles and vault

  const targets = document.querySelectorAll('.ha-flow .ha-fc, .ha-tile, .ha-vault, .ha-closing-in')
  if (!targets.length || reducedMotion() || !('IntersectionObserver' in window)) return
  document.documentElement.classList.add('ha-js')
  targets.forEach((el) => el.classList.add('ha-reveal'))
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        entry.target.classList.add('is-in')
        io.unobserve(entry.target)
      })
    },
    { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
  )
  targets.forEach((el) => io.observe(el))
})()
