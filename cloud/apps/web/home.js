;(function () {
  'use strict'

  const root = document.documentElement
  root.classList.add('js')
  const $ = (sel, el = document) => el.querySelector(sel)
  const $$ = (sel, el = document) => Array.from(el.querySelectorAll(sel))
  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches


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

  const INSTALL = {
    brew: 'brew install --cask eoinforker/ceruden/ceruden',
    source: 'git clone https://github.com/eoinforker/ceruden.git\ncd ceruden && pnpm install && pnpm dev'
  }

  // Theme

  const themeBtn = $('#theme-toggle-btn')

  function applyTheme(theme, persist) {
    root.dataset.theme = theme
    if (persist) {
      try {
        localStorage.setItem('ceruden-site-theme', theme)
      } catch (e) {}
    }
    if (themeBtn) {
      themeBtn.setAttribute('aria-label', theme === 'obsidian' ? 'Switch to light theme' : 'Switch to dark theme')
    }
    $$('.scene-img, .theme-shot').forEach((img) => {
      const src = theme === 'obsidian' ? img.dataset.dark : img.dataset.light
      if (src && img.getAttribute('src') !== src) img.src = src
    })
  }

  function toggleTheme() {
    applyTheme(root.dataset.theme === 'obsidian' ? 'daylight' : 'obsidian', true)
  }

  if (themeBtn) themeBtn.addEventListener('click', toggleTheme)

  // Theatre: chaptered product demos

  class Theatre {
    constructor(el) {
      if (!el) return
      this.el = el
      this.scenesEl = $('.theatre-scenes', el)
      this.tabsEl = $('.theatre-tabs', el)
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

  new Theatre($('[data-theatre="hero"]'))

  // Desktop playfield: windows, stickers, notes and folders are draggable

  const deskItems = $$('.desk-item[data-drag]')
  let topZ = 12

  deskItems.forEach((el) => {
    let startX = 0
    let startY = 0
    let baseX = 0
    let baseY = 0
    let lastX = 0
    let lastY = 0
    let lastT = 0
    let vx = 0
    let vy = 0
    let moved = false
    let glide = 0
    let activeId = null

    const stopGlide = () => {
      if (glide) cancelAnimationFrame(glide)
      glide = 0
    }

    el.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return
      e.preventDefault()
      stopGlide()
      activeId = e.pointerId
      el.setPointerCapture(activeId)
      startX = lastX = e.clientX
      startY = lastY = e.clientY
      lastT = performance.now()
      baseX = parseFloat(el.style.getPropertyValue('--dx')) || 0
      baseY = parseFloat(el.style.getPropertyValue('--dy')) || 0
      vx = 0
      vy = 0
      moved = false
      el.classList.add('is-dragging')
      el.classList.remove('is-boop')
      el.style.zIndex = String(++topZ)
      if (el.classList.contains('win-wrap')) {
        const cap = $('.win-cap', el)
        if (cap) cap.style.opacity = '0'
      }
    })

    el.addEventListener('pointermove', (e) => {
      if (activeId === null || e.pointerId !== activeId) return
      const dx = e.clientX - startX
      const dy = e.clientY - startY
      if (Math.abs(dx) + Math.abs(dy) > 4) moved = true
      const now = performance.now()
      const dt = Math.max(1, now - lastT)
      vx = (e.clientX - lastX) / dt
      vy = (e.clientY - lastY) / dt
      lastX = e.clientX
      lastY = e.clientY
      lastT = now
      el.style.setProperty('--dx', `${(baseX + dx).toFixed(1)}px`)
      el.style.setProperty('--dy', `${(baseY + dy).toFixed(1)}px`)
      el.style.setProperty('--dragrot', `${Math.max(-5, Math.min(5, vx * 2.4)).toFixed(2)}deg`)
    })

    const glideOut = () => {
      let x = parseFloat(el.style.getPropertyValue('--dx')) || 0
      let y = parseFloat(el.style.getPropertyValue('--dy')) || 0
      const step = () => {
        vx *= 0.93
        vy *= 0.93
        x += vx * 16
        y += vy * 16
        el.style.setProperty('--dx', `${x.toFixed(1)}px`)
        el.style.setProperty('--dy', `${y.toFixed(1)}px`)
        if (Math.abs(vx) + Math.abs(vy) > 0.02) glide = requestAnimationFrame(step)
        else glide = 0
      }
      glide = requestAnimationFrame(step)
    }

    const end = (e) => {
      if (activeId === null || e.pointerId !== activeId) return
      try {
        el.releasePointerCapture(activeId)
      } catch (err) {}
      activeId = null
      el.classList.remove('is-dragging')
      el.style.setProperty('--dragrot', '0deg')
      if (el.classList.contains('win-wrap')) {
        const cap = $('.win-cap', el)
        if (cap) cap.style.opacity = ''
      }
      if (!moved) {
        el.classList.remove('is-boop')
        void el.offsetWidth
        el.classList.add('is-boop')
        return
      }
      if (Math.abs(vx) + Math.abs(vy) > 0.16) glideOut()
    }

    el.addEventListener('pointerup', end)
    el.addEventListener('pointercancel', end)
    el.addEventListener('animationend', (e) => {
      if (e.animationName === 'boop' || e.animationName === 'desk-boop') el.classList.remove('is-boop')
    })
  })

  // Hero deck tilts with the pointer

  const heroStage = $('.hero2')
  const heroDeck = $('[data-deck]')
  if (heroStage && heroDeck && !reducedMotion()) {
    let tiltRaf = 0
    heroStage.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return
      const r = heroDeck.getBoundingClientRect()
      const mx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2 + 140)))
      const my = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height / 2 + 260)))
      cancelAnimationFrame(tiltRaf)
      tiltRaf = requestAnimationFrame(() => {
        heroDeck.style.setProperty('--mx', mx.toFixed(3))
        heroDeck.style.setProperty('--my', my.toFixed(3))
      })
    })
    heroStage.addEventListener('pointerleave', () => {
      heroDeck.style.setProperty('--mx', '0')
      heroDeck.style.setProperty('--my', '0')
    })
  }

  // Dot-matrix illustrations

  const DOTS = {
    laptop: [
      '..........................',
      '..........#########.......',
      '.........###########......',
      '........#############.....',
      '........#############.....',
      '........#############.....',
      '........#############.....',
      '........###.......###.....',
      '........###.......###.....',
      '........###.......###.....',
      '........###.......###.....',
      '........###.......###.....',
      '........#############.....',
      '........#############.....',
      '.......###############....',
      '.....###################..',
      '...#######################',
      '..########################',
      '.#########################'
    ],
    phone: [
      '....########....',
      '..############..',
      '.##############.',
      '.##############.',
      '.##############.',
      '.##############.',
      '.##############.',
      '.##############.',
      '.##############.',
      '.##############.',
      '.##############.',
      '.##############.',
      '.##############.',
      '.##############.',
      '.##############.',
      '.##############.',
      '.##############.',
      '.##############.',
      '.##############.',
      '.##############.',
      '.##############.',
      '.##############.',
      '.##############.',
      '.##############.',
      '.##############.',
      '.##############.',
      '..############..',
      '....########....'
    ],
    lock: [
      '.......#########......',
      '.....#############....',
      '....###############...',
      '...##################.',
      '...#####.......######.',
      '...####.........####..',
      '...####.........####..',
      '...####.........####..',
      '...####.........####..',
      '...####.........####..',
      '...##################.',
      '..###################.',
      '..###################.',
      '.#####################',
      '.#####################',
      '.#####################',
      '.#####################',
      '.#####################',
      '.#####################',
      '.#####################',
      '.#####################',
      '..###################.'
    ]
  }

  $$('.dot-art').forEach((el) => {
    const shape = DOTS[el.dataset.dots]
    if (!shape) return
    const rows = shape.length
    const cols = Math.max(...shape.map((r) => r.length))
    el.style.setProperty('--cols', String(cols))
    el.style.setProperty('--rows', String(rows))
    const frag = document.createDocumentFragment()
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (shape[y][x] !== '#') continue
        const dot = document.createElement('i')
        dot.style.gridColumn = String(x + 1)
        dot.style.gridRow = String(y + 1)
        frag.appendChild(dot)
      }
    }
    el.appendChild(frag)
  })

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
          let cr = 196
          let cg = 196
          let cb = 206
          let ca = 0.5
          if (energy > 0.01) {
            const dx = x - tx * W
            const dy = y - ty * H
            const dist = Math.hypot(dx, dy)
            if (dist < reach) {
              const f = 1 - dist / reach
              const ff = f * f * (3 - 2 * f) * energy
              r = baseR * (1 + ff * 1.3)
              cr = Math.round(196 + (accent.r - 196) * ff)
              cg = Math.round(196 + (accent.g - 196) * ff)
              cb = Math.round(206 + (accent.b - 206) * ff)
              ca = 0.5 + 0.5 * ff
              x += (dx / (dist || 1)) * ff * W * 0.032
              y += (dy / (dist || 1)) * ff * W * 0.032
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

  // Dot-matrix illustrations light up near the pointer

  $$('.dot-art').forEach((art) => {
    const dots = $$('i', art)
    if (!dots.length) return
    let rects = null
    const reset = () => {
      dots.forEach((d) => d.classList.remove('is-lit'))
      rects = null
    }
    art.addEventListener('pointerenter', () => {
      rects = dots.map((d) => d.getBoundingClientRect())
    })
    art.addEventListener('pointermove', (e) => {
      if (reducedMotion()) return
      if (!rects) rects = dots.map((d) => d.getBoundingClientRect())
      dots.forEach((d, i) => {
        const r = rects[i]
        const dist = Math.hypot(r.left + r.width / 2 - e.clientX, r.top + r.height / 2 - e.clientY)
        d.classList.toggle('is-lit', dist < 48)
      })
    })
    art.addEventListener('pointerleave', reset)
  })

  // Ask the den: typed prompt demo

  const askDemo = $('[data-ask]')
  if (askDemo) {
    const promptEl = $('[data-ask-text]', askDemo)
    const ideas = $$('[data-ask-idea]', askDemo)
    const resultEl = $('[data-ask-result]', askDemo)
    const resultTitle = $('[data-ask-result-title]', askDemo)
    const resultSub = $('[data-ask-result-sub]', askDemo)
    const sendBtn = $('[data-ask-send]', askDemo)
    const cursorEl = $('.ask-cursor', askDemo)
    let idx = 0
    let timer = 0
    let typer = 0

    const stopAll = () => {
      clearTimeout(timer)
      clearInterval(typer)
    }

    const restartCursor = () => {
      if (!cursorEl || reducedMotion()) return
      cursorEl.style.animation = 'none'
      void cursorEl.offsetWidth
      cursorEl.style.animation = ''
    }

    const showResult = (idea) => {
      if (!idea) return
      if (resultTitle) resultTitle.textContent = idea.dataset.title || ''
      if (resultSub) resultSub.textContent = idea.dataset.sub || ''
      if (resultEl) resultEl.classList.add('is-on')
    }

    const runAsk = (i, instant) => {
      stopAll()
      idx = (i + ideas.length) % ideas.length
      const idea = ideas[idx]
      ideas.forEach((b, j) => b.classList.toggle('is-active', j === idx))
      if (!idea || !promptEl) return
      const text = idea.dataset.text || ''
      if (resultEl) resultEl.classList.remove('is-on')
      if (sendBtn) sendBtn.classList.remove('is-pressed')
      restartCursor()
      if (instant || reducedMotion()) {
        promptEl.textContent = text
        showResult(idea)
        return
      }
      promptEl.textContent = ''
      let pos = 0
      typer = setInterval(() => {
        pos += 1
        promptEl.textContent = text.slice(0, pos)
        if (pos >= text.length) {
          clearInterval(typer)
          timer = setTimeout(() => {
            if (sendBtn) sendBtn.classList.add('is-pressed')
            showResult(idea)
            timer = setTimeout(() => {
              if (!document.hidden) runAsk(idx + 1)
            }, 2500)
          }, 350)
        }
      }, 18)
    }

    ideas.forEach((b, j) => b.addEventListener('click', () => runAsk(j)))
    if (sendBtn) sendBtn.addEventListener('click', () => runAsk(idx))

    if ('IntersectionObserver' in window && !reducedMotion()) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) runAsk(idx)
            else stopAll()
          })
        },
        { threshold: 0.3 }
      )
      io.observe(askDemo)
    } else {
      runAsk(0, true)
    }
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

  // Install tabs + copy

  const code = $('#install-code')
  const copyBtn = $('#install-copy-btn')
  let activeInstall = 'brew'

  $$('.get-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      activeInstall = tab.dataset.install
      $$('.get-tab').forEach((t) => t.setAttribute('aria-pressed', String(t === tab)))
      if (code) code.textContent = INSTALL[activeInstall]
    })
  })

  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(INSTALL[activeInstall])
        copyBtn.textContent = 'Copied'
      } catch (e) {
        copyBtn.textContent = 'Select and copy'
      }
      setTimeout(() => (copyBtn.textContent = 'Copy'), 1600)
    })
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

  // Keyboard: T toggles theme

  addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) || ''
    if (/INPUT|TEXTAREA|SELECT/.test(tag) || e.metaKey || e.ctrlKey || e.altKey) return
    if (e.key === 't' || e.key === 'T') toggleTheme()
  })

  applyTheme('daylight', false)
})()
