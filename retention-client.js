(() => {
  "use strict";
  if (!window.supabase?.createClient) return;
  const db=window.supabase.createClient("https://vndtflzenvqadfewszwc.supabase.co","sb_publishable_PbLLOewz_0N40IXYH70ANA_EPU4Ll0C");
  const pageMap={"index.html":"home","games.html":"games","game.html":"game","community.html":"community","players.html":"players","profile.html":"profile","network.html":"network","release-calendar.html":"release-calendar","news.html":"news"};
  document.addEventListener("DOMContentLoaded",async()=>{
    try{
      const {data,error}=await db.auth.getUser();
      if(error||!data?.user)return;
      const path=location.pathname.split("/").pop()||"index.html";
      const pageKey=pageMap[path]||"other";
      let sessionId=sessionStorage.getItem("viz_saga_analytics_session");
      if(!sessionId){sessionId=crypto.randomUUID();sessionStorage.setItem("viz_saga_analytics_session",sessionId);}
      const {error:writeError}=await db.from("user_activity_events").insert({user_id:data.user.id,event_type:"page_view",page_key:pageKey,session_id:sessionId});
      if(writeError&&writeError.code!=="23505")console.warn("VIZ SAGA analytics event was not recorded.");
    }catch(_error){/* Analytics must never block the product experience. */}
  });
})();