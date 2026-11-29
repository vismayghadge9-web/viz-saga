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

  const COMPANY_BRANDS = {
    "Activision":{icon:"activision",domain:"activision.com"},
    "Bandai Namco Entertainment":{icon:"bandainamcoentertainment",domain:"bandainamcoent.com"},
    "Bandai Namco Studios":{icon:"bandainamcostudios",domain:"bandainamcostudios.com"},
    "Capcom":{icon:"capcom",domain:"capcom.com"},
    "CD PROJEKT RED":{icon:"cdprojektred",domain:"cdprojektred.com"},
    "ConcernedApe":{icon:"",domain:"concernedape.com"},
    "CyberConnect2":{icon:"",domain:"cc2.co.jp"},
    "Electronic Arts":{icon:"ea",domain:"ea.com"},
    "Epic Games":{icon:"epicgames",domain:"epicgames.com"},
    "FromSoftware":{icon:"",domain:"fromsoftware.jp"},
    "HoYoverse":{icon:"hoyoverse",domain:"hoyoverse.com"},
    "KRAFTON":{icon:"krafton",domain:"krafton.com"},
    "Mojang Studios":{icon:"mojangstudios",domain:"mojang.com"},
    "Nintendo":{icon:"nintendo",domain:"nintendo.com"},
    "Riot Games":{icon:"riotgames",domain:"riotgames.com"},
    "Rockstar Games":{icon:"rockstargames",domain:"rockstargames.com"},
    "SEGA":{icon:"sega",domain:"sega.com"},
    "Ubisoft":{icon:"ubisoft",domain:"ubisoft.com"}
  };
  function companyIdentity(name, className="hub-company-identity") {
    const brand=COMPANY_BRANDS[name]||{icon:"",domain:""};
    const wrap=el("span",className);
    const img=el("img","hub-company-logo");
    img.alt=name+" logo";img.loading="lazy";img.decoding="async";
    const fallback=()=>{const mark=el("span","hub-company-fallback",initials(name));img.replaceWith(mark);};
    img.addEventListener("error",()=>{
      if(brand.domain&&!img.dataset.fallback){img.dataset.fallback="1";img.src="https://www.google.com/s2/favicons?domain="+encodeURIComponent(brand.domain)+"&sz=128";}
      else fallback();
    });
    img.src=brand.icon?"https://cdn.simpleicons.org/"+brand.icon:"https://www.google.com/s2/favicons?domain="+encodeURIComponent(brand.domain)+"&sz=128";
    wrap.append(img,el("span","hub-company-name",name));
    return wrap;
  }


  async function renderHomeRecommendations() {
    const grid=$("#homeRecommendationGames"),note=$("#homeRecommendationsNote");
    if(!grid||!note)return;
    const {data:authData}=await db.auth.getUser();
    const user=authData?.user||null;
    const [{data:games,error:gamesError},{data:featured,error:featuredError}]=await Promise.all([
      db.from("games").select("id,title,slug,short_description,genres,release_date,cover_image_url,featured"),
      db.from("games").select("id").eq("featured",true)
    ]);
    if(gamesError||featuredError)throw (gamesError||featuredError);
    const all=games||[],today=new Date();today.setHours(0,0,0,0);
    const released=all.filter(game=>!game.release_date||new Date(game.release_date+"T00:00:00")<=today);
    let libraryIds=new Set(),affinityGenres=new Set(),favoriteText="";
    if(user){
      const [profileResult,libraryResult]=await Promise.all([
        db.from("profiles").select("favorite_game").eq("id",user.id).maybeSingle(),
        db.from("user_game_library").select("game_id,status").eq("user_id",user.id)
      ]);
      if(profileResult.error)throw profileResult.error;
      if(libraryResult.error)throw libraryResult.error;
      favoriteText=String(profileResult.data?.favorite_game||"").trim().toLowerCase();
      (libraryResult.data||[]).forEach(item=>libraryIds.add(item.game_id));
      const normalize=value=>String(value||"").toLowerCase().replace(/[^a-z0-9]+/g,"");
      const favoriteMatch=released.find(game=>normalize(game.title)===normalize(favoriteText)||normalize(game.slug)===normalize(favoriteText));
      (favoriteMatch?.genres||[]).forEach(genre=>affinityGenres.add(String(genre).toLowerCase()));
      released.filter(game=>libraryIds.has(game.id)).forEach(game=>(game.genres||[]).forEach(genre=>affinityGenres.add(String(genre).toLowerCase())));
    }
    const featuredIds=new Set((featured||[]).map(item=>item.id));
    const candidates=released.filter(game=>!libraryIds.has(game.id));
    const picks=candidates.map(game=>{
      const genres=(game.genres||[]).map(genre=>String(genre).toLowerCase());
      const overlap=genres.filter(genre=>affinityGenres.has(genre)).length;
      const favoriteMatch=favoriteText&&game.title.toLowerCase().includes(favoriteText);
      const score=overlap*5+(favoriteMatch?3:0)+(featuredIds.has(game.id)?1:0);
      return {game,score};
    }).sort((a,b)=>b.score-a.score||Number(featuredIds.has(b.game.id))-Number(featuredIds.has(a.game.id))||a.game.title.localeCompare(b.game.title)).slice(0,4);
    note.textContent=user
      ?(affinityGenres.size?"Based on genres from your favourite game and VIZ ID library.":"Add a favourite game or titles to your VIZ ID library to make these picks more personal.")
      :"A curated starting point. Sign in and build your VIZ ID library to get recommendations shaped by your gaming interests.";
    grid.replaceChildren();
    picks.forEach(({game})=>{
      const card=el("a","game-card"),art=el("div","game-art home-featured-art",initials(game.title));
      const imageUrl=safeUrl(game.cover_image_url);
      if(imageUrl){art.classList.add("has-cover");const image=el("img","",null);image.src=imageUrl;image.alt=game.title+" cover art";image.loading="lazy";image.decoding="async";image.addEventListener("error",()=>image.remove());art.append(image);}
      card.href="game.html?slug="+encodeURIComponent(game.slug);
      card.append(art,el("h3","",game.title),el("p","",((game.genres||[]).slice(0,2).join(" · "))||"Explore game profile"));grid.append(card);
    });
    if(!picks.length)grid.append(el("p","hub-muted-copy","You've explored our current recommendations. Browse the full catalogue for more games."));
  }

  async function renderHomeFeatured() {
    const grid=$("#homeFeaturedGames");if(!grid)return;
    const {data,error}=await db.from("games").select("title,slug,short_description,genres,release_date,cover_image_url").eq("featured",true);
    if(error)throw error;
    const today=new Date();today.setHours(0,0,0,0);
    const picks=(data||[]).filter(game=>{const date=game.release_date?new Date(game.release_date+"T00:00:00"):null;return !date||date<=today;})
      .sort((a,b)=>(b.release_date||"").localeCompare(a.release_date||"")||a.title.localeCompare(b.title)).slice(0,3);
    grid.replaceChildren();
    picks.forEach(game=>{
      const card=el("a","game-card"),art=el("div","game-art home-featured-art",initials(game.title));
      const imageUrl=safeUrl(game.cover_image_url);
      if(imageUrl){art.classList.add("has-cover");const image=el("img","",null);image.src=imageUrl;image.alt=game.title+" cover art";image.loading="lazy";image.decoding="async";image.addEventListener("error",()=>image.remove());art.append(image);}
      const title=el("h3","",game.title),genres=el("p","",((game.genres||[]).slice(0,2).join(" · "))||"Explore game profile");
      card.href="game.html?slug="+encodeURIComponent(game.slug);card.append(art,title,genres);grid.append(card);
    });
    if(!picks.length)grid.append(el("p","hub-muted-copy","Featured games are being curated. Explore the full catalogue in the meantime."));
  }

  async function loadGames() {
    const {data,error}=await db.from("games").select("*,game_studios(name,slug)").order("featured",{ascending:false}).order("title");
    if(error)throw error;
    const {data:ratings}=await db.from("game_rating_summary").select("*");
    const map=new Map((ratings||[]).map(item=>[item.game_id,item]));
    return (data||[]).map(game=>({...game,rating:map.get(game.id)}));
  }
  let allGames=[],activeFilter="all",activePublisher="all";
  function renderGames(games) {
    const grid=$("#gameGrid");if(!grid)return;grid.replaceChildren();
    games.forEach(game=>{
      const card=el("article","hub-game-card");
      const art=el("div","hub-game-art",initials(game.title));
      art.append(el("span","hub-game-tag",(game.genres||[]).slice(0,2).join(" · ")||"Game"));
      const body=el("div","hub-game-body");
      body.append(el("h3","",game.title),el("p","hub-game-desc",game.short_description));
      const meta=el("div","hub-game-meta");
      meta.append(companyIdentity(game.publisher||game.game_studios?.name||"Company details pending","hub-game-company"),el("span","",game.release_date?dateLabel(game.release_date):"Release date varies"));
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
      const publisherMatch=activePublisher==="all"||String(game.publisher||"").toLowerCase()===activePublisher.toLowerCase();
      const genreMatch=activeFilter==="all"||(game.genres||[]).some(g=>g.toLowerCase().includes(activeFilter))||
        (activeFilter==="mobile"&&(game.platforms||[]).some(p=>["android","ios"].includes(p.toLowerCase())))||
        (activeFilter==="shooter"&&(game.genres||[]).some(g=>g.toLowerCase().includes("shooter")));
      return haystack.includes(term)&&genreMatch&&publisherMatch;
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
      const item=el("div","hub-fact");item.append(el("small","",label));if(label==="Developer"||label==="Publisher")item.append(companyIdentity(value,"hub-fact-company"));else item.append(el("strong","",value));factGrid.append(item);
    });
    facts.append(factGrid);main.append(facts);
    const official=el("section","hub-panel");official.append(el("span","muted","GO TO THE SOURCE"),el("h2","","Official links"));
    const officialLink=safeUrl(game.official_url);
    if(officialLink){const a=el("a","hub-official-link","Official game website ↗");a.href=officialLink;a.target="_blank";a.rel="noopener noreferrer";official.append(a);}
    else official.append(el("p","hub-muted-copy","An official website link has not been verified yet."));
    official.append(el("p","hub-source-note","Release details and platform availability can vary by region, edition and storefront. Check the publisher's page before purchasing."));
    const sourceLink=safeUrl(game.source_url);
    if(sourceLink){const source=el("a","hub-official-link","Release date reference ↗");source.href=sourceLink;source.target="_blank";source.rel="noopener noreferrer";official.append(source);}
    main.append(official);
    const ratingPanel=el("section","hub-panel hub-rating-panel");
    ratingPanel.append(el("span","muted","THE VIZ SAGA COMMUNITY"),el("h2","","Player reactions"),el("p","hub-muted-copy","Choose the emoji that best describes your experience. One reaction per account; you can change it later."));
    const summary=el("div","hub-rating-summary"),summaryLine=el("strong","hub-rating-total","No ratings yet");summary.append(summaryLine);
    const reactionButtons=el("div","hub-reaction-grid");
    const {data:userData}=await db.auth.getUser();const currentUser=userData?.user||null;let myReaction=null;
    const libraryPanel=el("section","hub-panel hub-game-library-panel");
    libraryPanel.append(el("span","muted","YOUR VIZ ID"),el("h2","","Your game library"),el("p","hub-muted-copy","Save this title to your personal collection and track your progress."));
    if(currentUser){
      const {data:libraryEntry,error:libraryError}=await db.from("user_game_library").select("id,status").eq("game_id",game.id).eq("user_id",currentUser.id).maybeSingle();
      if(libraryError)throw libraryError;
      const statusSelect=el("select","hub-library-status");
      [["wishlist","Wishlist"],["playing","Currently playing"],["completed","Completed"],["dropped","Dropped"]].forEach(([value,label])=>{const option=el("option","",label);option.value=value;statusSelect.append(option);});
      statusSelect.value=libraryEntry?.status||"wishlist";
      const saveLibrary=el("button","hub-library-save",libraryEntry?"UPDATE MY LIBRARY":"＋ ADD TO MY LIBRARY");saveLibrary.type="button";
      const libraryMessage=el("p","hub-library-message");libraryMessage.setAttribute("aria-live","polite");
      saveLibrary.addEventListener("click",async()=>{
        saveLibrary.disabled=true;libraryMessage.textContent="Saving to your VIZ ID...";
        const payload={user_id:currentUser.id,game_id:game.id,status:statusSelect.value,updated_at:new Date().toISOString()};
        const result=libraryEntry
          ?await db.from("user_game_library").update({status:payload.status,updated_at:payload.updated_at}).eq("id",libraryEntry.id).eq("user_id",currentUser.id)
          :await db.from("user_game_library").insert(payload);
        saveLibrary.disabled=false;
        if(result.error){libraryMessage.textContent=result.error.code==="23505"?"This game is already in your library. Open your profile to update it.":"Could not save this game. Please try again.";return;}
        saveLibrary.textContent="SAVED TO MY LIBRARY";saveLibrary.disabled=true;
        libraryMessage.textContent="Your game status has been saved.";
        const profileLink=el("a","hub-official-link","View my VIZ ID library →");profileLink.href="profile.html";
        if(!libraryPanel.querySelector("a"))libraryPanel.append(profileLink);
      });
      libraryPanel.append(statusSelect,saveLibrary,libraryMessage);
      if(libraryEntry){const profileLink=el("a","hub-official-link","Manage in my VIZ ID →");profileLink.href="profile.html";libraryPanel.append(profileLink);}
    }else{
      const signIn=el("a","hub-official-link","Sign in to save this game →");signIn.href="login.html";libraryPanel.append(signIn);
    }
    side.append(libraryPanel);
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
    if(studio){const panel=el("section","hub-panel");panel.append(el("span","muted","THE DEVELOPER"),companyIdentity(studio.name,"hub-profile-company"),el("p","hub-muted-copy",studio.overview));const a=el("a","hub-official-link","Explore studio history →");a.href="studio.html?slug="+encodeURIComponent(studio.slug);panel.append(a);side.append(panel);}
    layout.append(main,side);target.append(layout);await refreshRatingSummary(game.id,summaryLine,summary);
  }
  async function renderStudios() {
    const [{data:studios,error:studioError},{data:gameRows,error:gameError}]=await Promise.all([
      db.from("game_studios").select("*,studio_people(name,role)").order("name"),
      db.from("games").select("publisher,developer_studio_id")
    ]);
    if(studioError)throw studioError;if(gameError)throw gameError;
    const companies=new Map();
    (studios||[]).forEach(studio=>companies.set(studio.name,{name:studio.name,studio,developerCount:(gameRows||[]).filter(g=>g.developer_studio_id===studio.id).length,publisherCount:0}));
    (gameRows||[]).forEach(game=>{
      if(!game.publisher)return;
      if(!companies.has(game.publisher))companies.set(game.publisher,{name:game.publisher,studio:null,developerCount:0,publisherCount:0});
      companies.get(game.publisher).publisherCount++;
    });
    const list=[...companies.values()].sort((a,b)=>a.name.localeCompare(b.name));
    const grid=$("#studioGrid");grid.replaceChildren();
    list.forEach(company=>{
      const studio=company.studio,card=el("article","hub-studio-card"),top=el("div","hub-studio-mark"),body=el("div","hub-studio-body");
      top.append(companyIdentity(company.name,"hub-studio-brand"));
      body.append(el("h3","",company.name),el("p","",studio?.overview||("Publisher of "+company.publisherCount+" game"+(company.publisherCount===1?"":"s")+" in the VIZ SAGA catalogue.")));
      const roles=[company.developerCount?"Developer":null,company.publisherCount?"Publisher":null].filter(Boolean);
      const totalGames=Math.max(company.developerCount,company.publisherCount);
      body.append(el("small","hub-studio-meta",roles.join(" · ")+" · "+totalGames+" catalogue game"+(totalGames===1?"":"s")));
      const people=(studio?.studio_people||[]).slice(0,2).map(p=>p.name).join(" · ");if(people)body.append(el("small","hub-studio-people","Key people: "+people));
      if(studio?.slug){const a=el("a","hub-card-link","View studio profile →");a.href="studio.html?slug="+encodeURIComponent(studio.slug);body.append(a);}
      card.append(top,body);grid.append(card);
    });
    $("#studioCount").textContent=list.length+" companies";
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
    const hero=el("section","hub-detail-hero hub-studio-hero");hero.append(el("span","hub-kicker","VIZ SAGA STUDIO PROFILE"),companyIdentity(studio.name,"hub-profile-company"),el("h1","",studio.name),el("p","",studio.overview));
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
      if(page==="home"){await Promise.all([renderHomeFeatured(),renderHomeRecommendations()]);}
      else if(page==="games"){
        allGames=await loadGames();renderGames(allGames);
        $("#gameSearch")?.addEventListener("input",applyGameFilters);
        document.querySelectorAll("[data-filter]").forEach(button=>button.addEventListener("click",()=>{
          activeFilter=button.dataset.filter;document.querySelectorAll("[data-filter]").forEach(b=>b.classList.toggle("active",b===button));applyGameFilters();
        }));
        document.querySelectorAll("[data-publisher]").forEach(button=>button.addEventListener("click",()=>{
          activePublisher=button.dataset.publisher||"all";
          document.querySelectorAll("[data-publisher]").forEach(b=>b.classList.toggle("active",b===button));
          applyGameFilters();
        }));
      }else if(page==="game")await renderGameDetail();
      else if(page==="studios")await renderStudios();
      else if(page==="studio")await renderStudioDetail();
    }catch(error){
      const target=$("#gameGrid")||$("#gameDetail")||$("#studioGrid")||$("#studioDetail")||$("#homeRecommendationGames");
      if(target)target.textContent="The Game Hub is temporarily unavailable. Please refresh in a moment.";
      console.error("VIZ SAGA Game Hub:",error);
    }
  });
})();