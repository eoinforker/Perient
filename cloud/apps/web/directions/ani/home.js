(() => {
  document.documentElement.classList.add("cd-js");

  const initCopy = () => {
    const button = document.querySelector("[data-cd-copy]");
    if (!button) return;
    const label = button.querySelector("span");
    const status = document.querySelector("[data-cd-copy-status]");
    const originalLabel = label ? label.textContent : "";
    let resetTimer = null;
    let statusTimer = null;

    const writeClipboard = async (text) => {
      if (navigator.clipboard && window.isSecureContext) {
        try {
          await navigator.clipboard.writeText(text);
          return;
        } catch (error) {
          /* Fall through to the selection fallback. */
        }
      }
      const field = document.createElement("textarea");
      field.value = text;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.top = "-1000px";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.select();
      const copied = document.execCommand("copy");
      field.remove();
      if (!copied) throw new Error("Copy command failed");
    };

    const setStatus = (message, isError = false) => {
      if (!status) return;
      if (statusTimer) window.clearTimeout(statusTimer);
      status.textContent = message;
      status.classList.toggle("is-on", Boolean(message));
      status.classList.toggle("is-error", isError);
      if (message) {
        statusTimer = window.setTimeout(() => {
          status.classList.remove("is-on");
          status.textContent = "";
        }, 2600);
      }
    };

    button.addEventListener("click", async () => {
      const text = button.dataset.cdCopy || "";
      if (!text) return;
      if (resetTimer) window.clearTimeout(resetTimer);
      try {
        await writeClipboard(text);
        button.classList.add("is-copied");
        if (label) label.textContent = "Copied";
        setStatus("Install prompt copied to clipboard");
        resetTimer = window.setTimeout(() => {
          button.classList.remove("is-copied");
          if (label) label.textContent = originalLabel;
        }, 2400);
      } catch (error) {
        button.classList.remove("is-copied");
        if (label) label.textContent = originalLabel;
        setStatus("Copy failed. Select the prompt text to copy it.", true);
      }
    });
  };

  const initGallery = () => {
    const gallery = document.querySelector("[data-cd-gallery]");
    if (!gallery) return;
    const tabs = Array.from(gallery.querySelectorAll("[data-cd-gallery-tab]"));
    const slides = Array.from(gallery.querySelectorAll("[data-cd-slide]"));
    const stage = gallery.querySelector("[data-cd-stage]");
    const caption = gallery.querySelector("[data-cd-gallery-caption]");
    if (!tabs.length || !slides.length) return;

    const selectTab = (index, focusTab = false) => {
      const nextIndex = ((index % tabs.length) + tabs.length) % tabs.length;
      const tab = tabs[nextIndex];
      if (!tab) return;
      const name = tab.dataset.cdGalleryTab;

      tabs.forEach((item, itemIndex) => {
        const active = itemIndex === nextIndex;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-selected", active ? "true" : "false");
        item.tabIndex = active ? 0 : -1;
      });

      slides.forEach((slide) => {
        const active = slide.dataset.cdSlide === name;
        slide.classList.toggle("is-active", active);
        slide.setAttribute("aria-hidden", active ? "false" : "true");
        if (active) {
          const img = slide.querySelector("img");
          if (img && img.loading === "lazy") img.loading = "eager";
        }
      });

      if (stage) stage.dataset.mode = name;
      if (caption) caption.textContent = tab.dataset.caption || "";
      if (focusTab) tab.focus();
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => selectTab(index));
      tab.addEventListener("pointerenter", () => {
        const img = slides.find((slide) => slide.dataset.cdSlide === tab.dataset.cdGalleryTab)?.querySelector("img");
        if (img && img.loading === "lazy") img.loading = "eager";
      });
      tab.addEventListener("focus", () => {
        const img = slides.find((slide) => slide.dataset.cdSlide === tab.dataset.cdGalleryTab)?.querySelector("img");
        if (img && img.loading === "lazy") img.loading = "eager";
      });
      tab.addEventListener("keydown", (event) => {
        let nextIndex = null;
        if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
        else if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === "Home") nextIndex = 0;
        else if (event.key === "End") nextIndex = tabs.length - 1;
        if (nextIndex === null) return;
        event.preventDefault();
        selectTab(nextIndex, true);
      });
    });
  };

  const init = () => {
    initCopy();
    initGallery();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
