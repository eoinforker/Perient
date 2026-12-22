(() => {
  document.documentElement.classList.add("pp-js");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const nav = document.querySelector("[data-pp-nav]");
  const onScroll = () => {
    if (nav) nav.classList.toggle("is-scrolled", window.scrollY > 6);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  const menu = document.querySelector("[data-pp-menu]");
  const sheet = document.getElementById("pp-sheet");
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

  if (!reduced && fine) {
    document.querySelectorAll("[data-pp-tilt]").forEach((win) => {
      win.addEventListener("pointermove", (event) => {
        const r = win.getBoundingClientRect();
        const x = (event.clientX - r.left) / r.width;
        const y = (event.clientY - r.top) / r.height;
        win.style.setProperty("--pp-rx", ((0.5 - y) * 1.8).toFixed(2) + "deg");
        win.style.setProperty("--pp-ry", ((x - 0.5) * 2.2).toFixed(2) + "deg");
        win.style.setProperty("--pp-gx", (x * 100).toFixed(1) + "%");
      });
      win.addEventListener("pointerleave", () => {
        win.style.setProperty("--pp-rx", "0deg");
        win.style.setProperty("--pp-ry", "0deg");
        win.style.setProperty("--pp-gx", "50%");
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
  }, { threshold: 0.06, rootMargin: "0px 0px -5% 0px" });
  items.forEach((item) => observer.observe(item));
})();
