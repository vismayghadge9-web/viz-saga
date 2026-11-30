(() => {
  "use strict";

  const page = location.pathname.split("/").pop() || "index.html";
  const activeMap = {
    "index.html":"index.html","games.html":"games.html","game.html":"games.html",
    "studios.html":"studios.html","studio.html":"studios.html","news.html":"news.html",
    "release-calendar.html":"release-calendar.html","players.html":"players.html","player.html":"players.html",
    "network.html":"network.html","messages.html":"messages.html","community.html":"community.html",
    "leaderboard.html":"leaderboard.html","profile.html":"profile.html","login.html":"login.html",
    "reset-password.html":"login.html","lfg.html":"lfg.html","clans.html":"clans.html",
    "tournaments.html":"tournaments.html","tournament.html":"tournaments.html","tournament-admin.html":"tournaments.html",
    "crossplay.html":"crossplay.html","gaming-tools.html":"gaming-tools.html","setup-advisor.html":"setup-advisor.html",
    "membership.html":"membership.html","community-moderation.html":"community-moderation.html",
    "retention-analytics.html":"retention-analytics.html"
  };
  const active = activeMap[page] || "";
  const staff = page === "community-moderation.html" || page === "retention-analytics.html";
  const items = [
    ["index.html","⌂","Dashboard"],["games.html","🎮","Explore Games"],["studios.html","🏢","Studios"],
    ["news.html","📰","Gaming News"],["release-calendar.html","📅","Release Radar"],
    ["players.html","👥","Player Directory"],["network.html","🔗","My Network"],
    ["messages.html","✉","Messages · Coming Soon"],["crossplay.html","🔀","Crossplay Checker"],
    ["gaming-tools.html","🧰","Gaming Tools"],["setup-advisor.html","🖥","Setup Advisor"],
    ["lfg.html","⚔️","Find Teammates"],["clans.html","🛡","Gaming Clans"],
    ["tournaments.html","🏆","Tournaments"],["community.html","◉","Community Hub"],
    ["leaderboard.html","🏅","Leaderboard"],["membership.html","✦","Memberships"]
  ];

  const aside = document.querySelector(".sidebar") || document.createElement("aside");
  aside.className = "sidebar";
  aside.id = "viz-global-sidebar";
  aside.setAttribute("aria-label", "Main navigation");

  const makeLink = (href, icon, label, current) => {
    const link = document.createElement("a");
    link.href = href;
    if (current) {
      link.classList.add("active");
      link.setAttribute("aria-current", "page");
    }
    const symbol = document.createElement("span");
    symbol.className = "nav-icon";
    symbol.setAttribute("aria-hidden", "true");
    symbol.textContent = icon;
    const caption = document.createElement("span");
    caption.textContent = label;
    link.append(symbol, caption);
    return link;
  };

  const logo = document.createElement("a");
  logo.className = "logo";
  logo.href = "index.html";
  logo.setAttribute("aria-label", "VIZ SAGA home");
  logo.innerHTML = 'VIZ<span>SAGA</span><small class="logo-nexus">NEXUS</small>';
  const label = document.createElement("p");
  label.className = "menu-label";
  label.textContent = "YOUR GAMEVERSE";
  aside.replaceChildren(logo, label);
  items.forEach(([href, icon, title]) => aside.append(makeLink(href, icon, title, active === href)));
  if (staff) {
    const staffLabel = document.createElement("p");
    staffLabel.className = "menu-label nav-staff-label";
    staffLabel.textContent = "STAFF TOOLS";
    aside.append(staffLabel);
    aside.append(makeLink("community-moderation.html", "🛡", "Community Moderation", page === "community-moderation.html"));
    aside.append(makeLink("retention-analytics.html", "📊", "Retention Analytics", page === "retention-analytics.html"));
  }
  const footer = document.createElement("div");
  footer.className = "sidebar-bottom";
  footer.append(makeLink("profile.html", "👤", "My Profile", active === "profile.html"));
  footer.append(makeLink("login.html", "🔐", "Login / Sign up", active === "login.html"));
  const tagline = document.createElement("p");
  tagline.textContent = "DISCOVER. PLAY. CONQUER.";
  const copyright = document.createElement("span");
  copyright.textContent = "VIZ SAGA NEXUS © 2026";
  footer.append(tagline, copyright);
  aside.append(footer);
  if (!aside.isConnected) document.body.insertBefore(aside, document.body.firstChild);

  let backdrop = document.querySelector(".nav-backdrop");
  if (!backdrop) {
    backdrop = document.createElement("button");
    backdrop.type = "button";
    backdrop.className = "nav-backdrop";
    backdrop.setAttribute("aria-label", "Close navigation");
    document.body.append(backdrop);
  }

  const appbar = document.createElement("header");
  appbar.className = "nexus-mobile-appbar";
  appbar.innerHTML = '<a class="nexus-mobile-brand" href="index.html" aria-label="VIZ SAGA NEXUS home"><span>VIZ<span>SAGA</span></span><small>NEXUS</small></a>';
  const menuButton = document.createElement("button");
  menuButton.type = "button";
  menuButton.className = "mobile-nav-toggle";
  menuButton.setAttribute("aria-label", "Open all navigation");
  menuButton.setAttribute("aria-controls", "viz-global-sidebar");
  menuButton.setAttribute("aria-expanded", "false");
  menuButton.innerHTML = '<span></span><span></span><span></span>';
  appbar.append(menuButton);
  const main = document.querySelector(".main");
  if (main) document.body.insertBefore(appbar, main);
  else document.body.append(appbar);

  const dock = document.createElement("nav");
  dock.className = "mobile-quick-nav";
  dock.setAttribute("aria-label", "Primary navigation");
  const dockItems = [
    ["index.html","⌂","Home"],["games.html","🎮","Games"],
    ["community.html","◉","Community"],["players.html","👥","Players"],
    ["profile.html","👤","Profile"]
  ];
  dockItems.forEach(([href, icon, title]) => dock.append(makeLink(href, icon, title, active === href)));
  document.body.append(dock);

  function closeMenu() {
    document.body.classList.remove("nav-open");
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Open all navigation");
  }
  function openMenu() {
    document.body.classList.add("nav-open");
    menuButton.setAttribute("aria-expanded", "true");
    menuButton.setAttribute("aria-label", "Close all navigation");
  }
  menuButton.addEventListener("click", () => {
    document.body.classList.contains("nav-open") ? closeMenu() : openMenu();
  });
  backdrop.addEventListener("click", closeMenu);
  aside.querySelectorAll("a").forEach(link => link.addEventListener("click", closeMenu));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeMenu();
  });
  const desktopQuery = window.matchMedia("(min-width: 601px)");
  desktopQuery.addEventListener?.("change", closeMenu);
})();
