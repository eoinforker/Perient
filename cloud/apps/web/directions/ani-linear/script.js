(() => {
  document.documentElement.classList.add("ln-js");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const nav = document.querySelector("[data-ln-nav]");
  const progress = document.querySelector("[data-ln-progress]");
  const onScroll = () => {
    if (nav) nav.classList.toggle("is-scrolled", window.scrollY > 4);
    if (progress) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      progress.style.setProperty("--ln-progress", p.toFixed(4));
    }
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);

  const menu = document.querySelector("[data-ln-menu]");
  const sheet = document.getElementById("ln-sheet");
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

  // Hero parallax tilt + glare
  const stage = document.querySelector("[data-ln-tilt]");
  if (stage && !reduced && fine) {
    const frame = stage.querySelector(".ln-hero-frame");
    stage.addEventListener("pointermove", (event) => {
      const r = stage.getBoundingClientRect();
      const x = (event.clientX - r.left) / r.width;
      const y = (event.clientY - r.top) / r.height;
      const ry = (x - 0.5) * 4.4;
      const rx = (0.5 - y) * 3;
      if (frame) {
        frame.style.setProperty("--ln-rx", rx.toFixed(2) + "deg");
        frame.style.setProperty("--ln-ry", ry.toFixed(2) + "deg");
      }
      stage.style.setProperty("--ln-gx", (x * 100).toFixed(1) + "%");
      stage.style.setProperty("--ln-gy", (y * 100).toFixed(1) + "%");
    });
    stage.addEventListener("pointerleave", () => {
      if (frame) {
        frame.style.setProperty("--ln-rx", "0deg");
        frame.style.setProperty("--ln-ry", "0deg");
      }
      stage.style.setProperty("--ln-gx", "50%");
      stage.style.setProperty("--ln-gy", "30%");
    });
  }

  // Card spotlight
  if (!reduced && fine) {
    document.querySelectorAll(".ln-card").forEach((card) => {
      card.addEventListener("pointermove", (event) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--ln-mx", (((event.clientX - r.left) / r.width) * 100).toFixed(1) + "%");
        card.style.setProperty("--ln-my", (((event.clientY - r.top) / r.height) * 100).toFixed(1) + "%");
      });
      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--ln-mx", "50%");
        card.style.setProperty("--ln-my", "0%");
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
  }, { threshold: 0.1, rootMargin: "0px 0px -5% 0px" });
  items.forEach((item) => observer.observe(item));
})();
