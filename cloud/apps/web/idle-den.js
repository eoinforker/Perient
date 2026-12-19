/* ==========================================================================
   Ceruden — Cerulean Pine Forest & Cerufox Den Idle Screensaver
   Pure Canvas 2D pixel art · Zero dependencies · Strict CSP compliant
   Auto-activates after idle (45s) or on demand via the Idle Den toggle / `I`
   ========================================================================== */
(function () {
  'use strict'

  const IDLE_TIMEOUT_MS = 45000
  const MANUAL_GRACE_MS = 900

  let overlay = null
  let canvas = null
  let ctx = null
  let active = false
  let rafId = 0
  let idleTimer = 0
  let activatedAt = 0
  let lastFrame = 0
  let elapsed = 0
  let px = 4
  let W = 320
  let H = 180

  const reducedMotion = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  // Hand-crafted pixel sprite maps ('.' = transparent)
  const PAL = {
    // Cerufox cerulean fur
    d: '#0b2c47', // deep navy outline/ears/paws
    b: '#1f649c', // mid cerulean body
    c: '#4ea8de', // bright cerulean highlight
    s: '#86d6ff', // sky tip highlight
    w: '#f5f2ec', // snow cream belly/muzzle/tail tip
    e: '#081524', // eye dark
    n: '#ffb56b', // warm amber nose/accent
    // Owl
    o: '#e8e2d5',
    g: '#a9a49c',
    k: '#5c5852',
    y: '#ffd166',
    // Wisp (kitsune spirit)
    p: '#7cd0ff',
    q: '#c3ecff',
    v: '#b794f4',
    u: '#e9d8fd',
    // Frog & red panda / beetle
    f: '#38a169',
    l: '#68d391',
    r: '#e05a2b',
    a: '#ff9c47',
    m: '#f6ad55'
  }

  const FOX_WALK_1 = [
    '..d....d........',
    '.dcd..dcd.......',
    '.dcbd.dcbd......',
    '..dcccccdd......',
    '..dcweccwd...ww.',
    '..dccccccd..wsc.',
    '...dwwccdbbbccb.',
    '....dccbbbbcccd.',
    '....dbccbbbccd..',
    '....dd..dd..dd..'
  ]

  const FOX_WALK_2 = [
    '..d....d........',
    '.dcd..dcd.......',
    '.dcbd.dcbd......',
    '..dcccccdd...ww.',
    '..dcweccwd..wsc.',
    '..dccccccd..ccb.',
    '...dwwccdbbbccd.',
    '....dccbbbbccd..',
    '...dd.dbbb.dd...',
    '..dd........dd..'
  ]

  const FOX_SIT = [
    '..d....d........',
    '.dcd..dcd.......',
    '.dcbd.dcbd......',
    '..dcccccdd......',
    '..dcweccwd......',
    '..dccccccd..ww..',
    '...dwwccdb.wsc..',
    '...dwwccdbbccd..',
    '...dccccbbbccd..',
    '...dd.ddddddd...'
  ]

  const OWL_1 = [
    '..kk....kk..',
    '.koookkoook.',
    'koykookyoyok',
    '.koooooook..',
    'kkoggggggokk',
    'k..oggggo..k',
    '....k..k....'
  ]

  const OWL_2 = [
    'k..kk..kk..k',
    'kkoookkoookk',
    '.koykookyok.',
    '..kooooook..',
    '...oggggo...',
    '....k..k....',
    '............'
  ]

  const WISP_A = [
    '...qqq...',
    '..qpppq..',
    '.qppppp..',
    '.qpepepq.',
    '..qpppq..',
    '..p.q.p..',
    '.p..p..p.'
  ]

  const WISP_B = [
    '...uuu...',
    '..uvvvu..',
    '.uvvvvvu.',
    '.uvevevu.',
    '..uvvvu..',
    '.v..u..v.',
    '..v...v..'
  ]

  const BIRD_1 = ['..cc.', 'wccsb', '..d..']
  const BIRD_2 = ['w.cc.', '.ccsb', '..d..']

  const FROG_SIT = ['..fl.lf..', '.fffffff.', 'ffwwwwwff', '.d..d..d.']
  const FROG_HOP = ['..fl.lf..', '.fffffff.', '.ffwwwff.', 'd.......d']

  const BEETLE_1 = ['..r.r..', '.rrrrr.', 'd.d.d.d']
  const BEETLE_2 = ['..r.r..', '.rrrrr.', '.d.d.d.']

  // World state
  let world = null

  function rand(min, max) {
    return min + Math.random() * (max - min)
  }

  function initWorld() {
    const floorY = H - 15
    const stars = []
    for (let i = 0; i < 42; i++) {
      stars.push({
        x: Math.floor(rand(4, W - 4)),
        y: Math.floor(rand(4, floorY - 38)),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.9, 2.4),
        bright: Math.random() > 0.65
      })
    }

    const trees = []
    const treeCount = Math.max(8, Math.floor(W / 32))
    for (let i = 0; i < treeCount; i++) {
      trees.push({
        x: Math.floor((i + rand(0.15, 0.85)) * (W / treeCount)),
        h: Math.floor(rand(22, 46)),
        w: Math.floor(rand(11, 18)),
        shade: i % 2 === 0 ? '#0c2033' : '#0f273d'
      })
    }

    // Swaying fern fronds clustered along left, center-left, and right (echoing Orca kelp)
    const ferns = [
      { x: 10, h: 42, phase: 0.2 },
      { x: 18, h: 32, phase: 1.4 },
      { x: 26, h: 46, phase: 2.6 },
      { x: Math.floor(W * 0.37), h: 38, phase: 0.9 },
      { x: Math.floor(W * 0.395), h: 29, phase: 2.1 },
      { x: W - 36, h: 46, phase: 0.5 },
      { x: W - 26, h: 52, phase: 1.8 },
      { x: W - 15, h: 36, phase: 3.1 }
    ]

    // Bioluminescent firefly risers + drifting forest motes
    const fireflies = []
    for (let i = 0; i < 36; i++) {
      fireflies.push({
        x: rand(6, W - 6),
        y: rand(12, floorY - 4),
        vx: rand(-4, 4),
        vy: rand(-6, -2),
        phase: rand(0, Math.PI * 2),
        warm: i % 3 === 0
      })
    }

    // Rising lantern/stream bubble-sparks (vertical sparkling columns)
    const risers = []
    const riserCols = [Math.floor(W * 0.28), Math.floor(W * 0.87)]
    for (let c = 0; c < riserCols.length; c++) {
      for (let i = 0; i < 11; i++) {
        risers.push({
          baseX: riserCols[c],
          x: riserCols[c] + rand(-4, 4),
          y: rand(8, floorY - 4),
          vy: rand(7, 13),
          phase: rand(0, Math.PI * 2),
          ring: i % 3 === 0
        })
      }
    }

    // Flocks of tiny cerulean bluebirds / twilight moths
    const birds = []
    for (let i = 0; i < 8; i++) {
      const dir = i % 2 === 0 ? 1 : -1
      birds.push({
        x: rand(0, W),
        y: rand(20, floorY - 42),
        vx: dir * rand(11, 20),
        dir,
        phase: rand(0, Math.PI * 2),
        tint: i % 3 === 0 ? 'ember' : 'sky'
      })
    }

    // Floating spirit wisps (cerulean + lavender kitsune lanterns)
    const wisps = [
      {
        x: W * 0.32,
        y: floorY * 0.54,
        vx: 5.5,
        phase: 0.3,
        kind: 'a'
      },
      {
        x: W * 0.78,
        y: floorY * 0.34,
        vx: -4.8,
        phase: 2.1,
        kind: 'b'
      }
    ]

    // Gliding forest owl
    const owl = {
      x: W * 0.65,
      y: Math.max(22, floorY * 0.26),
      vx: -13,
      dir: -1,
      phase: 0
    }

    // Hero Cerufox patrolling the forest floor + pausing by the campfire & den
    const fox = {
      x: Math.floor(W * 0.46),
      dir: 1,
      speed: 14,
      state: 'walk', // 'walk' | 'sit'
      timer: 4.5,
      step: 0
    }

    // Stream frog + forest beetle
    const frog = {
      x: Math.floor(W * 0.74),
      y: floorY - 4,
      vy: 0,
      hopTimer: 2.8,
      hopping: false
    }

    const beetle = {
      x: Math.floor(W * 0.22),
      dir: 1,
      minX: Math.floor(W * 0.14),
      maxX: Math.floor(W * 0.34)
    }

    const embers = []
    const fireX = Math.floor(W * 0.47)
    for (let i = 0; i < 14; i++) {
      embers.push({
        x: fireX + rand(-3, 3),
        y: floorY - rand(2, 26),
        vy: rand(6, 13),
        life: rand(0, 1)
      })
    }

    const pebbles = []
    for (let i = 0; i < Math.floor(W * 0.38); i++) {
      pebbles.push({
        x: Math.floor(rand(2, W - 2)),
        y: floorY + Math.floor(rand(3, 13)),
        w: Math.random() > 0.6 ? 2 : 1,
        col: Math.random() > 0.5 ? '#4a3f30' : '#1a201b'
      })
    }

    world = {
      floorY,
      denX: Math.max(36, Math.floor(W * 0.16)),
      fireX,
      shrineX: Math.floor(W * 0.63),
      streamStart: Math.floor(W * 0.7),
      streamEnd: Math.floor(W * 0.89),
      stars,
      trees,
      ferns,
      fireflies,
      risers,
      birds,
      wisps,
      owl,
      fox,
      frog,
      beetle,
      embers,
      pebbles
    }
  }

  function resize() {
    if (!canvas) return
    const vw = window.innerWidth
    const vh = window.innerHeight
    px = vw < 720 ? 3 : 4
    W = Math.max(160, Math.ceil(vw / px))
    H = Math.max(110, Math.ceil(vh / px))
    canvas.width = W
    canvas.height = H
    canvas.style.width = vw + 'px'
    canvas.style.height = vh + 'px'
    ctx.imageSmoothingEnabled = false
    initWorld()
  }

  function drawSprite(grid, x, y, flipX, overrides) {
    const ox = Math.round(x)
    const oy = Math.round(y)
    for (let r = 0; r < grid.length; r++) {
      const row = grid[r]
      const len = row.length
      for (let c = 0; c < len; c++) {
        const ch = row[c]
        if (ch === '.') continue
        const col = (overrides && overrides[ch]) || PAL[ch]
        if (!col) continue
        ctx.fillStyle = col
        const dx = flipX ? len - 1 - c : c
        ctx.fillRect(ox + dx, oy + r, 1, 1)
      }
    }
  }

  function drawMoonShafts(t) {
    ctx.save()
    const shafts = [
      { x: W * 0.08, w: W * 0.09, a: 0.055, ph: 0 },
      { x: W * 0.29, w: W * 0.13, a: 0.068, ph: 1.4 },
      { x: W * 0.54, w: W * 0.11, a: 0.052, ph: 2.7 },
      { x: W * 0.77, w: W * 0.12, a: 0.064, ph: 4.1 }
    ]
    for (let i = 0; i < shafts.length; i++) {
      const s = shafts[i]
      const drift = Math.sin(t * 0.35 + s.ph) * 6
      const alpha = s.a * (0.82 + 0.18 * Math.sin(t * 0.6 + s.ph))
      const grad = ctx.createLinearGradient(s.x, 0, s.x + 28, H)
      grad.addColorStop(0, 'rgba(124, 208, 255, ' + alpha.toFixed(3) + ')')
      grad.addColorStop(0.68, 'rgba(78, 168, 222, ' + (alpha * 0.45).toFixed(3) + ')')
      grad.addColorStop(1, 'rgba(15, 79, 120, 0)')
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.moveTo(s.x + drift, 0)
      ctx.lineTo(s.x + s.w + drift, 0)
      ctx.lineTo(s.x + s.w + 34 + drift, H)
      ctx.lineTo(s.x + 22 + drift, H)
      ctx.closePath()
      ctx.fill()
    }
    ctx.restore()
  }

  function drawBackground(t) {
    // Translucent deep cerulean night sky veil (real page stays softly visible underneath)
    ctx.clearRect(0, 0, W, H)
    const sky = ctx.createLinearGradient(0, 0, 0, H)
    sky.addColorStop(0, 'rgba(4, 12, 24, 0.87)')
    sky.addColorStop(0.6, 'rgba(6, 17, 32, 0.91)')
    sky.addColorStop(1, 'rgba(7, 20, 33, 0.96)')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, W, H)

    drawMoonShafts(t)

    // Twinkling pixel stars
    for (let i = 0; i < world.stars.length; i++) {
      const st = world.stars[i]
      const pulse = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * st.speed + st.phase))
      ctx.fillStyle = st.bright
        ? 'rgba(195, 236, 255, ' + (pulse * 0.85).toFixed(2) + ')'
        : 'rgba(124, 208, 255, ' + (pulse * 0.55).toFixed(2) + ')'
      ctx.fillRect(st.x, st.y, 1, 1)
    }

    // Distant pine tree silhouettes
    for (let i = 0; i < world.trees.length; i++) {
      const tr = world.trees[i]
      ctx.fillStyle = tr.shade
      const topY = world.floorY - tr.h
      for (let row = 0; row < tr.h; row++) {
        const tier = row % 7
        const half = Math.max(1, Math.floor(((row + tier * 0.65) / tr.h) * (tr.w * 0.55)))
        ctx.fillRect(tr.x - half, topY + row, half * 2 + 1, 1)
      }
    }
  }

  function drawFloorAndLandmarks(t) {
    const fy = world.floorY

    // Gentle distant hill ridge
    ctx.fillStyle = '#11293c'
    for (let x = 0; x < W; x++) {
      const h = Math.floor(3 + Math.sin(x * 0.045) * 2 + Math.cos(x * 0.022) * 2)
      ctx.fillRect(x, fy - h, 1, h)
    }

    // Mossy forest floor base layers
    ctx.fillStyle = '#1c4f3d'
    ctx.fillRect(0, fy, W, 2)
    ctx.fillStyle = '#2d6e52'
    for (let x = 0; x < W; x += 2) {
      if ((x * 7) % 5 !== 0) ctx.fillRect(x, fy, 1, 1)
    }
    ctx.fillStyle = '#3c3326'
    ctx.fillRect(0, fy + 2, W, 4)
    ctx.fillStyle = '#2d261d'
    ctx.fillRect(0, fy + 6, W, 5)
    ctx.fillStyle = '#201b15'
    ctx.fillRect(0, fy + 11, W, H - (fy + 11))

    // Pebbles and forest soil texture
    for (let i = 0; i < world.pebbles.length; i++) {
      const p = world.pebbles[i]
      ctx.fillStyle = p.col
      ctx.fillRect(p.x, p.y, p.w, 1)
    }

    // Moonlit forest stream pool on right
    const sx = world.streamStart
    const sw = world.streamEnd - sx
    ctx.fillStyle = '#12466b'
    ctx.fillRect(sx, fy, sw, 3)
    ctx.fillStyle = '#1f6fa3'
    ctx.fillRect(sx + 2, fy + 1, sw - 4, 2)
    // Shimmer ripples
    const ripOffset = Math.floor(t * 4) % 8
    ctx.fillStyle = '#86d6ff'
    for (let rx = sx + 3 + ripOffset; rx < world.streamEnd - 4; rx += 9) {
      ctx.fillRect(rx, fy + 1, 3, 1)
    }

    // Cozy Timber & Moss Cerufox Den (bottom-left)
    const dx = world.denX
    // Outer mound & timber arch
    ctx.fillStyle = '#275943'
    ctx.fillRect(dx - 8, fy - 7, 17, 2)
    ctx.fillRect(dx - 6, fy - 9, 13, 2)
    ctx.fillRect(dx - 3, fy - 10, 7, 1)
    ctx.fillStyle = '#5a3d28'
    ctx.fillRect(dx - 8, fy - 5, 17, 6)
    ctx.fillStyle = '#7b5336'
    ctx.fillRect(dx - 7, fy - 5, 15, 1)
    // Warm glowing den doorway
    const denPulse = 0.78 + 0.22 * Math.sin(t * 3.8)
    ctx.fillStyle = '#22130b'
    ctx.fillRect(dx - 4, fy - 4, 9, 5)
    ctx.fillStyle = 'rgba(255, 168, 72, ' + (denPulse * 0.85).toFixed(2) + ')'
    ctx.fillRect(dx - 3, fy - 3, 7, 4)
    ctx.fillStyle = '#ffe596'
    ctx.fillRect(dx - 2, fy - 2, 5, 2)
    // Hanging cerulean lantern beside den
    ctx.fillStyle = '#4a5568'
    ctx.fillRect(dx + 10, fy - 8, 1, 8)
    ctx.fillRect(dx + 10, fy - 8, 3, 1)
    ctx.fillStyle = '#7cd0ff'
    ctx.fillRect(dx + 12, fy - 7, 2, 2)
    ctx.fillStyle = 'rgba(124, 208, 255, 0.22)'
    ctx.fillRect(dx + 11, fy - 8, 4, 4)

    // Miniature stone fox shrine / watchtower (like Orca's little sandcastle!)
    const shx = world.shrineX
    ctx.fillStyle = '#4d6175'
    ctx.fillRect(shx - 5, fy - 4, 11, 4)
    ctx.fillRect(shx - 3, fy - 8, 7, 4)
    ctx.fillRect(shx - 5, fy - 5, 2, 1)
    ctx.fillRect(shx + 4, fy - 5, 2, 1)
    ctx.fillRect(shx - 3, fy - 9, 2, 1)
    ctx.fillRect(shx + 2, fy - 9, 2, 1)
    ctx.fillStyle = '#182433'
    ctx.fillRect(shx - 1, fy - 3, 3, 3)
    // Tiny cerulean pennant on top
    ctx.fillStyle = '#9aa8b8'
    ctx.fillRect(shx, fy - 12, 1, 4)
    ctx.fillStyle = '#4ea8de'
    ctx.fillRect(shx + 1, fy - 12, 3, 2)

    // Glowing mushrooms (red-cap + bioluminescent cerulean)
    const m1x = Math.floor(W * 0.28)
    ctx.fillStyle = '#e2d9c8'
    ctx.fillRect(m1x, fy - 2, 2, 2)
    ctx.fillStyle = '#e05a2b'
    ctx.fillRect(m1x - 1, fy - 4, 4, 2)
    ctx.fillStyle = '#fff5eb'
    ctx.fillRect(m1x, fy - 4, 1, 1)

    const m2x = Math.floor(W * 0.69)
    ctx.fillStyle = '#2d4b5e'
    ctx.fillRect(m2x, fy - 3, 1, 3)
    ctx.fillRect(m2x + 3, fy - 2, 1, 2)
    ctx.fillStyle = '#7cd0ff'
    ctx.fillRect(m2x - 1, fy - 4, 3, 1)
    ctx.fillRect(m2x + 2, fy - 3, 3, 1)

    // Crackling pixel campfire
    const fx = world.fireX
    // Warm ground glow
    const glowA = (0.14 + 0.05 * Math.sin(t * 7.5)).toFixed(2)
    ctx.fillStyle = 'rgba(255, 146, 54, ' + glowA + ')'
    ctx.fillRect(fx - 9, fy - 6, 19, 8)
    // Logs
    ctx.fillStyle = '#5c3b24'
    ctx.fillRect(fx - 4, fy - 1, 9, 2)
    ctx.fillStyle = '#7a4f30'
    ctx.fillRect(fx - 3, fy - 2, 7, 1)
    // Animated 3-frame flames
    const fl = Math.floor(t * 8) % 3
    ctx.fillStyle = '#e04a1f'
    ctx.fillRect(fx - 2, fy - 5, 5, 3)
    ctx.fillRect(fx - 1 + (fl === 0 ? -1 : fl === 2 ? 1 : 0), fy - 7, 3, 2)
    ctx.fillStyle = '#ff9c3b'
    ctx.fillRect(fx - 1, fy - 5, 3, 3)
    ctx.fillRect(fx + (fl === 1 ? 0 : fl === 0 ? -1 : 1), fy - 6, 2, 1)
    ctx.fillStyle = '#fff099'
    ctx.fillRect(fx, fy - 4, 1, 2)
  }

  function drawFerns(t) {
    const fy = world.floorY
    for (let i = 0; i < world.ferns.length; i++) {
      const f = world.ferns[i]
      for (let seg = 0; seg < f.h; seg++) {
        const ratio = seg / f.h
        const sway = Math.round(Math.sin(t * 1.35 + f.phase + ratio * 3.4) * (1.2 + ratio * 2.2))
        const y = fy - seg
        const x = f.x + sway
        ctx.fillStyle = seg % 4 === 0 ? '#2b8a64' : '#1b6349'
        ctx.fillRect(x, y, 2, 1)
        // Little fern leaflets alternating sides
        if (seg > 4 && seg % 4 === 1) {
          ctx.fillStyle = '#3ba87a'
          ctx.fillRect(x - 2, y, 2, 1)
        } else if (seg > 4 && seg % 4 === 3) {
          ctx.fillStyle = '#3ba87a'
          ctx.fillRect(x + 2, y, 2, 1)
        }
      }
    }
  }

  function updateAndDrawCreatures(dt, t) {
    const fy = world.floorY

    // Rising lantern-spark / bubble columns
    for (let i = 0; i < world.risers.length; i++) {
      const r = world.risers[i]
      r.y -= r.vy * dt
      if (r.y < 6) {
        r.y = fy - 2
        r.x = r.baseX + rand(-4, 4)
      }
      const rx = Math.round(r.x + Math.sin(t * 2 + r.phase) * 1.4)
      const ry = Math.round(r.y)
      if (r.ring) {
        ctx.fillStyle = 'rgba(142, 220, 255, 0.55)'
        ctx.fillRect(rx, ry, 2, 1)
        ctx.fillRect(rx, ry + 2, 2, 1)
        ctx.fillRect(rx - 1, ry + 1, 1, 1)
        ctx.fillRect(rx + 2, ry + 1, 1, 1)
      } else {
        ctx.fillStyle = 'rgba(195, 236, 255, 0.72)'
        ctx.fillRect(rx, ry, 1, 1)
      }
    }

    // Campfire rising embers
    for (let i = 0; i < world.embers.length; i++) {
      const em = world.embers[i]
      em.y -= em.vy * dt
      em.life += dt * 0.45
      if (em.life >= 1 || em.y < fy - 42) {
        em.x = world.fireX + rand(-2.5, 2.5)
        em.y = fy - 5
        em.life = 0
      }
      const ex = Math.round(em.x + Math.sin(t * 4 + i) * 1.5)
      const alpha = (1 - em.life) * 0.9
      ctx.fillStyle =
        em.life < 0.45
          ? 'rgba(255, 214, 102, ' + alpha.toFixed(2) + ')'
          : 'rgba(241, 106, 46, ' + alpha.toFixed(2) + ')'
      ctx.fillRect(ex, Math.round(em.y), 1, 1)
    }

    // Floating fireflies
    for (let i = 0; i < world.fireflies.length; i++) {
      const fl = world.fireflies[i]
      fl.x += (fl.vx + Math.sin(t * 0.9 + fl.phase) * 3) * dt
      fl.y += (fl.vy + Math.cos(t * 1.1 + fl.phase) * 2.4) * dt
      if (fl.x < 4) fl.x = W - 5
      if (fl.x > W - 4) fl.x = 5
      if (fl.y < 10) fl.y = fy - 8
      if (fl.y > fy - 5) fl.y = 14
      const glow = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 3.1 + fl.phase))
      const fx = Math.round(fl.x)
      const fiy = Math.round(fl.y)
      ctx.fillStyle = fl.warm
        ? 'rgba(255, 214, 102, ' + (glow * 0.25).toFixed(2) + ')'
        : 'rgba(124, 208, 255, ' + (glow * 0.25).toFixed(2) + ')'
      ctx.fillRect(fx - 1, fiy - 1, 3, 3)
      ctx.fillStyle = fl.warm
        ? 'rgba(255, 232, 148, ' + glow.toFixed(2) + ')'
        : 'rgba(182, 236, 255, ' + glow.toFixed(2) + ')'
      ctx.fillRect(fx, fiy, 1, 1)
    }

    // Floating Kitsune Spirit Wisps (bobbing gracefully like Orca jellyfish)
    for (let i = 0; i < world.wisps.length; i++) {
      const wp = world.wisps[i]
      wp.x += wp.vx * dt
      if (wp.x > W + 12) wp.x = -12
      if (wp.x < -12) wp.x = W + 12
      const wy = wp.y + Math.sin(t * 1.6 + wp.phase) * 4.5
      drawSprite(wp.kind === 'a' ? WISP_A : WISP_B, wp.x, wy, false)
    }

    // Gliding forest owl
    const owl = world.owl
    owl.x += owl.vx * dt
    if (owl.x < -18) {
      owl.x = W + 14
      owl.y = rand(18, Math.max(30, fy * 0.36))
    }
    const owlY = owl.y + Math.sin(t * 2.2) * 2.5
    const owlSprite = Math.floor(t * 4) % 2 === 0 ? OWL_1 : OWL_2
    drawSprite(owlSprite, owl.x, owlY, owl.dir > 0)

    // Tiny pixel cerulean bluebirds / twilight moths
    for (let i = 0; i < world.birds.length; i++) {
      const bd = world.birds[i]
      bd.x += bd.vx * dt
      if (bd.dir > 0 && bd.x > W + 8) bd.x = -8
      if (bd.dir < 0 && bd.x < -8) bd.x = W + 8
      const by = bd.y + Math.sin(t * 4.2 + bd.phase) * 2.2
      const flap = Math.floor(t * 7 + i) % 2 === 0 ? BIRD_1 : BIRD_2
      const ov =
        bd.tint === 'ember' ? { c: '#f15a24', s: '#ff9c47', b: '#b83f12' } : null
      drawSprite(flap, bd.x, by, bd.dir > 0, ov)
    }

    // Forest floor beetle scuttling near the den
    const bt = world.beetle
    bt.x += bt.dir * 8.5 * dt
    if (bt.x > bt.maxX) bt.dir = -1
    if (bt.x < bt.minX) bt.dir = 1
    drawSprite(Math.floor(t * 6) % 2 === 0 ? BEETLE_1 : BEETLE_2, bt.x, fy - 3, bt.dir < 0)

    // Stream frog hopping softly
    const fr = world.frog
    if (!fr.hopping) {
      fr.hopTimer -= dt
      if (fr.hopTimer <= 0) {
        fr.hopping = true
        fr.vy = -26
      }
    } else {
      fr.y += fr.vy * dt
      fr.vy += 68 * dt
      if (fr.y >= fy - 4) {
        fr.y = fy - 4
        fr.hopping = false
        fr.hopTimer = rand(2.2, 5.2)
      }
    }
    drawSprite(fr.hopping ? FROG_HOP : FROG_SIT, fr.x, fr.y, false)

    // Hero Cerufox trotting & sitting on the mossy forest floor!
    const fx = world.fox
    fx.timer -= dt
    if (fx.state === 'walk') {
      fx.x += fx.dir * fx.speed * dt
      fx.step += dt * 6.5
      if (fx.x < world.denX + 18) {
        fx.x = world.denX + 18
        fx.dir = 1
      } else if (fx.x > world.streamStart - 20) {
        fx.x = world.streamStart - 20
        fx.dir = -1
      }
      if (fx.timer <= 0) {
        fx.state = 'sit'
        fx.timer = rand(2.6, 5.0)
      }
    } else if (fx.timer <= 0) {
      fx.state = 'walk'
      if (Math.random() < 0.4) fx.dir *= -1
      fx.timer = rand(3.5, 7.5)
    }

    const foxSprite =
      fx.state === 'sit'
        ? FOX_SIT
        : Math.floor(fx.step) % 2 === 0
          ? FOX_WALK_1
          : FOX_WALK_2
    // Notice FOX sprites face left by default, so flipX when dir > 0 (walking right)
    drawSprite(foxSprite, fx.x, fy - 10, fx.dir > 0)
  }

  function frame(now) {
    if (!active) return
    const dt = Math.min(0.05, (now - lastFrame) / 1000 || 0.016)
    lastFrame = now
    elapsed += dt
    drawBackground(elapsed)
    drawFloorAndLandmarks(elapsed)
    updateAndDrawCreatures(dt, elapsed)
    drawFerns(elapsed)
    rafId = requestAnimationFrame(frame)
  }

  function ensureOverlay() {
    if (overlay) return
    overlay = document.createElement('div')
    overlay.id = 'cerufox-idle-den'
    overlay.className = 'idle-den-overlay'
    overlay.setAttribute('role', 'dialog')
    overlay.setAttribute('aria-label', 'Cerufox Den ambient screensaver')
    overlay.hidden = true

    canvas = document.createElement('canvas')
    canvas.className = 'idle-den-canvas'
    overlay.appendChild(canvas)

    const hud = document.createElement('div')
    hud.className = 'idle-den-hud'
    hud.innerHTML =
      '<span class="idle-den-dot" aria-hidden="true"></span>' +
      '<span>Cerufox Den · Idle</span>' +
      '<span class="idle-den-sep" aria-hidden="true">·</span>' +
      '<span>Move pointer or press Esc to wake</span>'
    overlay.appendChild(hud)

    document.body.appendChild(overlay)
    ctx = canvas.getContext('2d')

    overlay.addEventListener('pointerdown', () => {
      if (Date.now() - activatedAt > 250) hideDen()
    })
  }

  function spawnFireflyBurst() {
    if (!world) return
    for (let i = 0; i < 10; i++) {
      world.fireflies.push({
        x: world.fox.x + rand(-8, 16),
        y: world.floorY - rand(8, 22),
        vx: rand(-12, 12),
        vy: rand(-14, -4),
        phase: rand(0, Math.PI * 2),
        warm: i % 2 === 0
      })
    }
    if (world.fireflies.length > 68) {
      world.fireflies.splice(0, world.fireflies.length - 68)
    }
  }

  function showDen(manual) {
    if (active) return
    ensureOverlay()
    active = true
    activatedAt = Date.now() + (manual ? MANUAL_GRACE_MS : 0)
    resize()
    overlay.hidden = false
    requestAnimationFrame(() => {
      if (overlay) overlay.classList.add('is-visible')
    })
    lastFrame = performance.now()
    rafId = requestAnimationFrame(frame)
  }

  function hideDen() {
    if (!active) return
    active = false
    cancelAnimationFrame(rafId)
    if (overlay) {
      overlay.classList.remove('is-visible')
      setTimeout(() => {
        if (!active && overlay) overlay.hidden = true
      }, 420)
    }
    scheduleIdle()
  }

  function scheduleIdle() {
    clearTimeout(idleTimer)
    if (reducedMotion()) return
    idleTimer = window.setTimeout(() => {
      if (!document.hidden && !active) showDen(false)
    }, IDLE_TIMEOUT_MS)
  }

  function onUserActivity(ev) {
    if (active) {
      if (Date.now() < activatedAt) return
      if (ev.type === 'keydown' && ev.key === ' ') {
        ev.preventDefault()
        spawnFireflyBurst()
        return
      }
      hideDen()
      return
    }
    scheduleIdle()
  }

  window.addEventListener('resize', () => {
    if (active) resize()
  })

  ;['pointermove', 'pointerdown', 'wheel', 'touchstart'].forEach((evt) => {
    window.addEventListener(evt, onUserActivity, { passive: true })
  })

  window.addEventListener('keydown', (ev) => {
    if (active) {
      if (ev.key === ' ') {
        ev.preventDefault()
        spawnFireflyBurst()
        return
      }
      if (ev.key === 'Escape' || Date.now() >= activatedAt) {
        hideDen()
      }
      return
    }

    const tag = (ev.target && ev.target.tagName) || ''
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || ev.metaKey || ev.ctrlKey || ev.altKey) {
      scheduleIdle()
      return
    }
    if (ev.key === 'i' || ev.key === 'I') {
      ev.preventDefault()
      showDen(true)
      return
    }
    scheduleIdle()
  })

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clearTimeout(idleTimer)
    } else if (!active) {
      scheduleIdle()
    }
  })

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-open-idle-den]').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        ev.preventDefault()
        showDen(true)
      })
    })
    scheduleIdle()
  })

  window.CerudenIdleDen = { show: () => showDen(true), hide: hideDen }
})()
