(() => {
  document.documentElement.classList.add("ac-js");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const nav = document.querySelector("[data-ac-nav]");
  const progress = document.querySelector("[data-ac-progress]");
  const onScroll = () => {
    if (nav) nav.classList.toggle("is-scrolled", window.scrollY > 4);
    if (progress) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      progress.style.setProperty("--ac-progress", p.toFixed(4));
    }
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);

  const menu = document.querySelector("[data-ac-menu]");
  const sheet = document.getElementById("ac-sheet");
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

  // Feature list accordions
  document.querySelectorAll("[data-ac-acc]").forEach((acc) => {
    const items = Array.from(acc.querySelectorAll(".ac-acc-item"));
    items.forEach((item) => {
      const btn = item.querySelector(".ac-acc-btn");
      if (!btn) return;
      btn.addEventListener("click", () => {
        const willOpen = !item.classList.contains("is-open");
        items.forEach((other) => {
          other.classList.remove("is-open");
          const b = other.querySelector(".ac-acc-btn");
          if (b) b.setAttribute("aria-expanded", "false");
        });
        if (willOpen) {
          item.classList.add("is-open");
          btn.setAttribute("aria-expanded", "true");
        }
      });
    });
  });

  // Gradient card tilt
  if (!reduced && fine) {
    document.querySelectorAll("[data-ac-tilt]").forEach((zone) => {
      const card = zone.querySelector(".ac-grad");
      if (!card) return;
      zone.addEventListener("pointermove", (event) => {
        const r = zone.getBoundingClientRect();
        const x = (event.clientX - r.left) / r.width;
        const y = (event.clientY - r.top) / r.height;
        card.style.setProperty("--ac-rx", ((0.5 - y) * 3.4).toFixed(2) + "deg");
        card.style.setProperty("--ac-ry", ((x - 0.5) * 4.4).toFixed(2) + "deg");
        card.style.setProperty("--ac-px", (x - 0.5).toFixed(2));
        card.style.setProperty("--ac-py", (y - 0.5).toFixed(2));
      });
      zone.addEventListener("pointerleave", () => {
        card.style.setProperty("--ac-rx", "0deg");
        card.style.setProperty("--ac-ry", "0deg");
        card.style.setProperty("--ac-px", "0");
        card.style.setProperty("--ac-py", "0");
      });
    });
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
  }, { threshold: 0.08, rootMargin: "0px 0px -5% 0px" });
  items.forEach((item) => observer.observe(item));
})();
