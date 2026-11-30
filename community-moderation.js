(() => {
"use strict";
const db=window.supabase.createClient("https://vndtflzenvqadfewszwc.supabase.co","sb_publishable_PbLLOewz_0N40IXYH70ANA_EPU4Ll0C");
const $=id=>document.getElementById(id);
const el=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n;};
let user=null;
async function profiles(ids){const unique=[...new Set(ids.filter(Boolean))];if(!unique.length)return new Map();const {data,error}=await db.from("profiles").select("id,username,display_name").in("id",unique);if(error)throw error;return new Map((data||[]).map(p=>[p.id,p]));}
async function load(){
 const {data:{session}}=await db.auth.getSession();user=session?.user;
 if(!user){$("modStatus").textContent="Please log in with a moderator account.";["pendingPosts","pendingComments","communityReports"].forEach(id=>$(id).textContent="Access restricted.");return;}
 const {data:isModerator,error:moderatorError}=await db.rpc("is_community_moderator");
 if(moderatorError||isModerator!==true){$("modStatus").textContent="Moderator access required. This queue is restricted to authorised VIZ SAGA moderators.";["pendingPosts","pendingComments","communityReports"].forEach(id=>$(id).textContent="Access restricted.");return;}
 const [p,c,r]=await Promise.all([
  db.from("community_posts").select("id,author_id,body,game_tag,created_at,community_post_media(id,object_path,mime_type,media_kind)").eq("status","pending").neq("author_id",user.id).order("created_at").limit(100),
  db.from("community_comments").select("id,post_id,author_id,body,created_at").eq("status","pending").neq("author_id",user.id).order("created_at").limit(100),
  db.from("community_reports").select("id,reporter_id,post_id,comment_id,reason,details,created_at").eq("status","open").order("created_at").limit(100)
 ]);
 if(p.error||c.error||r.error){$("modStatus").textContent="Could not load the review queue: "+(p.error||c.error||r.error).message;return;}
 const [postProfiles,commentProfiles,reportProfiles]=await Promise.all([
  profiles((p.data||[]).map(x=>x.author_id)),profiles((c.data||[]).map(x=>x.author_id)),profiles((r.data||[]).map(x=>x.reporter_id))
 ]);
 // Fetch the actual reported material so moderators can judge context before acting.
 const postIds=[...new Set((r.data||[]).map(x=>x.post_id).filter(Boolean))];
 const commentIds=[...new Set((r.data||[]).map(x=>x.comment_id).filter(Boolean))];
 const [reportedPosts,reportedComments]=await Promise.all([
  postIds.length?db.from("community_posts").select("id,author_id,body,game_tag,created_at").in("id",postIds):Promise.resolve({data:[],error:null}),
  commentIds.length?db.from("community_comments").select("id,post_id,author_id,body,created_at").in("id",commentIds):Promise.resolve({data:[],error:null})
 ]);
 if(reportedPosts.error||reportedComments.error){$("modStatus").textContent="Could not load report previews: "+(reportedPosts.error||reportedComments.error).message;return;}
 const targetProfiles=await profiles([...(reportedPosts.data||[]).map(x=>x.author_id),...(reportedComments.data||[]).map(x=>x.author_id)]);
 const postById=new Map((reportedPosts.data||[]).map(x=>[x.id,x]));
 const commentById=new Map((reportedComments.data||[]).map(x=>[x.id,x]));
 $("modStatus").textContent=p.data.length+" posts, "+c.data.length+" comments and "+r.data.length+" reports awaiting review.";
 const posts=$("pendingPosts");posts.replaceChildren();
 if(!p.data.length)posts.append(el("p","community-empty","No pending posts to review."));
 for(const item of p.data){
  const profile=postProfiles.get(item.author_id)||{},card=el("article","mod-card");
  card.append(el("small","muted","@"+(profile.username||"player")+" · "+new Date(item.created_at).toLocaleString()),el("h3","",profile.display_name||"VIZ Gamer"));
  if(item.game_tag)card.append(el("small","community-game-tag",item.game_tag));if(item.body)card.append(el("p","",item.body));
  const media=el("div","community-post-media");
  for(const file of item.community_post_media||[]){
   const {data,error}=await db.storage.from("community-media").createSignedUrl(file.object_path,1800);if(error||!data?.signedUrl)continue;
   if(file.media_kind==="video"){const v=el("video");v.src=data.signedUrl;v.controls=true;v.playsInline=true;media.append(v);}
   else{const img=el("img");img.src=data.signedUrl;img.alt="Pending community upload";media.append(img);}
  }
  if(media.childNodes.length)card.append(media);
  const actions=el("div","mod-actions"),approve=el("button","mod-approve","APPROVE"),reject=el("button","mod-reject","REJECT");
  approve.addEventListener("click",()=>moderate("community_posts",item.id,{status:"approved",approved_by:user.id,approved_at:new Date().toISOString(),moderation_note:null}));
  reject.addEventListener("click",()=>moderate("community_posts",item.id,{status:"rejected",moderation_note:"Does not meet community guidelines"}));
  actions.append(approve,reject);card.append(actions);posts.append(card);
 }
 const comments=$("pendingComments");comments.replaceChildren();if(!c.data.length)comments.append(el("p","community-empty","No pending comments to review."));
 for(const item of c.data){
  const profile=commentProfiles.get(item.author_id)||{},card=el("article","mod-card");
  card.append(el("small","muted","@"+(profile.username||"player")+" · "+new Date(item.created_at).toLocaleString()),el("p","",item.body));
  const actions=el("div","mod-actions"),approve=el("button","mod-approve","APPROVE"),hide=el("button","mod-hide","HIDE");
  approve.addEventListener("click",()=>moderate("community_comments",item.id,{status:"approved"}));hide.addEventListener("click",()=>moderate("community_comments",item.id,{status:"hidden"}));
  actions.append(approve,hide);card.append(actions);comments.append(card);
 }
 const reports=$("communityReports");reports.replaceChildren();if(!r.data.length)reports.append(el("p","community-empty","No open reports."));
 for(const item of r.data){
  const profile=reportProfiles.get(item.reporter_id)||{},card=el("article","mod-card");
  card.append(el("small","muted","Reported by @"+(profile.username||"player")+" · "+new Date(item.created_at).toLocaleString()),el("h3","",item.reason.replaceAll("_"," ")),el("p","",item.details||"No additional details provided."));
  const target=item.post_id?postById.get(item.post_id):commentById.get(item.comment_id);
  const preview=el("section","report-target-preview");
  preview.append(el("small","muted",item.post_id?"REPORTED POST":"REPORTED COMMENT"));
  if(target){
   const targetProfile=targetProfiles.get(target.author_id)||{};
   preview.append(el("strong","", (targetProfile.display_name||"VIZ Gamer")+" · @"+(targetProfile.username||"player")));
   preview.append(el("small","muted",new Date(target.created_at).toLocaleString()));
   if(target.game_tag)preview.append(el("small","community-game-tag",target.game_tag));
   preview.append(el("p","",target.body||"[No text content]"));
   if(item.comment_id)preview.append(el("small","muted","Parent post ID: "+target.post_id));
  }else{
   preview.append(el("p","","The reported content is no longer available. It may have been removed."));
  }
  card.append(preview);
  const actions=el("div","mod-actions"),review=el("button","mod-hide","MARK REVIEWING"),resolve=el("button","mod-approve","RESOLVE"),dismiss=el("button","mod-reject","DISMISS");
  review.addEventListener("click",()=>moderate("community_reports",item.id,{status:"reviewing"}));resolve.addEventListener("click",()=>moderate("community_reports",item.id,{status:"resolved"}));dismiss.addEventListener("click",()=>moderate("community_reports",item.id,{status:"dismissed"}));
  actions.append(review,resolve,dismiss);card.append(actions);reports.append(card);
 }
}
async function moderate(table,id,values){
 const expected=table==="community_reports"?"open":"pending";
 const {error}=await db.from(table).update(values).eq("id",id).eq("status",expected);
 if(error){$("modStatus").textContent="Action failed: "+error.message;return;}
 $("modStatus").textContent="Review action saved.";await load();
}
load().catch(e=>{$("modStatus").textContent=e.message||"Could not load moderation queue.";});
})();