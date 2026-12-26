const playersDB=window.supabase.createClient("https://vndtflzenvqadfewszwc.supabase.co","sb_publishable_PbLLOewz_0N40IXYH70ANA_EPU4Ll0C");
const grid=document.getElementById("playersGrid"),message=document.getElementById("playersMessage"),search=document.getElementById("playerSearch");
const platformFilter=document.getElementById("playerPlatform"),sortSelect=document.getElementById("playerSort"),emptyState=document.getElementById("playersEmpty");
let allPlayers=[],currentUser=null,followingIds=new Set();
async function loadPlayers(){
 message.textContent="Loading gamers...";
 try{
  const {data:authData}=await playersDB.auth.getUser();currentUser=authData.user||null;
  const {data:profiles,error}=await playersDB.from("profiles").select("id,username,display_name,bio,favorite_game,platform,gaming_style,xp,avatar_url,created_at").order("created_at",{ascending:false}).limit(100);
  if(error)throw error;allPlayers=profiles||[];
  followingIds=new Set();
  if(currentUser){
   const {data:follows,error:followError}=await playersDB.from("user_follows").select("following_id").eq("follower_id",currentUser.id).limit(500);
   if(followError)throw followError;(follows||[]).forEach(row=>followingIds.add(row.following_id));
  }
  populatePlatforms();displayPlayers(allPlayers);
 }catch(error){message.textContent="Could not load players. Please refresh and try again.";console.error("VIZ SAGA player directory:",error);}
}
function populatePlatforms(){
 const values=[...new Set(allPlayers.map(p=>(p.platform||"").trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
 values.forEach(value=>{const option=document.createElement("option");option.value=value;option.textContent=value;platformFilter.append(option);});
}
function displayPlayers(players){
 grid.replaceChildren();message.textContent=players.length+" player"+(players.length===1?"":"s")+" found";
 if(emptyState)emptyState.hidden=players.length!==0;
 players.forEach(player=>{
  const card=document.createElement("article");card.className="gamer-card";
  const head=document.createElement("div");head.className="gamer-card-head";
  const avatar=document.createElement("div");avatar.className="gamer-avatar";
  if(player.avatar_url&&/^https:\/\//i.test(player.avatar_url)){const img=document.createElement("img");img.src=player.avatar_url;img.alt="";img.loading="lazy";avatar.append(img);}
  else avatar.textContent=player.avatar_url?.startsWith("preset:")?player.avatar_url.slice(7):"🎮";
  const identity=document.createElement("div");identity.className="gamer-identity";
  const name=document.createElement("h3");name.textContent=player.display_name||"Gamer";
  const username=document.createElement("p");username.textContent="@"+(player.username||"gamer");
  identity.append(name,username);
  const xp=document.createElement("span");xp.className="gamer-xp";xp.textContent=(Number(player.xp)||0).toLocaleString()+" XP";
  head.append(avatar,identity,xp);
  const divider=document.createElement("div");divider.className="gamer-card-divider";
  const meta=document.createElement("div");meta.className="gamer-meta";
  const addMeta=(label,value)=>{const row=document.createElement("div");row.className="gamer-meta-row";const key=document.createElement("span");key.textContent=label;const val=document.createElement("strong");val.textContent=value||"Not set";row.append(key,val);meta.append(row);};
  addMeta("FAVOURITE GAME",player.favorite_game||"Not selected");addMeta("PLATFORM",player.platform||"Not selected");
  const actions=document.createElement("div");actions.className="gamer-actions";
  const view=document.createElement("a");view.className="view-player";view.href="player.html?id="+encodeURIComponent(player.id);view.textContent="VIEW VIZ ID";
  const follow=document.createElement("button");follow.className="follow-player";
  const isSelf=currentUser&&currentUser.id===player.id;follow.textContent=isSelf?"YOU":followingIds.has(player.id)?"FOLLOWING":"+ FOLLOW";follow.disabled=!!isSelf;
  follow.addEventListener("click",()=>toggleFollow(player.id,follow));
  actions.append(view,follow);card.append(head,divider,meta);
  if(player.gaming_style){const style=document.createElement("span");style.className="gamer-style-tag";style.textContent=player.gaming_style;card.append(style);}
  card.append(actions);grid.append(card);
 });
}
function applyFilters(){
 const term=(search.value||"").trim().toLowerCase(),platform=platformFilter.value,sort=sortSelect.value;
 let filtered=allPlayers.filter(p=>[p.username,p.display_name,p.favorite_game,p.platform,p.gaming_style].some(v=>(v||"").toLowerCase().includes(term))&&(platform==="all"||p.platform===platform));
 if(sort==="xp")filtered.sort((a,b)=>(Number(b.xp)||0)-(Number(a.xp)||0));
 else if(sort==="name")filtered.sort((a,b)=>(a.display_name||a.username||"").localeCompare(b.display_name||b.username||""));
 else filtered.sort((a,b)=>new Date(b.created_at||0)-new Date(a.created_at||0));
 displayPlayers(filtered);
}
async function toggleFollow(targetId,button){
 if(!currentUser){window.location.href="login.html";return;}button.disabled=true;
 try{
  if(followingIds.has(targetId)){
   const {error}=await playersDB.from("user_follows").delete().eq("follower_id",currentUser.id).eq("following_id",targetId);if(error)throw error;
   followingIds.delete(targetId);button.textContent="+ FOLLOW";
  }else{
   const {error}=await playersDB.from("user_follows").insert({follower_id:currentUser.id,following_id:targetId});if(error)throw error;
   followingIds.add(targetId);button.textContent="FOLLOWING";
  }
 }catch(error){alert(error.message||"Could not update your follow.");}
 finally{button.disabled=!!(currentUser&&currentUser.id===targetId);}
}
search.addEventListener("input",applyFilters);platformFilter.addEventListener("change",applyFilters);sortSelect.addEventListener("change",applyFilters);
document.addEventListener("keydown",event=>{if(event.key==="/"&&!/input|textarea|select/i.test(document.activeElement?.tagName||"")){event.preventDefault();search.focus();}});
loadPlayers();
