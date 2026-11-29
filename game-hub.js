(() => {
  "use strict";
  const SUPABASE_URL = "https://vndtflzenvqadfewszwc.supabase.co";
  const SUPABASE_KEY = "sb_publishable_PbLLOewz_0N40IXYH70ANA_EPU4Ll0C";
  const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  const $ = (selector, root = document) => root.querySelector(selector);
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  };
  const safeUrl = value => {
    try { const url = new URL(value); return url.protocol === "https:" ? url.href : ""; }
    catch { return ""; }
  };
  const dateLabel = value => value ? new Date(value + "T00:00:00").toLocaleDateString(undefined,{day:"numeric",month:"long",year:"numeric"}) : "Not confirmed";
  const reactionSet = [["🤩","Masterpiece","masterpiece"],["😍","Amazing","amazing"],["😎","Great","great"],["🙂","Good","good"],["😐","Average","average"],["😕","Disappointing","disappointing"],["🤮","Terrible","terrible"]];
  const initials = value => String(value || "VS").split(/\s+/).slice(0,2).map(x=>x[0]||"").join("").toUpperCase();

  async function loadGames() {
    const {data,error}=await db.from("games").select("*,game_studios(name,slug,country)").order("featured",{ascending:false}).order("title");
    if(error)throw error;
    const {data:ratings}=await db.from("game_rating_summary").select("*");
    const map=new Map((ratings||[]).map(item=>[item.game_id,item]));
    return (data||[]).map(game=>({...game,rating:map.get(game.id)}));
  }
  async function loadUpcomingGames() {
    const {data,error}=await db.from("upcoming_games").select("*")
      .order("release_date",{ascending:true,nullsFirst:false})
      .order("featured",{ascending:false}).order("title");
    if(error)throw error;
    return data||[];
  }
  function renderUpcomingGames(games) {
    const grid=$("#upcomingGrid");if(!grid)return;grid.replaceChildren();
    games.forEach(game=>{
      const card=el("article","upcoming-card");
      const top=el("div","upcoming-card-top");
      const status=game.status==="dated"?"DATE CONFIRMED":game.status==="window"?"RELEASE WINDOW":"ANNOUNCED";
      top.append(el("span","upcoming-status "+(game.status||"announced"),status));
      if(game.region_tag==="india")top.append(el("span","upcoming-origin","INDIAN GAME"));
      card.append(top,el("h3","",game.title),el("p","upcoming-summary",game.summary));
      const release=el("div","upcoming-release");
      release.append(el("small","",game.release_date?"Release date":"Expected release"),el("strong","",game.release_date?dateLabel(game.release_date):(game.release_window||"Date not announced")));
      card.append(release);
      const meta=el("div","upcoming-meta");
      if(game.developer)meta.append(el("span","",game.developer));
      if(game.platforms?.length)meta.append(el("span","",game.platforms.join(" · ")));
      card.append(meta);
      const genres=el("div","upcoming-genres");
      (game.genres||[]).slice(0,3).forEach(g=>genres.append(el("span","",g)));
      if(genres.childElementCount)card.append(genres);
      const trailer=safeUrl(game.trailer_url);
      if(trailer){const watch=el("a","hub-card-link","Watch trailer ↗");watch.href=trailer;watch.target="_blank";watch.rel="noopener noreferrer";card.append(watch);}
      const target=safeUrl(game.store_url)||safeUrl(game.official_url);
      if(target){const link=el("a","hub-card-link",safeUrl(game.store_url)?"Store / wishlist ↗":"Official website ↗");link.href=target;link.target="_blank";link.rel="noopener noreferrer";card.append(link);}
      const source=safeUrl(game.source_url);
      if(source){const verify=el("a","upcoming-source","Release information ↗");verify.href=source;verify.target="_blank";verify.rel="noopener noreferrer";card.append(verify);}
      grid.append(card);
    });
    const count=$("#upcomingCount");if(count)count.textContent=games.length+" listed";
    const empty=$("#upcomingEmpty");if(empty)empty.hidden=games.length!==0;
  }
  async function renderUpcomingSection() {
    const grid=$("#upcomingGrid");if(!grid)return;
    try{renderUpcomingGames(await loadUpcomingGames());}
    catch(error){
      grid.replaceChildren(el("p","hub-muted-copy","The release calendar will appear here once its curated release data is installed."));
      const count=$("#upcomingCount");if(count)count.textContent="Preparing";
      console.warn("VIZ SAGA upcoming releases:",error);
    }
  }
  let allGames=[],activeFilter="all";
  function renderGames(games) {
    const grid=$("#gameGrid");if(!grid)return;grid.replaceChildren();
    games.forEach(game=>{
      const card=el("article","hub-game-card");
      const art=el("div","hub-game-art",initials(game.title));
      if(safeUrl(game.cover_image_url)){
        const cover=el("img","hub-game-cover");cover.src=safeUrl(game.cover_image_url);
        cover.alt=game.title+" cover artwork";cover.loading="lazy";cover.decoding="async";
        cover.onerror=()=>cover.remove();art.append(cover);
      }
      art.append(el("span","hub-game-tag",(game.genres||[]).slice(0,2).join(" · ")||"Game"));
      const body=el("div","hub-game-body");
      body.append(el("h3","",game.title),el("p","hub-game-desc",game.short_description));
      const meta=el("div","hub-game-meta");
      meta.append(el("span","",game.game_studios?.name||game.publisher||"Developer details pending"),el("span","",game.release_date?dateLabel(game.release_date):"Release date varies"));
      const reaction=el("div","hub-card-reactions",game.rating?.total_ratings ? (reactionSet.reduce((best,r)=>Number(game.rating?.[r[2]]||0)>Number(game.rating?.[best[2]]||0)?r:best,reactionSet[0])[0]+"  "+game.rating.total_ratings+" player reactions") : "Be the first to react");
      const link=el("a","hub-card-link","Explore game →");link.href="game.html?slug="+encodeURIComponent(game.slug);
      body.append(meta,reaction,link);card.append(art,body);grid.append(card);
    });
    const count=$("#gameCount");if(count)count.textContent=games.length+" "+(games.length===1?"game":"games");
    const empty=$("#noGames");if(empty)empty.hidden=games.length!==0;
  }
  function applyGameFilters() {
    const term=($("#gameSearch")?.value||"").trim().toLowerCase();
    const filtered=allGames.filter(game=>{
      const studio=game.game_studios?.name||"";
      const haystack=[game.title,game.short_description,studio,game.publisher,...(game.genres||[]),...(game.platforms||[])].join(" ").toLowerCase();
      const genres=(game.genres||[]).map(g=>g.toLowerCase());
      const genreMatch=activeFilter==="all"||
        (activeFilter==="indian"&&(genres.some(g=>g.includes("indian"))||game.game_studios?.country?.toLowerCase()==="india"))||
        (activeFilter==="indie"&&genres.some(g=>g.includes("indie")))||
        genres.some(g=>g.includes(activeFilter))||
        (activeFilter==="pc"&&(game.platforms||[]).some(p=>p.toLowerCase()==="pc"))||
        (activeFilter==="mobile"&&(game.platforms||[]).some(p=>["android","ios"].includes(p.toLowerCase())))||
        (activeFilter==="shooter"&&genres.some(g=>g.includes("shooter")));
      return haystack.includes(term)&&genreMatch;
    });
    renderGames(filtered);
  }
  async function refreshRatingSummary(gameId,totalNode,container) {
    const {data,error}=await db.from("game_rating_summary").select("*").eq("game_id",gameId).maybeSingle();
    if(error)return;
    container.querySelectorAll(".hub-reaction-counts").forEach(n=>n.remove());
    if(!data||!data.total_ratings){totalNode.textContent="No ratings yet";return;}
    totalNode.textContent=data.total_ratings+" "+(data.total_ratings===1?"player reaction":"player reactions");
    const counts=el("div","hub-reaction-counts");
    reactionSet.forEach(([emoji,label,key])=>{
      const count=Number(data[key]||0);if(!count)return;
      const line=el("div","hub-reaction-count");line.append(el("span","",emoji+" "+label),el("strong","",String(count)));counts.append(line);
    });
    container.append(counts);
  }
  async function renderGameDetail() {
    const target=$("#gameDetail"),slug=new URLSearchParams(location.search).get("slug");
    if(!slug){target.textContent="No game was selected. Return to the game catalogue.";return;}
    const {data:game,error}=await db.from("games").select("*,game_studios(*)").eq("slug",slug).maybeSingle();
    if(error)throw error;if(!game){target.textContent="We couldn't find this game.";return;}
    document.title=game.title+" | VIZ SAGA";target.replaceChildren();
    const hero=el("section","hub-detail-hero");
    hero.append(el("span","hub-kicker","VIZ SAGA GAME PROFILE"),el("h1","",game.title),el("p","",game.short_description));
    (game.genres||[]).forEach(g=>hero.append(el("span","hub-chip",g)));target.append(hero);
    const layout=el("div","hub-detail-layout"),main=el("div","hub-detail-main"),side=el("aside","hub-detail-side");
    const overview=el("section","hub-panel");overview.append(el("span","muted","ABOUT THE GAME"),el("h2","","Overview"),el("p","hub-long-copy",game.description));main.append(overview);
    const facts=el("section","hub-panel");facts.append(el("span","muted","AT A GLANCE"),el("h2","","Release & platforms"));
    const factGrid=el("div","hub-facts");
    [["Original release",dateLabel(game.release_date)],["Release note",game.release_note||"Original launch date"],["Developer",game.game_studios?.name||"Not listed"],["Publisher",game.publisher||"Not listed"],["Platforms",(game.platforms||[]).join(", ")||"Not listed"],["Genres",(game.genres||[]).join(", ")||"Not listed"]].forEach(([label,value])=>{
      const item=el("div","hub-fact");item.append(el("small","",label),el("strong","",value));factGrid.append(item);
    });
    facts.append(factGrid);main.append(facts);
    const official=el("section","hub-panel");official.append(el("span","muted","GO TO THE SOURCE"),el("h2","","Official links"));
    const officialLink=safeUrl(game.official_url);
    if(officialLink){const a=el("a","hub-official-link","Official game website ↗");a.href=officialLink;a.target="_blank";a.rel="noopener noreferrer";official.append(a);}
    else official.append(el("p","hub-muted-copy","An official website link has not been verified yet."));
    official.append(el("p","hub-source-note","Release details and platform availability can vary by region, edition and storefront. Check the publisher's page before purchasing."));main.append(official);
    const ratingPanel=el("section","hub-panel hub-rating-panel");
    ratingPanel.append(el("span","muted","THE VIZ SAGA COMMUNITY"),el("h2","","Player reactions"),el("p","hub-muted-copy","Choose the emoji that best describes your experience. One reaction per account; you can change it later."));
    const summary=el("div","hub-rating-summary"),summaryLine=el("strong","hub-rating-total","No ratings yet");summary.append(summaryLine);
    const reactionButtons=el("div","hub-reaction-grid");
    const {data:userData}=await db.auth.getUser();const currentUser=userData?.user||null;let myReaction=null;
    if(currentUser){const {data:mine}=await db.from("game_ratings").select("reaction").eq("game_id",game.id).eq("user_id",currentUser.id).maybeSingle();myReaction=mine?.reaction||null;}
    reactionSet.forEach(([emoji,label])=>{
      const button=el("button","hub-reaction",emoji+" "+label);button.type="button";button.dataset.reaction=emoji;
      if(myReaction===emoji)button.classList.add("selected");
      button.addEventListener("click",async()=>{
        if(!currentUser){$("#ratingMessage").textContent="Sign in to submit your reaction.";return;}
        button.disabled=true;$("#ratingMessage").textContent="Saving your reaction…";
        const {error:saveError}=await db.from("game_ratings").upsert({game_id:game.id,user_id:currentUser.id,reaction:emoji,updated_at:new Date().toISOString()},{onConflict:"game_id,user_id"});
        button.disabled=false;
        if(saveError){$("#ratingMessage").textContent="We couldn't save that reaction. Please try again.";return;}
        myReaction=emoji;reactionButtons.querySelectorAll("button").forEach(b=>b.classList.toggle("selected",b.dataset.reaction===emoji));
        $("#ratingMessage").textContent="Your reaction has been saved. Thanks for rating!";
        await refreshRatingSummary(game.id,summaryLine,summary);
      });reactionButtons.append(button);
    });
    const message=el("p","hub-rating-message");message.id="ratingMessage";
    message.textContent=!currentUser?"Sign in to rate this game. Your reaction is linked to your VIZ ID.":(myReaction?"Your current reaction: "+myReaction+". You can change it anytime.":"Your reaction helps other gamers discover great games.");
    if(!currentUser){const signIn=el("a","hub-official-link","Sign in to rate →");signIn.href="login.html";ratingPanel.append(signIn);}
    ratingPanel.append(summary,reactionButtons,message);side.append(ratingPanel);
    const studio=game.game_studios;
    if(studio){const panel=el("section","hub-panel");panel.append(el("span","muted","THE DEVELOPER"),el("h2","",studio.name),el("p","hub-muted-copy",studio.overview));const a=el("a","hub-official-link","Explore studio history →");a.href="studio.html?slug="+encodeURIComponent(studio.slug);panel.append(a);side.append(panel);}
    layout.append(main,side);target.append(layout);await refreshRatingSummary(game.id,summaryLine,summary);
  }
  async function renderStudios() {
    const {data,error}=await db.from("game_studios").select("*,studio_people(name,role)").order("name");if(error)throw error;
    const grid=$("#studioGrid");grid.replaceChildren();
    (data||[]).forEach(studio=>{
      const card=el("article","hub-studio-card"),top=el("div","hub-studio-mark",initials(studio.name)),body=el("div","hub-studio-body");
      body.append(el("h3","",studio.name),el("p","",studio.overview));
      body.append(el("small","hub-studio-meta",[studio.founded_year?"Founded "+studio.founded_year:"Founding year unconfirmed",studio.country].filter(Boolean).join(" · ")));
      const people=(studio.studio_people||[]).slice(0,2).map(p=>p.name).join(" · ");if(people)body.append(el("small","hub-studio-people","Key people: "+people));
      const a=el("a","hub-card-link","View studio profile →");a.href="studio.html?slug="+encodeURIComponent(studio.slug);
      body.append(a);card.append(top,body);grid.append(card);
    });
    $("#studioCount").textContent=(data?.length||0)+" studios";
    $("#studioSearch")?.addEventListener("input",()=>{const term=$("#studioSearch").value.toLowerCase().trim();[...grid.children].forEach(card=>card.hidden=!card.textContent.toLowerCase().includes(term));});
  }
  async function renderStudioDetail() {
    const target=$("#studioDetail"),slug=new URLSearchParams(location.search).get("slug");
    if(!slug){target.textContent="No studio was selected.";return;}
    const {data:studio,error}=await db.from("game_studios").select("*,studio_people(*)").eq("slug",slug).maybeSingle();
    if(error)throw error;if(!studio){target.textContent="Studio not found.";return;}
    document.title=studio.name+" | VIZ SAGA";
    const {data:games}=await db.from("games").select("slug,title,release_date,genres").eq("developer_studio_id",studio.id).order("title");
    target.replaceChildren();
    const hero=el("section","hub-detail-hero hub-studio-hero");hero.append(el("span","hub-kicker","VIZ SAGA STUDIO PROFILE"),el("h1","",studio.name),el("p","",studio.overview));
    [studio.founded_year?"Founded "+studio.founded_year:null,studio.headquarters,studio.country].filter(Boolean).forEach(c=>hero.append(el("span","hub-chip",c)));target.append(hero);
    const layout=el("div","hub-detail-layout"),main=el("div","hub-detail-main"),side=el("aside","hub-detail-side");
    const history=el("section","hub-panel");history.append(el("span","muted","ORIGINS & MILESTONES"),el("h2","","Studio history"),el("p","hub-long-copy",studio.history));
    if(safeUrl(studio.official_url)){const a=el("a","hub-official-link","Visit official studio website ↗");a.href=safeUrl(studio.official_url);a.target="_blank";a.rel="noopener noreferrer";history.append(a);}main.append(history);
    const gamesPanel=el("section","hub-panel");gamesPanel.append(el("span","muted","THE PORTFOLIO"),el("h2","","Games in VIZ SAGA"));
    const gameList=el("div","hub-studio-games");
    (games||[]).forEach(game=>{const a=el("a","hub-studio-game",game.title);a.href="game.html?slug="+encodeURIComponent(game.slug);gameList.append(a);});
    if(!(games||[]).length)gameList.append(el("p","hub-muted-copy","No games have been linked to this studio yet."));
    gamesPanel.append(gameList);main.append(gamesPanel);
    const peoplePanel=el("section","hub-panel");peoplePanel.append(el("span","muted","CREATIVE PEOPLE"),el("h2","","Key developers & leaders"));
    const peopleGrid=el("div","hub-people-grid");
    (studio.studio_people||[]).sort((a,b)=>a.sort_order-b.sort_order).forEach(person=>{
      const pc=el("article","hub-person-card");pc.append(el("h3","",person.name),el("small","",person.role),el("p","",person.bio));
      if(safeUrl(person.source_url)){const a=el("a","hub-source-link","Source ↗");a.href=safeUrl(person.source_url);a.target="_blank";a.rel="noopener noreferrer";pc.append(a);}peopleGrid.append(pc);
    });
    if(!(studio.studio_people||[]).length)peopleGrid.append(el("p","hub-muted-copy","Verified key-person information will be added as sources are reviewed."));
    peoplePanel.append(peopleGrid);side.append(peoplePanel);
    const note=el("section","hub-panel");note.append(el("span","muted","EDITORIAL NOTE"),el("p","hub-source-note","Studio histories are concise editorial summaries. Individual credits and leadership roles can change over time; source links are provided so readers can verify details."));side.append(note);
    layout.append(main,side);target.append(layout);
  }
  document.addEventListener("DOMContentLoaded",async()=>{
    try{
      const page=document.body.dataset.page;
      if(page==="games"){
        allGames=await loadGames();renderGames(allGames);
        await renderUpcomingSection();
        $("#gameSearch")?.addEventListener("input",applyGameFilters);
        document.querySelectorAll("[data-filter]").forEach(button=>button.addEventListener("click",()=>{
          activeFilter=button.dataset.filter;document.querySelectorAll("[data-filter]").forEach(b=>b.classList.toggle("active",b===button));applyGameFilters();
        }));
      }else if(page==="game")await renderGameDetail();
      else if(page==="studios")await renderStudios();
      else if(page==="studio")await renderStudioDetail();
    }catch(error){
      const target=$("#gameGrid")||$("#gameDetail")||$("#studioGrid")||$("#studioDetail");
      if(target)target.textContent="The Game Hub is temporarily unavailable. Please refresh in a moment.";
      console.error("VIZ SAGA Game Hub:",error);
    }
  });
})();