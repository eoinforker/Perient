(() => {
  document.documentElement.classList.add("al-js");

  const root = document.documentElement;
  const reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
  let reduceMotion = reduceMotionQuery.matches;
  const motionListeners = [];
  const onMotionPreferenceChange = (listener) => {
    motionListeners.push(listener);
  };

  const handleMotionPreference = (event) => {
    reduceMotion = event.matches;
    motionListeners.forEach((listener) => listener(reduceMotion));
  };

  if (typeof reduceMotionQuery.addEventListener === "function") {
    reduceMotionQuery.addEventListener("change", handleMotionPreference);
  } else if (typeof reduceMotionQuery.addListener === "function") {
    reduceMotionQuery.addListener(handleMotionPreference);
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
      onMotionPreferenceChange((reduced) => {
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
    onMotionPreferenceChange((reduced) => {
      if (reduced) {
        observer.disconnect();
        showAll();
      }
    });
  };

  const initNav = () => {
    const nav = document.querySelector(".al-nav");
    const progress = document.querySelector(".al-progress");
    const menuButton = document.querySelector(".al-menu-btn");
    const menu = document.getElementById("al-menu");
    if (!nav) return;

    const spyLinks = Array.from(document.querySelectorAll('.al-nav-links a[href^="#"]'));
    const spyTargets = spyLinks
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
      const progressValue = maxScroll > 0 ? clamp(scrollTop / maxScroll, 0, 1) : 0;
      if (progress) root.style.setProperty("--p", progressValue.toFixed(4));
      else root.style.setProperty("--p", progressValue.toFixed(4));

      if (!spyTargets.length) return;
      const marker = window.innerHeight * 0.38;
      let active = null;
      spyTargets.forEach(({ target }) => {
        const rect = target.getBoundingClientRect();
        if (rect.top <= marker && rect.bottom > marker) active = target.id;
      });
      spyTargets.forEach(({ link, target }) => {
        const isActive = target.id === active;
        link.classList.toggle("is-active", isActive);
        if (isActive) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    };

    let scrollTicking = false;
    const requestScrollUpdate = () => {
      if (scrollTicking) return;
      scrollTicking = true;
      window.requestAnimationFrame(() => {
        scrollTicking = false;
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

    menuButton.addEventListener("click", () => {
      setMenu(menu.hidden);
    });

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
        if (window.innerWidth > 900 && !menu.hidden) setMenu(false);
      },
      { passive: true },
    );
  };

  const initHero = () => {
    const hero = document.querySelector(".al-hero");
    const stage = document.querySelector(".al-stage");
    if (!hero) return;

    const statusRows = Array.from(document.querySelectorAll("[data-al-status]"));
    let statusIndex = 0;
    let stageHovered = false;
    let stageVisible = true;

    const setStatus = (index) => {
      if (!statusRows.length) return;
      statusIndex = index % statusRows.length;
      statusRows.forEach((row, rowIndex) => {
        row.classList.toggle("is-on", rowIndex === statusIndex);
      });
    };

    if (statusRows.length) {
      setStatus(0);
      if ("IntersectionObserver" in window && stage) {
        const stageObserver = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              stageVisible = entry.isIntersecting;
            });
          },
          { threshold: 0.2 },
        );
        stageObserver.observe(stage);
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
        setStatus(statusIndex + 1);
      }, 2400);

      onMotionPreferenceChange((reduced) => {
        if (reduced) setStatus(0);
      });
    }

    if (!finePointerQuery.matches) return;

    let frame = null;
    let nextX = 0;
    let nextY = 0;

    const applyParallax = () => {
      frame = null;
      hero.style.setProperty("--mx", nextX.toFixed(3));
      hero.style.setProperty("--my", nextY.toFixed(3));
      if (stage) {
        stage.style.setProperty("--rx", nextX.toFixed(3));
        stage.style.setProperty("--ry", nextY.toFixed(3));
      }
    };

    const handlePointerMove = (event) => {
      if (reduceMotion || event.pointerType === "touch") return;
      const rect = hero.getBoundingClientRect();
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

    hero.addEventListener("pointermove", handlePointerMove, { passive: true });
    hero.addEventListener("pointerleave", resetParallax);
    window.addEventListener("blur", resetParallax);
    onMotionPreferenceChange((reduced) => {
      if (reduced) resetParallax();
    });
  };

  const initTour = () => {
    const tour = document.querySelector("[data-al-tour]");
    if (!tour) return;

    const tabs = Array.from(tour.querySelectorAll("[data-al-tab]"));
    const panel = tour.querySelector("[data-al-tour-stage]");
    const image = tour.querySelector("[data-al-tour-img]");
    const label = tour.querySelector("[data-al-tour-label]");
    const chip = tour.querySelector("[data-al-tour-chip]");
    const meta = tour.querySelector("[data-al-tour-meta]");
    const toggle = tour.querySelector("[data-al-tour-toggle]");
    const toggleLabel = tour.querySelector("[data-al-tour-toggle-label]");
    if (!tabs.length || !panel || !image) return;

    const TOUR_DURATION = 6500;
    let activeIndex = Math.max(
      0,
      tabs.findIndex((tab) => tab.classList.contains("is-active")),
    );
    let swapToken = 0;
    let swapTimeout = null;
    let tourTimer = null;
    let tourDeadline = 0;
    let tourRemaining = TOUR_DURATION;
    let tourVisible = false;
    let tourHovered = false;
    let tourFocused = false;
    let tourUserPaused = false;

    const preload = new Set();
    tabs.forEach((tab) => {
      const src = tab.dataset.alSrc;
      if (!src || preload.has(src)) return;
      preload.add(src);
      const preloader = new Image();
      preloader.src = src;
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
      !reduceMotion &&
      !tourUserPaused &&
      !tourHovered &&
      !tourFocused &&
      tourVisible &&
      !document.hidden;

    const pauseTour = () => {
      if (tourTimer) {
        window.clearTimeout(tourTimer);
        tourTimer = null;
        tourRemaining = Math.max(0, tourDeadline - performance.now());
      }
      tour.classList.add("is-paused");
    };

    const startTour = () => {
      if (!canRun()) {
        tour.classList.add("is-paused");
        return;
      }
      tour.classList.remove("is-paused");
      if (tourTimer) return;
      if (tourRemaining <= 0) tourRemaining = TOUR_DURATION;
      tourDeadline = performance.now() + tourRemaining;
      tourTimer = window.setTimeout(() => {
        tourTimer = null;
        selectTab((activeIndex + 1) % tabs.length, false);
      }, tourRemaining);
    };

    const syncTourTimer = () => {
      if (canRun()) startTour();
      else pauseTour();
    };

    const restartTour = () => {
      if (tourTimer) {
        window.clearTimeout(tourTimer);
        tourTimer = null;
      }
      tourRemaining = TOUR_DURATION;
      syncTourTimer();
    };

    const selectTab = (index, focusTab = false) => {
      const nextIndex = ((index % tabs.length) + tabs.length) % tabs.length;
      const tab = tabs[nextIndex];
      if (!tab) return;
      activeIndex = nextIndex;

      tabs.forEach((item, itemIndex) => {
        const isActive = itemIndex === activeIndex;
        item.classList.toggle("is-active", isActive);
        item.setAttribute("aria-selected", isActive ? "true" : "false");
        item.tabIndex = isActive ? 0 : -1;
      });

      if (focusTab) tab.focus();

      panel.dataset.mode = tab.dataset.alTab || "";
      panel.setAttribute("aria-labelledby", tab.id);
      if (label) {
        const title = tab.querySelector(".al-tour-copy b");
        label.textContent = title ? title.textContent.trim() : "";
      }
      if (chip) chip.textContent = tab.dataset.alChip || "";
      if (meta) meta.textContent = tab.dataset.alMeta || "";
      swapImage(tab.dataset.alSrc, tab.dataset.alAlt);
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
        tourUserPaused = !tourUserPaused;
        toggle.setAttribute("aria-pressed", tourUserPaused ? "true" : "false");
        if (toggleLabel) {
          toggleLabel.textContent = tourUserPaused ? "Play auto-play" : "Pause auto-play";
        }
        syncTourTimer();
      });
    }

    tour.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "touch") return;
      tourHovered = true;
      syncTourTimer();
    });

    tour.addEventListener("pointerleave", (event) => {
      if (event.pointerType === "touch") return;
      tourHovered = false;
      syncTourTimer();
    });

    tour.addEventListener("focusin", (event) => {
      if (!(event.target instanceof Element)) return;
      if (!event.target.matches(":focus-visible")) return;
      tourFocused = true;
      syncTourTimer();
    });

    tour.addEventListener("focusout", (event) => {
      if (event.relatedTarget instanceof Node && tour.contains(event.relatedTarget)) return;
      tourFocused = false;
      syncTourTimer();
    });

    document.addEventListener("visibilitychange", syncTourTimer);

    if ("IntersectionObserver" in window) {
      tour.classList.add("is-paused");
      const tourObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            tourVisible = entry.isIntersecting;
          });
          syncTourTimer();
        },
        { threshold: 0.2 },
      );
      tourObserver.observe(tour);
    } else {
      tourVisible = true;
      syncTourTimer();
    }

    onMotionPreferenceChange((reduced) => {
      if (reduced) {
        tour.classList.add("is-paused");
        if (tourTimer) {
          window.clearTimeout(tourTimer);
          tourTimer = null;
        }
      } else {
        syncTourTimer();
      }
    });

    selectTab(activeIndex, false);
  };

  const initSpotlights = () => {
    const cards = Array.from(document.querySelectorAll(".al-card"));
    if (!cards.length) return;

    cards.forEach((card) => {
      card.addEventListener(
        "pointermove",
        (event) => {
          if (reduceMotion || event.pointerType === "touch") return;
          const rect = card.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          const x = ((event.clientX - rect.left) / rect.width) * 100;
          const y = ((event.clientY - rect.top) / rect.height) * 100;
          card.style.setProperty("--cx", `${clamp(x, 0, 100).toFixed(1)}%`);
          card.style.setProperty("--cy", `${clamp(y, 0, 100).toFixed(1)}%`);
        },
        { passive: true },
      );
    });
  };

  const initTerminal = () => {
    const terminal = document.querySelector(".al-terminal");
    if (!terminal) return;

    if (reduceMotion || !("IntersectionObserver" in window)) {
      terminal.classList.add("is-live");
      onMotionPreferenceChange((reduced) => {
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
    onMotionPreferenceChange((reduced) => {
      if (reduced) {
        observer.disconnect();
        terminal.classList.add("is-live");
      }
    });
  };

  const initCopyPrompt = () => {
    const button = document.querySelector("[data-al-copy]");
    if (!button) return;
    const label = button.querySelector("span");
    const status = document.querySelector("[data-al-copy-status]");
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
      const text = button.dataset.alCopy || "";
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
    initTour();
    initSpotlights();
    initTerminal();
    initCopyPrompt();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
