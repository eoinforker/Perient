(() => {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (reduced || !fine) return;

  document.querySelectorAll(".sm-card").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      card.style.setProperty("--sm-mx", (x * 100).toFixed(1) + "%");
      card.style.setProperty("--sm-my", (y * 100).toFixed(1) + "%");
      card.style.setProperty("--sm-ry", ((x - 0.5) * 4.2).toFixed(2) + "deg");
      card.style.setProperty("--sm-rx", ((0.5 - y) * 3.2).toFixed(2) + "deg");
    });
    card.addEventListener("pointerleave", () => {
      card.style.setProperty("--sm-mx", "50%");
      card.style.setProperty("--sm-my", "0%");
      card.style.setProperty("--sm-rx", "0deg");
      card.style.setProperty("--sm-ry", "0deg");
    });
  });

  document.querySelectorAll(".sm-use").forEach((use) => {
    const art = use.querySelector(".sm-use-art");
    if (!art) return;
    use.addEventListener("pointermove", (e) => {
      const r = art.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      art.style.setProperty("--sm-ux", ((0.5 - y) * 4.4).toFixed(2) + "deg");
      art.style.setProperty("--sm-uy", ((x - 0.5) * 5.6).toFixed(2) + "deg");
      art.style.setProperty("--sm-gx", (x * 100).toFixed(1) + "%");
    });
    use.addEventListener("pointerleave", () => {
      art.style.setProperty("--sm-ux", "0deg");
      art.style.setProperty("--sm-uy", "0deg");
      art.style.setProperty("--sm-gx", "50%");
    });
  });

  const card = document.querySelector(".sm-statement-card");
  const zone = document.querySelector(".sm-cloud");
  if (card && zone) {
    zone.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      if (x < -0.2 || x > 1.2 || y < -0.2 || y > 1.2) return;
      card.style.setProperty("--sm-rx", ((0.5 - y) * 2.4).toFixed(2) + "deg");
      card.style.setProperty("--sm-ry", ((x - 0.5) * 3).toFixed(2) + "deg");
    });
    zone.addEventListener("pointerleave", () => {
      card.style.setProperty("--sm-rx", "0deg");
      card.style.setProperty("--sm-ry", "0deg");
    });
  }
})();
