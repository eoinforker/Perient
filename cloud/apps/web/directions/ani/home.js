(() => {
  document.documentElement.classList.add("ha-js");

  const root = document.documentElement;
  const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
  let reduceMotion = reduceQuery.matches;
  const motionListeners = [];

  const onMotionChange = (listener) => {
    motionListeners.push(listener);
  };

  const handleMotionPreference = (event) => {
    reduceMotion = event.matches;
    motionListeners.forEach((listener) => listener(reduceMotion));
  };

  if (typeof reduceQuery.addEventListener === "function") {
    reduceQuery.addEventListener("change", handleMotionPreference);
  } else if (typeof reduceQuery.addListener === "function") {
    reduceQuery.addListener(handleMotionPreference);
  }

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  const initReveals = () => {
    const items = Array.from(document.querySelectorAll("[data-reveal]"));
    if (!items.length) return;

    const showAll = () => {
      items.forEach((item) => item.classList.add("is-in"));
    };

    if (reduceMotion || !("IntersectionObserver" in window)) {
      showAll();
      onMotionChange((reduced) => {
        if (reduced) showAll();
      });
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );

    items.forEach((item) => observer.observe(item));
    onMotionChange((reduced) => {
      if (!reduced) return;
      observer.disconnect();
      showAll();
    });
  };

  const initNav = () => {
    const nav = document.querySelector(".ha-nav");
    if (!nav) return;

    const menuButton = document.querySelector(".ha-menu-btn");
    const menu = document.getElementById("ha-menu");
    const links = Array.from(document.querySelectorAll('.ha-nav-links a[href^="#"]'));
    const targets = links
      .map((link) => {
        const hash = link.getAttribute("href");
        const target = hash && hash.length > 1 ? document.getElementById(hash.slice(1)) : null;
        return target ? { link, target } : null;
      })
      .filter(Boolean);

    const updateScrollUi = () => {
      const scrollTop = window.scrollY || root.scrollTop || 0;
      nav.classList.toggle("is-scrolled", scrollTop > 12);

      const maxScroll = Math.max(0, root.scrollHeight - window.innerHeight);
      const progress = maxScroll > 0 ? clamp(scrollTop / maxScroll, 0, 1) : 0;
      root.style.setProperty("--ha-p", progress.toFixed(4));

      if (!targets.length) return;
      const marker = window.innerHeight * 0.38;
      let activeId = null;
      targets.forEach(({ target }) => {
        const rect = target.getBoundingClientRect();
        if (rect.top <= marker && rect.bottom > marker) activeId = target.id;
      });
      targets.forEach(({ link, target }) => {
        const isActive = target.id === activeId;
        link.classList.toggle("is-active", isActive);
        if (isActive) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    };

    let tick = false;
    const requestScrollUpdate = () => {
      if (tick) return;
      tick = true;
      window.requestAnimationFrame(() => {
        tick = false;
        updateScrollUi();
      });
    };

    window.addEventListener("scroll", requestScrollUpdate, { passive: true });
    window.addEventListener("resize", requestScrollUpdate, { passive: true });
    updateScrollUi();

    if (!menuButton || !menu) return;

    const setMenu = (open, returnFocus = false) => {
      const isOpen = Boolean(open);
      if (isOpen === !menu.hidden) return;
      menu.hidden = !isOpen;
      nav.classList.toggle("is-menu-open", isOpen);
      menuButton.classList.toggle("is-open", isOpen);
      menuButton.setAttribute("aria-expanded", isOpen ? "true" : "false");
      menuButton.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
      if (!isOpen && returnFocus) menuButton.focus();
    };

    menuButton.addEventListener("click", () => setMenu(menu.hidden));

    menu.addEventListener("click", (event) => {
      if (event.target instanceof Element && event.target.closest("a")) setMenu(false);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !menu.hidden) setMenu(false, true);
    });

    document.addEventListener("pointerdown", (event) => {
      if (menu.hidden) return;
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (menu.contains(target) || menuButton.contains(target)) return;
      setMenu(false);
    });

    window.addEventListener(
      "resize",
      () => {
        if (window.innerWidth > 960 && !menu.hidden) setMenu(false);
      },
      { passive: true },
    );
  };

  const initHero = () => {
    const hero = document.querySelector(".ha-hero");
    const panel = document.querySelector(".ha-hero-panel");
    const stage = document.querySelector(".ha-hero-stage");
    if (!hero || !panel) return;

    const tiltTargets = Array.from(panel.querySelectorAll("[data-ha-tilt]"));
    let frame = null;
    let nextX = 0;
    let nextY = 0;

    const applyParallax = () => {
      frame = null;
      panel.style.setProperty("--hx", nextX.toFixed(3));
      panel.style.setProperty("--hy", nextY.toFixed(3));
      tiltTargets.forEach((target) => {
        target.style.setProperty("--tx", nextX.toFixed(3));
        target.style.setProperty("--ty", nextY.toFixed(3));
      });
    };

    const handlePointerMove = (event) => {
      if (reduceMotion || event.pointerType === "touch") return;
      const rect = panel.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      nextX = clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
      nextY = clamp(((event.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
      if (frame === null) frame = window.requestAnimationFrame(applyParallax);
    };

    const resetParallax = () => {
      nextX = 0;
      nextY = 0;
      if (frame !== null) {
        window.cancelAnimationFrame(frame);
        frame = null;
      }
      applyParallax();
    };

    if (finePointerQuery.matches) {
      panel.addEventListener("pointermove", handlePointerMove, { passive: true });
      panel.addEventListener("pointerleave", resetParallax);
      window.addEventListener("blur", resetParallax);
      onMotionChange((reduced) => {
        if (reduced) resetParallax();
      });
    }

    const rows = Array.from(document.querySelectorAll("[data-ha-status]"));
    if (!rows.length) return;

    let index = 0;
    let stageHovered = false;
    let stageVisible = true;

    const setStatus = (next) => {
      index = ((next % rows.length) + rows.length) % rows.length;
      rows.forEach((row, rowIndex) => {
        row.classList.toggle("is-on", rowIndex === index);
      });
    };

    setStatus(0);

    if ("IntersectionObserver" in window && stage) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            stageVisible = entry.isIntersecting;
          });
        },
        { threshold: 0.2 },
      );
      observer.observe(stage);
    }

    if (stage) {
      stage.addEventListener("pointerenter", (event) => {
        if (event.pointerType !== "touch") stageHovered = true;
      });
      stage.addEventListener("pointerleave", () => {
        stageHovered = false;
      });
    }

    window.setInterval(() => {
      if (reduceMotion || document.hidden || stageHovered || !stageVisible) return;
      setStatus(index + 1);
    }, 2600);

    onMotionChange((reduced) => {
      if (reduced) setStatus(0);
    });
  };

  const initReviewTilt = () => {
    if (!finePointerQuery.matches) return;
    const stage = document.querySelector(".ha-review-stage");
    const target = stage && stage.querySelector("[data-ha-tilt]");
    if (!stage || !target) return;

    let frame = null;
    let x = 0;
    let y = 0;

    const apply = () => {
      frame = null;
      target.style.setProperty("--tx", x.toFixed(3));
      target.style.setProperty("--ty", y.toFixed(3));
    };

    const handleMove = (event) => {
      if (reduceMotion || event.pointerType === "touch") return;
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      x = clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
      y = clamp(((event.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
      if (frame === null) frame = window.requestAnimationFrame(apply);
    };

    const reset = () => {
      x = 0;
      y = 0;
      if (frame !== null) {
        window.cancelAnimationFrame(frame);
        frame = null;
      }
      apply();
    };

    stage.addEventListener("pointermove", handleMove, { passive: true });
    stage.addEventListener("pointerleave", reset);
    window.addEventListener("blur", reset);
    onMotionChange((reduced) => {
      if (reduced) reset();
    });
  };

  const initTour = () => {
    const tour = document.querySelector("[data-ha-tour]");
    if (!tour) return;

    const tabs = Array.from(tour.querySelectorAll("[data-ha-tab]"));
    const panel = tour.querySelector("[data-ha-tour-stage]");
    const image = tour.querySelector("[data-ha-tour-img]");
    const label = tour.querySelector("[data-ha-tour-label]");
    const chip = tour.querySelector("[data-ha-tour-chip]");
    const meta = tour.querySelector("[data-ha-tour-meta]");
    const caption = tour.querySelector("[data-ha-tour-caption]");
    const toggle = tour.querySelector("[data-ha-tour-toggle]");
    const toggleLabel = tour.querySelector("[data-ha-tour-toggle-label]");
    if (!tabs.length || !panel || !image) return;

    const DURATION = 6500;
    let activeIndex = Math.max(
      0,
      tabs.findIndex((tab) => tab.classList.contains("is-active")),
    );
    let swapToken = 0;
    let swapTimeout = null;
    let timer = null;
    let deadline = 0;
    let remaining = DURATION;
    let visible = false;
    let hovered = false;
    let focused = false;
    let userPaused = false;

    const preloaded = new Set();
    tabs.forEach((tab) => {
      const src = tab.dataset.haSrc;
      if (!src || preloaded.has(src)) return;
      preloaded.add(src);
      const img = new Image();
      img.src = src;
    });

    const swapImage = (src, alt) => {
      if (!src) return;
      if (image.getAttribute("src") === src) {
        image.alt = alt || "";
        return;
      }
      const token = ++swapToken;
      image.classList.add("is-swapping");
      if (swapTimeout) window.clearTimeout(swapTimeout);

      const apply = () => {
        if (token !== swapToken) return;
        image.src = src;
        image.alt = alt || "";
        window.requestAnimationFrame(() => {
          if (token !== swapToken) return;
          image.classList.remove("is-swapping");
        });
      };

      const preloader = new Image();
      preloader.onload = () => {
        if (token !== swapToken) return;
        apply();
      };
      preloader.onerror = apply;
      preloader.src = src;
      swapTimeout = window.setTimeout(apply, 900);
    };

    const canRun = () =>
      !reduceMotion && !userPaused && !hovered && !focused && visible && !document.hidden;

    const pauseTour = () => {
      if (timer) {
        window.clearTimeout(timer);
        timer = null;
        remaining = Math.max(0, deadline - performance.now());
      }
      tour.classList.add("is-paused");
    };

    const startTour = () => {
      if (!canRun()) {
        tour.classList.add("is-paused");
        return;
      }
      tour.classList.remove("is-paused");
      if (timer) return;
      if (remaining <= 0) remaining = DURATION;
      deadline = performance.now() + remaining;
      timer = window.setTimeout(() => {
        timer = null;
        selectTab((activeIndex + 1) % tabs.length, false);
      }, remaining);
    };

    const syncTour = () => {
      if (canRun()) startTour();
      else pauseTour();
    };

    const restartTour = () => {
      if (timer) {
        window.clearTimeout(timer);
        timer = null;
      }
      remaining = DURATION;
      syncTour();
    };

    const selectTab = (index, focusTab = false) => {
      const nextIndex = ((index % tabs.length) + tabs.length) % tabs.length;
      const tab = tabs[nextIndex];
      if (!tab) return;
      activeIndex = nextIndex;

      tabs.forEach((item, itemIndex) => {
        const active = itemIndex === activeIndex;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-selected", active ? "true" : "false");
        item.tabIndex = active ? 0 : -1;
      });

      if (focusTab) tab.focus();

      panel.dataset.mode = tab.dataset.haTab || "";
      panel.setAttribute("aria-labelledby", tab.id);
      if (label) {
        const title = tab.querySelector(".ha-tab-copy b");
        label.textContent = title ? title.textContent.trim() : "";
      }
      if (chip) chip.textContent = tab.dataset.haChip || "";
      if (meta) meta.textContent = tab.dataset.haMeta || "";
      if (caption) caption.textContent = tab.dataset.haCaption || "";
      swapImage(tab.dataset.haSrc, tab.dataset.haAlt);
      restartTour();
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => {
        if (index === activeIndex) return;
        selectTab(index);
      });

      tab.addEventListener("keydown", (event) => {
        let nextIndex = null;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") {
          nextIndex = (index + 1) % tabs.length;
        } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
          nextIndex = (index - 1 + tabs.length) % tabs.length;
        } else if (event.key === "Home") {
          nextIndex = 0;
        } else if (event.key === "End") {
          nextIndex = tabs.length - 1;
        }
        if (nextIndex === null) return;
        event.preventDefault();
        selectTab(nextIndex, true);
      });
    });

    if (toggle) {
      toggle.addEventListener("click", () => {
        userPaused = !userPaused;
        toggle.setAttribute("aria-pressed", userPaused ? "true" : "false");
        if (toggleLabel) {
          toggleLabel.textContent = userPaused ? "Play auto-play" : "Pause auto-play";
        }
        syncTour();
      });
    }

    tour.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "touch") return;
      hovered = true;
      syncTour();
    });

    tour.addEventListener("pointerleave", (event) => {
      if (event.pointerType === "touch") return;
      hovered = false;
      syncTour();
    });

    tour.addEventListener("focusin", (event) => {
      if (!(event.target instanceof Element)) return;
      if (!event.target.matches(":focus-visible")) return;
      focused = true;
      syncTour();
    });

    tour.addEventListener("focusout", (event) => {
      if (event.relatedTarget instanceof Node && tour.contains(event.relatedTarget)) return;
      focused = false;
      syncTour();
    });

    document.addEventListener("visibilitychange", syncTour);

    if ("IntersectionObserver" in window) {
      tour.classList.add("is-paused");
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            visible = entry.isIntersecting;
          });
          syncTour();
        },
        { threshold: 0.2 },
      );
      observer.observe(tour);
    } else {
      visible = true;
      syncTour();
    }

    onMotionChange((reduced) => {
      if (reduced) {
        tour.classList.add("is-paused");
        if (timer) {
          window.clearTimeout(timer);
          timer = null;
        }
      } else {
        syncTour();
      }
    });

    selectTab(activeIndex, false);
  };

  const initTerminal = () => {
    const terminal = document.querySelector(".ha-terminal");
    if (!terminal) return;

    if (reduceMotion || !("IntersectionObserver" in window)) {
      terminal.classList.add("is-live");
      onMotionChange((reduced) => {
        if (reduced) terminal.classList.add("is-live");
      });
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          terminal.classList.add("is-live");
          observer.unobserve(terminal);
        });
      },
      { threshold: 0.35 },
    );
    observer.observe(terminal);
    onMotionChange((reduced) => {
      if (!reduced) return;
      observer.disconnect();
      terminal.classList.add("is-live");
    });
  };

  const initCopyPrompt = () => {
    const button = document.querySelector("[data-ha-copy]");
    if (!button) return;
    const label = button.querySelector("span");
    const status = document.querySelector("[data-ha-copy-status]");
    const originalLabel = label ? label.textContent : "";
    let resetTimer = null;
    let statusTimer = null;

    const writeClipboard = async (text) => {
      if (navigator.clipboard && window.isSecureContext) {
        try {
          await navigator.clipboard.writeText(text);
          return;
        } catch (error) {
          /* Fall through to the selection-based fallback. */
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
      const text = button.dataset.haCopy || "";
      if (!text) return;
      if (resetTimer) window.clearTimeout(resetTimer);
      try {
        await writeClipboard(text);
        button.classList.add("is-copied");
        if (label) label.textContent = "Copied";
        setStatus("Prompt copied to clipboard");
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

  const init = () => {
    initReveals();
    initNav();
    initHero();
    initReviewTilt();
    initTour();
    initTerminal();
    initCopyPrompt();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
