(() => {
  document.documentElement.classList.add("ln-js");

  const nav = document.querySelector("[data-ln-nav]");
  if (nav) {
    const setScrolled = () => nav.classList.toggle("is-scrolled", window.scrollY > 4);
    setScrolled();
    window.addEventListener("scroll", setScrolled, { passive: true });
  }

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

  const items = Array.from(document.querySelectorAll("[data-reveal]"));
  if (!items.length) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
