;(function () {
  'use strict'

  const root = document.documentElement
  root.classList.add('js')
  const $ = (sel, el = document) => el.querySelector(sel)
  const $$ = (sel, el = document) => Array.from(el.querySelectorAll(sel))
  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

  root.dataset.theme = 'daylight'

  // Final direction: vivid halftone cerulean

  root.dataset.bg = 'halftone'

  // Falling particles for the stripes skin

  $$('[data-snow]').forEach((box) => {
    const count = Number(box.dataset.snow) || 16
    for (let i = 0; i < count; i += 1) {
      const flake = document.createElement('i')
      flake.className = 'snowflake'
      const x = (i * 53 + 11) % 100
      const dur = 6 + ((i * 7) % 9) * 0.9
      const delay = -((i * 11) % 15)
      const drift = (i % 2 ? 1 : -1) * (30 + ((i * 19) % 60))
      const size = 3 + (i % 4) * 1.5
      flake.style.left = `${x}%`
      flake.style.width = `${size}px`
      flake.style.height = `${size}px`
      flake.style.setProperty('--dur', `${dur.toFixed(1)}s`)
      flake.style.setProperty('--delay', `${delay.toFixed(1)}s`)
      flake.style.setProperty('--drift', `${drift}px`)
      box.appendChild(flake)
    }
  })

  // Interactive Ceru logo eyes + boop, and pointer-following hero blobs

  const emSvg = $('.hp-emblem .em-svg')
  const navSvg = $('.nav-brand .nav-mark')
  const eyeGroups = $$('.nav-eyes, .em-eyes')
  if (eyeGroups.length && !reducedMotion()) {
    let ex = 0
    let ey = 0
    let tx = 0
    let ty = 0
    let eyeRaf = 0
    const applyEyes = () => {
      eyeRaf = 0
      ex += (tx - ex) * 0.22
      ey += (ty - ey) * 0.22
      eyeGroups.forEach((g) => {
        g.style.setProperty('--ex', `${ex.toFixed(2)}px`)
        g.style.setProperty('--ey', `${ey.toFixed(2)}px`)
      })
      if (Math.abs(tx - ex) > 0.04 || Math.abs(ty - ey) > 0.04) eyeRaf = requestAnimationFrame(applyEyes)
    }
    const wakeEyes = () => {
      if (!eyeRaf) eyeRaf = requestAnimationFrame(applyEyes)
    }
    addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType === 'touch') return
        const ref = emSvg || navSvg
        if (!ref) return
        const r = ref.getBoundingClientRect()
        const dx = e.clientX - (r.left + r.width / 2)
        const dy = e.clientY - (r.top + r.height / 2)
        const dist = Math.hypot(dx, dy) || 1
        const force = Math.min(1, dist / 420)
        tx = (dx / dist) * 3.4 * force
        ty = (dy / dist) * 2.6 * force
        wakeEyes()
      },
      { passive: true }
    )
  }

  const emblem = $('.hp-emblem')
  if (emblem) {
    emblem.addEventListener('click', () => {
      emblem.classList.remove('is-boop')
      void emblem.offsetWidth
      emblem.classList.add('is-boop')
    })
    emblem.addEventListener('animationend', (e) => {
      if (e.animationName === 'em-boop') emblem.classList.remove('is-boop')
    })
  }

  const heroBlobStage = $('.hp-hero')
  const pinkBlob = $('.hp-hero .hc1')
  if (heroBlobStage && pinkBlob && !reducedMotion()) {
    let bx = 0
    let by = 0
    let tbx = 0
    let tby = 0
    let blobRaf = 0
    const stepBlob = () => {
      blobRaf = 0
      bx += (tbx - bx) * 0.085
      by += (tby - by) * 0.085
      heroBlobStage.style.setProperty('--bx', bx.toFixed(2))
      heroBlobStage.style.setProperty('--by', by.toFixed(2))
      if (Math.abs(tbx - bx) > 0.08 || Math.abs(tby - by) > 0.08) blobRaf = requestAnimationFrame(stepBlob)
    }
    const wakeBlob = () => {
      if (!blobRaf) blobRaf = requestAnimationFrame(stepBlob)
    }
    heroBlobStage.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType === 'touch') return
        const r = heroBlobStage.getBoundingClientRect()
        const nx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2)
        const ny = (e.clientY - (r.top + r.height / 2)) / (r.height / 2)
        tbx = Math.max(-1, Math.min(1, nx)) * 105
        tby = Math.max(-1, Math.min(1, ny)) * 58
        wakeBlob()
      },
      { passive: true }
    )
    heroBlobStage.addEventListener('pointerleave', () => {
      tbx = 0
      tby = 0
      wakeBlob()
    })
  }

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

  // Theatre: chaptered product demos

  class Theatre {
    constructor(el) {
      if (!el) return
      this.el = el
      this.scenesEl = $('.theatre-scenes', el)
      this.tabsEl = el.dataset.tabs ? $(el.dataset.tabs) : $('.theatre-tabs', el)
      this.captionEl = $('.theatre-caption', el)
      this.addrEl = $('.theatre-addr', el)
      this.countEl = $('.theatre-count', el)
      this.toggleEl = $('[data-theatre-toggle]', el)
      this.duration = Number(el.dataset.duration) || 7000
      this.auto = el.hasAttribute('data-auto') && !reducedMotion()
      this.paused = false
      this.visible = true
      this.scenes = $$('.scene', el)
      this.tabs = this.tabsEl ? $$('.theatre-tab', this.tabsEl) : []
      this.active = 0

      this.scenes.forEach((scene) => {
        scene.style.setProperty('--dur', `${this.duration}ms`)
      })
      if (this.tabsEl) this.tabsEl.style.setProperty('--dur', `${this.duration}ms`)

      this.tabs.forEach((tab) => {
        tab.addEventListener('click', () => {
          this.go(
            this.tabs.findIndex((t) => t === tab),
            true
          )
        })
        tab.addEventListener('animationend', (e) => {
          if (e.animationName !== 'tt-progress') return
          this.next()
        })
      })

      if (this.toggleEl) {
        this.toggleEl.addEventListener('click', () => this.setPaused(!this.paused))
      }

      this.scenes.forEach((scene, i) => {
        if (scene.classList.contains('is-active')) this.active = i
      })

      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              this.visible = entry.isIntersecting
              this.sync()
            })
          },
          { threshold: 0.2 }
        )
        io.observe(el)
      }

      document.addEventListener('visibilitychange', () => this.sync())
      this.render(false)
      this.sync()
    }

    render(animate) {
      const scene = this.scenes[this.active]
      if (!scene) return
      this.scenes.forEach((s, i) => {
        if (i === this.active) {
          if (animate) {
            s.classList.remove('is-active')
            void s.offsetWidth
          }
          s.classList.add('is-active')
        } else {
          s.classList.remove('is-active')
        }
      })
      this.tabs.forEach((tab, i) => {
        const on = i === this.active
        tab.setAttribute('aria-pressed', String(on))
        tab.classList.toggle('is-active', on)
        tab.classList.remove('is-running')
      })
      const tab = this.tabs[this.active]
      if (tab && animate) {
        void tab.offsetWidth
        tab.classList.add('is-running')
      }
      if (this.captionEl) this.captionEl.textContent = scene.dataset.caption || ''
      if (this.addrEl) this.addrEl.textContent = scene.dataset.addr || ''
      if (this.countEl) {
        const pad = (n) => String(n).padStart(2, '0')
        this.countEl.textContent = `${pad(this.active + 1)} / ${pad(this.scenes.length)}`
      }
      if (this.onChange) this.onChange(scene, this.active)
      document.dispatchEvent(
        new CustomEvent('ceruden:scene', {
          detail: {
            scene: scene.dataset.scene || '',
            index: this.active,
            caption: scene.dataset.caption || ''
          }
        })
      )
      this.el.classList.toggle('is-paused', this.paused)
      if (this.toggleEl) {
        this.toggleEl.setAttribute('aria-pressed', String(this.paused))
        this.toggleEl.setAttribute('aria-label', this.paused ? 'Play demo' : 'Pause demo')
      }
    }

    go(index, animate) {
      if (!this.scenes.length) return
      this.active = (index + this.scenes.length) % this.scenes.length
      this.render(animate)
    }

    next() {
      if (!this.auto || this.paused || !this.visible || document.hidden) return
      this.go(this.active + 1, true)
    }

    sync() {
      const shouldRun = this.auto && !this.paused && this.visible && !document.hidden
      this.el.classList.toggle('is-paused', !shouldRun)
      this.tabs.forEach((tab, i) => {
        if (i !== this.active) return
        tab.classList.toggle('is-running', shouldRun && !reducedMotion())
      })
    }

    setPaused(paused) {
      this.paused = paused
      this.el.classList.toggle('is-paused', paused)
      if (this.toggleEl) {
        this.toggleEl.setAttribute('aria-pressed', String(paused))
        this.toggleEl.setAttribute('aria-label', paused ? 'Play demo' : 'Pause demo')
      }
      this.tabs.forEach((tab, i) => {
        if (i !== this.active) return
        tab.classList.toggle('is-running', !paused && !reducedMotion())
      })
    }
  }

  const heroTheatre = new Theatre($('[data-theatre="hero"]'))

  const PHONE_SCENES = {
    studio: { title: 'Checkout Flow', msg: 'Rounded the checkout button to a full pill and verified contrast in Hazel.', file: 'CheckoutCard.tsx', diff: '+14 −6', card: 'Checkout' },
    canvas: { title: 'Blank Canvas', msg: 'Sketched four hero directions and promoted Quiet Minimal to Vite.', file: 'hero-quiet.tsx', diff: '+86 −0', card: 'Promoted to Vite' },
    review: { title: 'Review notes', msg: 'Pinned the clipped modal at 390px and opened a pull request.', file: 'PR #128', diff: '+3 pins', card: 'Modal at 390px' },
    agents: { title: 'Harness HUD', msg: 'Codex and Gemini are racing on the token pass. Tests stay green.', file: 'Agent tree', diff: '2 running', card: 'Token pass' }
  }

  const updatePhone = (scene) => {
    const info = PHONE_SCENES[scene.dataset.scene]
    const phone = $('.hp-phone')
    if (!info || !phone) return
    const setText = (sel, text) => {
      const el = $(sel, phone)
      if (el) el.textContent = text
    }
    setText('.ph-head b', info.title)
    setText('.ph-msg', info.msg)
    setText('.ph-file b', info.file)
    setText('.ph-file em', info.diff)
    setText('.ph-card > b', info.card)
    phone.classList.remove('is-swap')
    void phone.offsetWidth
    phone.classList.add('is-swap')
  }

  if (heroTheatre) {
    heroTheatre.onChange = (scene) => updatePhone(scene)
    updatePhone(heroTheatre.scenes[heroTheatre.active])
  }

  // The den

  const grid = $('#den-grid')
  const cardImg = $('#den-card-img')
  const cardName = $('#den-card-name')
  const cardRole = $('#den-card-role')
  const cardIndex = $('#den-card-index')

  if (grid) {
    const picks = []
    let shown = 0
    let userPicked = false
    let onScreen = false

    const select = (i) => {
      const [id, name, role] = DEN[i]
      shown = i
      picks.forEach((p, j) => p.setAttribute('aria-pressed', String(j === i)))
      if (cardImg) cardImg.src = `assets/mascots/${id}.webp`
      if (cardName) cardName.textContent = name
      if (cardRole) cardRole.textContent = role
      if (cardIndex) cardIndex.textContent = `${id} · ${String(i + 1).padStart(2, '0')} / ${DEN.length}`
      if (cardImg) {
        cardImg.classList.remove('is-pop')
        void cardImg.offsetWidth
        cardImg.classList.add('is-pop')
      }
    }

    DEN.forEach(([id, name], i) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.className = 'den-pick'
      b.style.setProperty('--i', String(i))
      b.setAttribute('aria-pressed', String(i === 0))
      b.setAttribute('aria-label', name)
      const img = document.createElement('img')
      img.src = `assets/mascots/${id}.webp`
      img.alt = ''
      img.loading = 'lazy'
      img.width = 96
      img.height = 96
      b.appendChild(img)
      b.addEventListener('click', () => {
        userPicked = true
        select(i)
      })
      picks.push(b)
      grid.appendChild(b)
    })

    if (cardImg) {
      cardImg.addEventListener('animationend', (e) => {
        if (e.animationName === 'boop') cardImg.classList.remove('is-pop')
      })
    }

    if (reducedMotion()) {
      grid.classList.add('is-in')
    } else if ('IntersectionObserver' in window) {
      const vio = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) grid.classList.add('is-in')
            onScreen = entry.isIntersecting && !userPicked
          })
        },
        { threshold: 0.2 }
      )
      vio.observe($('#den'))
      grid.classList.add('is-in')
    } else {
      grid.classList.add('is-in')
      onScreen = true
    }

    if (!reducedMotion()) {
      setInterval(() => {
        if (!onScreen || userPicked || document.hidden) return
        select((shown + 1) % DEN.length)
      }, 3600)
    }
  }

  // Dotted marks react to the pointer, Akai style

  const byomField = $('[data-byom]')
  if (byomField) {
    const drawMarkShape = (ctx, key) => {
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      if (key === 'claude') {
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = 8
        ctx.beginPath()
        ctx.moveTo(50, 10)
        ctx.lineTo(50, 90)
        ctx.moveTo(10, 50)
        ctx.lineTo(90, 50)
        ctx.moveTo(22, 22)
        ctx.lineTo(78, 78)
        ctx.moveTo(78, 22)
        ctx.lineTo(22, 78)
        ctx.stroke()
      } else if (key === 'codex') {
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = 9
        ctx.beginPath()
        ctx.moveTo(20, 28)
        ctx.lineTo(44, 50)
        ctx.lineTo(20, 72)
        ctx.moveTo(54, 74)
        ctx.lineTo(82, 74)
        ctx.stroke()
      } else if (key === 'gemini') {
        ctx.fillStyle = '#fff'
        ctx.beginPath()
        ctx.moveTo(50, 8)
        ctx.bezierCurveTo(55, 34, 66, 45, 92, 50)
        ctx.bezierCurveTo(66, 55, 55, 66, 50, 92)
        ctx.bezierCurveTo(45, 66, 34, 55, 8, 50)
        ctx.bezierCurveTo(34, 45, 45, 34, 50, 8)
        ctx.closePath()
        ctx.fill()
      } else if (key === 'opencode') {
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = 8
        ctx.beginPath()
        ctx.moveTo(34, 20)
        ctx.lineTo(16, 20)
        ctx.lineTo(16, 80)
        ctx.lineTo(34, 80)
        ctx.moveTo(66, 20)
        ctx.lineTo(84, 20)
        ctx.lineTo(84, 80)
        ctx.lineTo(66, 80)
        ctx.moveTo(40, 38)
        ctx.lineTo(54, 50)
        ctx.lineTo(40, 62)
        ctx.moveTo(60, 38)
        ctx.lineTo(46, 50)
        ctx.lineTo(60, 62)
        ctx.stroke()
      } else if (key === 'local') {
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = 6
        ctx.beginPath()
        ctx.rect(28, 28, 44, 44)
        ctx.rect(42, 42, 16, 16)
        for (const v of [38, 50, 62]) {
          ctx.moveTo(v, 16)
          ctx.lineTo(v, 28)
          ctx.moveTo(v, 72)
          ctx.lineTo(v, 84)
          ctx.moveTo(16, v)
          ctx.lineTo(28, v)
          ctx.moveTo(72, v)
          ctx.lineTo(84, v)
        }
        ctx.stroke()
      } else if (key === 'own') {
        ctx.save()
        ctx.translate(18, 18)
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = 6.5
        ctx.beginPath()
        ctx.moveTo(27.5, 19.5)
        ctx.lineTo(18, 3)
        ctx.lineTo(6.5, 31)
        ctx.lineTo(25.5, 50.5)
        ctx.moveTo(36.5, 19.5)
        ctx.lineTo(46, 3)
        ctx.lineTo(57.5, 31)
        ctx.lineTo(38.5, 50.5)
        ctx.stroke()
        ctx.fillStyle = '#fff'
        ctx.beginPath()
        ctx.moveTo(28.4, 56.4)
        ctx.lineTo(35.6, 56.4)
        ctx.lineTo(32, 61)
        ctx.closePath()
        ctx.fill()
        ctx.lineWidth = 4.5
        ctx.beginPath()
        ctx.moveTo(20, 30.5)
        ctx.quadraticCurveTo(23.5, 33.5, 27, 30.5)
        ctx.moveTo(37, 30.5)
        ctx.quadraticCurveTo(40.5, 33.5, 44, 30.5)
        ctx.stroke()
        ctx.restore()
      }
    }

    const parseHex = (hex) => {
      const m = /^#?([0-9a-f]{6})$/i.exec(hex || '')
      if (!m) return { r: 255, g: 55, b: 199 }
      const n = parseInt(m[1], 16)
      return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }
    }

    $$('.byom-mark', byomField).forEach((mark) => {
      const canvas = $('canvas', mark)
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      const W = 300
      const H = 300
      canvas.width = W
      canvas.height = H
      const color = mark.dataset.color || '#ff37c7'
      const accent = parseHex(color)
      const tipDot = $('.byom-tip-dot', mark)
      if (tipDot) tipDot.style.background = color

      const off = document.createElement('canvas')
      off.width = 120
      off.height = 120
      const octx = off.getContext('2d')
      octx.scale(1.2, 1.2)
      drawMarkShape(octx, mark.dataset.mark)
      let data
      try {
        data = octx.getImageData(0, 0, 120, 120).data
      } catch (err) {
        return
      }
      const dots = []
      const step = 3
      for (let y = 1; y < 119; y += step) {
        for (let x = 1; x < 119; x += step) {
          const i = (Math.floor(y) * 120 + Math.floor(x)) * 4
          if (data[i + 3] > 60) dots.push({ x: x / 120, y: y / 120 })
        }
      }

      const baseR = 0.0105 * W
      let tx = 0.5
      let ty = 0.5
      let active = false
      let energy = 0
      let raf = 0

      const draw = () => {
        ctx.clearRect(0, 0, W, H)
        const reach = W * 0.34
        for (const d of dots) {
          let x = d.x * W
          let y = d.y * H
          let r = baseR
          let cr = accent.r
          let cg = accent.g
          let cb = accent.b
          let ca = 0.56
          if (energy > 0.01) {
            const dx = x - tx * W
            const dy = y - ty * H
            const dist = Math.hypot(dx, dy)
            if (dist < reach) {
              const f = 1 - dist / reach
              const ff = f * f * (3 - 2 * f) * energy
              r = baseR * (1 + ff * 1.5)
              ca = 0.56 + 0.44 * ff
              x += (dx / (dist || 1)) * ff * W * 0.036
              y += (dy / (dist || 1)) * ff * W * 0.036
            }
          }
          ctx.beginPath()
          ctx.arc(x, y, r, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(${cr},${cg},${cb},${ca.toFixed(3)})`
          ctx.fill()
        }
      }

      const tick = () => {
        const target = active ? 1 : 0
        energy += (target - energy) * 0.18
        draw()
        if (active || energy > 0.01) raf = requestAnimationFrame(tick)
        else {
          energy = 0
          draw()
          raf = 0
        }
      }

      const wake = () => {
        if (!raf) raf = requestAnimationFrame(tick)
      }

      mark.addEventListener('pointermove', (e) => {
        if (reducedMotion()) return
        const rect = canvas.getBoundingClientRect()
        tx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
        ty = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height))
        active = true
        wake()
      })
      mark.addEventListener('pointerleave', () => {
        active = false
        wake()
      })
      mark.addEventListener('pointercancel', () => {
        active = false
        wake()
      })
      draw()
    })
  }

  // Dotted hero fox: pointer-reactive halftone mark

  const foxBtn = $('#fox-btn')
  const foxCanvas = $('#fox-canvas')
  if (foxBtn && foxCanvas) {
    const fctx = foxCanvas.getContext('2d')
    const FW = 840
    const FH = 840
    foxCanvas.width = FW
    foxCanvas.height = FH

    const off = document.createElement('canvas')
    off.width = 160
    off.height = 160
    const octx = off.getContext('2d')
    octx.scale(1.55, 1.55)
    octx.translate(20, 20)
    octx.lineCap = 'round'
    octx.lineJoin = 'round'
    octx.strokeStyle = '#fff'
    octx.fillStyle = '#fff'
    octx.lineWidth = 6.6
    octx.beginPath()
    octx.moveTo(27.5, 19.5)
    octx.lineTo(18, 3)
    octx.lineTo(6.5, 31)
    octx.lineTo(25.5, 50.5)
    octx.moveTo(36.5, 19.5)
    octx.lineTo(46, 3)
    octx.lineTo(57.5, 31)
    octx.lineTo(38.5, 50.5)
    octx.stroke()
    octx.beginPath()
    octx.moveTo(28.4, 56.4)
    octx.lineTo(35.6, 56.4)
    octx.lineTo(32, 61)
    octx.closePath()
    octx.fill()
    octx.lineWidth = 4.8
    octx.beginPath()
    octx.moveTo(20, 30.5)
    octx.quadraticCurveTo(23.5, 33.5, 27, 30.5)
    octx.moveTo(37, 30.5)
    octx.quadraticCurveTo(40.5, 33.5, 44, 30.5)
    octx.stroke()

    let fdata = null
    try {
      fdata = octx.getImageData(0, 0, 160, 160).data
    } catch (err) {}
    const foxDots = []
    if (fdata) {
      const step = 4
      for (let y = 1; y < 159; y += step) {
        for (let x = 1; x < 159; x += step) {
          const i = (Math.floor(y) * 160 + Math.floor(x)) * 4
          if (fdata[i + 3] > 60) foxDots.push({ x: x / 160, y: y / 160 })
        }
      }
    }

    const baseR = 0.0082 * FW
    const idleC = { r: 28, g: 82, b: 255 }
    const hotC = { r: 255, g: 90, b: 31 }
    const pinkC = { r: 255, g: 43, b: 189 }
    let ftx = 0.5
    let fty = 0.5
    let factive = false
    let fenergy = 0
    let fraf = 0

    const drawFox = () => {
      fctx.clearRect(0, 0, FW, FH)
      const reach = FW * 0.34
      for (const d of foxDots) {
        let x = d.x * FW
        let y = d.y * FH
        let r = baseR
        let cr = idleC.r
        let cg = idleC.g
        let cb = idleC.b
        let ca = 0.34
        if (fenergy > 0.01) {
          const dx = x - ftx * FW
          const dy = y - fty * FH
          const dist = Math.hypot(dx, dy)
          if (dist < reach) {
            const f = 1 - dist / reach
            const ff = f * f * (3 - 2 * f) * fenergy
            const from = ff < 0.5 ? idleC : hotC
            const to = ff < 0.5 ? hotC : pinkC
            const k = ff < 0.5 ? ff * 2 : (ff - 0.5) * 2
            cr = Math.round(from.r + (to.r - from.r) * k)
            cg = Math.round(from.g + (to.g - from.g) * k)
            cb = Math.round(from.b + (to.b - from.b) * k)
            r = baseR * (1 + ff * 0.85)
            ca = 0.34 + 0.6 * ff
            x += (dx / (dist || 1)) * ff * FW * 0.024
            y += (dy / (dist || 1)) * ff * FW * 0.024
          }
        }
        fctx.beginPath()
        fctx.arc(x, y, r, 0, Math.PI * 2)
        fctx.fillStyle = `rgba(${cr},${cg},${cb},${ca.toFixed(3)})`
        fctx.fill()
      }
    }

    const foxTick = () => {
      fraf = 0
      const target = factive ? 1 : 0
      fenergy += (target - fenergy) * 0.16
      drawFox()
      if (factive || fenergy > 0.01) fraf = requestAnimationFrame(foxTick)
      else {
        fenergy = 0
        drawFox()
      }
    }
    const wakeFox = () => {
      if (!fraf) fraf = requestAnimationFrame(foxTick)
    }

    if (!reducedMotion()) {
      foxBtn.addEventListener('pointermove', (e) => {
        const rect = foxCanvas.getBoundingClientRect()
        ftx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
        fty = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height))
        factive = true
        wakeFox()
      })
      foxBtn.addEventListener('pointerleave', () => {
        factive = false
        wakeFox()
      })
      foxBtn.addEventListener('pointercancel', () => {
        factive = false
        wakeFox()
      })
    }

    foxBtn.addEventListener('click', () => {
      foxBtn.classList.remove('is-boop')
      void foxBtn.offsetWidth
      foxBtn.classList.add('is-boop')
      const brandMark = $('.nav-brand .nav-mark')
      if (brandMark) {
        brandMark.classList.remove('is-wink')
        void brandMark.offsetWidth
        brandMark.classList.add('is-wink')
      }
    })
    foxBtn.addEventListener('animationend', (e) => {
      if (e.animationName === 'fox-boop') foxBtn.classList.remove('is-boop')
    })
    const brandMarkCleanup = $('.nav-brand .nav-mark')
    if (brandMarkCleanup) {
      brandMarkCleanup.addEventListener('animationend', (e) => {
        if (e.animationName === 'wink') brandMarkCleanup.classList.remove('is-wink')
      })
    }

    drawFox()
  }

  // Reveal on scroll

  const reveals = $$('.reveal')
  if ('IntersectionObserver' in window && !reducedMotion()) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          entry.target.classList.add('is-in')
          io.unobserve(entry.target)
        })
      },
      { rootMargin: '0px 0px -8% 0px' }
    )
    reveals.forEach((el) => {
      const group = Array.from(el.parentElement.children).filter((c) => c.classList.contains('reveal'))
      el.style.setProperty('--reveal-delay', `${group.indexOf(el) * 80}ms`)
      io.observe(el)
    })
  } else {
    reveals.forEach((el) => el.classList.add('is-in'))
  }

  // Scroll chrome: nav progress

  const nav = $('.nav')
  if (!reducedMotion()) {
    let pending = false
    const tick = () => {
      pending = false
      if (nav) {
        const max = document.documentElement.scrollHeight - innerHeight
        nav.style.setProperty('--p', max > 0 ? Math.min(1, scrollY / max).toFixed(4) : '0')
      }
    }
    addEventListener(
      'scroll',
      () => {
        if (!pending) {
          pending = true
          requestAnimationFrame(tick)
        }
      },
      { passive: true }
    )
    tick()
  }

})()
