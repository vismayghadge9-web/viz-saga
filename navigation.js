(() => {
"use strict";
const page=location.pathname.split("/").pop()||"index.html";
const activeMap={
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
const active=activeMap[page]||"";
const staff=page==="community-moderation.html"||page==="retention-analytics.html";
const items=[
 ["index.html","⌂","Dashboard"],["games.html","🎮","Explore Games"],["studios.html","🏢","Studios"],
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
html+='<div class="sidebar-bottom">'+item("profile.html","👤","My Profile",active==="profile.html")+item("login.html","🔐","Login / Sign up",active==="login.html")+'<p>DISCOVER. PLAY. CONQUER.</p><span>VIZ SAGA NEXUS © 2026</span></div>';
aside.innerHTML=html;
if(!aside.isConnected)document.body.insertBefore(aside,document.body.firstChild);
let backdrop=document.querySelector(".nav-backdrop");
if(!backdrop){backdrop=document.createElement("button");backdrop.type="button";backdrop.className="nav-backdrop";backdrop.setAttribute("aria-label","Close navigation");document.body.append(backdrop);}
let toggle=document.querySelector(".mobile-nav-toggle");
if(!toggle){toggle=document.createElement("button");toggle.type="button";toggle.className="mobile-nav-toggle";toggle.setAttribute("aria-label","Open navigation");toggle.setAttribute("aria-controls","viz-global-sidebar");toggle.setAttribute("aria-expanded","false");toggle.innerHTML="<span></span><span></span><span></span>";document.body.append(toggle);}
function close(restoreFocus=false){
 document.body.classList.remove("nav-open");toggle.setAttribute("aria-expanded","false");toggle.setAttribute("aria-label","Open navigation");
 if(restoreFocus&&window.matchMedia("(max-width: 600px)").matches)toggle.focus();
}
function open(){
 document.body.classList.add("nav-open");toggle.setAttribute("aria-expanded","true");toggle.setAttribute("aria-label","Close navigation");
 const firstLink=aside.querySelector("a[href]");if(firstLink)firstLink.focus();
}
toggle.addEventListener("click",()=>document.body.classList.contains("nav-open")?close(true):open());
backdrop.addEventListener("click",()=>close(true));
aside.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>close(false)));
document.addEventListener("keydown",e=>{
 if(e.key==="Escape"&&document.body.classList.contains("nav-open")){close(true);return;}
 if(e.key==="Tab"&&document.body.classList.contains("nav-open")){
  const focusable=[...aside.querySelectorAll('a[href],button:not([disabled]),[tabindex="0"]')];
  if(!focusable.length)return;
  const first=focusable[0],last=focusable[focusable.length-1];
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
 }
});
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
