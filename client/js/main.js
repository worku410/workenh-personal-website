
document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  // ==========================================
  // 1. PAGE LOADER
  // ==========================================

  const loader = document.getElementById("pageLoader");

  function hidePageLoader() {
    if (loader) {
      loader.classList.add("loaded");
    }
  }

  if (loader) {
    window.addEventListener("load", hidePageLoader, { once: true });

    // Fallback in case the load event has already fired
    if (document.readyState === "complete") {
      hidePageLoader();
    } else {
      setTimeout(hidePageLoader, 2000);
    }
  }

  // ==========================================
  // 2. AUTOMATIC COPYRIGHT YEAR
  // ==========================================

  const yearElement = document.getElementById("currentYear");

  if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
  }

  // ==========================================
  // 3. HEADER SCROLL EFFECT
  // ==========================================

  const header = document.getElementById("siteHeader");

  function updateHeader() {
    if (!header) return;

    header.classList.toggle("scrolled", window.scrollY > 30);
  }

  updateHeader();

  window.addEventListener("scroll", updateHeader, {
    passive: true
  });

  // ==========================================
  // 4. SCROLL REVEAL ANIMATIONS
  // ==========================================

  const revealElements = document.querySelectorAll(".reveal");

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    revealElements.forEach(element => {
      element.classList.add("visible");
    });
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -40px 0px"
      }
    );

    revealElements.forEach(element => {
      revealObserver.observe(element);
    });
  }

  // ==========================================
  // 5. ACTIVE NAVIGATION LINK
  // ==========================================

  const currentPath = window.location.pathname
    .split("/")
    .pop()
    .toLowerCase();

  const navLinks = document.querySelectorAll(".nav-link");

  navLinks.forEach(link => {
    const linkPath = new URL(link.href, window.location.href)
      .pathname
      .split("/")
      .pop()
      .toLowerCase();

    const isHomePage =
      currentPath === "" || currentPath === "index.html";

    const isHomeLink =
      linkPath === "" || linkPath === "index.html";

    if (linkPath === currentPath || (isHomePage && isHomeLink)) {
      link.classList.add("active");
      link.setAttribute("aria-current", "page");
    } else {
      link.classList.remove("active");
      link.removeAttribute("aria-current");
    }
  });

});
