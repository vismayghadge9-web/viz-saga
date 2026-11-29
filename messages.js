(() => {
  const SUPABASE_URL = "https://vndtflzenvqadfewszwc.supabase.co";
  const SUPABASE_KEY = "sb_publishable_PbLLOewz_0N40IXYH70ANA_EPU4Ll0C";
  const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  document.addEventListener("DOMContentLoaded", async () => {
    const $ = id => document.getElementById(id);
    const status = value => { $("dmStatus").textContent = value || ""; };
    const node = (tag, cls, value) => { const el=document.createElement(tag); if(cls)el.className=cls; if(value!==undefined)el.textContent=value; return el; };
    let user = null, selectedConversation = null;
    const profilesFor = async ids => {
      const unique=[...new Set(ids.filter(Boolean))];
      if(!unique.length)return {};
      const {data,error}=await db.from("profiles").select("id,username,display_name,avatar_url").in("id",unique);
      if(error)throw error;
      return Object.fromEntries((data||[]).map(p=>[p.id,p]));
    };
    const avatar = profile => {
      const el=node("div","dm-avatar",(profile?.display_name||profile?.username||"V").slice(0,1).toUpperCase());
      if(profile?.avatar_url && /^https:\/\//i.test(profile.avatar_url)){
        const img=node("img");img.src=profile.avatar_url;img.alt="";img.onerror=()=>img.remove();el.replaceChildren(img);
      }
      return el;
    };
    const empty = (target,message) => { target.replaceChildren(node("p","dm-muted",message)); };
    async function loadInbox(){
      const {data:conversations,error}=await db.from("dm_conversations")
        .select("id,created_by,status,created_at,participant_low,participant_high")
        .order("updated_at",{ascending:false});
      if(error)throw error;
      const rows=conversations||[];
      const peerIds=rows.map(c=>c.participant_low===user.id?c.participant_high:c.participant_low);
      const people=await profilesFor(peerIds);
      const incoming=rows.filter(c=>c.status==="pending"&&c.created_by!==user.id);
      const outgoing=rows.filter(c=>c.status==="pending"&&c.created_by===user.id);
      const accepted=rows.filter(c=>c.status==="accepted");
      $("dmRequestCount").textContent=String(incoming.length);
      $("dmSentCount").textContent=String(outgoing.length);
      $("dmConversationCount").textContent=String(accepted.length);
      renderRequests($("dmIncomingRequests"),incoming,people,true);
      renderRequests($("dmOutgoingRequests"),outgoing,people,false);
      renderConversations(accepted,people);
      if(selectedConversation){
        const stillThere=accepted.find(c=>c.id===selectedConversation.id);
        if(stillThere)openConversation(stillThere,people);
      }
    }
    function renderRequests(target,rows,people,isIncoming){
      target.replaceChildren();
      if(!rows.length){empty(target,isIncoming?"No new message requests.":"No sent requests.");return;}
      rows.forEach(c=>{
        const peerId=c.participant_low===user.id?c.participant_high:c.participant_low;
        const p=people[peerId]||{username:"player",display_name:"VIZ Player"};
        const row=node("div","dm-request-row");row.append(avatar(p));
        const copy=node("div","dm-player-copy");copy.append(node("strong","",p.display_name||p.username),node("small","", "@"+p.username+" · "+new Date(c.created_at).toLocaleDateString()));row.append(copy);
        if(isIncoming){
          const actions=node("div","dm-request-actions");
          const accept=node("button","dm-action","ACCEPT");accept.type="button";accept.addEventListener("click",()=>actOnRequest(c.id,"accept",accept));
          const decline=node("button","dm-action danger","DECLINE");decline.type="button";decline.addEventListener("click",()=>actOnRequest(c.id,"reject",decline));
          actions.append(accept,decline);row.append(actions);
        }else row.append(node("span","dm-lock","PENDING"));
        target.append(row);
      });
    }
    function renderConversations(rows,people){
      const target=$("dmConversations");target.replaceChildren();
      if(!rows.length){empty(target,"Accepted conversations will appear here.");return;}
      rows.forEach(c=>{
        const peerId=c.participant_low===user.id?c.participant_high:c.participant_low;
        const p=people[peerId]||{username:"player",display_name:"VIZ Player"};
        const button=node("button","dm-conversation-row"+(selectedConversation?.id===c.id?" selected":""));
        button.type="button";button.append(avatar(p));
        const copy=node("div","dm-player-copy");copy.append(node("strong","",p.display_name||p.username),node("small","","@"+p.username+" · End-to-end chat pending setup"));
        button.append(copy);button.addEventListener("click",()=>openConversation(c,people));target.append(button);
      });
    }
    async function openConversation(c,people){
      selectedConversation=c;
      const peerId=c.participant_low===user.id?c.participant_high:c.participant_low;
      const p=people[peerId]||(await profilesFor([peerId]))[peerId]||{username:"player",display_name:"VIZ Player"};
      $("dmThreadEmpty").hidden=true;$("dmThreadView").hidden=false;
      $("dmThreadName").textContent=p.display_name||p.username||"VIZ Player";
      $("dmThreadHandle").textContent="@"+(p.username||"player");
      document.querySelectorAll(".dm-conversation-row").forEach(el=>el.classList.remove("selected"));
      status("Conversation selected. Message sending remains locked until production E2EE setup is complete.");
    }
    async function actOnRequest(id,action,button){
      button.disabled=true;status(action==="accept"?"Accepting request…":"Declining request…");
      try{
        const {data,error}=await db.rpc(action==="accept"?"accept_dm":"reject_dm",{target_conversation_id:id});
        if(error)throw error;
        if(data!==true)throw new Error("This request is no longer available.");
        await loadInbox();status(action==="accept"?"Request accepted. The conversation is ready for encrypted setup.":"Request declined.");
      }catch(error){status(error.message||"Could not update the request.");button.disabled=false;}
    }
    $("dmSearchForm").addEventListener("submit",async event=>{
      event.preventDefault();const term=$("dmSearchInput").value.trim();
      if(term.length<3){status("Enter at least 3 characters to search.");return;}
      const target=$("dmSearchResults");empty(target,"Searching players…");
      try{
        const safe=term.replace(/[^a-zA-Z0-9 _-]/g,"");
        const {data,error}=await db.from("profiles").select("id,username,display_name,avatar_url")
          .or("username.ilike.%"+safe+"%,display_name.ilike.%"+safe+"%").neq("id",user.id).limit(8);
        if(error)throw error;target.replaceChildren();
        if(!data?.length){empty(target,"No players found. Try another username.");return;}
        data.forEach(p=>{
          const row=node("div","dm-player-row");row.append(avatar(p));
          const copy=node("div","dm-player-copy");copy.append(node("strong","",p.display_name||p.username),node("small","","@"+p.username));row.append(copy);
          const button=node("button","dm-action","REQUEST");button.type="button";
          button.addEventListener("click",async()=>{
            button.disabled=true;button.textContent="SENDING…";
            try{const {data:conversationId,error}=await db.rpc("request_dm",{target_user_id:p.id});if(error)throw error;status("Message request sent. The player must accept before a conversation opens.");button.textContent="SENT";await loadInbox();}
            catch(error){status(error.message||"Could not send request.");button.disabled=false;button.textContent="REQUEST";}
          });
          row.append(button);target.append(row);
        });
      }catch(error){empty(target,error.message||"Player search failed.");}
    });
    try{
      const {data,error}=await db.auth.getUser();
      if(error||!data.user){window.location.replace("login.html");return;}
      user=data.user;await loadInbox();
      db.channel("viz-dm-inbox").on("postgres_changes",{event:"*",schema:"public",table:"dm_conversations"},()=>loadInbox().catch(error=>status(error.message))).subscribe();
    }catch(error){status("Could not load messages: "+(error.message||"Please refresh."));}
  });
})();