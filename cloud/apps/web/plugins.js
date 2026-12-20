/* ==========================================================================
   Ceruden Plugins Directory — Interactive Search, Filter & Deep-Link Modal
   Pure vanilla JS · Zero external fetches · Strict CSP compliant
   ========================================================================== */
(function () {
  'use strict'

  const PAGE_SIZE = 48

  const KIND_META = [
    { key: 'all', label: 'All plugins', icon: '✦' },
    { key: 'panels', label: 'Panels & Commands', icon: '◫' },
    { key: 'themes', label: 'Themes', icon: '◐' },
    { key: 'languages', label: 'Code Languages', icon: '⟨⟩' },
    { key: 'icons', label: 'Icons', icon: '◈' },
    { key: 'vms', label: 'Remote & VMs', icon: '☁' },
    { key: 'translations', label: 'Translations', icon: '文' },
    { key: 'games', label: 'Games', icon: '◆' },
    { key: 'editors', label: 'Editors', icon: '✎' }
  ]

  const FEATURED_IDS = [
    'eoinforker.ceruden-excalidraw',
    'eoinforker.ceruden-ayu-theme',
    'alexpavlenko.ceruden-fleet-monitor',
    'eoinforker.ceruden-sqlite-browser',
    'eoinforker.ceruden-image-markup',
    'eoinforker.ceruden-material-icons',
    'eoinforker.ceruden-docx',
    'eoinforker.ceruden-spreadsheet'
  ]

  const catalog = window.CERUDEN_PLUGINS_CATALOG || {
    total: 0,
    officialCount: 0,
    communityCount: 0,
    kinds: {},
    items: []
  }

  // Decode compact tuples into friendly objects once at startup
  const ALL_PLUGINS = catalog.items.map((t) => ({
    id: t[0],
    name: t[1],
    publisher: t[2],
    official: t[3] === 1,
    kind: t[4],
    installs: t[5] || 0,
    stars: t[6] || 0,
    updated: t[7] || '',
    updatedTs: t[7] ? Date.parse(t[7]) || 0 : 0,
    version: t[8] || '1.0.0',
    minCeruden: t[9] || '1.4.245',
    repo: t[10] || 'https://github.com/eoinforker/ceruden-community-plugins',
    desc: t[11] || '',
    haystack: `${t[1]} ${t[0]} ${t[2]} ${t[4]} ${t[11]}`.toLowerCase()
  }))

  const BY_ID = new Map(ALL_PLUGINS.map((p) => [p.id, p]))

  const state = {
    query: '',
    source: 'all', // 'all' | 'official' | 'community'
    kind: 'all',
    sort: 'installs',
    limit: PAGE_SIZE,
    activePlugin: null
  }

  function $(id) {
    return document.getElementById(id)
  }

  function formatCompact(n) {
    if (!n) return '0'
    if (n >= 10000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k'
    if (n >= 1000) return (n / 1000).toFixed(1) + 'k'
    return String(n)
  }

  function kindLabel(key) {
    const found = KIND_META.find((k) => k.key === key)
    return found ? found.label : key
  }

  function deepLink(plugin, scheme) {
    const cat = plugin.official ? 'official' : 'community'
    return `${scheme}://plugins/${encodeURIComponent(plugin.id)}?catalog=${cat}`
  }

  function cliCommand(plugin) {
    const flag = plugin.official ? '' : ' --catalog community'
    return `ceruden plugin install ${plugin.id}${flag}`
  }

  function setTheme(theme) {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem('ceruden-site-theme', theme)
    } catch {
      // Ignore storage failures in private browsing
    }
    const lbl = $('theme-toggle-label')
    if (lbl) lbl.textContent = theme === 'obsidian' ? 'Obsidian' : 'Daylight'
  }

  function initTheme() {
    const current = document.documentElement.dataset.theme === 'obsidian' ? 'obsidian' : 'daylight'
    setTheme(current)
    const btn = $('theme-toggle-btn')
    if (btn) {
      btn.addEventListener('click', () => {
        const next = document.documentElement.dataset.theme === 'obsidian' ? 'daylight' : 'obsidian'
        setTheme(next)
      })
    }
  }

  function renderStatPill() {
    const el = $('plugins-stat-pill')
    if (!el) return
    el.textContent = `${catalog.total.toLocaleString()} PLUGINS · ${catalog.officialCount} OFFICIAL · ${catalog.communityCount.toLocaleString()} COMMUNITY`
  }

  function createPluginCard(plugin, isSpotlight) {
    const card = document.createElement('article')
    card.className = isSpotlight ? 'plugin-card plugin-card-spot' : 'plugin-card'
    card.tabIndex = 0
    card.setAttribute('role', 'button')
    card.setAttribute('aria-label', `${plugin.name} by ${plugin.publisher}`)

    const head = document.createElement('div')
    head.className = 'plugin-card-head'

    const monogram = document.createElement('span')
    monogram.className = plugin.official ? 'plugin-mono is-official' : 'plugin-mono'
    monogram.setAttribute('aria-hidden', 'true')
    const meta = KIND_META.find((k) => k.key === plugin.kind)
    monogram.textContent = meta ? meta.icon : '✦'

    const titleWrap = document.createElement('div')
    titleWrap.className = 'plugin-title-wrap'

    const titleRow = document.createElement('div')
    titleRow.className = 'plugin-title-row'

    const title = document.createElement('h3')
    title.className = 'plugin-name'
    title.textContent = plugin.name

    const badge = document.createElement('span')
    badge.className = plugin.official ? 'badge-official' : 'badge-community'
    badge.textContent = plugin.official ? 'Official' : 'Community'

    titleRow.appendChild(title)
    titleRow.appendChild(badge)

    const sub = document.createElement('div')
    sub.className = 'plugin-pub'
    sub.textContent = `@${plugin.publisher} · ${kindLabel(plugin.kind)}`

    titleWrap.appendChild(titleRow)
    titleWrap.appendChild(sub)

    head.appendChild(monogram)
    head.appendChild(titleWrap)

    const desc = document.createElement('p')
    desc.className = 'plugin-desc'
    desc.textContent = plugin.desc || 'Installable plugin from the Ceruden / Ceruden catalog.'

    const foot = document.createElement('div')
    foot.className = 'plugin-card-foot'

    const stats = document.createElement('div')
    stats.className = 'plugin-metrics'
    const parts = []
    if (plugin.installs > 0) parts.push(`↓ ${formatCompact(plugin.installs)}`)
    if (plugin.stars > 0) parts.push(`★ ${formatCompact(plugin.stars)}`)
    if (plugin.updated) parts.push(plugin.updated)
    if (parts.length === 0) parts.push(`v${plugin.version}`)
    stats.textContent = parts.join(' · ')

    const openBtn = document.createElement('a')
    openBtn.className = 'plugin-install-chip'
    openBtn.href = deepLink(plugin, 'ceruden')
    openBtn.textContent = 'Install ↗'
    openBtn.title = `Open ${plugin.name} in Ceruden`
    openBtn.addEventListener('click', (ev) => {
      ev.stopPropagation()
    })

    foot.appendChild(stats)
    foot.appendChild(openBtn)

    card.appendChild(head)
    card.appendChild(desc)
    card.appendChild(foot)

    card.addEventListener('click', () => openModal(plugin))
    card.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault()
        openModal(plugin)
      }
    })

    return card
  }

  function renderSpotlight() {
    const container = $('plugins-spotlight')
    if (!container) return
    container.innerHTML = ''
    const picks = FEATURED_IDS.map((id) => BY_ID.get(id)).filter(Boolean)
    if (picks.length < 8) {
      for (const p of ALL_PLUGINS) {
        if (picks.length >= 8) break
        if (!picks.includes(p) && !p.official && p.installs > 1000) picks.push(p)
      }
    }
    const frag = document.createDocumentFragment()
    for (const p of picks.slice(0, 8)) {
      frag.appendChild(createPluginCard(p, true))
    }
    container.appendChild(frag)
  }

  function getFiltered() {
    const q = state.query.trim().toLowerCase()
    const terms = q ? q.split(/\s+/).filter(Boolean) : []
    const out = []

    for (let i = 0; i < ALL_PLUGINS.length; i++) {
      const p = ALL_PLUGINS[i]
      if (state.source === 'official' && !p.official) continue
      if (state.source === 'community' && p.official) continue
      if (state.kind !== 'all' && p.kind !== state.kind) continue
      if (terms.length > 0) {
        let hit = true
        for (let t = 0; t < terms.length; t++) {
          if (!p.haystack.includes(terms[t])) {
            hit = false
            break
          }
        }
        if (!hit) continue
      }
      out.push(p)
    }

    out.sort((a, b) => {
      if (state.sort === 'stars') {
        if (b.stars !== a.stars) return b.stars - a.stars
        return b.installs - a.installs
      }
      if (state.sort === 'updated') {
        if (b.updatedTs !== a.updatedTs) return b.updatedTs - a.updatedTs
        return b.installs - a.installs
      }
      if (state.sort === 'name') {
        return a.name.localeCompare(b.name)
      }
      if (b.installs !== a.installs) return b.installs - a.installs
      if (b.official !== a.official) return b.official ? 1 : -1
      return b.stars - a.stars
    })

    return out
  }

  function renderCategories() {
    const list = $('plugins-categories')
    if (!list) return
    list.innerHTML = ''

    // Count per kind under current source + query (so counts are always truthful!)
    const q = state.query.trim().toLowerCase()
    const terms = q ? q.split(/\s+/).filter(Boolean) : []
    const counts = { all: 0 }
    for (const k of KIND_META) counts[k.key] = 0

    for (const p of ALL_PLUGINS) {
      if (state.source === 'official' && !p.official) continue
      if (state.source === 'community' && p.official) continue
      if (terms.length > 0 && !terms.every((t) => p.haystack.includes(t))) continue
      counts.all += 1
      counts[p.kind] = (counts[p.kind] || 0) + 1
    }

    const frag = document.createDocumentFragment()
    for (const meta of KIND_META) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = state.kind === meta.key ? 'plugins-cat-btn is-active' : 'plugins-cat-btn'
      btn.dataset.kind = meta.key

      const left = document.createElement('span')
      left.className = 'plugins-cat-left'
      left.textContent = `${meta.icon} ${meta.label}`

      const count = document.createElement('span')
      count.className = 'plugins-cat-count'
      count.textContent = String(counts[meta.key] || 0)

      btn.appendChild(left)
      btn.appendChild(count)
      btn.addEventListener('click', () => {
        state.kind = meta.key
        state.limit = PAGE_SIZE
        syncUrl()
        render()
      })
      frag.appendChild(btn)
    }
    list.appendChild(frag)
  }

  function render() {
    renderCategories()
    const filtered = getFiltered()
    const isUnfiltered = state.query.trim() === '' && state.source === 'all' && state.kind === 'all'

    const spotSection = $('plugins-spotlight-section')
    if (spotSection) spotSection.hidden = !isUnfiltered

    const resetBtn = $('plugins-reset-btn')
    if (resetBtn) resetBtn.hidden = isUnfiltered

    const summary = $('plugins-results-summary')
    const visible = filtered.slice(0, state.limit)
    if (summary) {
      const kindSuffix = state.kind === 'all' ? '' : ` in ${kindLabel(state.kind)}`
      summary.textContent = `Showing ${visible.length.toLocaleString()} of ${filtered.length.toLocaleString()} plugins${kindSuffix}`
    }

    const grid = $('plugins-grid')
    const empty = $('plugins-empty')
    const loadMoreWrap = $('plugins-load-more-wrap')
    const loadMoreBtn = $('plugins-load-more')

    if (!grid) return
    grid.innerHTML = ''

    if (filtered.length === 0) {
      if (empty) empty.hidden = false
      if (loadMoreWrap) loadMoreWrap.hidden = true
      return
    }

    if (empty) empty.hidden = true
    const frag = document.createDocumentFragment()
    for (let i = 0; i < visible.length; i++) {
      frag.appendChild(createPluginCard(visible[i], false))
    }
    grid.appendChild(frag)

    const remaining = filtered.length - visible.length
    if (loadMoreWrap && loadMoreBtn) {
      loadMoreWrap.hidden = remaining <= 0
      if (remaining > 0) {
        const nextBatch = Math.min(PAGE_SIZE, remaining)
        loadMoreBtn.textContent = `Load ${nextBatch} more (${remaining.toLocaleString()} remaining)`
      }
    }
  }

  function openModal(plugin) {
    state.activePlugin = plugin
    const modal = $('plugin-modal')
    if (!modal) return

    const badges = $('pm-badges')
    if (badges) {
      badges.innerHTML = ''
      const b1 = document.createElement('span')
      b1.className = plugin.official ? 'badge-official' : 'badge-community'
      b1.textContent = plugin.official ? 'Official Catalog' : 'Community Catalog'
      const b2 = document.createElement('span')
      b2.className = 'badge-kind'
      b2.textContent = kindLabel(plugin.kind)
      badges.appendChild(b1)
      badges.appendChild(b2)
    }

    const title = $('pm-title')
    if (title) title.textContent = plugin.name

    const meta = $('pm-meta')
    if (meta) {
      meta.textContent = `${plugin.id} · v${plugin.version} · Requires host API >=${plugin.minCeruden}`
    }

    const desc = $('pm-desc')
    if (desc) desc.textContent = plugin.desc || 'Installable plugin from the Ceruden / Ceruden catalog.'

    const stats = $('pm-stats')
    if (stats) {
      stats.innerHTML = ''
      const cells = [
        { k: 'Installs', v: plugin.installs ? plugin.installs.toLocaleString() : 'New' },
        { k: 'GitHub Stars', v: plugin.stars ? `★ ${plugin.stars.toLocaleString()}` : '—' },
        { k: 'Updated', v: plugin.updated || 'Synced' },
        { k: 'Publisher', v: `@${plugin.publisher}` }
      ]
      for (const c of cells) {
        const box = document.createElement('div')
        box.className = 'pm-stat-cell'
        const lbl = document.createElement('span')
        lbl.className = 'pm-stat-label'
        lbl.textContent = c.k
        const val = document.createElement('strong')
        val.className = 'pm-stat-val'
        val.textContent = c.v
        box.appendChild(lbl)
        box.appendChild(val)
        stats.appendChild(box)
      }
    }

    const openCeruden = $('pm-open-ceruden')
    if (openCeruden) openCeruden.href = deepLink(plugin, 'ceruden')

    const openCeruden = $('pm-open-ceruden')
    if (openCeruden) openCeruden.href = deepLink(plugin, 'ceruden')

    const gh = $('pm-github')
    if (gh) gh.href = plugin.repo

    const cli = $('pm-cli-code')
    if (cli) cli.textContent = cliCommand(plugin)

    modal.hidden = false
    document.body.classList.add('modal-open')
    syncUrl()
  }

  function closeModal() {
    state.activePlugin = null
    const modal = $('plugin-modal')
    if (modal) modal.hidden = true
    document.body.classList.remove('modal-open')
    syncUrl()
  }

  function copyText(text, btn, originalLabel) {
    if (!navigator.clipboard) return
    navigator.clipboard.writeText(text).then(() => {
      if (!btn) return
      btn.textContent = 'Copied ✓'
      window.setTimeout(() => {
        btn.textContent = originalLabel
      }, 1500)
    })
  }

  function syncUrl() {
    try {
      const url = new URL(window.location.href)
      if (state.kind !== 'all') url.searchParams.set('kind', state.kind)
      else url.searchParams.delete('kind')
      if (state.source !== 'all') url.searchParams.set('source', state.source)
      else url.searchParams.delete('source')
      if (state.query.trim()) url.searchParams.set('q', state.query.trim())
      else url.searchParams.delete('q')
      if (state.activePlugin) url.searchParams.set('plugin', state.activePlugin.id)
      else url.searchParams.delete('plugin')
      window.history.replaceState(null, '', url.toString())
    } catch {
      // Ignore history API restrictions
    }
  }

  function readUrlParams() {
    const params = new URLSearchParams(window.location.search)
    const kind = params.get('kind')
    if (kind && KIND_META.some((k) => k.key === kind)) state.kind = kind
    const src = params.get('source')
    if (src === 'official' || src === 'community') state.source = src
    const q = params.get('q')
    if (q) {
      state.query = q
      const input = $('plugins-search')
      if (input) input.value = q
    }
    const pluginId = params.get('plugin')
    if (pluginId && BY_ID.has(pluginId)) {
      window.setTimeout(() => openModal(BY_ID.get(pluginId)), 0)
    }
  }

  function resetFilters() {
    state.query = ''
    state.source = 'all'
    state.kind = 'all'
    state.limit = PAGE_SIZE
    const input = $('plugins-search')
    if (input) input.value = ''
    document.querySelectorAll('.plugins-seg-btn').forEach((b) => {
      const active = b.dataset.source === 'all'
      b.classList.toggle('is-active', active)
      b.setAttribute('aria-pressed', active ? 'true' : 'false')
    })
    syncUrl()
    render()
  }

  document.addEventListener('DOMContentLoaded', () => {
    initTheme()
    renderStatPill()
    readUrlParams()
    renderSpotlight()

    // Sync source buttons to URL state
    document.querySelectorAll('.plugins-seg-btn').forEach((btn) => {
      const isActive = btn.dataset.source === state.source
      btn.classList.toggle('is-active', isActive)
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false')
      btn.addEventListener('click', () => {
        state.source = btn.dataset.source || 'all'
        state.limit = PAGE_SIZE
        document.querySelectorAll('.plugins-seg-btn').forEach((b) => {
          const on = b === btn
          b.classList.toggle('is-active', on)
          b.setAttribute('aria-pressed', on ? 'true' : 'false')
        })
        syncUrl()
        render()
      })
    })

    const searchInput = $('plugins-search')
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        state.query = searchInput.value
        state.limit = PAGE_SIZE
        syncUrl()
        render()
      })
    }

    const sortSel = $('plugins-sort')
    if (sortSel) {
      sortSel.addEventListener('change', () => {
        state.sort = sortSel.value
        state.limit = PAGE_SIZE
        render()
      })
    }

    const loadMoreBtn = $('plugins-load-more')
    if (loadMoreBtn) {
      loadMoreBtn.addEventListener('click', () => {
        state.limit += PAGE_SIZE
        render()
      })
    }

    const resetBtn = $('plugins-reset-btn')
    if (resetBtn) resetBtn.addEventListener('click', resetFilters)
    const emptyReset = $('plugins-empty-reset')
    if (emptyReset) emptyReset.addEventListener('click', resetFilters)

    document.querySelectorAll('[data-close-modal]').forEach((el) => {
      el.addEventListener('click', closeModal)
    })

    const copyCliBtn = $('pm-copy-cli')
    if (copyCliBtn) {
      copyCliBtn.addEventListener('click', () => {
        if (state.activePlugin) copyText(cliCommand(state.activePlugin), copyCliBtn, 'Copy CLI command')
      })
    }

    const copyShareBtn = $('pm-copy-share')
    if (copyShareBtn) {
      copyShareBtn.addEventListener('click', () => {
        copyText(window.location.href, copyShareBtn, 'Copy share link')
      })
    }

    window.addEventListener('keydown', (ev) => {
      const tag = (ev.target && ev.target.tagName) || ''
      if (ev.key === 'Escape' && state.activePlugin) {
        ev.preventDefault()
        closeModal()
        return
      }
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || ev.metaKey || ev.ctrlKey || ev.altKey) {
        return
      }
      if (ev.key === '/') {
        ev.preventDefault()
        if (searchInput) searchInput.focus()
      } else if (ev.key === 't' || ev.key === 'T') {
        ev.preventDefault()
        const next = document.documentElement.dataset.theme === 'obsidian' ? 'daylight' : 'obsidian'
        setTheme(next)
      }
    })

    render()
  })
})()
