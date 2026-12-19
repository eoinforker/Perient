;(function () {
  'use strict'

  const nav = document.querySelector('.nav')
  if (!nav) return
  const onScroll = () => nav.classList.toggle('is-scrolled', scrollY > 8)
  addEventListener('scroll', onScroll, { passive: true })
  onScroll()

  const menuBtn = nav.querySelector('.nav-menu-btn')
  const sheet = nav.querySelector('.nav-sheet')
  if (!menuBtn || !sheet) return
  const setMenu = (open) => {
    sheet.hidden = !open
    menuBtn.setAttribute('aria-expanded', String(open))
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu')
  }
  menuBtn.addEventListener('click', () => setMenu(sheet.hidden))
  sheet.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)))
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !sheet.hidden) {
      setMenu(false)
      menuBtn.focus()
    }
  })
})()
