(() => {
  document.documentElement.classList.add("oc-js");

  const nav = document.querySelector("[data-oc-nav]");
  const onScroll = () => {
    if (nav) nav.classList.toggle("is-scrolled", window.scrollY > 8);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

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

  const tabs = Array.from(document.querySelectorAll("[data-oc-tab]"));
  const panel = document.getElementById("oc-tour-panel");
  if (tabs.length && panel) {
    const copy = {
      studio: {
        title: "Point at anything in your app.",
        body: "Click any element, describe the change and the den edits the real code beside your live preview.",
        link: "Meet Studio",
        url: "localhost:3000/checkout",
        meta: "1440 × 900",
      },
      canvas: {
        title: "Four directions before a repo.",
        body: "Open a blank canvas and generate four live directions side by side. Compare them, pick a winner and promote it into a real project.",
        link: "See Canvas",
        url: "localhost:3000/canvas",
        meta: "4 directions",
      },
      review: {
        title: "Critic checks every pixel.",
        body: "Critic scans your running app at every breakpoint and pins notes to the exact element. Send them to the den as one structured task.",
        link: "Meet Critic",
        url: "localhost:3000/review",
        meta: "2 open pins",
      },
      agents: {
        title: "Every worker in one calm HUD.",
        body: "Bring Claude Code, Codex, Gemini CLI or OpenCode. The den runs locally on your Mac and leaves reviewed pull requests behind.",
        link: "Meet the den",
        url: "localhost:3000/den",
        meta: "local",
      },
    };
    const title = panel.querySelector("[data-oc-title]");
    const body = panel.querySelector("[data-oc-body]");
    const link = panel.querySelector("[data-oc-link]");
    const url = panel.querySelector("[data-oc-url]");
    const meta = panel.querySelector("[data-oc-meta]");
    const shots = Array.from(panel.querySelectorAll("[data-oc-shot]"));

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
      panel.setAttribute("aria-labelledby", tab.id);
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
  }

  const items = Array.from(document.querySelectorAll("[data-reveal]"));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
