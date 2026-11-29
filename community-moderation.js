(() => {
"use strict";
const db=window.supabase.createClient("https://vndtflzenvqadfewszwc.supabase.co","sb_publishable_PbLLOewz_0N40IXYH70ANA_EPU4Ll0C");
const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
let user=null;
async function profiles(ids){const unique=[...new Set(ids)];if(!unique.length)return new Map();const {data,error}=await db.from("profiles").select("id,username,display_name").in("id",unique);if(error)throw error;return new Map((data||[]).map(p=>[p.id,p]));}
async function load(){
 const {data:{session}}=await db.auth.getSession();user=session?.user;
 if(!user){$("modStatus").textContent="Please log in with a moderator account."; $("pendingPosts").textContent="Access restricted.";$("pendingComments").textContent="Access restricted.";return;}
 const {data:isModerator,error:moderatorError}=await db.rpc("is_community_moderator");
 if(moderatorError||isModerator!==true){$("modStatus").textContent="Moderator access required. This queue is restricted to authorised VIZ SAGA moderators.";$("pendingPosts").textContent="Access restricted.";$("pendingComments").textContent="Access restricted.";return;}
 const [p,c,r]=await Promise.all([
  db.from("community_posts").select("id,author_id,body,game_tag,created_at,community_post_media(id,object_path,mime_type,media_kind)").eq("status","pending").neq("author_id",user.id).order("created_at").limit(100),
  db.from("community_comments").select("id,post_id,author_id,body,created_at").eq("status","pending").neq("author_id",user.id).order("created_at").limit(100)
 ]);
 if(p.error||c.error||r.error){$("modStatus").textContent="No moderator access or queue could not load. Only authorised moderators can review submissions.";$("pendingPosts").textContent="Access restricted.";$("pendingComments").textContent="Access restricted.";return;}
 const [postProfiles,commentProfiles,reportProfiles]=await Promise.all([profiles((p.data||[]).map(x=>x.author_id)),profiles((c.data||[]).map(x=>x.author_id)),profiles((r.data||[]).map(x=>x.reporter_id))]);
 $("modStatus").textContent="Queue loaded. "+p.data.length+" posts, "+c.data.length+" comments and "+r.data.length+" reports awaiting review.";
 const posts=$("pendingPosts");posts.replaceChildren();
 if(!p.data.length)posts.append(el("p","community-empty","No pending posts to review."));
 for(const item of p.data){
  const card=el("article","mod-card"),profile=postProfiles.get(item.author_id)||{};
  card.append(el("small","muted","@"+(profile.username||"player")+" · "+new Date(item.created_at).toLocaleString()),el("h3","",profile.display_name||"VIZ Gamer"));
  if(item.game_tag)card.append(el("small","community-game-tag",item.game_tag));
  if(item.body)card.append(el("p","",item.body));
  const media=el("div","community-post-media");
  for(const file of item.community_post_media||[]){
   const {data,error}=await db.storage.from("community-media").createSignedUrl(file.object_path,1800);
   if(error||!data?.signedUrl)continue;
   if(file.media_kind==="video"){const v=el("video");v.src=data.signedUrl;v.controls=true;v.playsInline=true;media.append(v);}
   else{const img=el("img");img.src=data.signedUrl;img.alt="Pending community upload";media.append(img);}
  }
  if(media.childNodes.length)card.append(media);
  const actions=el("div","mod-actions");
  const approve=el("button","mod-approve","APPROVE");approve.addEventListener("click",()=>moderate("community_posts",item.id,{status:"approved",approved_by:user.id,approved_at:new Date().toISOString(),moderation_note:null}));
  const reject=el("button","mod-reject","REJECT");reject.addEventListener("click",()=>moderate("community_posts",item.id,{status:"rejected",moderation_note:"Does not meet community guidelines"}));
  actions.append(approve,reject);card.append(actions);posts.append(card);
 }
 const comments=$("pendingComments");comments.replaceChildren();
 if(!c.data.length)comments.append(el("p","community-empty","No pending comments to review."));
 for(const item of c.data){
  const profile=commentProfiles.get(item.author_id)||{},card=el("article","mod-card");
  card.append(el("small","muted","@"+(profile.username||"player")+" · "+new Date(item.created_at).toLocaleString()),el("p","",item.body));
  const actions=el("div","mod-actions"),approve=el("button","mod-approve","APPROVE");
  approve.addEventListener("click",()=>moderate("community_comments",item.id,{status:"approved"}));
  const hide=el("button","mod-hide","HIDE");hide.addEventListener("click",()=>moderate("community_comments",item.id,{status:"hidden"}));
  actions.append(approve,hide);card.append(actions);comments.append(card);
 }
}
async function moderate(table,id,values){
 const target=table==="community_posts"?"pendingPosts":table==="community_comments"?"pendingComments":"communityReports";
 const {error}=await db.from(table).update(values).eq("id",id).eq("status","pending");
 if(error){$("modStatus").textContent="Action failed: "+error.message;return;}
 $("modStatus").textContent="Review action saved.";await load();
}
load().catch(e=>{$("modStatus").textContent=e.message||"Could not load moderation queue.";});
})();