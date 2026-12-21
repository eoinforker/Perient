(() => {
  document.documentElement.classList.add("hp-js");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const nav = document.querySelector("[data-hp-nav]");
  const progress = document.querySelector("[data-hp-progress]");
  const onScroll = () => {
    if (nav) nav.classList.toggle("is-scrolled", window.scrollY > 4);
    if (progress) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      progress.style.setProperty("--hp-progress", p.toFixed(4));
    }
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);

  const menu = document.querySelector("[data-hp-menu]");
  const sheet = document.getElementById("hp-sheet");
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

  // Subtle stage tilt + window parallax
  const stage = document.querySelector("[data-hp-tilt]");
  if (stage && !reduced && fine) {
    const inner = stage.querySelector(".hp-stage-in");
    stage.addEventListener("pointermove", (event) => {
      const r = stage.getBoundingClientRect();
      const x = (event.clientX - r.left) / r.width;
      const y = (event.clientY - r.top) / r.height;
      if (inner) {
        inner.style.setProperty("--hp-rx", ((0.5 - y) * 2.6).toFixed(2) + "deg");
        inner.style.setProperty("--hp-ry", ((x - 0.5) * 3.4).toFixed(2) + "deg");
      }
    });
    stage.addEventListener("pointerleave", () => {
      if (inner) {
        inner.style.setProperty("--hp-rx", "0deg");
        inner.style.setProperty("--hp-ry", "0deg");
      }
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
