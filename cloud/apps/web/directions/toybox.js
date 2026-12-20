;(function () {
  'use strict'

  const $ = (sel, el = document) => el.querySelector(sel)
  const $$ = (sel, el = document) => Array.from(el.querySelectorAll(sel))
  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

  // Fixed nav goes from white-on-sky to light glass on scroll

  const nav = $('.td-nav')
  if (nav) {
    const syncNav = () => nav.classList.toggle('is-scrolled', scrollY > 8)
    addEventListener('scroll', syncNav, { passive: true })
    syncNav()
  }

  // Desktop theatre and phone companion stay in sync

  const PHONE = {
    studio: {
      title: 'Checkout Flow',
      msg: 'Rounded the checkout button to a full pill, added the lock icon, and verified contrast in Hazel.',
      file: 'CheckoutCard.tsx',
      diff: '+14 −6',
      kicker: 'SHIPPING ADDRESS',
      card: 'Checkout',
      cta: 'Continue to payment',
      approve: 'Two edits ready to merge'
    },
    canvas: {
      title: 'Blank Canvas',
      msg: 'Sketched four hero directions and promoted Quiet Minimal into a real Vite project.',
      file: 'hero-quiet.tsx',
      diff: '+86 −0',
      kicker: 'NEW PROJECT',
      card: 'Quiet Minimal',
      cta: 'Open in Studio',
      approve: 'Vite project ready'
    },
    review: {
      title: 'Review Notes',
      msg: 'Boxed the clipped modal at 390px and pinned three notes for Critic.',
      file: 'PR #128',
      diff: '3 pins',
      kicker: 'CHECKOUT MODAL',
      card: 'Mobile 390px',
      cta: 'Re-check layout',
      approve: 'All notes resolved'
    },
    agents: {
      title: 'Agents at Work',
      msg: 'Codex and Gemini are racing on the token pass. Tests are still green.',
      file: 'Agent tree',
      diff: '2 running',
      kicker: 'TOKEN PASS',
      card: 'Contrast audit',
      cta: 'Apply both edits',
      approve: 'Tests green · 10 of 10'
    }
  }

  const phone = $('.td-phone')
  const showcase = $('.td-showcase')
  const activeShot = () => {
    const img = $('.td-desk-view .td-shot.is-active')
    return img ? img.dataset.shotImg : 'studio'
  }

  const syncPhone = (animate = true) => {
    if (!phone) return
    const data = PHONE[activeShot()]
    if (!data) return
    const set = (sel, val) => {
      const el = $(sel, phone)
      if (el) el.textContent = val
    }
    set('[data-phone-title]', data.title)
    set('[data-phone-msg]', data.msg)
    set('[data-phone-file]', data.file)
    set('[data-phone-diff]', data.diff)
    set('[data-phone-kicker]', data.kicker)
    set('[data-phone-card]', data.card)
    set('[data-phone-cta]', data.cta)
    set('[data-phone-approve]', data.approve)
    if (animate && !reducedMotion()) {
      phone.classList.remove('is-swap')
      void phone.offsetWidth
      phone.classList.add('is-swap')
    }
  }

  if (showcase) {
    let lastKey = activeShot()
    const apply = () => {
      const key = activeShot()
      if (key === lastKey) return
      lastKey = key
      syncPhone(true)
    }
    const observer = new MutationObserver(apply)
    observer.observe(showcase, { subtree: true, attributes: true, attributeFilter: ['class'] })
    syncPhone(false)
    phone && phone.addEventListener('animationend', () => phone.classList.remove('is-swap'))
  }

  // Tool cards jump back up to the desktop demo with the right scene open

  $$('[data-jump-shot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.jumpShot
      const tab = $(`[data-tabs] [data-shot="${key}"]`)
      if (tab) tab.click()
      const target = $('#showcase')
      if (target) {
        target.scrollIntoView({
          behavior: reducedMotion() ? 'auto' : 'smooth',
          block: 'center'
        })
      }
    })
  })

  // The den picker

  const DEN = [
    ['A1', 'Critic', 'Reviews every change before it merges and catches colors that drift.'],
    ['E1', 'Wave', 'Says hello, shows you around and handles quick questions.'],
    ['K2', 'Arctic', 'Checks text is easy to read and buttons are easy to hit.'],
    ['B1', 'Builder', 'Runs the big refactors and keeps the tests green.'],
    ['D1', 'Motion', 'Makes sure animations feel smooth and respect reduced motion.'],
    ['F1', 'Beret', 'Sketches new directions on the canvas.'],
    ['G1', 'Coffee', 'Works the night shift and briefs you in the morning.'],
    ['H1', 'Explorer', 'Finds the right tools and connectors for the job.'],
    ['H2', 'Beanie', 'Looks after models running on your own machine.'],
    ['I1', 'Owl', 'Runs scheduled checks and only wakes you when it matters.'],
    ['J1', 'Otter', 'Keeps dependencies fresh and pull requests tidy.'],
    ['L2', 'Bunny', 'Tries your layout on phones and tablets.'],
    ['M1', 'Cat', 'Watches for leaked secrets and odd licenses.'],
    ['N1', 'Capybara', 'Calms flaky tests and keeps spending in check.'],
    ['O1', 'Shiba', 'Keeps review notes pinned to the right place.'],
    ['P3', 'Kitsune', 'Races several models on the same task and picks the best.'],
    ['Q1', 'Panda', 'Brings your old AI chats in, without duplicates.'],
    ['R3', 'Frog', 'Spots anything clipped, overlapping or off the edge.'],
    ['S2', 'Penguin', 'Keeps your phone connected to your laptop.'],
    ['T1', 'Red Panda', 'Turns repeated feedback into house rules.']
  ]

  const denGrid = $('#td-den-grid')
  if (denGrid) {
    const denImg = $('#td-den-img')
    const denName = $('#td-den-name')
    const denRole = $('#td-den-role')
    const denId = $('#td-den-id')
    const picks = []
    let shown = 0
    let userPicked = false
    let onScreen = false

    const select = (i) => {
      const [id, name, role] = DEN[i]
      shown = i
      picks.forEach((p, j) => {
        const on = j === i
        p.classList.toggle('is-active', on)
        p.setAttribute('aria-pressed', String(on))
      })
      if (denImg) denImg.src = `../../assets/mascots/${id}.webp`
      if (denName) denName.textContent = name
      if (denRole) denRole.textContent = role
      if (denId) denId.textContent = `${id} · companion`
      if (denImg) {
        denImg.classList.remove('is-pop')
        void denImg.offsetWidth
        denImg.classList.add('is-pop')
      }
    }

    DEN.forEach(([id, name], i) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.className = 'td-den-pick'
      b.setAttribute('aria-pressed', 'false')
      b.setAttribute('aria-label', `Choose ${name}`)
      const img = document.createElement('img')
      img.src = `../../assets/mascots/${id}.webp`
      img.alt = ''
      img.loading = 'lazy'
      img.width = 44
      img.height = 44
      const span = document.createElement('span')
      span.textContent = name
      b.appendChild(img)
      b.appendChild(span)
      b.addEventListener('click', () => {
        userPicked = true
        select(i)
      })
      picks.push(b)
      denGrid.appendChild(b)
    })

    denImg && denImg.addEventListener('animationend', (e) => {
      if (e.animationName === 'td-pop') denImg.classList.remove('is-pop')
    })

    select(0)

    if (!reducedMotion() && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            onScreen = entry.isIntersecting && !userPicked
          })
        },
        { threshold: 0.25 }
      )
      io.observe($('#td-den') || denGrid)
      setInterval(() => {
        if (!onScreen || userPicked || document.hidden) return
        select((shown + 1) % DEN.length)
      }, 3400)
    }
  }

  // Copy the install command

  $$('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const text = btn.dataset.copy
      const label = $('span', btn)
      if (!label) return
      const old = label.textContent
      label.textContent = 'Copied'
      btn.classList.add('is-copied')
      try {
        navigator.clipboard.writeText(text).catch(() => {})
      } catch (err) {}
      setTimeout(() => {
        label.textContent = old
        btn.classList.remove('is-copied')
      }, 1600)
    })
  })
})()
