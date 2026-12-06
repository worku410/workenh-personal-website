
document.addEventListener("DOMContentLoaded", () => {
  const menuToggle = document.getElementById("menuToggle");
  const navMenu = document.getElementById("navMenu");

  if (!menuToggle || !navMenu) return;

  const desktopBreakpoint = 900;

  // Accessibility setup
  menuToggle.setAttribute("aria-controls", "navMenu");
  menuToggle.setAttribute("aria-expanded", "false");

  function openMenu() {
    navMenu.classList.add("open");
    menuToggle.classList.add("active");

    menuToggle.setAttribute("aria-expanded", "true");
    document.body.classList.add("menu-open");
  }

  function closeMenu() {
    navMenu.classList.remove("open");
    menuToggle.classList.remove("active");

    menuToggle.setAttribute("aria-expanded", "false");
    document.body.classList.remove("menu-open");
  }

  function toggleMenu() {
    const isOpen = navMenu.classList.contains("open");

    if (isOpen) {
      closeMenu();
    } else {
      openMenu();
    }
  }

  // Mobile menu button
  menuToggle.addEventListener("click", toggleMenu);

  // Close after selecting any navigation link
  navMenu.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", closeMenu);
  });

  // Close when clicking outside the navigation
  document.addEventListener("click", event => {
    const clickedInsideMenu = navMenu.contains(event.target);
    const clickedToggle = menuToggle.contains(event.target);

    if (!clickedInsideMenu && !clickedToggle) {
      closeMenu();
    }
  });

  // Close using Escape
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      closeMenu();
      menuToggle.focus();
    }
  });

  // Reset mobile menu when switching to desktop
  window.addEventListener("resize", () => {
    if (window.innerWidth > desktopBreakpoint) {
      closeMenu();
    }
  });

  // Close menu when browser navigates back or forward
  window.addEventListener("pageshow", () => {
    closeMenu();
  });
});
