(() => {
  const db=window.supabase.createClient("https://vndtflzenvqadfewszwc.supabase.co","sb_publishable_PbLLOewz_0N40IXYH70ANA_EPU4Ll0C");
  const $=id=>document.getElementById(id),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  let user=null,games=[],clans=[];
  const msg=s=>$("clanMessage").textContent=s;
  const node=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
  async function loadGames(){const {data,error}=await db.from("games").select("slug,title").order("title");if(error)throw error;games=data||[];["clanGame","clanGameFilter"].forEach(id=>games.forEach(g=>{const o=document.createElement("option");o.value=g.slug;o.textContent=g.title;$(id).append(o);}));}
  async function loadClans(){
    const {data,error}=await db.from("gaming_clans").select("*").order("created_at",{ascending:false}).limit(100);if(error)throw error;clans=data||[];
    const gameMap=new Map(games.map(g=>[g.slug,g.title])),ids=clans.map(c=>c.id);
    const [members,profiles]=await Promise.all([
      ids.length?db.from("gaming_clan_members").select("clan_id,user_id,status,role").in("clan_id",ids).eq("status","active"):Promise.resolve({data:[]}),
      clans.length?db.from("profiles").select("id,username,display_name").in("id",[...new Set(clans.map(c=>c.owner_id))]):Promise.resolve({data:[]})
    ]);
    if(members.error)throw members.error;const counts=new Map();(members.data||[]).forEach(m=>counts.set(m.clan_id,(counts.get(m.clan_id)||0)+1));
    const owners=new Map((profiles.data||[]).map(p=>[p.id,p]));
    clans=clans.map(c=>({...c,game_title:gameMap.get(c.game_slug)||c.game_slug,member_count:counts.get(c.id)||0,owner:owners.get(c.owner_id)}));
    renderClans();
  }
  function renderClans(){
    const term=$("clanSearch").value.trim().toLowerCase(),game=$("clanGameFilter").value;
    const visible=clans.filter(c=>(!game||c.game_slug===game)&&(c.name+" "+c.tag+" "+c.game_title+" "+c.description).toLowerCase().includes(term));
    $("clanGrid").replaceChildren();$("clanCount").textContent=visible.length+" CLANS";$("clanEmpty").hidden=visible.length>0;
    visible.forEach(c=>{
      const card=node("article","social-card"),top=node("div","social-card-top");top.append(node("span","social-pill","["+c.tag+"]"),node("span","social-tag",c.recruitment_open?"RECRUITING":"CLOSED"));
      card.append(top,node("h3","",c.name),node("p","social-byline",c.game_title+" · "+c.region+" · "+c.language),node("p","social-description",c.description||"A VIZ SAGA gaming clan."),node("div","social-meta"));
      card.lastChild.append(node("span","","👥 "+c.member_count+" members"),node("span","","Leader: "+(c.owner?.display_name||c.owner?.username||"Gamer")));
      if(user&&user.id!==c.owner_id&&c.recruitment_open){const b=node("button","social-action","Request to join");b.addEventListener("click",async()=>{b.disabled=true;const {error}=await db.from("gaming_clan_members").insert({clan_id:c.id,user_id:user.id,role:"member",status:"pending"});if(error)b.textContent=error.code==="23505"?"Already requested":"Try again";else b.textContent="Request sent";});card.append(b);}
      if(user&&user.id===c.owner_id){const b=node("button","social-action secondary","Manage clan requests");b.addEventListener("click",()=>loadRequests(c.id));card.append(b);}
      $("clanGrid").append(card);
    });
  }
  async function loadRequests(clanId){
    const box=$("clanRequests");box.replaceChildren();const {data,error}=await db.from("gaming_clan_members").select("clan_id,user_id,role,status").eq("clan_id",clanId).eq("status","pending");if(error){box.textContent=error.message;return;}if(!data?.length){box.append(node("p","muted","No pending requests for this clan."));return;}
    const ids=data.map(x=>x.user_id),{data:profiles}=await db.from("profiles").select("id,username,display_name").in("id",ids),map=new Map((profiles||[]).map(p=>[p.id,p]));
    data.forEach(m=>{const p=map.get(m.user_id)||{},row=node("div","social-list-row","@"+(p.username||"gamer")+" requested to join");const b=node("button","social-mini","Approve");b.addEventListener("click",async()=>{b.disabled=true;const {error}=await db.from("gaming_clan_members").update({status:"active"}).eq("clan_id",clanId).eq("user_id",m.user_id);if(error){b.disabled=false;b.textContent="Retry";}else row.remove();});const d=node("button","social-mini danger","Decline");d.addEventListener("click",async()=>{d.disabled=true;const {error}=await db.from("gaming_clan_members").delete().eq("clan_id",clanId).eq("user_id",m.user_id);if(error){d.disabled=false;d.textContent="Retry";}else row.remove();});row.append(b,d);box.append(row);});
  }
  $("clanForm").addEventListener("submit",async e=>{
    e.preventDefault();if(!user){msg("Please log in to create a clan.");return;}
    $("clanSubmit").disabled=true;msg("Creating your clan…");
    const payload={name:$("clanName").value.trim(),tag:$("clanTag").value.trim().toUpperCase(),game_slug:$("clanGame").value,region:$("clanRegion").value.trim(),language:$("clanLanguage").value.trim(),description:$("clanDescription").value.trim(),owner_id:user.id};
    const {data,error}=await db.from("gaming_clans").insert(payload).select("id").single();
    if(error){$("clanSubmit").disabled=false;msg(error.message);return;}
    const {error:memberError}=await db.from("gaming_clan_members").insert({clan_id:data.id,user_id:user.id,role:"owner",status:"active"});
    $("clanSubmit").disabled=false;if(memberError){msg("Clan created, but owner membership could not be added. Contact support before creating another clan.");return;}
    msg("Your clan is live. You are its owner.");$("clanForm").reset();$("clanRegion").value="India";$("clanLanguage").value="English";await loadClans();
  });
  $("clanSearch").addEventListener("input",renderClans);$("clanGameFilter").addEventListener("change",renderClans);
  async function init(){try{const auth=await db.auth.getUser();user=auth.data.user;await loadGames();await loadClans();}catch(e){$("clanGrid").textContent="Could not load clans. "+e.message;}}
  init();
})();