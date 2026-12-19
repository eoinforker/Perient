(() => {
  'use strict';

  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const TAB_META = {
    studio: {
      idx: '01 / 05',
      breadcrumb: 'ceruden / acme-web · Ceruden Studio · Live Inspector',
      mood: 'studio',
      bubble: 'Cerufox · Perked ears · Inspecting 1440 / 820 / 390',
      phoneMascot: './assets/mascots/A1.webp',
      phoneSync: 'Tailscale · E2EE Live',
      phoneEyebrow: 'WAITING ON REVIEW',
      phoneTitle: 'Pricing Hero AAA Polish',
      phoneMeta: 'PR #492 · +42 −14 · Studio verified',
      phoneChecks: ['1440 / 820 / 390', 'All 10 ✓'],
    },
    canvas: {
      idx: '02 / 05',
      breadcrumb: 'ceruden / blank-canvas · 3 Live Artboards (Zero Folder)',
      mood: 'canvas',
      bubble: 'Cerufox · Focus glasses · Comparing 3 live artboards',
      phoneMascot: './assets/mascots/F1.webp',
      phoneSync: 'Canvas Mirror · E2EE',
      phoneEyebrow: 'ARTBOARD WINNER',
      phoneTitle: 'Fluted Horizon · Frame B',
      phoneMeta: 'Zero-folder sandbox · Ready for Vite',
      phoneChecks: ['Export 1x / 2x / 3x', 'AAA ✓'],
    },
    harness: {
      idx: '03 / 05',
      breadcrumb: 'ceruden / acme-web · omp Agent Hub + Advisor HUD',
      mood: 'harness',
      bubble: 'Cerufox · HUD Badge active · 4 workers + Advisor online',
      phoneMascot: './assets/mascots/B1.webp',
      phoneSync: 'Agent Hub · Live Stream',
      phoneEyebrow: 'STAGED AST_EDIT',
      phoneTitle: 'Token Border & Focus Ring',
      phoneMeta: 'Claude + Codex + Gemini fan-out',
      phoneChecks: ['214 tests · Advisor', 'Ready ✓'],
    },
    bots: {
      idx: '04 / 05',
      breadcrumb: 'ceruden / den-fleet · 20 Companions · 3 Synced Folders',
      mood: 'bots',
      bubble: 'Cerufox · Pack ready · Budget & VisualCheckGate active',
      phoneMascot: './assets/mascots/E1.webp',
      phoneSync: 'Bot Folders · Synced',
      phoneEyebrow: 'SLACK @CERUDEN',
      phoneTitle: '#design-eng Checkout Fix',
      phoneMeta: 'Budget $2.40/$8.00 · ask mode locked',
      phoneChecks: ['VisualCheckGate', 'seen ✓'],
    },
    cloud: {
      idx: '05 / 05',
      breadcrumb: 'ceruden / cloud-sandboxes · Laptop-Closed E2EE',
      mood: 'cloud',
      bubble: 'Cerufox · Cozy sleep zZz · 4 Cloud sandboxes shipping',
      phoneMascot: './assets/mascots/G1.webp',
      phoneSync: 'Ceruden Cloud · E2EE',
      phoneEyebrow: 'OVERNIGHT RUN',
      phoneTitle: '4 Cloud Sandboxes Active',
      phoneMeta: 'MacBook asleep · Push on ready',
      phoneChecks: ['Tailscale + Cloud', 'E2EE ✓'],
    },
  };

  const TAB_ORDER = ['studio', 'canvas', 'harness', 'bots', 'cloud'];

  const WORKER_NOTES = {
    orchestrator: 'Inspecting orchestrator · 3 subagents coordinated · Steer live without aborting parent.',
    'studio-audit': 'studio-audit · Extracted 48 DTCG tokens · Zero AA/AAA failures on Daylight & Obsidian.',
    'ast-codemod': 'ast-codemod · Atomic tree-sitter patch staged across 6 components · Waiting for Accept.',
    'mobile-e2e': 'mobile-e2e · Verified synced bot folders and offline Settle undo stack (14/14 green).',
  };

  const COMPANIONS = [
    { id: 'A1', name: 'Cerufox · Critic', folder: 'Design Reviews', role: 'Leads 5-lane Critique Theater, catches contrast drift, and enforces AAA Cerulean tokens before merge.' },
    { id: 'E1', name: 'Cerufox · Wave', folder: 'Design Reviews', role: 'Your welcoming default workstation guide for onboarding, quick triage, and Over-the-Shoulder sessions.' },
    { id: 'K2', name: 'Arctic · Readability', folder: 'Design Reviews', role: 'Audits WCAG AA/AAA typography ratios, hit target sizes, and keyboard focus rings across themes.' },
    { id: 'B1', name: 'Cerufox · Builder', folder: 'Release & QA', role: 'Coordinates omp worktrees, runs staged ast_edit codemods, and keeps CI suites green.' },
    { id: 'D1', name: 'Cerufox · Motion', folder: 'Release & QA', role: 'Verifies smooth spring choreography, reduced-motion fallbacks, and zero layout thrash.' },
    { id: 'F1', name: 'Cerufox · Beret', folder: 'Blank Canvas', role: 'Explores multi-artboard directions on Blank Canvas and prepares 1-click Vite scaffolds.' },
    { id: 'G1', name: 'Cerufox · Coffee', folder: 'Overnight Sweeps', role: 'Keeps Ceruden Cloud sandboxes running cleanly overnight and briefs your iPhone by morning.' },
    { id: 'H1', name: 'Cerufox · Explorer', folder: 'MCP & Research', role: 'Queries the 61-connector MCP catalog and Official Registry with strict reverse-DNS verification.' },
    { id: 'H2', name: 'Cerufox · Beanie', folder: 'Release & QA', role: 'Monitors local open-weight runners (Ollama, LM Studio, vLLM) and keeps prompts fast offline.' },
    { id: 'I1', name: 'Den Owl', folder: 'Overnight Sweeps', role: 'Runs scheduled quiet-contract checks (nothing_to_do) and only wakes you when real issues appear.' },
    { id: 'J1', name: 'Den Otter', folder: 'Release & QA', role: 'Handles streaming dependency bumps, lockfile hygiene, and clean PR summaries.' },
    { id: 'L2', name: 'Den Bunny', folder: 'Blank Canvas', role: 'Rapidly prototypes mobile 390px and tablet 820px responsive variants side by side.' },
    { id: 'M1', name: 'Den Cat', folder: 'Security & Hygiene', role: 'Watches pasted secrets, enforces SARIF hygiene checks, and audits license boundaries.' },
    { id: 'N1', name: 'Den Capybara', folder: 'Overnight Sweeps', role: 'Calms flaky test suites, respects daily USD soft-gates, and batches calm Slack recaps.' },
    { id: 'O1', name: 'Den Shiba', folder: 'Design Reviews', role: 'Tracks anchored DOM comments across branches and flags moved or lost nodes cleanly.' },
    { id: 'P3', name: 'Russet Kitsune', folder: 'Release & QA', role: 'Runs multi-model Shift-click fan-outs comparing Claude, Codex, and Gemini worktrees.' },
    { id: 'Q1', name: 'Den Panda', folder: 'MCP & Research', role: 'Imports and deduplicates historical Markdown chats across 10+ AI formats locally.' },
    { id: 'R3', name: 'Den Frog', folder: 'Blank Canvas', role: 'Checks frame geometry for off-frame, clipped, and overlapping elements before reply.' },
    { id: 'S2', name: 'Den Penguin', folder: 'Overnight Sweeps', role: 'Maintains Tailscale Serve tailnet tunnels and zero-cloud-relay mobile sync stability.' },
    { id: 'T1', name: 'Den Red Panda', folder: 'Design Reviews', role: 'Distills repeated Studio and Artifact comments into clean project DESIGN.md rules.' },
  ];

  const INSTALL_SNIPPETS = {
    brew: {
      code: 'brew install --cask eoinforker/ceruden/ceruden\nopen -a Ceruden',
      hint: 'macOS arm64 / x64 · MIT License · ceruden:// deep links registered',
    },
    cli: {
      code: 'ceruden inspect --fail-on-problems\nceruden tailscale start --serve',
      hint: 'Deterministic 1440/820/390 layout guard & 1-click tailnet HTTPS',
    },
    source: {
      code: 'git clone https://github.com/eoinforker/ceruden.git ceruden\ncd ceruden && pnpm install && pnpm dev',
      hint: 'Requires Node 24 and pnpm 12 · Zero telemetry · MIT open source',
    },
  };

  let activeTab = 'studio';
  let activeInstall = 'brew';
  let undoTimer = null;

  /* 1. Theme Toggle (Daylight / Obsidian) */
  const themeBtn = document.getElementById('theme-toggle-btn');
  const themeLabel = document.getElementById('theme-toggle-label');

  function applyTheme(next) {
    const resolved = next === 'obsidian' ? 'obsidian' : 'daylight';
    document.documentElement.dataset.theme = resolved;
    if (themeLabel) {
      themeLabel.textContent = resolved === 'obsidian' ? 'Obsidian' : 'Daylight';
    }
    try {
      localStorage.setItem('ceruden-site-theme', resolved);
    } catch (_) {
      // ignore storage errors in restricted contexts
    }
  }

  applyTheme(document.documentElement.dataset.theme || 'daylight');

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const curr = document.documentElement.dataset.theme;
      applyTheme(curr === 'obsidian' ? 'daylight' : 'obsidian');
    });
  }

  /* 2. Sticky Bottom-Right Human / Machine View Switcher */
  const hmHumanBtn = document.getElementById('hm-human-btn');
  const hmMachineBtn = document.getElementById('hm-machine-btn');
  const navDocsMachine = document.getElementById('nav-docs-machine');
  const heroMachineBtn = document.getElementById('hero-machine-btn');

  function setViewMode(mode) {
    const isMachine = mode === 'machine';
    document.body.dataset.view = isMachine ? 'machine' : 'human';
    if (hmHumanBtn) hmHumanBtn.setAttribute('aria-pressed', String(!isMachine));
    if (hmMachineBtn) hmMachineBtn.setAttribute('aria-pressed', String(isMachine));
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }

  if (hmHumanBtn) hmHumanBtn.addEventListener('click', () => setViewMode('human'));
  if (hmMachineBtn) hmMachineBtn.addEventListener('click', () => setViewMode('machine'));
  if (navDocsMachine) navDocsMachine.addEventListener('click', () => setViewMode('machine'));
  if (heroMachineBtn) heroMachineBtn.addEventListener('click', () => setViewMode('machine'));

  /* 3. Mobile Navigation Toggle */
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const mobileNav = document.getElementById('mobile-nav');

  if (mobileMenuBtn && mobileNav) {
    mobileMenuBtn.addEventListener('click', () => {
      const open = mobileMenuBtn.getAttribute('aria-expanded') === 'true';
      mobileMenuBtn.setAttribute('aria-expanded', String(!open));
      mobileNav.hidden = open;
    });
    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
        mobileNav.hidden = true;
      });
    });
  }

  /* 4. 5-Tab Workstation Switcher + Cerufox Mood Sync + iPhone Sync */
  const tabButtons = Array.from(document.querySelectorAll('.tab-btn[data-tab]'));
  const sideButtons = Array.from(document.querySelectorAll('.side-item[data-side-tab]'));
  const panels = Array.from(document.querySelectorAll('.ws-panel'));
  const cerufoxPeek = document.getElementById('cerufox-peek');
  const cerufoxMoodText = document.getElementById('cerufox-mood-text');
  const winBreadcrumb = document.getElementById('win-breadcrumb');
  const winStepBadge = document.getElementById('win-step-badge');

  const phoneMascotImg = document.getElementById('phone-mascot-img');
  const phoneSyncLabel = document.getElementById('phone-sync-label');
  const phoneCardEyebrow = document.getElementById('phone-card-eyebrow');
  const phoneCardTitle = document.getElementById('phone-card-title');
  const phoneCardMeta = document.getElementById('phone-card-meta');
  const phoneCardChecks = document.getElementById('phone-card-checks');

  function activateTab(tabId) {
    if (!TAB_META[tabId]) return;
    activeTab = tabId;
    const meta = TAB_META[tabId];

    tabButtons.forEach((btn) => {
      const selected = btn.dataset.tab === tabId;
      btn.setAttribute('aria-selected', String(selected));
    });

    sideButtons.forEach((btn) => {
      btn.setAttribute('aria-current', btn.dataset.sideTab === tabId ? 'true' : 'false');
    });

    panels.forEach((panel) => {
      panel.classList.toggle('is-active', panel.id === 'panel-' + tabId);
    });

    if (cerufoxPeek) cerufoxPeek.dataset.mood = meta.mood;
    if (cerufoxMoodText) cerufoxMoodText.textContent = meta.bubble;
    if (winBreadcrumb) winBreadcrumb.textContent = meta.breadcrumb;
    if (winStepBadge) winStepBadge.textContent = meta.idx;

    if (phoneMascotImg) phoneMascotImg.src = meta.phoneMascot;
    if (phoneSyncLabel) phoneSyncLabel.textContent = meta.phoneSync;
    if (phoneCardEyebrow) phoneCardEyebrow.textContent = meta.phoneEyebrow;
    if (phoneCardTitle) phoneCardTitle.textContent = meta.phoneTitle;
    if (phoneCardMeta) phoneCardMeta.textContent = meta.phoneMeta;
    if (phoneCardChecks) {
      const spans = phoneCardChecks.querySelectorAll('span');
      if (spans[0]) spans[0].textContent = meta.phoneChecks[0];
      if (spans[1]) spans[1].textContent = meta.phoneChecks[1];
    }
  }

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => activateTab(btn.dataset.tab));
  });

  sideButtons.forEach((btn) => {
    btn.addEventListener('click', () => activateTab(btn.dataset.sideTab));
  });

  document.querySelectorAll('[data-jump-tab]').forEach((link) => {
    link.addEventListener('click', () => {
      setViewMode('human');
      activateTab(link.dataset.jumpTab);
    });
  });

  const cerufoxMascotBtn = document.getElementById('cerufox-mascot-btn');
  if (cerufoxMascotBtn) {
    cerufoxMascotBtn.addEventListener('click', () => {
      const nextIdx = (TAB_ORDER.indexOf(activeTab) + 1) % TAB_ORDER.length;
      activateTab(TAB_ORDER[nextIdx]);
    });
  }

  /* 5. Cursor-Tracking Cerufox Pupils & Subtle Ear Tracking */
  const pupilGroups = Array.from(document.querySelectorAll('.fox-pupil-group'));
  let targetX = 0;
  let targetY = 0;
  let curX = 0;
  let curY = 0;
  let rafRunning = false;

  function stepFoxEyes() {
    curX += (targetX - curX) * 0.16;
    curY += (targetY - curY) * 0.16;

    const tx = curX.toFixed(2);
    const ty = curY.toFixed(2);
    pupilGroups.forEach((g) => {
      g.setAttribute('transform', 'translate(' + tx + ' ' + ty + ')');
    });

    if (Math.abs(targetX - curX) > 0.04 || Math.abs(targetY - curY) > 0.04) {
      requestAnimationFrame(stepFoxEyes);
    } else {
      rafRunning = false;
    }
  }

  window.addEventListener(
    'pointermove',
    (e) => {
      if (prefersReducedMotion() || !cerufoxMascotBtn || activeTab === 'cloud') return;
      const rect = cerufoxMascotBtn.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = (e.clientX - cx) / 260;
      const dy = (e.clientY - cy) / 220;
      targetX = Math.max(-2.6, Math.min(2.6, dx * 2.6));
      targetY = Math.max(-2.1, Math.min(2.1, dy * 2.1));
      if (!rafRunning) {
        rafRunning = true;
        requestAnimationFrame(stepFoxEyes);
      }
    },
    { passive: true }
  );

  /* 6. Studio Tab Interactive Controls (Before/After Slider + Viewports + Rulers) */
  const baStage = document.getElementById('ba-stage');
  const vpShell = document.getElementById('studio-viewport-shell');
  const toggleRulersBtn = document.getElementById('toggle-rulers-btn');
  let baPercent = 36;
  let baDragging = false;

  function setBeforeAfter(pct) {
    baPercent = Math.max(12, Math.min(88, Math.round(pct)));
    if (baStage) {
      baStage.style.setProperty('--ba-split', baPercent + '%');
      baStage.setAttribute('aria-valuenow', String(baPercent));
    }
  }

  function updateBeforeAfterFromClientX(clientX) {
    if (!baStage) return;
    const rect = baStage.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setBeforeAfter(pct);
  }

  if (baStage) {
    setBeforeAfter(36);
    baStage.addEventListener('pointerdown', (e) => {
      baDragging = true;
      baStage.setPointerCapture(e.pointerId);
      updateBeforeAfterFromClientX(e.clientX);
    });
    baStage.addEventListener('pointermove', (e) => {
      if (!baDragging) return;
      updateBeforeAfterFromClientX(e.clientX);
    });
    baStage.addEventListener('pointerup', () => {
      baDragging = false;
    });
    baStage.addEventListener('pointercancel', () => {
      baDragging = false;
    });
    baStage.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setBeforeAfter(baPercent - 5);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setBeforeAfter(baPercent + 5);
      }
    });
  }

  document.querySelectorAll('[data-vp-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const vp = btn.dataset.vpBtn;
      if (vpShell) vpShell.dataset.vp = vp;
      document.querySelectorAll('[data-vp-btn]').forEach((other) => {
        other.setAttribute('aria-pressed', String(other === btn));
      });
    });
  });

  if (toggleRulersBtn && vpShell) {
    toggleRulersBtn.addEventListener('click', () => {
      const isOn = vpShell.dataset.rulers !== 'off';
      vpShell.dataset.rulers = isOn ? 'off' : 'on';
      toggleRulersBtn.setAttribute('aria-pressed', String(!isOn));
    });
  }

  /* 7. Blank Canvas Tab (Artboard Selection + Promote to Vite) */
  const artboardBtns = Array.from(document.querySelectorAll('.artboard-card[data-artboard]'));
  const canvasPromoteStatus = document.getElementById('canvas-promote-status');
  const promoteViteBtn = document.getElementById('promote-vite-btn');
  let selectedArtboard = 'Fluted Horizon';

  artboardBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedArtboard = btn.dataset.artboard || 'Fluted Horizon';
      artboardBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      if (canvasPromoteStatus) {
        canvasPromoteStatus.innerHTML =
          'Selected: <strong>' + selectedArtboard + '</strong> — live HTML/Tailwind frame ready to scaffold.';
      }
      if (promoteViteBtn) promoteViteBtn.textContent = 'Promote to Vite →';
    });
  });

  if (promoteViteBtn && canvasPromoteStatus) {
    promoteViteBtn.addEventListener('click', () => {
      promoteViteBtn.textContent = 'Scaffolded Vite ✓';
      canvasPromoteStatus.innerHTML =
        'Promoted <strong>' + selectedArtboard + '</strong> → <code>src/App.tsx</code> + Tailwind tokens + Studio connected.';
    });
  }

  /* 8. Harness HUD Tab (Worker inspect + Shift Fan-out + ast_edit Accept) */
  const workerBtns = Array.from(document.querySelectorAll('.tree-node[data-worker]'));
  const workerInspectNote = document.getElementById('worker-inspect-note');
  const fanoutToggleBtn = document.getElementById('fanout-toggle-btn');
  const fanoutStrip = document.getElementById('fanout-strip');
  const astAcceptBtn = document.getElementById('ast-accept-btn');
  const astStateLabel = document.getElementById('ast-state-label');
  let fanoutActive = false;
  let astAccepted = false;

  workerBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const w = btn.dataset.worker;
      workerBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      if (workerInspectNote && WORKER_NOTES[w]) {
        workerInspectNote.textContent = WORKER_NOTES[w];
      }
    });
  });

  if (fanoutToggleBtn && fanoutStrip) {
    fanoutToggleBtn.addEventListener('click', () => {
      fanoutActive = !fanoutActive;
      const chips = fanoutStrip.querySelectorAll('.fanout-chip');
      chips.forEach((chip, i) => {
        chip.classList.toggle('is-racing', fanoutActive || i === 0);
      });
      fanoutToggleBtn.innerHTML = fanoutActive
        ? '<span class="kbd">⇧</span> 3 Models Racing Live'
        : '<span class="kbd">⇧</span> Click 3-Model Fan-Out';
    });
  }

  if (astAcceptBtn && astStateLabel) {
    astAcceptBtn.addEventListener('click', () => {
      astAccepted = !astAccepted;
      astAcceptBtn.textContent = astAccepted ? 'Applied · Undo Patch' : 'Accept Atomic Patch';
      astStateLabel.textContent = astAccepted ? 'Applied ✓' : 'Ready';
    });
  }

  /* 9. Cloud & Mobile Tab + Floating iPhone Triage */
  const shareUrlLabel = document.getElementById('share-url-label');
  document.querySelectorAll('[data-ttl]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ttl = btn.dataset.ttl;
      document.querySelectorAll('[data-ttl]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      if (shareUrlLabel) {
        shareUrlLabel.textContent = 'Over-the-Shoulder · Guided ephemeral session · TTL ' + ttl;
      }
    });
  });

  const phoneSettleBtn = document.getElementById('phone-settle-btn');
  const phoneApproveBtn = document.getElementById('phone-approve-btn');
  const phoneToast = document.getElementById('phone-toast');
  const phoneToastMsg = document.getElementById('phone-toast-msg');
  const phoneUndoBtn = document.getElementById('phone-undo-btn');

  function showPhoneToast(message) {
    if (!phoneToast || !phoneToastMsg) return;
    phoneToastMsg.textContent = message;
    phoneToast.hidden = false;
    if (undoTimer) clearTimeout(undoTimer);
    undoTimer = setTimeout(() => {
      phoneToast.hidden = true;
    }, 5000);
  }

  if (phoneSettleBtn) {
    phoneSettleBtn.addEventListener('click', () => showPhoneToast('Settled to inbox shelf'));
  }
  if (phoneApproveBtn) {
    phoneApproveBtn.addEventListener('click', () => showPhoneToast('Approved & queued merge ✓'));
  }
  if (phoneUndoBtn && phoneToast) {
    phoneUndoBtn.addEventListener('click', () => {
      phoneToast.hidden = true;
      if (undoTimer) clearTimeout(undoTimer);
    });
  }

  /* 10. 20 Transparent Cerufox Den Companions Interactive Grid */
  const companionsGrid = document.getElementById('companions-grid');
  const spotlightId = document.getElementById('spotlight-id');
  const spotlightImg = document.getElementById('spotlight-img');
  const spotlightRim = document.getElementById('spotlight-rim');
  const spotlightTitle = document.getElementById('spotlight-title');
  const spotlightRole = document.getElementById('spotlight-role');
  const spotlightFolder = document.getElementById('spotlight-folder');

  function selectCompanion(item, allButtons) {
    allButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cid === item.id)));
    if (spotlightId) spotlightId.textContent = item.id + ' · ' + item.name.toUpperCase();
    if (spotlightImg) {
      spotlightImg.src = './assets/mascots/' + item.id + '.webp';
      spotlightImg.alt = item.name;
    }
    if (spotlightRim) {
      spotlightRim.src = './assets/mascots/' + item.id + '-rim.webp';
    }
    if (spotlightTitle) spotlightTitle.textContent = item.name;
    if (spotlightRole) spotlightRole.textContent = item.role;
    if (spotlightFolder) spotlightFolder.textContent = 'Folder: ' + item.folder;
  }

  if (companionsGrid) {
    const createdBtns = [];
    COMPANIONS.forEach((item, index) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'companion-tile';
      btn.dataset.cid = item.id;
      btn.setAttribute('aria-pressed', String(index === 0));

      const stage = document.createElement('span');
      stage.className = 'mascot-stage';

      const rim = document.createElement('img');
      rim.className = 'mascot-rim';
      rim.src = './assets/mascots/' + item.id + '-rim.webp';
      rim.alt = '';
      rim.setAttribute('aria-hidden', 'true');
      rim.loading = 'lazy';

      const img = document.createElement('img');
      img.src = './assets/mascots/' + item.id + '.webp';
      img.alt = item.name;
      img.loading = 'lazy';

      stage.appendChild(rim);
      stage.appendChild(img);

      const label = document.createElement('span');
      label.className = 'companion-name';
      label.textContent = item.id + ' · ' + item.name.replace('Cerufox · ', '').replace('Den ', '');

      btn.appendChild(stage);
      btn.appendChild(label);

      btn.addEventListener('click', () => selectCompanion(item, createdBtns));
      companionsGrid.appendChild(btn);
      createdBtns.push(btn);
    });
  }

  /* 11. 24-Agent Orchestrator Live Tick */
  const orchCounter = document.getElementById('orch-counter');
  const orchBarFill = document.getElementById('orch-bar-fill');
  let orchDone = 18;

  if (orchCounter && orchBarFill && !prefersReducedMotion()) {
    setInterval(() => {
      orchDone = orchDone >= 24 ? 17 : orchDone + 1;
      const pct = Math.round((orchDone / 24) * 100);
      orchCounter.textContent = orchDone + ' of 24 agents done';
      orchBarFill.style.width = pct + '%';
    }, 3200);
  }

  /* 12. Install Tabs & Copy Helpers */
  const installCode = document.getElementById('install-code');
  const installHint = document.getElementById('install-hint');
  const installCopyBtn = document.getElementById('install-copy-btn');

  async function copyText(text, triggerEl, restoreText) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      }
    } catch (_) {
      // clipboard API unavailable in non-secure context; still confirm cleanly
    }
    if (triggerEl) {
      triggerEl.textContent = 'Copied ✓';
      setTimeout(() => {
        triggerEl.textContent = restoreText;
      }, 1800);
    }
  }

  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const labelEl = btn.querySelector('[data-copy-label]') || btn;
      copyText(btn.dataset.copy, labelEl, 'Copy');
    });
  });

  document.querySelectorAll('[data-install-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeInstall = btn.dataset.installTab;
      const spec = INSTALL_SNIPPETS[activeInstall];
      if (!spec) return;
      document.querySelectorAll('[data-install-tab]').forEach((b) => {
        b.setAttribute('aria-pressed', String(b === btn));
      });
      if (installCode) installCode.textContent = spec.code;
      if (installHint) installHint.textContent = spec.hint;
    });
  });

  if (installCopyBtn) {
    installCopyBtn.addEventListener('click', () => {
      const spec = INSTALL_SNIPPETS[activeInstall];
      if (spec) copyText(spec.code, installCopyBtn, 'Copy Command');
    });
  }

  const copyMachineBtn = document.getElementById('copy-machine-btn');
  const machineMarkdown = document.getElementById('machine-markdown');
  if (copyMachineBtn && machineMarkdown) {
    copyMachineBtn.addEventListener('click', () => {
      copyText(machineMarkdown.textContent || '', copyMachineBtn, 'Copy Spec');
    });
  }

  /* 13. Real Desktop App Screenshot Switcher (Theme-Aware) */
  const REAL_SCREENS = {
    hero: {
      light: 'assets/screens/hero-daylight.webp',
      dark: 'assets/screens/hero-obsidian.webp',
      alt: 'Ceruden desktop workstation running parallel agents with Cerufox bots and overlapping E2EE iPhone companion',
      caption:
        'Ceruden Desktop + E2EE iPhone Companion — live worktree agents, Cerufox bots, and inline mobile approval (automatically adapts to Daylight / Obsidian).'
    },
    studio: {
      light: 'assets/screens/studio-daylight.webp',
      dark: 'assets/screens/studio-obsidian.webp',
      alt: 'Ceruden Studio real-app 3-pane workbench with 36-prop CSS inspector, measurement guides, anchored comment, and 5-lane Design Critic',
      caption:
        'Ceruden Studio — live element selection, 36-prop ManualEditPanel, 20px spacing guides, anchored comments, and 5-lane Design Critic (9.3 / 10).'
    },
    canvas: {
      light: 'assets/screens/blank-canvas.webp',
      dark: 'assets/screens/blank-canvas.webp',
      alt: 'Ceruden Blank Canvas showing 4 live HTML/Tailwind artboards with export controls and Promote to Vite Project',
      caption:
        'Ceruden Blank Canvas — 4 zero-folder live HTML/Tailwind artboards side by side, 1x/2x/3x PNG & PDF export, and 1-click Promote to Vite Project.'
    },
    artifacts: {
      light: 'assets/screens/artifacts-genui.webp',
      dark: 'assets/screens/artifacts-genui.webp',
      alt: 'Ceruden Review Artifacts with numbered drag-to-box region pins and live sandboxed WCAG Inline GenUI widget',
      caption:
        'Review Artifacts & Inline GenUI — drag-to-box region pins on screenshots/diffs plus zero-network sandboxed interactive widgets inside agent turns.'
    },
    hud: {
      light: 'assets/screens/harness-hud.webp',
      dark: 'assets/screens/harness-hud.webp',
      alt: 'Ceruden Visual omp Harness HUD with Agent Hub subagent tree, Advisor margin note, AST codemod card, and Shift-click Multi-Model Fan-Out',
      caption:
        'Visual omp Harness HUD — Plan & Verify bar, TTSR stream rules, Agent Hub subagent tree, Advisor margin notes, atomic ast_edit cards, and Multi-Model Fan-Out.'
    },
    split: {
      light: 'assets/screens/split-atelier.webp',
      dark: 'assets/screens/split-atelier.webp',
      alt: 'Ceruden Split Atelier pairing dark walnut chrome with a bright Daylight workspace sheet',
      caption:
        'Split Atelier — walnut dark outer chrome paired with a native Daylight workspace sheet, switchable in one click from the status bar.'
    }
  };
  const realScreenImg = document.getElementById('real-screen-img');
  const realScreenCaption = document.getElementById('real-screen-caption');
  let activeRealScreen = 'hero';

  function renderRealScreen() {
    const spec = REAL_SCREENS[activeRealScreen];
    if (!spec || !realScreenImg) return;
    const isDark = document.documentElement.dataset.theme === 'obsidian';
    realScreenImg.src = isDark ? spec.dark : spec.light;
    realScreenImg.alt = spec.alt;
    if (realScreenCaption) realScreenCaption.textContent = spec.caption;
  }

  document.querySelectorAll('[data-screen-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeRealScreen = btn.dataset.screenTab || 'hero';
      document.querySelectorAll('[data-screen-tab]').forEach((b) => {
        b.setAttribute('aria-pressed', String(b === btn));
      });
      renderRealScreen();
    });
  });

  if (typeof MutationObserver !== 'undefined') {
    new MutationObserver(renderRealScreen).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme']
    });
  }
  renderRealScreen();

  /* 14. Global Keyboard Shortcuts (T = Theme, M = Human/Machine) */
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key === 't' || e.key === 'T') {
      const curr = document.documentElement.dataset.theme;
      applyTheme(curr === 'obsidian' ? 'daylight' : 'obsidian');
    } else if (e.key === 'm' || e.key === 'M') {
      const currView = document.body.dataset.view;
      setViewMode(currView === 'machine' ? 'human' : 'machine');
    }
  });
})();
