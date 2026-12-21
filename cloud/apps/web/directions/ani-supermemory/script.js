(() => {
  document.documentElement.classList.add("sm-js");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const nav = document.querySelector("[data-sm-nav]");
  const onScroll = () => {
    if (nav) nav.classList.toggle("is-scrolled", window.scrollY > 6);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  const menu = document.querySelector("[data-sm-menu]");
  const sheet = document.getElementById("sm-sheet");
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

  const tilt = document.querySelector("[data-sm-tilt]");
  if (tilt && !reduced && fine) {
    tilt.addEventListener("pointermove", (event) => {
      const r = tilt.getBoundingClientRect();
      const x = (event.clientX - r.left) / r.width;
      const y = (event.clientY - r.top) / r.height;
      tilt.style.setProperty("--sm-rx", ((0.5 - y) * 2.2).toFixed(2) + "deg");
      tilt.style.setProperty("--sm-ry", ((x - 0.5) * 2.8).toFixed(2) + "deg");
      tilt.style.setProperty("--sm-gx", (x * 100).toFixed(1) + "%");
    });
    tilt.addEventListener("pointerleave", () => {
      tilt.style.setProperty("--sm-rx", "0deg");
      tilt.style.setProperty("--sm-ry", "0deg");
      tilt.style.setProperty("--sm-gx", "50%");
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
