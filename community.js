(() => {
  "use strict";
  const SUPABASE_URL = "https://vndtflzenvqadfewszwc.supabase.co";
  const SUPABASE_KEY = "sb_publishable_PbLLOewz_0N40IXYH70ANA_EPU4Ll0C";
  const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  const $ = id => document.getElementById(id);
  const MAX_FILES = 5, MAX_IMAGE = 8 * 1024 * 1024, MAX_VIDEO = 30 * 1024 * 1024;
  const MIME_EXT = {"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/gif":"gif","video/mp4":"mp4","video/webm":"webm"};
  const REACTIONS = [["like","👍"],["gg","🎮"],["fire","🔥"],["laugh","😂"]];
  let user = null, selectedFiles = [];
  const el = (tag, cls, value) => { const n=document.createElement(tag); if(cls)n.className=cls; if(value!==undefined)n.textContent=value; return n; };
  const initials = value => String(value||"VS").trim().split(/\s+/).slice(0,2).map(x=>x[0]||"").join("").toUpperCase();
  const safeUrl = value => { try { const u=new URL(value); return u.protocol==="https:"?u.href:""; } catch { return ""; } };
  const dateLabel = value => new Date(value).toLocaleString(undefined,{day:"numeric",month:"short",year:"numeric",hour:"numeric",minute:"2-digit"});
  const status = message => { $("communityPostStatus").textContent=message; };

  function renderSelectedFiles() {
    const box=$("communityMediaPreview");box.replaceChildren();
    selectedFiles.forEach((file,index)=>{
      const item=el("div","community-preview-item");
      let media;
      if(file.type.startsWith("image/")){media=el("img");media.alt=file.name;media.src=URL.createObjectURL(file);}
      else {media=el("video");media.src=URL.createObjectURL(file);media.muted=true;media.playsInline=true;}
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
  async function loadFeed(){
    const feed=$("communityFeed");feed.replaceChildren(el("div","community-empty","Loading discussions..."));
    const {data:posts,error}=await db.from("community_posts")
      .select("id,author_id,body,game_tag,created_at,community_post_media(id,object_path,mime_type,media_kind)")
      .eq("status","approved").order("created_at",{ascending:false}).limit(30);
    if(error){feed.replaceChildren(el("div","community-empty","Could not load discussions: "+error.message));return;}
    if(!posts?.length){feed.replaceChildren(el("div","community-empty","No public discussions yet. Be the first to start a conversation — your post will appear after moderation review."));return;}
    const postIds=posts.map(p=>p.id), authorIds=posts.map(p=>p.author_id);
    const [profiles,commentsResult,reactionsResult,ownResult]=await Promise.all([
      getProfiles(authorIds),
      db.from("community_comments").select("id,post_id,author_id,body,created_at").in("post_id",postIds).eq("status","approved").order("created_at",{ascending:true}),
      db.from("community_reaction_totals").select("post_id,reaction,total").in("post_id",postIds),
      user?db.from("community_reactions").select("post_id,reaction").eq("user_id",user.id).in("post_id",postIds):Promise.resolve({data:[],error:null})
    ]);
    if(commentsResult.error||reactionsResult.error||ownResult.error){feed.replaceChildren(el("div","community-empty","Some discussion details could not be loaded. Please refresh."));return;}
    const comments=commentsResult.data||[], commentProfiles=await getProfiles(comments.map(c=>c.author_id));
    const counts=new Map((reactionsResult.data||[]).map(r=>[r.post_id+":"+r.reaction,Number(r.total)]));
    const own=new Set((ownResult.data||[]).map(r=>r.post_id+":"+r.reaction));
    feed.replaceChildren();
    for(const post of posts){
      const card=el("article","community-post"),head=el("div","community-post-head"),profile=profiles.get(post.author_id)||{};
      addAvatar(head,profile);
      const author=el("div","community-author");author.append(el("strong","",profile.display_name||"VIZ Gamer"),el("small","","@"+(profile.username||"player")+" · "+dateLabel(post.created_at)));
      head.append(author);
      if(post.game_tag)head.append(el("span","community-game-tag",post.game_tag));
      card.append(head);
      if(post.body)card.append(el("p","community-post-body",post.body));
      const media=await signedMedia(post.community_post_media||[]);
      if(media.length){const grid=el("div","community-post-media");media.forEach(m=>{
        if(m.media_kind==="video"){const video=el("video");video.src=m.url;video.controls=true;video.playsInline=true;video.preload="metadata";video.setAttribute("aria-label","Community gameplay video");grid.append(video);}
        else {const img=el("img");img.src=m.url;img.alt="Image shared in VIZ SAGA community";img.loading="lazy";grid.append(img);}
      });card.append(grid);}
      const actions=el("div","community-post-actions");
      REACTIONS.forEach(([key,emoji])=>{const b=el("button","community-reaction",emoji+" "+(counts.get(post.id+":"+key)||0));b.type="button";b.classList.toggle("active",own.has(post.id+":"+key));b.disabled=!user;b.title=user?"React to this post":"Log in to react";b.addEventListener("click",()=>toggleReaction(post.id,key,b));actions.append(b);});
      const report=el("button","community-report","Report");report.type="button";report.disabled=!user;report.addEventListener("click",()=>reportPost(post.id));actions.append(report);card.append(actions);
      const commentBox=el("div","community-comments");
      const postComments=comments.filter(c=>c.post_id===post.id);
      postComments.slice(-5).forEach(c=>{const p=commentProfiles.get(c.author_id)||{};const row=el("div","community-comment");row.append(el("strong","",p.display_name||"Player"),document.createTextNode(c.body),el("small","",dateLabel(c.created_at)));if(user){const flag=el("button","community-report","Report comment");flag.type="button";flag.addEventListener("click",()=>reportComment(c.id));row.append(flag);}commentBox.append(row);});
      if(user){const form=el("form","community-comment-form"),input=el("input");input.maxLength=1200;input.placeholder="Add a comment...";input.required=true;const button=el("button","","POST");button.type="submit";form.append(input,button);form.addEventListener("submit",async e=>{e.preventDefault();button.disabled=true;const {error}=await db.from("community_comments").insert({post_id:post.id,author_id:user.id,body:input.value.trim(),status:"pending"});button.disabled=false;if(error){alert(error.message);return;}input.value="";alert("Comment submitted for moderation. It will appear after approval.");});commentBox.append(form);}
      else commentBox.append(el("small","","Log in to join the discussion."));
      card.append(commentBox);feed.append(card);
    }
  }
  async function toggleReaction(postId,reaction,button){
    if(!user)return;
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
    event.preventDefault();if(!user){status("Please log in with your VIZ ID first.");return;}
    const body=$("communityPostBody").value.trim(),gameTag=$("communityGameTag").value.trim();
    if(!body&&!selectedFiles.length){status("Add some text or attach at least one image or video.");return;}
    const button=$("communityPostButton");button.disabled=true;button.textContent="SUBMITTING...";
    let postId=null;const uploaded=[];
    try{
      const {data:post,error}=await db.from("community_posts").insert({author_id:user.id,body,game_tag:gameTag||null,status:"pending"}).select("id").single();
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
  $("communityRefresh").addEventListener("click",loadFeed);
  (async()=>{try{await loadIdentity();await loadFeed();}catch(error){status(error.message||"Community could not be initialised.");}})();
})();