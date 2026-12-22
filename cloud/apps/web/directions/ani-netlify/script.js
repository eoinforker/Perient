(() => {
  document.documentElement.classList.add("nt-js");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const nav = document.querySelector("[data-nt-nav]");
  const progress = document.querySelector("[data-nt-progress]");
  const updateProgress = () => {
    if (!progress) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    progress.style.setProperty("--nt-progress", p.toFixed(4));
  };
  const setScrolled = () => {
    if (nav) nav.classList.toggle("is-scrolled", window.scrollY > 4);
    updateProgress();
  };
  setScrolled();
  window.addEventListener("scroll", setScrolled, { passive: true });
  window.addEventListener("resize", setScrolled);

  const menu = document.querySelector("[data-nt-menu]");
  const sheet = document.getElementById("nt-sheet");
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

  // Hero tilt + glare
  const tilt = document.querySelector("[data-nt-tilt]");
  if (tilt && !reduced && fine) {
    tilt.addEventListener("pointermove", (event) => {
      const r = tilt.getBoundingClientRect();
      const x = (event.clientX - r.left) / r.width;
      const y = (event.clientY - r.top) / r.height;
      const ry = (x - 0.5) * 4.6;
      const rx = (0.5 - y) * 3.2;
      tilt.style.setProperty("--nt-rx", rx.toFixed(2) + "deg");
      tilt.style.setProperty("--nt-ry", ry.toFixed(2) + "deg");
      tilt.style.setProperty("--nt-gx", (x * 100).toFixed(1) + "%");
      tilt.style.setProperty("--nt-gy", (y * 100).toFixed(1) + "%");
    });
    tilt.addEventListener("pointerleave", () => {
      tilt.style.setProperty("--nt-rx", "0deg");
      tilt.style.setProperty("--nt-ry", "0deg");
      tilt.style.setProperty("--nt-gx", "50%");
      tilt.style.setProperty("--nt-gy", "30%");
    });
  }

  // Statement word reveal on scroll
  const quoteWrap = document.querySelector(".nt-quote");
  const quote = quoteWrap ? quoteWrap.querySelector("p") : null;
  if (quote && quoteWrap && !reduced) {
    const words = quote.textContent.trim().split(/\s+/);
    quote.textContent = "";
    const spans = words.map((word, i) => {
      const span = document.createElement("span");
      span.className = "nt-w";
      span.textContent = word;
      quote.appendChild(span);
      if (i < words.length - 1) quote.appendChild(document.createTextNode(" "));
      return span;
    });
    quoteWrap.classList.add("has-words");
    let ticking = false;
    const light = () => {
      ticking = false;
      const rect = quote.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const start = vh * 0.88;
      const end = vh * 0.36;
      const p = Math.min(1, Math.max(0, (start - rect.top) / (start - end)));
      const count = Math.round(p * spans.length);
      spans.forEach((span, i) => span.classList.toggle("is-lit", i < count));
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(light);
    };
    light();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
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
