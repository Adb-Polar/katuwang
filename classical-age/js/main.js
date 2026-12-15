// Progressive enhancements for the Oedipus site. The page reads fully without this file.
(function () {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Mobile navigation toggle
  const toggle = document.querySelector(".nav-toggle");
  const navList = document.getElementById("nav-list");

  function setNavOpen(open) {
    navList.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "Close" : "Menu";
  }

  if (toggle && navList) {
    toggle.addEventListener("click", function () {
      setNavOpen(!navList.classList.contains("open"));
    });
    navList.addEventListener("click", function (event) {
      if (event.target.closest("a")) setNavOpen(false);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && navList.classList.contains("open")) {
        setNavOpen(false);
        toggle.focus();
      }
    });
  }

  // Scroll-spy: mark the nav link of the section in view
  const navLinks = Array.from(document.querySelectorAll('.nav-list a[href^="#"]'));
  const linkFor = new Map(navLinks.map(function (a) { return [a.getAttribute("href").slice(1), a]; }));

  if ("IntersectionObserver" in window) {
    const spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (a) { a.removeAttribute("aria-current"); });
        const link = linkFor.get(entry.target.id);
        if (link) link.setAttribute("aria-current", "true");
      });
    }, { rootMargin: "-45% 0px -50% 0px" });

    document.querySelectorAll("main section[id]").forEach(function (section) { spy.observe(section); });
  }

  // Reveal on scroll
  const revealables = document.querySelectorAll(".reveal");
  if (reducedMotion || !("IntersectionObserver" in window)) {
    revealables.forEach(function (el) { el.classList.add("in"); });
  } else {
    const reveal = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in");
        observer.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    revealables.forEach(function (el) { reveal.observe(el); });
  }

  // Glossary terms: tap to toggle on touch screens, and keep the tooltip inside the viewport
  const terms = document.querySelectorAll(".term");
  const TOOLTIP_HALF_WIDTH = 150;

  function placeTooltip(term) {
    const rect = term.getBoundingClientRect();
    const center = rect.left + rect.width / 2;
    term.classList.toggle("flip", center + TOOLTIP_HALF_WIDTH > window.innerWidth);
    term.classList.toggle("flip-left", center - TOOLTIP_HALF_WIDTH < 0);
  }

  terms.forEach(function (term) {
    term.setAttribute("role", "button");
    term.setAttribute("aria-label", term.textContent + ": " + term.dataset.def);
    term.addEventListener("mouseenter", function () { placeTooltip(term); });
    term.addEventListener("focus", function () { placeTooltip(term); });
    term.addEventListener("click", function (event) {
      event.stopPropagation();
      placeTooltip(term);
      const wasShown = term.classList.contains("show");
      terms.forEach(function (t) { t.classList.remove("show"); });
      if (!wasShown) term.classList.add("show");
    });
  });

  document.addEventListener("click", function () {
    terms.forEach(function (t) { t.classList.remove("show"); });
  });
})();
