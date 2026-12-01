(() => {
  "use strict";
  const SUPABASE_URL = "https://vndtflzenvqadfewszwc.supabase.co";
  const SUPABASE_KEY = "sb_publishable_PbLLOewz_0N40IXYH70ANA_EPU4Ll0C";
  const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  const $ = id => document.getElementById(id);
  const MAX_FILES = 5, MAX_IMAGE = 8 * 1024 * 1024, MAX_VIDEO = 30 * 1024 * 1024;
  const MIME_EXT = {"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/gif":"gif","video/mp4":"mp4","video/webm":"webm"};
  const REACTIONS = [["like","👍"],["gg","🎮"],["fire","🔥"],["laugh","😂"]];
  let user = null, selectedFiles = [], gameCommunities = [], activeGameSlug = null, feedSort = "latest", favoriteGame = "", libraryGameInterests = [], followedAuthorIds = new Set(), communityIsBanned = false, activeBanId = null, discoveryCategoryFilter = "all";
  const discoveryFeedback = { hiddenPostIds: new Set(), boostedGameSlugs: new Map() };
  const el = (tag, cls, value) => { const n=document.createElement(tag); if(cls)n.className=cls; if(value!==undefined)n.textContent=value; return n; };
  const initials = value => String(value||"VS").trim().split(/\s+/).slice(0,2).map(x=>x[0]||"").join("").toUpperCase();
  const safeUrl = value => { try { const u=new URL(value); return u.protocol==="https:"?u.href:""; } catch { return ""; } };
  const dateLabel = value => new Date(value).toLocaleString(undefined,{day:"numeric",month:"short",year:"numeric",hour:"numeric",minute:"2-digit"});
  const status = message => { $("communityPostStatus").textContent=message; };

  let previewObjectUrls=[];
  function renderSelectedFiles() {
    const box=$("communityMediaPreview");
    previewObjectUrls.forEach(url=>URL.revokeObjectURL(url));
    previewObjectUrls=[];
    box.replaceChildren();
    selectedFiles.forEach((file,index)=>{
      const item=el("div","community-preview-item");
      let media;
      if(file.type.startsWith("image/")){media=el("img");media.alt=file.name;media.src=URL.createObjectURL(file);previewObjectUrls.push(media.src);}
      else {media=el("video");media.src=URL.createObjectURL(file);previewObjectUrls.push(media.src);media.muted=true;media.playsInline=true;}
      const remove=el("button","","×");remove.type="button";remove.setAttribute("aria-label","Remove "+file.name);
      remove.addEventListener("click",()=>{selectedFiles.splice(index,1);renderSelectedFiles();});
      item.append(media,remove);box.append(item);
    });
  }
  $("communityMediaInput").addEventListener("change",event=>{
    const incoming=[...event.target.files];event.target.value="";
    if(selectedFiles.length+incoming.length>MAX_FILES){status("You can attach up to 5 files to one post.");return;}
    for(const file of incoming){
      if(!MIME_EXT[file.type]){status("Unsupported file. Use JPG, PNG, WEBP, GIF, MP4 or WEBM.");continue;}
      const limit=file.type.startsWith("video/")?MAX_VIDEO:MAX_IMAGE;
      if(file.size>limit){status(file.name+" is too large for the selected media type.");continue;}
      selectedFiles.push(file);
    }
    renderSelectedFiles();
  });
  $("communityPostBody").addEventListener("input",()=>{$("communityCharCount").textContent=$("communityPostBody").value.length+" / 3000";});

  async function loadIdentity(){
    const {data:{session}}=await db.auth.getSession();user=session?.user||null;
    const form=$("communityPostForm");
    if(!user){const note=el("p","community-status","Log in with your VIZ ID to publish a discussion, comment or share media.");form.querySelector("textarea").disabled=true;form.querySelectorAll("input,button,label").forEach(n=>{n.disabled=true;});form.append(note);return;}
    const [profileResult, followsResult, libraryResult] = await Promise.all([
      db.from("profiles").select("favorite_game").eq("id",user.id).maybeSingle(),
      db.from("user_follows").select("following_id").eq("follower_id",user.id),
      db.from("user_game_library").select("status,games(title,genres)").eq("user_id",user.id).in("status",["playing","wishlist","completed"]).limit(100)
    ]);
    favoriteGame = String(profileResult.data?.favorite_game || "").trim().toLowerCase();
    followedAuthorIds = new Set((followsResult.data || []).map(row => row.following_id).filter(Boolean));
    libraryGameInterests = (libraryResult.data || []).flatMap(row => {
      const game = Array.isArray(row.games) ? row.games[0] : row.games;
      if (!game?.title) return [];
      const weight = row.status === "playing" ? 5 : row.status === "wishlist" ? 3.5 : 1.5;
      return [{ term: game.title, weight }, ...(game.genres || []).map(genre => ({ term: genre, weight: Math.min(2, weight * 0.35) }))];
    });
    const {data:banRows,error:banError}=await db.rpc("get_my_community_ban");
    const activeBan=!banError?(Array.isArray(banRows)?banRows[0]:banRows):null;
    if(activeBan){
      communityIsBanned=true;activeBanId=activeBan.ban_id;
      const panel=$("communityBanPanel");panel.hidden=false;
      const expiry=activeBan.expires_at?" until "+dateLabel(activeBan.expires_at):" (no expiry is currently set)";
      $("communityBanDetails").textContent="Reason: "+activeBan.reason+". This restriction applies to creating posts, comments, reactions and media uploads"+expiry+". You can still browse public posts and submit an appeal.";
      $("communityPostForm").querySelectorAll("textarea,input,button").forEach(control=>control.disabled=true);
      $("communityPostForm").querySelector(".community-upload-button")?.setAttribute("aria-disabled","true");
      const {data:appeals}=await db.from("community_ban_appeals").select("id,status,appeal_response,created_at,reviewed_at").eq("ban_id",activeBanId).eq("appellant_id",user.id).order("created_at",{ascending:false}).limit(1);
      if(appeals?.[0]?.status==="pending"){
        $("communityAppealForm").hidden=true;
        $("communityAppealStatus").textContent="Your appeal is awaiting moderator review.";
      }else if(appeals?.[0]?.status==="rejected"){
        $("communityAppealStatus").textContent="Your previous appeal was reviewed and not accepted. "+(appeals[0].appeal_response||"You may submit a new appeal with additional information.");
      }
    }
  }
  async function getProfiles(ids){
    const unique=[...new Set(ids.filter(Boolean))];if(!unique.length)return new Map();
    const {data,error}=await db.from("profiles").select("id,username,display_name,avatar_url").in("id",unique);
    if(error)throw error;return new Map((data||[]).map(p=>[p.id,p]));
  }
  function addAvatar(parent,profile){
    const avatar=el("div","community-avatar");
    const url=safeUrl(profile?.avatar_url);
    if(url){const img=el("img");img.src=url;img.alt="";img.loading="lazy";img.onerror=()=>{img.remove();avatar.textContent=initials(profile?.display_name||profile?.username);};avatar.append(img);}
    else avatar.textContent=initials(profile?.display_name||profile?.username);
    parent.append(avatar);
  }
  async function signedMedia(media){
    const paths=media.map(m=>m.object_path);
    if(!paths.length)return [];
    const {data,error}=await db.storage.from("community-media").createSignedUrls(paths,3600);
    if(error)throw error;
    return media.map((m,i)=>({...m,url:safeUrl(data?.[i]?.signedUrl||data?.[i]?.signedURL)})).filter(m=>m.url);
  }

  function resolveGameSlug(value) {
    const clean = String(value || "").trim().toLowerCase();
    const found = gameCommunities.find(g => g.slug === clean || g.name.toLowerCase() === clean);
    return found ? found.slug : null;
  }
  async function loadGameCommunities() {
    const {data,error} = await db.from("community_games").select("slug,name,description,category,is_featured").order("is_featured",{ascending:false}).order("name");
    if (error) { $("communityGameList").replaceChildren(el("p","community-empty","Game communities are temporarily unavailable.")); return; }
    gameCommunities = data || [];
    $("communityCount").textContent = gameCommunities.length + " communities";
    const datalist = $("communityGameOptions"); datalist.replaceChildren();
    gameCommunities.forEach(g => { const option=el("option"); option.value=g.name; datalist.append(option); });
    const list=$("communityGameList"); list.replaceChildren();
    const all=el("button","community-game-chip"+(!activeGameSlug?" active":""),"All games");
    all.type="button"; all.addEventListener("click",()=>selectCommunity(null)); list.append(all);
    gameCommunities.forEach(g => {
      const button=el("button","community-game-chip"+(activeGameSlug===g.slug?" active":""),g.name);
      button.type="button"; button.title=g.description; button.addEventListener("click",()=>selectCommunity(g.slug)); list.append(button);
    });
  }
  async function selectCommunity(slug) {
    activeGameSlug=slug;
    await loadGameCommunities();
    await loadFeed();
  }
  function bindFeedSort() {
    document.querySelectorAll("[data-feed-sort]").forEach(button => button.addEventListener("click",async()=>{
      feedSort=button.dataset.feedSort;
      document.querySelectorAll("[data-feed-sort]").forEach(b=>b.classList.toggle("active",b===button));
      await loadFeed();
    }));
  }
  function discoveryReason(post, communities, reactions, comments) {
    if (followedAuthorIds.has(post.author_id)) return "From a creator you follow";
    const game = communities.find(item => item.slug === post.game_slug);
    const terms = [game?.name, post.game_tag, post.game_slug].filter(Boolean).map(value => String(value).toLowerCase());
    const favorite = favoriteGame.toLowerCase();
    if (favorite && terms.some(term => term.includes(favorite) || favorite.includes(term))) return "Matches your favourite game";
    const libraryMatch = libraryGameInterests.find(interest => {
      const term = String(interest.term || "").toLowerCase();
      return term && terms.some(candidate => candidate.includes(term) || term.includes(candidate));
    });
    if (libraryMatch) return "Related to your gaming library";
    const ageHours = Math.max(0, (Date.now() - new Date(post.created_at).getTime()) / 3600000);
    if (ageHours < 12) return "A fresh community moment";
    const engagement = (reactions.get(post.id) || 0) + (comments.get(post.id) || 0) * 2;
    if (engagement >= 3) return "Getting attention in the community";
    return "A mix of gaming conversations";
  }

  function renderDiscoveryHub(posts, communities, reactionCounts, commentCounts, profiles) {
    const hub=$("communityDiscoveryHub");
    if(!hub)return;
    hub.replaceChildren();
    const heading=el("div","community-discovery-hub-heading");
    heading.append(el("span","muted","NEXUS DISCOVERY"),el("h2","","Explore beyond your usual feed"),el("p","","Explore by gaming interest, see active spaces and find emerging creators."));
    hub.append(heading);
    const categories=[...new Set(communities.map(item=>String(item.category||"").trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
    if(categories.length){
      const chips=el("div","community-discovery-category-chips");
      const options=[{value:"all",label:"All interests"},...categories.map(value=>({value,label:value}))];
      options.forEach(option=>{
        const button=el("button","community-discovery-category"+(discoveryCategoryFilter===option.value?" active":""),option.label);
        button.type="button";
        button.setAttribute("aria-pressed",String(discoveryCategoryFilter===option.value));
        button.addEventListener("click",()=>{discoveryCategoryFilter=option.value;renderDiscoveryHub(posts,communities,reactionCounts,commentCounts,profiles);});
        chips.append(button);
      });
      hub.append(chips);
    }
    const gameStats=new Map();
    posts.forEach(post=>{
      if(!post.game_slug)return;
      const game=communities.find(item=>item.slug===post.game_slug);
      if(!game)return;
      const ageHours=Math.max(0,(Date.now()-new Date(post.created_at).getTime())/3600000);
      const activity=(reactionCounts.get(post.id)||0)+(commentCounts.get(post.id)||0)*2;
      const score=(activity+1)/Math.pow(ageHours+3,0.45);
      const current=gameStats.get(game.slug)||{game,posts:0,activity:0,score:0};
      current.posts++;current.activity+=activity;current.score+=score;
      gameStats.set(game.slug,current);
    });
    const gameGrid=el("div","community-discovery-game-grid");
    const visibleGames=[...gameStats.values()].filter(item=>discoveryCategoryFilter==="all"||item.game.category===discoveryCategoryFilter);
    const topGames=visibleGames.sort((a,b)=>b.score-a.score||b.posts-a.posts).slice(0,6);
    if(topGames.length){
      topGames.forEach(item=>{
        const button=el("button","community-discovery-game");
        button.type="button";
        button.append(el("strong","",item.game.name),el("span","",item.game.category||"Gaming community"),el("small","",item.posts+" recent discussions · "+item.activity+" interactions"));
        button.addEventListener("click",()=>{feedSort="latest";document.querySelectorAll("[data-feed-sort]").forEach(tab=>tab.classList.toggle("active",tab.dataset.feedSort==="latest"));selectCommunity(item.game.slug);});
        gameGrid.append(button);
      });
    }else gameGrid.append(el("p","community-empty",visibleGames.length?"No active discussions in this interest yet.":"No active game spaces in this category yet. Try another interest."));
    hub.append(el("h3","","Active game spaces"),gameGrid);
    if(user){
      const normalise=value=>String(value||"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
      const favourite=normalise(favoriteGame);
      const interests=libraryGameInterests.map(item=>({...item,normalised:normalise(item.term)})).filter(item=>item.normalised);
      const recommendations=communities.map(game=>{
        const name=normalise(game.name), category=normalise(game.category), description=normalise(game.description), slug=normalise(game.slug);
        let score=0, reason="";
        if(favourite && (name===favourite || name.includes(favourite) || favourite.includes(name) || slug===favourite)){
          score+=12;reason="Because this is your favourite game";
        }
        const libraryTitle=interests.find(item=>item.weight>=3 && (name===item.normalised || name.includes(item.normalised) || item.normalised.includes(name)));
        if(libraryTitle){score+=libraryTitle.weight*2;if(!reason)reason="Because you have "+libraryTitle.term+" in your library";}
        const genreMatch=interests.filter(item=>item.weight<3 && item.normalised.length>=4 && (category && (category.includes(item.normalised)||item.normalised.includes(category)) || description.includes(item.normalised))).sort((a,b)=>b.weight-a.weight)[0];
        if(genreMatch){score+=genreMatch.weight*2;if(!reason)reason="Matches the "+genreMatch.term+" interest in your library";}
        return {game,score,reason};
      }).filter(item=>item.score>0 && item.reason).sort((a,b)=>b.score-a.score||a.game.name.localeCompare(b.game.name)).slice(0,4);
      if(recommendations.length){
        const recommendationGrid=el("div","community-discovery-game-grid");
        recommendations.forEach(item=>{
          const button=el("button","community-discovery-game community-personal-game");
          button.type="button";
          button.append(el("strong","",item.game.name),el("span","",item.reason),el("small","","Explore community →"));
          button.addEventListener("click",()=>{feedSort="latest";document.querySelectorAll("[data-feed-sort]").forEach(tab=>tab.classList.toggle("active",tab.dataset.feedSort==="latest"));selectCommunity(item.game.slug);});
          recommendationGrid.append(button);
        });
        hub.append(el("h3","","Recommended for your gaming library"),recommendationGrid);
      }else{
        hub.append(el("h3","","Build your personal game picks"),el("p","community-discovery-interest-note","Add a favourite game or more titles to your gaming library to unlock recommendations here. You can still explore active game spaces above."));
      }
      const matchedCategories=categories.filter(category=>libraryGameInterests.some(interest=>String(interest.term||"").toLowerCase()===category.toLowerCase()));
      if(matchedCategories.length){
        const note=el("p","community-discovery-interest-note","Based on genres in your gaming library: "+matchedCategories.join(", "));
        hub.append(note);
      }
      const authorStats=new Map();
      posts.forEach(post=>{
        if(!post.author_id||post.author_id===user.id)return;
        const current=authorStats.get(post.author_id)||{count:0,last:0,activity:0};
        current.count++;current.last=Math.max(current.last,new Date(post.created_at).getTime());
        current.activity+=(reactionCounts.get(post.id)||0)+(commentCounts.get(post.id)||0);
        authorStats.set(post.author_id,current);
      });
      const fresh=[...authorStats.entries()].filter(([id])=>!followedAuthorIds.has(id))
        .sort((a,b)=>{
          const score=stats=>((stats.count<=2?12:0)+(stats.count<=5?4:0)+Math.min(4,stats.activity*0.2)+Math.max(0,3-(Date.now()-stats.last)/86400000));
          return score(b[1])-score(a[1])||b[1].last-a[1].last;
        }).slice(0,4);
      if(fresh.length){
        const creatorGrid=el("div","community-discovery-creator-grid");
        fresh.forEach(([id,stats])=>{
          const profile=profiles.get(id)||{}, card=el("div","community-discovery-creator");
          addAvatar(card,profile);
          const details=el("div","community-discovery-creator-details");
          details.append(el("strong","",profile.display_name||"NEXUS player"),el("small","","@"+(profile.username||"player")+" · "+stats.count+" recent posts"));
          if(stats.count<=2)details.append(el("span","community-discovery-new-creator","EMERGING CREATOR"));
          const follow=el("button","","FOLLOW");follow.type="button";
          follow.addEventListener("click",async()=>{
            follow.disabled=true;
            const {error}=await db.from("user_follows").insert({follower_id:user.id,following_id:id});
            if(error){follow.disabled=false;follow.textContent=error.code==="23505"?"FOLLOWING":"TRY AGAIN";return;}
            followedAuthorIds.add(id);await loadFeed();
          });
          card.append(details,follow);creatorGrid.append(card);
        });
        hub.append(el("h3","","Fresh voices to discover"),creatorGrid);
      }
    }
  }

  async function loadFeed(){
    const feed=$("communityFeed");feed.replaceChildren(el("div","community-empty","Loading discussions..."));
    const selected=gameCommunities.find(g=>g.slug===activeGameSlug);
    $("communityFeedTitle").textContent=(selected?selected.name+" · ":"")+(feedSort==="trending"?"Trending discussions":feedSort==="for-you"?"Picked for you":feedSort==="following"?"Following":"Latest discussions");
    const discoveryPanel=$("communityDiscoveryPanel");if(discoveryPanel)discoveryPanel.hidden=feedSort!=="for-you";
    if(feedSort==="for-you" && !user){feed.replaceChildren(el("div","community-empty","Sign in with your VIZ ID to get game and creator recommendations."));return;}
    if(feedSort==="following" && !user){feed.replaceChildren(el("div","community-empty","Sign in with your VIZ ID to see posts from creators you follow."));return;}
    if(feedSort==="following" && !followedAuthorIds.size){feed.replaceChildren(el("div","community-empty","You are not following any creators yet. Visit the Player Directory, find gamers you enjoy, and follow them to build this feed."));return;}
    let postsQuery=db.from("community_posts")
      .select("id,author_id,body,game_tag,game_slug,created_at,community_post_media(id,object_path,mime_type,media_kind)")
      .eq("status","approved");
    if(feedSort==="following") postsQuery=postsQuery.in("author_id",[...followedAuthorIds]);
    const {data:posts,error}=await postsQuery.order("created_at",{ascending:false}).limit(180);
    if(error){feed.replaceChildren(el("div","community-empty","Could not load discussions: "+error.message));return;}
    const scopedPosts=(posts||[]).filter(p=>!activeGameSlug||p.game_slug===activeGameSlug);
    if(!scopedPosts.length){const emptyMessage=feedSort==="following"?"No approved posts from the creators you follow"+(selected?" in "+selected.name:"")+" yet. Check back after they share something.":"No public discussions yet. Be the first to start a conversation — your post will appear after moderation review.";feed.replaceChildren(el("div","community-empty",emptyMessage));return;}
    const postIds=scopedPosts.map(p=>p.id), authorIds=scopedPosts.map(p=>p.author_id);
    const [profiles,commentsResult,reactionsResult,ownResult]=await Promise.all([
      getProfiles(authorIds),
      db.from("community_comments").select("id,post_id,author_id,body,created_at").in("post_id",postIds).eq("status","approved").order("created_at",{ascending:true}),
      db.from("community_reaction_totals").select("post_id,reaction,total").in("post_id",postIds),
      user?db.from("community_reactions").select("post_id,reaction").eq("user_id",user.id).in("post_id",postIds):Promise.resolve({data:[],error:null})
    ]);
    if(commentsResult.error||reactionsResult.error||ownResult.error){feed.replaceChildren(el("div","community-empty","Some discussion details could not be loaded. Please refresh."));return;}
    const comments=commentsResult.data||[], commentProfiles=await getProfiles(comments.map(c=>c.author_id));
    const reactionCounts=new Map();
    (reactionsResult.data||[]).forEach(r=>reactionCounts.set(r.post_id,(reactionCounts.get(r.post_id)||0)+Number(r.total||0)));
    const commentCounts=new Map(); comments.forEach(c=>commentCounts.set(c.post_id,(commentCounts.get(c.post_id)||0)+1));
    renderDiscoveryHub(scopedPosts,gameCommunities,reactionCounts,commentCounts,profiles);
    let displayPosts=[...scopedPosts];
    if(feedSort==="trending"){
      const cutoff=Date.now()-7*24*60*60*1000;
      displayPosts=displayPosts.filter(p=>new Date(p.created_at).getTime()>=cutoff);
      displayPosts.sort((a,b)=>{
        const score=p=>{
          const ageHours=Math.max(0,(nowForTrending-new Date(p.created_at).getTime())/3600000);
          const engagement=(reactionCounts.get(p.id)||0)+(commentCounts.get(p.id)||0)*2;
          return (engagement+1)/Math.pow(ageHours+2,0.62);
        };
        const nowForTrending=Date.now();
        return score(b)-score(a)||new Date(b.created_at)-new Date(a.created_at);
      });
    } else if(feedSort==="for-you" && user){
      const now=Date.now();
      const normalize=value=>String(value||"").trim().toLowerCase().replace(/[^a-z0-9]+/g,"");
      const preferred=normalize(favoriteGame);
      const aliases={
        gta:["gta","gtav","grandtheftauto"],
        "one-piece":["onepiece","opbr","onepiecebountyrush"],
        "call-of-duty":["callofduty","cod","warzone"],
        bgmi:["bgmi","battlegroundsmobileindia","pubgmobile"],
        "free-fire":["freefire","freefiremax"]
      };
      const score=post=>{
        const ageHours=Math.max(0,(now-new Date(post.created_at).getTime())/3600000);
        const recency=5*Math.exp(-ageHours/72);
        const game=gameCommunities.find(item=>item.slug===post.game_slug);
        const terms=[normalize(game?.name),normalize(post.game_tag),normalize(post.game_slug),...(aliases[post.game_slug]||[])].filter(Boolean);
        const favouriteMatch=preferred && terms.some(term=>term.includes(preferred)||preferred.includes(term));
        const favouriteAffinity=favouriteMatch?18:0;
        const libraryAffinity=libraryGameInterests.reduce((best,interest)=>{
          const term=normalize(interest.term);
          if(!term)return best;
          const match=terms.some(candidate=>candidate.includes(term)||term.includes(candidate));
          return match?Math.max(best,interest.weight*3):best;
        },0);
        const creatorAffinity=followedAuthorIds.has(post.author_id)?10:0;
        const engagement=Math.min(7,(reactionCounts.get(post.id)||0)*0.45+(commentCounts.get(post.id)||0)*0.9);
        const explorationBonus=libraryGameInterests.length && !favouriteMatch && !libraryAffinity ? 1.5 : 0;
        const explicitBoost=post.game_slug ? (discoveryFeedback.boostedGameSlugs.get(post.game_slug)||0) : 0;
        return favouriteAffinity+libraryAffinity+creatorAffinity+recency+engagement+explorationBonus+explicitBoost;
      };
      displayPosts.sort((a,b)=>score(b)-score(a)||new Date(b.created_at)-new Date(a.created_at));
      // Keep the first screen varied instead of letting one game dominate every slot.
      const ranked=[...displayPosts], diversified=[], deferred=[], gameCounts=new Map();
      ranked.forEach(post=>{
        const key=post.game_slug||post.game_tag||"general";
        const count=gameCounts.get(key)||0;
        if(count<3||diversified.length>=12){diversified.push(post);gameCounts.set(key,count+1);}
        else deferred.push(post);
      });
      displayPosts=diversified.concat(deferred);
    } else displayPosts.sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));

    if(feedSort==="for-you" && discoveryFeedback.hiddenPostIds.size){
      displayPosts=displayPosts.filter(post=>!discoveryFeedback.hiddenPostIds.has(post.id));
    }

    if(feedSort==="for-you" && !displayPosts.length){feed.replaceChildren(el("div","community-empty","You have hidden every recommendation in this view. Reset your feed tuning to see them again."));return;}
    const counts=new Map((reactionsResult.data||[]).map(r=>[r.post_id+":"+r.reaction,Number(r.total)]));
    const own=new Set((ownResult.data||[]).map(r=>r.post_id+":"+r.reaction));
    feed.replaceChildren();
    for(const post of displayPosts){
      const card=el("article","community-post"),head=el("div","community-post-head"),profile=profiles.get(post.author_id)||{};
      addAvatar(head,profile);
      const author=el("div","community-author");author.append(el("strong","",profile.display_name||"VIZ Gamer"),el("small","","@"+(profile.username||"player")+" · "+dateLabel(post.created_at)));
      head.append(author);
      const game=gameCommunities.find(g=>g.slug===post.game_slug);
      if(game||post.game_tag)head.append(el("span","community-game-tag",game?.name||post.game_tag));
      card.append(head);
      if(feedSort==="for-you"){const reason=discoveryReason(post,gameCommunities,reactionCounts,commentCounts);if(reason)card.append(el("p","community-recommendation-reason","✦ "+reason));}
      if(post.body)card.append(el("p","community-post-body",post.body));
      const media=await signedMedia(post.community_post_media||[]);
      if(media.length){const grid=el("div","community-post-media");media.forEach(m=>{
        if(m.media_kind==="video"){const video=el("video");video.src=m.url;video.controls=true;video.playsInline=true;video.preload="metadata";video.setAttribute("aria-label","Community gameplay video");grid.append(video);}
        else {const img=el("img");img.src=m.url;img.alt="Image shared in VIZ SAGA community";img.loading="lazy";grid.append(img);}
      });card.append(grid);}
      const actions=el("div","community-post-actions");
      REACTIONS.forEach(([key,emoji])=>{const b=el("button","community-reaction",emoji+" "+(counts.get(post.id+":"+key)||0));b.type="button";b.classList.toggle("active",own.has(post.id+":"+key));b.disabled=!user||communityIsBanned;b.title=!user?"Log in to react":communityIsBanned?"Reactions are unavailable while your community account is restricted":"React to this post";b.addEventListener("click",()=>toggleReaction(post.id,key,b));actions.append(b);});
      if(feedSort==="for-you" && user){const more=el("button","community-discovery-action","More like this");more.type="button";more.addEventListener("click",()=>{if(post.game_slug)discoveryFeedback.boostedGameSlugs.set(post.game_slug,Math.min(24,(discoveryFeedback.boostedGameSlugs.get(post.game_slug)||0)+8));loadFeed();});actions.append(more);const less=el("button","community-discovery-action","Not interested");less.type="button";less.addEventListener("click",()=>{discoveryFeedback.hiddenPostIds.add(post.id);loadFeed();});actions.append(less);}
      const report=el("button","community-report","Report");report.type="button";report.disabled=!user;report.addEventListener("click",()=>reportPost(post.id));actions.append(report);card.append(actions);
      const commentBox=el("div","community-comments");
      const postComments=comments.filter(c=>c.post_id===post.id);
      postComments.slice(-5).forEach(c=>{const p=commentProfiles.get(c.author_id)||{};const row=el("div","community-comment");row.append(el("strong","",p.display_name||"Player"),document.createTextNode(c.body),el("small","",dateLabel(c.created_at)));if(user){const flag=el("button","community-report","Report comment");flag.type="button";flag.addEventListener("click",()=>reportComment(c.id));row.append(flag);}commentBox.append(row);});
      if(user&&!communityIsBanned){const form=el("form","community-comment-form"),input=el("input");input.maxLength=1200;input.placeholder="Add a comment...";input.required=true;const button=el("button","","POST");button.type="submit";form.append(input,button);form.addEventListener("submit",async e=>{e.preventDefault();button.disabled=true;const {error}=await db.from("community_comments").insert({post_id:post.id,author_id:user.id,body:input.value.trim(),status:"pending"});button.disabled=false;if(error){alert(error.message);return;}input.value="";alert("Comment submitted for moderation. It will appear after approval.");});commentBox.append(form);}
      else commentBox.append(el("small","",communityIsBanned?"Commenting is unavailable while your community account is restricted.":"Log in to join the discussion."));
      card.append(commentBox);feed.append(card);
    }
    filterRenderedFeed();
  }
  async function toggleReaction(postId,reaction,button){
    if(!user||communityIsBanned)return;
    button.disabled=true;
    const {data:existing,error:readError}=await db.from("community_reactions").select("id").eq("post_id",postId).eq("user_id",user.id).eq("reaction",reaction).maybeSingle();
    if(readError){button.disabled=false;status(readError.message);return;}
    const result=existing?await db.from("community_reactions").delete().eq("id",existing.id):await db.from("community_reactions").insert({post_id:postId,user_id:user.id,reaction});
    if(result.error)status(result.error.message);else await loadFeed();
    button.disabled=false;
  }
async function reportComment(commentId){
    const choices=["spam","harassment","hate","sexual_content","violence","copyright","other"];
    const reason=prompt("Why are you reporting this comment? Enter one: "+choices.join(", "));
    if(!reason)return;
    const normalized=reason.trim().toLowerCase();
    if(!choices.includes(normalized)){alert("Please enter one of the listed report reasons.");return;}
    const details=prompt("Optional details (max 1000 characters):")||"";
    const {error}=await db.from("community_reports").insert({reporter_id:user.id,comment_id:commentId,reason:normalized,details:details.slice(0,1000)||null});
    alert(error?"Report could not be submitted: "+error.message:"Thank you. Your comment report has been sent to the moderation team.");
  }
  async function reportPost(postId){
    const choices=["spam","harassment","hate","sexual_content","violence","copyright","other"];
    const reason=prompt("Why are you reporting this post? Enter one: "+choices.join(", "));
    if(!reason)return;
    const normalized=reason.trim().toLowerCase();
    if(!choices.includes(normalized)){alert("Please enter one of the listed report reasons.");return;}
    const details=prompt("Optional details (max 1000 characters):")||"";
    const {error}=await db.from("community_reports").insert({reporter_id:user.id,post_id:postId,reason:normalized,details:details.slice(0,1000)||null});
    alert(error?"Report could not be submitted: "+error.message:"Thank you. Your report has been sent to the moderation team.");
  }
  $("communityPostForm").addEventListener("submit",async event=>{
    event.preventDefault();if(!user){status("Please log in with your VIZ ID first.");return;}if(communityIsBanned){status("Your account is currently restricted from creating community posts.");return;}
    const body=$("communityPostBody").value.trim(),gameTag=$("communityGameTag").value.trim();
    if(!body&&!selectedFiles.length){status("Add some text or attach at least one image or video.");return;}
    const button=$("communityPostButton");button.disabled=true;button.textContent="SUBMITTING...";
    let postId=null;const uploaded=[];
    try{
      const {data:post,error}=await db.from("community_posts").insert({author_id:user.id,body,game_tag:gameTag||null,game_slug:resolveGameSlug(gameTag),status:"pending"}).select("id").single();
      if(error)throw error;postId=post.id;
      for(const file of selectedFiles){
        const ext=MIME_EXT[file.type],path=user.id+"/"+postId+"/"+crypto.randomUUID()+"."+ext;
        const {error:uploadError}=await db.storage.from("community-media").upload(path,file,{upsert:false,contentType:file.type,cacheControl:"3600"});
        if(uploadError)throw uploadError;uploaded.push(path);
        const {error:metaError}=await db.from("community_post_media").insert({post_id:postId,uploader_id:user.id,object_path:path,mime_type:file.type,media_kind:file.type.startsWith("video/")?"video":"image",file_size:file.size});
        if(metaError)throw metaError;
      }
      $("communityPostBody").value="";$("communityGameTag").value="";selectedFiles=[];renderSelectedFiles();$("communityCharCount").textContent="0 / 3000";
      status("Your post has been submitted for review. It will appear in the public feed after approval.");
    }catch(error){
      if(uploaded.length)await db.storage.from("community-media").remove(uploaded);
      if(postId)await db.from("community_posts").delete().eq("id",postId).eq("author_id",user.id);
      status("Post could not be submitted: "+(error.message||"Please try again."));
    }finally{button.disabled=false;button.textContent="SUBMIT POST ↗";}
  });
  const feedSearch=$("communityFeedSearch");
  function filterRenderedFeed(){
    const term=String(feedSearch?.value||"").trim().toLowerCase();
    const cards=[...$("communityFeed").querySelectorAll(":scope > .community-post")];
    let visible=0;
    cards.forEach(card=>{const match=!term||card.textContent.toLowerCase().includes(term);card.hidden=!match;if(match)visible++;});
    let empty=$("communitySearchEmpty");
    if(term&&cards.length&&visible===0){
      if(!empty){empty=el("div","community-empty","No discussions match that search. Try another player, game or keyword.");empty.id="communitySearchEmpty";$("communityFeed").append(empty);}
    }else if(empty){empty.remove();}
  }
  feedSearch?.addEventListener("input",filterRenderedFeed);
  $("communityAppealForm")?.addEventListener("submit",async event=>{
    event.preventDefault();
    if(!user||!activeBanId)return;
    const button=$("communityAppealButton"),message=$("communityAppealMessage").value.trim();
    if(message.length<20){$("communityAppealStatus").textContent="Please provide at least 20 characters so moderators can review your appeal.";return;}
    button.disabled=true;button.textContent="SUBMITTING…";
    const {error}=await db.rpc("submit_community_ban_appeal",{p_ban_id:activeBanId,p_message:message});
    button.disabled=false;button.textContent="SUBMIT APPEAL";
    if(error){$("communityAppealStatus").textContent="Appeal could not be submitted: "+error.message;return;}
    $("communityAppealForm").hidden=true;
    $("communityAppealStatus").textContent="Your appeal has been submitted. The moderation team will review it.";
  });
  const forYouTab=document.querySelector('[data-feed-sort="for-you"]');
  if(forYouTab && !user){forYouTab.title="Sign in to personalise your feed";}
  const followingTab=document.querySelector('[data-feed-sort="following"]');
  if(followingTab && !user){followingTab.title="Sign in to see creators you follow";}
  $("resetDiscoveryFeedback")?.addEventListener("click",()=>{discoveryFeedback.hiddenPostIds.clear();discoveryFeedback.boostedGameSlugs.clear();loadFeed();});
  $("communityRefresh").addEventListener("click",loadFeed);
  bindFeedSort();
  (async()=>{try{await loadIdentity();await loadGameCommunities();await loadFeed();}catch(error){status(error.message||"Community could not be initialised.");}})();
})();