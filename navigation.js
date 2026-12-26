(() => {
"use strict";
const page=location.pathname.split("/").pop()||"index.html";
const activeMap={
 "index.html":"index.html","games.html":"games.html","game.html":"games.html","arcade.html":"arcade.html",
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
const active=activeMap[page]||"";
const staff=page==="community-moderation.html"||page==="retention-analytics.html";
const items=[
 ["index.html","⌂","Dashboard"],["games.html","🎮","Explore Games"],["arcade.html","🕹","Arcade"],["studios.html","🏢","Studios"],
 ["news.html","📰","Gaming News"],["release-calendar.html","📅","Release Radar"],
 ["players.html","👥","Player Directory"],["network.html","🔗","My Network"],
 ["messages.html","✉","Messages · Coming Soon"],["crossplay.html","🔀","Crossplay Checker"],
 ["gaming-tools.html","🧰","Gaming Tools"],["setup-advisor.html","🖥","Setup Advisor"],
 ["lfg.html","⚔️","Find Teammates"],["clans.html","🛡","Gaming Clans"],
 ["tournaments.html","🏆","Tournaments"],["community.html","◉","Community Hub"],
 ["leaderboard.html","🏅","Leaderboard"],["membership.html","✦","Memberships"]
];
const aside=document.querySelector(".sidebar")||document.createElement("aside");
aside.className="sidebar";aside.id="viz-global-sidebar";aside.setAttribute("aria-label","Main navigation");
function item(href,icon,label,current){return '<a href="'+href+'"'+(current?' class="active" aria-current="page"':'')+'><span class="nav-icon" aria-hidden="true">'+icon+'</span><span>'+label+'</span></a>';}
let html='<a class="logo" href="index.html" aria-label="VIZ SAGA home">VIZ<span>SAGA</span><small class="logo-nexus">NEXUS</small></a><p class="menu-label">YOUR GAMEVERSE</p>';
items.forEach(x=>{html+=item(x[0],x[1],x[2],active===x[0]);});
if(staff){html+='<p class="menu-label nav-staff-label">STAFF TOOLS</p>'+item("community-moderation.html","🛡","Community Moderation",page==="community-moderation.html")+item("retention-analytics.html","📊","Retention Analytics",page==="retention-analytics.html");}
html+='<div class="sidebar-bottom">'+item("profile.html","👤","My Profile",active==="profile.html")+item("login.html","🔐","Login / Sign up",active==="login.html")+'<a href="mailto:vizsagamnexus@gmail.com">✉ Contact Support</a>'+'<p>DISCOVER. PLAY. CONQUER.</p><span>VIZ SAGA NEXUS © 2026</span></div>';
aside.innerHTML=html;
if(!aside.isConnected)document.body.insertBefore(aside,document.body.firstChild);
let backdrop=document.querySelector(".nav-backdrop");
if(!backdrop){backdrop=document.createElement("button");backdrop.type="button";backdrop.className="nav-backdrop";backdrop.setAttribute("aria-label","Close navigation");document.body.append(backdrop);}
let toggle=document.querySelector(".mobile-nav-toggle");
if(!toggle){toggle=document.createElement("button");toggle.type="button";toggle.className="mobile-nav-toggle";toggle.setAttribute("aria-label","Open navigation");toggle.setAttribute("aria-controls","viz-global-sidebar");toggle.setAttribute("aria-expanded","false");toggle.innerHTML="<span></span><span></span><span></span>";document.body.append(toggle);}
function close(){document.body.classList.remove("nav-open");toggle.setAttribute("aria-expanded","false");toggle.setAttribute("aria-label","Open navigation");}
function open(){document.body.classList.add("nav-open");toggle.setAttribute("aria-expanded","true");toggle.setAttribute("aria-label","Close navigation");}
toggle.addEventListener("click",()=>document.body.classList.contains("nav-open")?close():open());
backdrop.addEventListener("click",close);
aside.querySelectorAll("a").forEach(a=>a.addEventListener("click",close));
document.addEventListener("keydown",e=>{if(e.key==="Escape")close();});
window.matchMedia("(min-width: 601px)").addEventListener?.("change",close);
const mobileDock=document.createElement("nav");
mobileDock.className="mobile-quick-nav";mobileDock.setAttribute("aria-label","Quick navigation");
const dockItems=[["index.html","⌂","Home"],["games.html","🎮","Games"],["community.html","◉","Community"],["players.html","👥","Players"],["profile.html","👤","Profile"]];
dockItems.forEach(([href,icon,label])=>{
 const link=document.createElement("a");link.href=href;link.className="mobile-quick-link"+(active===href?" active":"");
 if(active===href)link.setAttribute("aria-current","page");
 const symbol=document.createElement("span");symbol.className="mobile-quick-icon";symbol.setAttribute("aria-hidden","true");symbol.textContent=icon;
 const caption=document.createElement("span");caption.textContent=label;link.append(symbol,caption);mobileDock.append(link);
});
document.body.append(mobileDock);
})();


/* NEXUS install support — shown at most once every 14 days. */
(() => {
  "use strict";
  if (!("serviceWorker" in navigator) || location.protocol !== "https:") return;
  if (!document.querySelector('link[rel="manifest"]')) {
    const manifest = document.createElement("link");
    manifest.rel = "manifest";
    manifest.href = "/site.webmanifest";
    document.head.appendChild(manifest);
  }
  navigator.serviceWorker.register("/sw.js").catch(() => {});
  const standalone = () => window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  if (standalone()) return;

  let deferredPrompt = null;
  let installed = false;
  const storageKey = "vizNexusInstallPromptLastShown";
  const interval = 14 * 24 * 60 * 60 * 1000;
  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = "/install-prompt.css";
  document.head.appendChild(css);

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    deferredPrompt = event;
  });
  window.addEventListener("appinstalled", () => {
    installed = true;
    document.getElementById("vizInstallOverlay")?.remove();
  });

  function showPrompt() {
    if (installed || standalone()) return;
    const lastShown = Number(localStorage.getItem(storageKey) || 0);
    if (lastShown && Date.now() - lastShown < interval) return;
    if (document.getElementById("vizInstallOverlay")) return;
    localStorage.setItem(storageKey, String(Date.now()));

    const overlay = document.createElement("div");
    overlay.id = "vizInstallOverlay";
    overlay.className = "viz-install-overlay";
    overlay.innerHTML = `
      <section class="viz-install-dialog" role="dialog" aria-modal="true" aria-labelledby="vizInstallTitle" aria-describedby="vizInstallDescription">
        <button class="viz-install-close" type="button" aria-label="Close install invitation">×</button>
        <div class="viz-install-mark" aria-hidden="true">VS</div>
        <span class="viz-install-kicker">YOUR GAMEVERSE. EVERYWHERE.</span>
        <h2 id="vizInstallTitle">Take NEXUS with you.</h2>
        <p id="vizInstallDescription">Install VIZ SAGA NEXUS for a faster, app-like experience right from your home screen.</p>
        <button class="viz-install-action" type="button">INSTALL NEXUS <span aria-hidden="true">→</span></button>
        <p class="viz-install-help" aria-live="polite">Free to install · No app-store download needed</p>
        <button class="viz-install-later" type="button">Maybe later</button>
      </section>`;
    document.body.appendChild(overlay);
    const close = () => overlay.remove();
    overlay.querySelector(".viz-install-close").addEventListener("click", close);
    overlay.querySelector(".viz-install-later").addEventListener("click", close);
    overlay.addEventListener("click", event => { if (event.target === overlay) close(); });
    document.addEventListener("keydown", event => { if (event.key === "Escape" && overlay.isConnected) close(); }, { once: true });
    const action = overlay.querySelector(".viz-install-action");
    const help = overlay.querySelector(".viz-install-help");
    action.addEventListener("click", async () => {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice.catch(() => ({ outcome: "dismissed" }));
        deferredPrompt = null;
        if (choice.outcome === "accepted") {
          installed = true;
          close();
        } else {
          help.textContent = "You can install later from your browser menu: choose “Install app” or “Add to Home screen”.";
        }
        return;
      }
      action.textContent = "GOT IT";
      action.addEventListener("click", close, { once: true });
      help.textContent = /iphone|ipad|ipod/i.test(navigator.userAgent)
        ? "On iPhone or iPad: tap Share in Safari, then choose “Add to Home Screen”."
        : "Open your browser menu (⋮ or Share) and choose “Install app” or “Add to Home screen”.";
    });
    overlay.querySelector(".viz-install-close").focus();
  }

  window.addEventListener("load", () => {
    window.setTimeout(() => { try { showPrompt(); } catch (_) {} }, 3200);
  }, { once: true });
})();
