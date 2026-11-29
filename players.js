const playersDB=window.supabase.createClient("https://vndtflzenvqadfewszwc.supabase.co","sb_publishable_PbLLOewz_0N40IXYH70ANA_EPU4Ll0C");
const grid=document.getElementById("playersGrid"),message=document.getElementById("playersMessage"),search=document.getElementById("playerSearch");
let allPlayers=[],currentUser=null,followingIds=new Set();
async function loadPlayers(){
 message.textContent="Loading gamers...";
 try{
  const {data:authData}=await playersDB.auth.getUser();currentUser=authData.user||null;
  const {data:profiles,error}=await playersDB.from("profiles").select("id,username,display_name,bio,favorite_game,platform,gaming_style,xp,avatar_url").order("created_at",{ascending:false}).limit(100);
  if(error)throw error;allPlayers=profiles||[];
  followingIds=new Set();
  if(currentUser){
   const {data:follows,error:followError}=await playersDB.from("user_follows").select("following_id").eq("follower_id",currentUser.id).limit(500);
   if(followError)throw followError;(follows||[]).forEach(row=>followingIds.add(row.following_id));
  }
  displayPlayers(allPlayers);
 }catch(error){message.textContent="Could not load players. Please refresh and try again.";console.error("VIZ SAGA player directory:",error);}
}
function displayPlayers(players){
 grid.replaceChildren();message.textContent=players.length+" gamer(s) found.";
 if(!players.length){message.textContent="No gamers match that search yet.";return;}
 players.forEach(player=>{
  const card=document.createElement("article");card.className="gamer-card";
  const avatar=document.createElement("div");avatar.className="gamer-avatar";
  if(player.avatar_url&&/^https:\/\//i.test(player.avatar_url)){const img=document.createElement("img");img.src=player.avatar_url;img.alt="";img.loading="lazy";avatar.append(img);}
  else avatar.textContent=player.avatar_url?.startsWith("preset:")?player.avatar_url.slice(7):"🎮";
  const name=document.createElement("h3");name.textContent=player.display_name||"Gamer";
  const username=document.createElement("p");username.textContent="@"+(player.username||"gamer");
  const game=document.createElement("p");game.textContent="Game: "+(player.favorite_game||"Not selected");
  const platform=document.createElement("p");platform.textContent="Platform: "+(player.platform||"Not selected");
  const actions=document.createElement("div");actions.className="gamer-actions";
  const view=document.createElement("a");view.className="view-player";view.href="player.html?id="+encodeURIComponent(player.id);view.textContent="View Profile";
  const follow=document.createElement("button");follow.className="follow-player";
  const isSelf=currentUser&&currentUser.id===player.id;follow.textContent=isSelf?"You":followingIds.has(player.id)?"Following":"Follow";follow.disabled=!!isSelf;
  follow.addEventListener("click",()=>toggleFollow(player.id,follow));
  actions.append(view,follow);card.append(avatar,name,username,game,platform,actions);grid.append(card);
 });
}
async function toggleFollow(targetId,button){
 if(!currentUser){window.location.href="login.html";return;}button.disabled=true;
 try{
  if(followingIds.has(targetId)){
   const {error}=await playersDB.from("user_follows").delete().eq("follower_id",currentUser.id).eq("following_id",targetId);if(error)throw error;
   followingIds.delete(targetId);button.textContent="Follow";
  }else{
   const {error}=await playersDB.from("user_follows").insert({follower_id:currentUser.id,following_id:targetId});if(error)throw error;
   followingIds.add(targetId);button.textContent="Following";
  }
 }catch(error){alert(error.message||"Could not update your follow.");}
 finally{button.disabled=false;}
}
search.addEventListener("input",()=>{const term=search.value.trim().toLowerCase();displayPlayers(allPlayers.filter(p=>[p.username,p.display_name,p.favorite_game].some(v=>(v||"").toLowerCase().includes(term))));});
loadPlayers();