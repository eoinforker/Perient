(() => {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (reduced || !fine) return;

  document.querySelectorAll(".sm-card").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--sm-mx", (((e.clientX - r.left) / r.width) * 100).toFixed(1) + "%");
      card.style.setProperty("--sm-my", (((e.clientY - r.top) / r.height) * 100).toFixed(1) + "%");
    });
    card.addEventListener("pointerleave", () => {
      card.style.setProperty("--sm-mx", "50%");
      card.style.setProperty("--sm-my", "0%");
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
