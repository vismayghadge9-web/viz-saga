(() => {
  "use strict";
  const init = () => {
    const sidebar = document.querySelector(".sidebar");
    if (!sidebar || document.querySelector(".mobile-menu-toggle")) return;

    const trigger = document.createElement("button");
    trigger.className = "mobile-menu-toggle";
    trigger.type = "button";
    trigger.setAttribute("aria-label", "Open navigation menu");
    trigger.setAttribute("aria-expanded", "false");
    trigger.innerHTML = '<span aria-hidden="true">☰</span><span>MENU</span>';

    const topbar = document.querySelector(".topbar");
    if (topbar) topbar.insertBefore(trigger, topbar.firstChild);
    else document.body.insertBefore(trigger, document.body.firstChild);

    const backdrop = document.createElement("button");
    backdrop.className = "nav-backdrop";
    backdrop.type = "button";
    backdrop.setAttribute("aria-label", "Close navigation menu");
    document.body.appendChild(backdrop);

    const open = () => {
      sidebar.classList.add("is-open");
      document.body.classList.add("nav-open");
      trigger.setAttribute("aria-expanded", "true");
      trigger.setAttribute("aria-label", "Close navigation menu");
      trigger.innerHTML = '<span aria-hidden="true">✕</span><span>CLOSE</span>';
    };
    const close = () => {
      sidebar.classList.remove("is-open");
      document.body.classList.remove("nav-open");
      trigger.setAttribute("aria-expanded", "false");
      trigger.setAttribute("aria-label", "Open navigation menu");
      trigger.innerHTML = '<span aria-hidden="true">☰</span><span>MENU</span>';
    };

    trigger.addEventListener("click", () => {
      sidebar.classList.contains("is-open") ? close() : open();
    });
    backdrop.addEventListener("click", close);
    sidebar.querySelectorAll("a[href]").forEach(link => link.addEventListener("click", close));
    document.addEventListener("keydown", event => {
      if (event.key === "Escape") close();
    });

    const logo = sidebar.querySelector(".logo");
    if (logo && !logo.querySelector("small")) {
      const nexus = document.createElement("small");
      nexus.textContent = "NEXUS";
      logo.appendChild(nexus);
    }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();