(() => {
  document.documentElement.classList.add("oc-js");

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const nav = document.querySelector("[data-oc-nav]");
  const progress = document.querySelector("[data-oc-progress]");
  const onScroll = () => {
    if (nav) nav.classList.toggle("is-scrolled", window.scrollY > 8);
    if (progress) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      progress.style.setProperty("--oc-progress", p.toFixed(4));
    }
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);

  const ready = () => document.documentElement.classList.add("oc-ready");
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", ready, { once: true });
  } else {
    ready();
  }

  const menu = document.querySelector("[data-oc-menu]");
  const sheet = document.getElementById("oc-sheet");
  if (menu && sheet) {
    const setOpen = (open) => {
      menu.setAttribute("aria-expanded", String(open));
      sheet.hidden = !open;
      menu.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    };
    menu.addEventListener("click", () => setOpen(sheet.hidden));
    sheet.addEventListener("click", (event) => {
      if (event.target.closest("a")) setOpen(false);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !sheet.hidden) {
        setOpen(false);
        menu.focus();
      }
    });
    window.addEventListener("resize", () => {
      if (window.innerWidth > 900 && !sheet.hidden) setOpen(false);
    });
  }

  // Pointer tilt + glare on the hero window
  const tiltZone = document.querySelector("[data-oc-tilt]");
  if (tiltZone && !reduced && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    const win = tiltZone.querySelector(".oc-window--hero");
    const onMove = (event) => {
      const r = tiltZone.getBoundingClientRect();
      const x = (event.clientX - r.left) / r.width;
      const y = (event.clientY - r.top) / r.height;
      const ry = (x - 0.5) * 5.2;
      const rx = (0.5 - y) * 3.6;
      tiltZone.style.setProperty("--oc-rx", rx.toFixed(2) + "deg");
      tiltZone.style.setProperty("--oc-ry", ry.toFixed(2) + "deg");
      tiltZone.style.setProperty("--oc-gx", (x * 100).toFixed(1) + "%");
      tiltZone.style.setProperty("--oc-gy", (y * 100).toFixed(1) + "%");
      if (win) win.style.setProperty("--oc-rx", rx.toFixed(2) + "deg");
      if (win) win.style.setProperty("--oc-ry", ry.toFixed(2) + "deg");
    };
    const reset = () => {
      for (const key of ["--oc-rx", "--oc-ry"]) {
        tiltZone.style.setProperty(key, "0deg");
        if (win) win.style.setProperty(key, "0deg");
      }
      tiltZone.style.setProperty("--oc-gx", "50%");
      tiltZone.style.setProperty("--oc-gy", "30%");
    };
    tiltZone.addEventListener("pointermove", onMove);
    tiltZone.addEventListener("pointerleave", reset);
  }

  const tabs = Array.from(document.querySelectorAll("[data-oc-tab]"));
  const tabWrap = document.querySelector("[data-oc-tabs]");
  const panel = document.getElementById("oc-tour-panel");
  if (tabs.length && panel) {
    const copy = {
      studio: {
        title: "Point at anything in your app.",
        body: "Click any element, describe the change and the den edits the real code beside your live preview.",
        link: "Meet Studio",
        url: "localhost:3000/checkout",
        meta: "1440 × 900",
        glow: "rgba(36, 192, 254, 0.55)",
      },
      canvas: {
        title: "Four directions before a repo.",
        body: "Open a blank canvas and generate four live directions side by side. Compare them, pick a winner and promote it into a real project.",
        link: "See Canvas",
        url: "localhost:3000/canvas",
        meta: "4 directions",
        glow: "rgba(173, 255, 0, 0.38)",
      },
      review: {
        title: "Critic checks every pixel.",
        body: "Critic scans your running app at every breakpoint and pins notes to the exact element. Send them to the den as one structured task.",
        link: "Meet Critic",
        url: "localhost:3000/review",
        meta: "2 open pins",
        glow: "rgba(255, 77, 141, 0.55)",
      },
      agents: {
        title: "Every worker in one calm HUD.",
        body: "Bring Claude Code, Codex, Gemini CLI or OpenCode. The den runs locally on your Mac and leaves reviewed pull requests behind.",
        link: "Meet the den",
        url: "localhost:3000/den",
        meta: "local",
        glow: "rgba(0, 102, 255, 0.6)",
      },
    };
    const title = panel.querySelector("[data-oc-title]");
    const body = panel.querySelector("[data-oc-body]");
    const link = panel.querySelector("[data-oc-link]");
    const url = panel.querySelector("[data-oc-url]");
    const meta = panel.querySelector("[data-oc-meta]");
    const tourCopy = panel.querySelector(".oc-tour-copy");
    const tourWin = panel.querySelector(".oc-window--tour");
    const shots = Array.from(panel.querySelectorAll("[data-oc-shot]"));
    const pill = tabWrap ? tabWrap.querySelector(".oc-tab-pill") : null;

    const movePill = () => {
      if (!pill || !tabWrap) return;
      const active = tabWrap.querySelector(".oc-tab.is-active");
      if (!active) return;
      tabWrap.classList.add("is-ready");
      pill.style.width = active.offsetWidth + "px";
      pill.style.height = active.offsetHeight + "px";
      pill.style.transform = `translate(${active.offsetLeft}px, ${active.offsetTop}px)`;
    };

    let current = 0;
    const select = (index, focus = false) => {
      const next = ((index % tabs.length) + tabs.length) % tabs.length;
      const tab = tabs[next];
      const key = tab.dataset.ocTab;
      const info = copy[key];
      if (!info) return;

      tabs.forEach((item, i) => {
        const active = i === next;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-selected", String(active));
        item.tabIndex = active ? 0 : -1;
      });

      shots.forEach((shot) => {
        const active = shot.dataset.ocShot === key;
        shot.classList.toggle("is-active", active);
        if (active && shot.loading === "lazy") shot.loading = "eager";
      });

      if (title) title.textContent = info.title;
      if (body) body.textContent = info.body;
      if (link) link.firstChild.textContent = info.link + " ";
      if (url) url.textContent = info.url;
      if (meta) meta.textContent = info.meta;
      if (tourWin) tourWin.style.setProperty("--oc-glow", info.glow);
      if (tourCopy && current !== next && !reduced) {
        tourCopy.classList.remove("is-anim");
        void tourCopy.offsetWidth;
        tourCopy.classList.add("is-anim");
      }
      current = next;
      panel.setAttribute("aria-labelledby", tab.id);
      requestAnimationFrame(movePill);
      if (focus) tab.focus();
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => select(index));
      tab.addEventListener("keydown", (event) => {
        let next = null;
        if (event.key === "ArrowRight") next = index + 1;
        else if (event.key === "ArrowLeft") next = index - 1;
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = tabs.length - 1;
        if (next === null) return;
        event.preventDefault();
        select(next, true);
      });
    });

    if (tourWin) tourWin.style.setProperty("--oc-glow", copy.studio.glow);
    requestAnimationFrame(movePill);
    window.addEventListener("resize", movePill);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(movePill);
  }

  const items = Array.from(document.querySelectorAll("[data-reveal]"));
  if (!items.length) return;
  if (reduced || !("IntersectionObserver" in window)) {
    items.forEach((item) => item.classList.add("is-in"));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-in");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  items.forEach((item) => observer.observe(item));
})();
