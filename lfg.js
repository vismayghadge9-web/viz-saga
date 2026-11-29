(() => {
  const db=window.supabase.createClient("https://vndtflzenvqadfewszwc.supabase.co","sb_publishable_PbLLOewz_0N40IXYH70ANA_EPU4Ll0C");
  const $=id=>document.getElementById(id);
  const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  let user=null, games=[], posts=[];
  const msg=(s)=>$("lfgMessage").textContent=s;
  function node(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;}
  async function loadGames(){
    const {data,error}=await db.from("games").select("slug,title").order("title");
    if(error)throw error;games=data||[];
    ["lfgGame","lfgGameFilter"].forEach(id=>{const el=$(id);games.forEach(g=>{const o=document.createElement("option");o.value=g.slug;o.textContent=g.title;el.append(o);});});
  }
  function renderPosts(){
    const term=$("lfgSearch").value.trim().toLowerCase(),game=$("lfgGameFilter").value,style=$("lfgStyleFilter").value;
    const visible=posts.filter(p=>(!game||p.game_slug===game)&&(!style||p.play_style===style)&&((p.title+" "+p.description+" "+p.game_title+" "+p.display_name+" "+p.username).toLowerCase().includes(term)));
    $("lfgGrid").replaceChildren();$("lfgCount").textContent=visible.length+" OPEN POSTS";$("lfgEmpty").hidden=visible.length>0;
    visible.forEach(p=>{
      const card=node("article","social-card"),top=node("div","social-card-top"),tag=node("span","social-pill",p.game_title),styleTag=node("span","social-tag",p.play_style);
      top.append(tag,styleTag);const h=node("h3","",p.title),owner=node("p","social-byline","by "+(p.display_name||p.username||"VIZ Gamer")+" · @"+(p.username||"gamer"));
      const meta=node("div","social-meta");[p.platform,p.region,p.language,p.preferred_role+" role",p.skill_level+" skill",p.team_size+" players"].forEach(x=>meta.append(node("span","",x)));
      const desc=node("p","social-description",p.description||"No extra details provided.");card.append(top,h,owner,meta,desc);
      if(p.contact_link){const a=node("a","social-contact","Community invite ↗");a.href=p.contact_link;a.target="_blank";a.rel="noopener noreferrer";card.append(a);}
      if(user&&user.id!==p.user_id&&p.status==="open"){const b=node("button","social-action","Request to join");b.addEventListener("click",async()=>{b.disabled=true;const {error}=await db.from("lfg_join_requests").insert({post_id:p.id,requester_id:user.id,message:"I'd like to join your team."});if(error)b.textContent=error.code==="23505"?"Request already sent":"Try again";else b.textContent="Request sent";});card.append(b);}
      if(user&&user.id===p.user_id){const b=node("button","social-action secondary","Close post");b.addEventListener("click",async()=>{b.disabled=true;const {error}=await db.from("lfg_posts").update({status:"closed"}).eq("id",p.id);if(error){b.disabled=false;b.textContent="Could not close";}else{p.status="closed";posts=posts.filter(x=>x.id!==p.id);renderPosts();}});card.append(b);}
      $("lfgGrid").append(card);
    });
  }
  async function loadPosts(){
    const {data,error}=await db.from("lfg_posts").select("*").eq("status","open").gt("expires_at",new Date().toISOString()).order("created_at",{ascending:false}).limit(100);
    if(error)throw error;posts=data||[];
    const ids=[...new Set(posts.map(p=>p.user_id))];
    const [profiles,gamesBySlug]=await Promise.all([
      ids.length?db.from("profiles").select("id,username,display_name").in("id",ids):Promise.resolve({data:[]}),
      Promise.resolve(new Map(games.map(g=>[g.slug,g.title])))
    ]);
    const map=new Map((profiles.data||[]).map(p=>[p.id,p]));
    posts=posts.map(p=>({...p,...map.get(p.user_id),game_title:gamesBySlug.get(p.game_slug)||p.game_slug}));
    renderPosts();
  }
  async function loadIncoming(){
    const box=$("lfgIncoming");box.replaceChildren();
    if(!user){box.append(node("p","muted","Sign in to review requests on your posts."));return;}
    const {data:own,error}=await db.from("lfg_posts").select("id,title").eq("user_id",user.id);
    if(error)throw error;const ids=(own||[]).map(p=>p.id);
    if(!ids.length){box.append(node("p","muted","Your posts have no incoming requests yet."));return;}
    const {data:reqs,error:e}=await db.from("lfg_join_requests").select("*").in("post_id",ids).eq("status","pending").order("created_at",{ascending:false});
    if(e)throw e;if(!reqs?.length){box.append(node("p","muted","No pending requests right now."));return;}
    const userIds=[...new Set(reqs.map(r=>r.requester_id))], prof=await db.from("profiles").select("id,username,display_name").in("id",userIds), users=new Map((prof.data||[]).map(p=>[p.id,p]));
    reqs.forEach(r=>{const row=node("div","social-list-row"),p=users.get(r.requester_id)||{},post=own.find(x=>x.id===r.post_id);row.append(node("div","","@"+(p.username||"gamer")+" wants to join "+(post?.title||"your team")));["accepted","declined"].forEach(status=>{const b=node("button","social-mini",status==="accepted"?"Accept":"Decline");b.addEventListener("click",async()=>{b.disabled=true;const {error}=await db.from("lfg_join_requests").update({status}).eq("id",r.id);if(error){b.disabled=false;b.textContent="Retry";}else row.remove();});row.append(b);});box.append(row);});
  }
  $("lfgForm").addEventListener("submit",async e=>{
    e.preventDefault();if(!user){msg("Please log in to publish a teammate request.");return;}
    const game=$("lfgGame").value;if(!game){msg("Choose a game first.");return;}
    const contact=$("lfgContact").value.trim();if(contact&&!/^https:\/\//i.test(contact)){msg("Invite links must begin with https://");return;}
    $("lfgSubmit").disabled=true;msg("Publishing your request…");
    const {error}=await db.from("lfg_posts").insert({user_id:user.id,game_slug:game,title:$("lfgTitle").value.trim(),platform:$("lfgPlatform").value,play_style:$("lfgStyle").value,preferred_role:$("lfgRole").value.trim()||"Any",skill_level:$("lfgSkill").value,language:$("lfgLanguage").value.trim(),region:$("lfgRegion").value.trim(),team_size:Number($("lfgSize").value),description:$("lfgDescription").value.trim(),contact_link:contact||null});
    $("lfgSubmit").disabled=false;if(error){msg(error.message);return;}msg("Your teammate request is live for 7 days.");$("lfgForm").reset();$("lfgLanguage").value="English";$("lfgRegion").value="India";await loadPosts();
  });
  ["lfgSearch","lfgGameFilter","lfgStyleFilter"].forEach(id=>$(id).addEventListener(id==="lfgSearch"?"input":"change",renderPosts));
  async function init(){try{const auth=await db.auth.getUser();user=auth.data.user;await loadGames();await Promise.all([loadPosts(),loadIncoming()]);}catch(e){$("lfgGrid").textContent="Could not load teammate listings. "+e.message;}}
  init();
})();