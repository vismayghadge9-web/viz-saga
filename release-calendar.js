(() => {
  "use strict";
  const SUPABASE_URL = "https://vndtflzenvqadfewszwc.supabase.co";
  const SUPABASE_KEY = "sb_publishable_PbLLOewz_0N40IXYH70ANA_EPU4Ll0C";
  const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  const $ = selector => document.querySelector(selector);
  const el = (tag, className, value) => { const node=document.createElement(tag); if(className)node.className=className; if(value!==undefined && value!==null)node.textContent=String(value); return node; };
  const today = () => { const d=new Date(); return new Date(d.getFullYear(),d.getMonth(),d.getDate()); };
  const parseDate = value => { if(!/^\\d{4}-\\d{2}-\\d{2}$/.test(value||""))return null; const [y,m,d]=value.split("-").map(Number); const date=new Date(y,m-1,d); return date.getFullYear()===y&&date.getMonth()===m-1&&date.getDate()===d?date:null; };
  const safeUrl = value => { try { const url=new URL(value); return url.protocol==="https:"?url.href:""; } catch { return ""; } };
  const monthKey = date => date.getFullYear()+"-"+String(date.getMonth()+1).padStart(2,"0");
  const monthLabel = date => date.toLocaleDateString(undefined,{month:"long",year:"numeric"});
  let records=[],period="upcoming";
  function visibleRecords(){
    const now=today(),cutoff=new Date(now);cutoff.setDate(cutoff.getDate()+365);
    const recentStart=new Date(now);recentStart.setDate(recentStart.getDate()-90);
    const term=($("#releaseSearch").value||"").trim().toLowerCase();
    return records.filter(game=>{
      const date=parseDate(game.release_date);if(!date)return false;
      const matches=period==="upcoming"?date>=now&&date<=cutoff:period==="recent"?date<now&&date>=recentStart:true;
      const haystack=[game.title,game.publisher,game.short_description,...(game.platforms||[]),...(game.genres||[])].join(" ").toLowerCase();
      return matches&&haystack.includes(term);
    }).sort((a,b)=>a.release_date.localeCompare(b.release_date)||a.title.localeCompare(b.title));
  }
  function render(){
    const items=visibleRecords(),groups=new Map(),container=$("#releaseGroups");container.replaceChildren();
    items.forEach(game=>{const date=parseDate(game.release_date),key=monthKey(date);if(!groups.has(key))groups.set(key,{date,games:[]});groups.get(key).games.push(game);});
    groups.forEach(group=>{
      const section=el("section","release-month"),heading=el("h3","",monthLabel(group.date)),list=el("div","release-list");
      group.games.forEach(game=>{
        const card=el("article","release-card"),date=el("div","release-date"),day=el("strong","",String(parseDate(game.release_date).getDate()).padStart(2,"0")),month=el("span","",parseDate(game.release_date).toLocaleDateString(undefined,{month:"short"}).toUpperCase());
        date.append(day,month);
        const info=el("div","release-info"),title=el("h3","",game.title),meta=el("p","release-meta",[game.publisher,(game.platforms||[]).slice(0,3).join(", ")].filter(Boolean).join(" · ")||"Platforms to be confirmed");
        info.append(title,meta);if(game.short_description)info.append(el("p","release-description",game.short_description));if(game.release_note)info.append(el("p","release-note",game.release_note));
        const sourceUrl=safeUrl(game.source_url);if(sourceUrl){const source=el("a","release-source","DATE REFERENCE ↗");source.href=sourceUrl;source.target="_blank";source.rel="noopener noreferrer";info.append(source);}
        const link=el("a","release-open","GAME PROFILE →");link.href="game.html?slug="+encodeURIComponent(game.slug);
        const status=el("span","release-status",parseDate(game.release_date)>=today()?"UPCOMING":"RELEASED");
        const action=el("div","release-card-action");action.append(status,link);
        card.append(date,info,action);list.append(card);
      });
      section.append(heading,list);container.append(section);
    });
    $("#releaseCount").textContent=items.length+" "+(items.length===1?"game":"games");
    $("#releaseHeading").textContent=period==="upcoming"?"Upcoming releases":period==="recent"?"Recently released":"All dated games";
    $("#releaseEmpty").hidden=items.length!==0;$("#releaseGroups").hidden=items.length===0;
    if(!items.length){$("#emptyTitle").textContent=period==="upcoming"?"No upcoming dates listed yet":period==="recent"?"No recent releases found":"No matching release dates";$("#emptyCopy").textContent=period==="upcoming"?"The catalogue currently has no confirmed dates within the next 12 months. Browse the catalogue and check back as new announcements are added.":"Try another search or switch to a different release period.";}
  }
  async function init(){
    const {data,error}=await db.from("games").select("title,slug,release_date,release_note,source_url,short_description,publisher,platforms,genres").not("release_date","is",null).order("release_date");
    if(error)throw error;records=data||[];render();
    document.querySelectorAll("[data-period]").forEach(button=>button.addEventListener("click",()=>{period=button.dataset.period;document.querySelectorAll("[data-period]").forEach(item=>{const active=item===button;item.classList.toggle("active",active);item.setAttribute("aria-pressed",String(active));});render();}));
    $("#releaseSearch").addEventListener("input",render);
  }
  document.addEventListener("DOMContentLoaded",()=>init().catch(error=>{console.error("Release Radar:",error);$("#releaseGroups").textContent="Release Radar is temporarily unavailable. Please refresh in a moment.";$("#releaseCount").textContent="Unable to load";}));
})();