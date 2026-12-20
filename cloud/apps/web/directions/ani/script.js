;(function () {
  'use strict'

  const $ = (sel, el = document) => el.querySelector(sel)
  const $$ = (sel, el = document) => Array.from(el.querySelectorAll(sel))
  const prefersReduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

  // Ghost header nav: scrim on the blue hero, paper once past it

  const nav = $('.g-nav')
  const hero = $('.an-hero, .blog-hero')
  if (nav && hero) {
    const sync = () => {
      nav.classList.toggle('is-scrolled', scrollY > 8)
      nav.classList.toggle('is-past', scrollY > hero.offsetHeight - 90)
      const max = document.documentElement.scrollHeight - innerHeight
      nav.style.setProperty('--p', max > 0 ? Math.min(1, Math.max(0, scrollY / max)).toFixed(3) : '0')
    }
    addEventListener('scroll', sync, { passive: true })
    addEventListener('resize', sync)
    sync()
  }

  const announceClose = $('#g-announce-close')
  if (nav && announceClose) {
    announceClose.addEventListener('click', () => nav.classList.add('is-dismissed'))
  }

  const menuBtn = $('.g-nav .nav-menu-btn')
  const sheet = $('.g-nav .nav-sheet')
  if (nav && menuBtn && sheet) {
    const setMenu = (open) => {
      sheet.hidden = !open
      menuBtn.setAttribute('aria-expanded', String(open))
      menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu')
    }
    menuBtn.addEventListener('click', (e) => {
      e.stopPropagation()
      setMenu(sheet.hidden)
    })
    $$('a', sheet).forEach((a) => a.addEventListener('click', () => setMenu(false)))
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !sheet.hidden) {
        setMenu(false)
        menuBtn.focus()
      }
    })
    document.addEventListener('click', (e) => {
      if (!sheet.hidden && !nav.contains(e.target)) setMenu(false)
    })
  }

  // Lime section: tile buttons swap the stage screenshot

  const shiftImg = $('[data-shift-img]')
  const tiles = $$('.an-tile')
  if (shiftImg && tiles.length) {
    tiles.forEach((tile) => {
      const preload = new Image()
      preload.src = tile.dataset.src
    })
    let swapTimer = 0
    tiles.forEach((tile) => {
      tile.addEventListener('click', () => {
        if (tile.classList.contains('is-active')) return
        tiles.forEach((b) => {
          const on = b === tile
          b.classList.toggle('is-active', on)
          b.setAttribute('aria-pressed', String(on))
        })
        const apply = () => {
          shiftImg.src = tile.dataset.src
          shiftImg.alt = tile.dataset.alt
          shiftImg.classList.remove('is-swap')
        }
        if (prefersReduced()) {
          apply()
          return
        }
        shiftImg.classList.add('is-swap')
        clearTimeout(swapTimer)
        swapTimer = setTimeout(apply, 190)
      })
    })
  }

  // Orange section: snap carousel arrows

  const carousel = $('[data-carousel]')
  if (carousel) {
    const prev = $('[data-car-prev]')
    const next = $('[data-car-next]')
    const step = () => {
      const slide = carousel.querySelector('.an-slide')
      if (!slide) return carousel.clientWidth * 0.8
      const gap = parseFloat(getComputedStyle(carousel).columnGap || '0') || 0
      return slide.getBoundingClientRect().width + gap
    }
    const update = () => {
      if (!prev || !next) return
      const max = carousel.scrollWidth - carousel.clientWidth
      prev.disabled = carousel.scrollLeft <= 2
      next.disabled = carousel.scrollLeft >= max - 2
    }
    const go = (dir) => {
      carousel.scrollBy({ left: dir * step(), behavior: prefersReduced() ? 'auto' : 'smooth' })
    }
    if (prev) prev.addEventListener('click', () => go(-1))
    if (next) next.addEventListener('click', () => go(1))
    let raf = 0
    carousel.addEventListener(
      'scroll',
      () => {
        cancelAnimationFrame(raf)
        raf = requestAnimationFrame(update)
      },
      { passive: true }
    )
    addEventListener('resize', update)
    update()
  }

  // Pink section: the den reel

  const reel = $('[data-reel]')
  if (reel) {
    const slides = $$('[data-reel-slide]', reel)
    const fill = $('[data-reel-fill]', reel)
    const time = $('[data-reel-time]', reel)
    const toggles = $$('[data-reel-toggle]', reel)
    const stage = $('.an-reel-stage', reel)
    const DURATION = 3400
    const TICK = 80
    let idx = 0
    let elapsed = 0
    let timer = 0
    let visible = false
    let userPaused = prefersReduced()

    const fmt = (ms) => {
      const s = Math.max(0, Math.floor(ms / 1000))
      return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')
    }

    const render = () => {
      slides.forEach((slide, i) => {
        const on = i === idx
        slide.classList.toggle('is-active', on)
        slide.setAttribute('aria-hidden', String(!on))
      })
      if (fill) fill.style.setProperty('--p', String(Math.min(1, elapsed / DURATION)))
      if (time) time.textContent = fmt(idx * DURATION + elapsed)
    }

    const setPlaying = (on) => {
      reel.classList.toggle('is-playing', on)
      toggles.forEach((b) => {
        b.setAttribute('aria-pressed', String(on))
        b.setAttribute('aria-label', on ? 'Pause the Ceruden reel' : 'Play the Ceruden reel')
      })
    }

    const pause = () => {
      setPlaying(false)
      if (timer) {
        clearInterval(timer)
        timer = 0
      }
    }

    const tick = () => {
      if (userPaused) return
      elapsed += TICK
      if (elapsed >= DURATION) {
        elapsed = 0
        idx = (idx + 1) % slides.length
        render()
        if (!visible) pause()
        return
      }
      render()
    }

    const play = () => {
      if (userPaused || !slides.length) return
      setPlaying(true)
      if (!timer) timer = setInterval(tick, TICK)
    }

    const toggle = () => {
      if (reel.classList.contains('is-playing')) {
        userPaused = true
        pause()
      } else {
        userPaused = false
        play()
      }
    }

    toggles.forEach((b) =>
      b.addEventListener('click', (e) => {
        e.stopPropagation()
        toggle()
      })
    )

    if (stage) {
      stage.addEventListener('click', (e) => {
        if (e.target.closest('button')) return
        toggle()
      })
    }

    render()
    setPlaying(false)

    if (!prefersReduced() && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            visible = entry.isIntersecting
            if (visible && !userPaused) play()
            else pause()
          })
        },
        { threshold: 0.35 }
      )
      io.observe(reel)
    }
  }
})()
