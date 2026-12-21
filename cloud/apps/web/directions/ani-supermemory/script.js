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

  const hopPanels = Array.from(document.querySelectorAll("[data-sm-hop]"));
  if (hopPanels.length) {
    const drawHop = () => {
      hopPanels.forEach((panel) => {
        const svg = panel.querySelector(".sm-hop-lines");
        const center = panel.querySelector(".sm-hop-card--center");
        const left = Array.from(panel.querySelectorAll(".sm-hop-col--left .sm-hop-card"));
        const right = Array.from(panel.querySelectorAll(".sm-hop-col--right .sm-hop-card"));
        if (!svg || !center || !left.length || !right.length) return;
        if (window.innerWidth <= 900) {
          svg.innerHTML = "";
          return;
        }
        const pr = panel.getBoundingClientRect();
        const rel = (el) => {
          const r = el.getBoundingClientRect();
          return { l: r.left - pr.left, r: r.right - pr.left, cy: r.top - pr.top + r.height / 2 };
        };
        const c = rel(center);
        const W = pr.width;
        const H = pr.height;
        svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
        const ls = left.map(rel);
        const rs = right.map(rel);
        const lBus = (Math.max(...ls.map((x) => x.r)) + c.l) / 2;
        const rBus = (c.r + Math.min(...rs.map((x) => x.l))) / 2;
        const paths = [];
        ls.forEach((l) => {
          const dy = c.cy - l.cy;
          if (Math.abs(dy) < 4) {
            paths.push(`M${l.r} ${l.cy} H${c.l}`);
            return;
          }
          const s = Math.sign(dy);
          paths.push(`M${l.r} ${l.cy} H${lBus - 10} Q${lBus} ${l.cy} ${lBus} ${l.cy + s * 10} V${c.cy - s * 10} Q${lBus} ${c.cy} ${lBus + 10} ${c.cy} H${c.l}`);
        });
        rs.forEach((r) => {
          const dy = r.cy - c.cy;
          if (Math.abs(dy) < 4) {
            paths.push(`M${c.r} ${c.cy} H${r.l}`);
            return;
          }
          const s = Math.sign(dy);
          paths.push(`M${c.r} ${c.cy} H${rBus - 10} Q${rBus} ${c.cy} ${rBus} ${c.cy + s * 10} V${r.cy - s * 10} Q${rBus} ${r.cy} ${rBus + 10} ${r.cy} H${r.l}`);
        });
        svg.innerHTML = paths.map((d) => `<path d="${d}"/>`).join("");
      });
    };
    let hopRaf = 0;
    const queueHop = () => {
      cancelAnimationFrame(hopRaf);
      hopRaf = requestAnimationFrame(drawHop);
    };
    window.addEventListener("resize", queueHop);
    window.addEventListener("load", queueHop);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(queueHop);
    drawHop();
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
