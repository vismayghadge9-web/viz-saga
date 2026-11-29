(() => {
  "use strict";
  const SUPABASE_URL = "https://vndtflzenvqadfewszwc.supabase.co";
  const SUPABASE_KEY = "sb_publishable_PbLLOewz_0N40IXYH70ANA_EPU4Ll0C";
  const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  const $ = id => document.getElementById(id);
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const fmt = v => v ? new Date(v).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short"}) : "To be announced";
  const slugify = v => String(v).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,70);
  const empty = t => '<div class="tourney-empty">'+esc(t)+'</div>';
  const statusLabel = s => ({published:"Registration open",registration_closed:"Registration closed",live:"Live now",completed:"Completed",cancelled:"Cancelled",draft:"Draft"}[s]||s);
  const statusBadge = s => '<span class="tourney-status '+esc(s)+'">'+esc(statusLabel(s))+'</span>';
  const msg = (id,t,kind) => {const e=$(id);if(e){e.textContent=t;e.className="tourney-message "+(kind||"");}};
  const userNow = async () => {const r=await db.auth.getUser();if(r.error)throw r.error;return r.data.user;};

  async function listPage(){
    const grid=$("tournamentGrid");if(!grid)return;
    const q=await db.from("tournaments").select("*").neq("status","draft").order("starts_at",{ascending:true,nullsFirst:false});
    if(q.error){grid.innerHTML=empty("Tournaments are temporarily unavailable.");return;}
    const rows=q.data||[];
    const gameRows=rows;
    if($("statUpcoming"))$("statUpcoming").textContent=rows.filter(x=>["published","registration_closed"].includes(x.status)).length;
    if($("statPlayers"))$("statPlayers").textContent=rows.reduce((sum,x)=>sum+Number(x.registered_count||0),0);
    if($("statGames"))$("statGames").textContent=new Set(gameRows.map(x=>x.game_name)).size;
    let active="all";
    const render=()=>{
      const visible=active==="all"?rows:rows.filter(x=>x.status===active);
      grid.innerHTML=visible.length?visible.map(t=>'<article class="tourney-card"><div class="tourney-card-top"><span class="tourney-game">'+esc(t.game_name)+' · '+esc(t.platform||"Any platform")+'</span>'+statusBadge(t.status)+'</div><h3>'+esc(t.title)+'</h3><p>'+esc(t.description||"A VIZ SAGA community event. Open the event page for details and rules.")+'</p><div class="tourney-meta"><span>📅 Start date<b>'+esc(fmt(t.starts_at))+'</b></span><span>👥 Slots<b>'+Number(t.registered_count||0)+' / '+Number(t.max_participants)+'</b></span><span>🎮 Format<b>'+esc(t.format==="single_elimination"?"Knockout":"Round robin")+'</b></span><span>🎟 Entry<b>FREE</b></span></div><div class="tourney-card-foot"><small>'+esc(t.registration_type==="team"?"Team event":"Solo event")+' · '+esc(t.region||"India")+'</small><a class="tourney-link" href="tournament.html?slug='+encodeURIComponent(t.slug)+'">VIEW EVENT →</a></div></article>').join(""):empty(active==="all"?"No tournaments published yet. Check back soon!":"No events in this category right now.");
    };
    document.querySelectorAll("[data-status]").forEach(b=>b.addEventListener("click",()=>{active=b.dataset.status;document.querySelectorAll("[data-status]").forEach(x=>x.classList.toggle("active",x===b));render();}));
    render();
  }

  function renderBracket(rows){
    if(!rows.length)return empty("The organizer has not generated the match schedule yet.");
    const groups={};rows.forEach(m=>(groups[m.round_number]??=[]).push(m));
    return Object.keys(groups).sort((a,b)=>Number(a)-Number(b)).map(round=>'<section class="bracket-round"><h3>ROUND '+esc(round)+'</h3>'+groups[round].map(m=>'<article class="bracket-match"><small>MATCH '+m.match_number+' · '+esc(String(m.status).toUpperCase())+'</small><strong>'+esc(m.participant_a_label||"TBD")+' <span style="color:#9e8bca">VS</span> '+esc(m.participant_b_label||"TBD")+'</strong>'+(m.winner_label?'<em>Winner: '+esc(m.winner_label)+'</em>':"")+(m.result_summary?'<em>'+esc(m.result_summary)+'</em>':"")+'</article>').join("")+'</section>').join("");
  }

  async function detailPage(){
    const root=$("tournamentDetail");if(!root)return;
    const slug=new URLSearchParams(location.search).get("slug");if(!slug){root.innerHTML=empty("No tournament selected.");return;}
    const tq=await db.from("tournaments").select("*").eq("slug",slug).maybeSingle();
    if(tq.error||!tq.data){root.innerHTML=empty("This tournament could not be found.");return;}
    const t=tq.data;const ur=await db.auth.getUser();const user=ur.data?.user||null;
    let own=null;
    if(user){const q=await db.from("tournament_registrations").select("*").eq("tournament_id",t.id).eq("user_id",user.id).maybeSingle();own=q.data;}
    const br=await db.from("tournament_matches").select("*").eq("tournament_id",t.id).order("round_number").order("match_number");
    const invites=user?await db.from("tournament_team_members").select("id,in_game_name,registration_id").eq("user_id",user.id).eq("status","invited"): {data:[]};
    const matches=br.data||[];
    const canJoin=t.status==="published"&&(!t.registration_deadline||new Date(t.registration_deadline)>new Date())&&Number(t.registered_count)<Number(t.max_participants)&&!own;
    let html='<section class="tourney-detail-hero"><span class="tourney-kicker">'+esc(t.game_name)+' · VIZ SAGA ARENA</span>'+statusBadge(t.status)+'<h1>'+esc(t.title)+'</h1><p>'+esc(t.description||"A free-entry community competition.")+'</p><div class="tourney-facts"><div><small>Event start</small><b>'+esc(fmt(t.starts_at))+'</b></div><div><small>Registration deadline</small><b>'+esc(fmt(t.registration_deadline))+'</b></div><div><small>Participants</small><b>'+Number(t.registered_count)+' / '+Number(t.max_participants)+'</b></div><div><small>Format</small><b>'+esc(t.format==="single_elimination"?"Single elimination":"Round robin")+'</b></div><div><small>Platform / region</small><b>'+esc(t.platform)+' · '+esc(t.region)+'</b></div><div><small>Entry / recognition</small><b>FREE · '+esc(t.prize_description)+'</b></div></div></section>';
    html+='<div class="tourney-detail-layout"><div class="tourney-detail-main"><section class="tourney-panel"><span class="muted">EVENT RULEBOOK</span><h2>Rules & information</h2><p class="tourney-muted">'+esc(t.rules||"The organizer will publish detailed match rules before the event begins. Use your registered gamer name, play fairly and submit verifiable results.")+'</p></section><section class="tourney-panel"><span class="muted">COMPETITION TRACKER</span><h2>Matches & bracket</h2><div class="bracket-list">'+renderBracket(matches)+'</div></section>';
    if(invites.data?.length)html+='<section class="tourney-panel"><span class="muted">TEAM INVITATIONS</span><h2>Invited to a squad</h2>'+invites.data.map(x=>'<div class="admin-row"><strong>'+esc(x.in_game_name)+' invited you to join this team</strong><div class="admin-row-actions"><button data-team-invite="accept" data-invite="'+esc(x.id)+'">ACCEPT</button><button data-team-invite="decline" data-invite="'+esc(x.id)+'">DECLINE</button></div></div>').join("")+'</section>';
    if(own)html+='<section class="tourney-panel"><span class="muted">YOUR ENTRY</span><h2>You are registered</h2><p class="tourney-alert tourney-success">Registration status: '+esc(own.status)+'. Keep an eye on this page for match updates.</p>'+(own.status==="registered"?'<button class="secondary-btn" id="cancelRegistration" type="button">CANCEL MY REGISTRATION</button>':"")+'</section>';
    if(user)html+='<section class="tourney-panel"><span class="muted">REPORT A MATCH</span><h2>Submit a result</h2><form id="matchReportForm" class="tourney-form"><label>Match<select name="match_id" id="reportMatch" required><option value="">Choose a match</option>'+matches.filter(m=>["scheduled","live","disputed"].includes(m.status)).map(m=>'<option value="'+esc(m.id)+'">Round '+m.round_number+' · Match '+m.match_number+'</option>').join("")+'</select></label><label>Claimed winner<select name="claimed_winner" id="claimedWinner" required><option value="">Choose the winner</option></select></label><label>Evidence URL (optional)<input name="evidence_url" type="url" maxlength="500" placeholder="Screenshot or match result link"></label><label>Notes<textarea name="notes" rows="2" maxlength="1000" placeholder="Score or match details"></textarea></label><button class="primary-btn" type="submit">SUBMIT RESULT FOR REVIEW</button><p id="reportMessage" class="tourney-message" role="status"></p></form></section>';
    html+='</div><aside class="tourney-detail-side"><section class="tourney-panel"><span class="muted">SECURE YOUR SLOT</span><h2>'+(own?"Registration confirmed":canJoin?"Join this event":"Registration unavailable")+'</h2>';
    if(canJoin){
      html+='<p class="tourney-muted">Free entry. Use the gamer name you will use in matches. '+(t.registration_type==="team"?"Team size: "+t.team_size+". Enter team name and teammate VIZ usernames.":"One entry per VIZ SAGA account.")+'</p><form id="tournamentRegisterForm" class="tourney-form"><label>In-game name<input name="in_game_name" required minlength="2" maxlength="40" placeholder="Your gamer tag"></label><label>In-game ID<input name="in_game_id" maxlength="80" placeholder="Player ID (if applicable)"></label>';
      if(t.registration_type==="team")html+='<label>Team name<input name="team_name" required minlength="2" maxlength="40" placeholder="Your squad name"></label><label>Teammate VIZ usernames<input name="teammates" placeholder="username1, username2"><small class="tourney-muted">Enter exactly '+Math.max(0,Number(t.team_size)-1)+' teammate username(s). They need VIZ SAGA accounts.</small></label>';
      html+='<label>Platform<input name="platform" maxlength="60" value="'+esc(t.platform||"Any")+'"></label><button class="primary-btn" type="submit">REGISTER FOR FREE</button><p id="registerMessage" class="tourney-message" role="status"></p></form>';
    }else if(own)html+='<p class="tourney-muted">Your entry is recorded. If you need to withdraw, use the cancellation control in the event details.</p>';
    else html+='<p class="tourney-alert">'+(t.status==="completed"?"This event has ended.":t.status==="cancelled"?"This event was cancelled.":Number(t.registered_count)>=Number(t.max_participants)?"All slots are full.":"Registration is currently closed.")+'</p>';
    html+='</section><section class="tourney-panel"><span class="muted">EVENT SAFETY</span><h2>Fair play matters</h2><p class="tourney-muted">Community events are free to enter. Never send money to another participant. Report suspicious activity or disputed results to the organizer. Official updates on this page are authoritative.</p></section></aside></div>';
    root.innerHTML=html;
    const matchPicker=$("reportMatch"),winnerPicker=$("claimedWinner");
    const syncWinnerOptions=()=>{const m=matches.find(x=>x.id===matchPicker?.value);const opts=[];if(m?.participant_a)opts.push({id:m.participant_a,label:m.participant_a_label||"Participant A"});if(m?.participant_b)opts.push({id:m.participant_b,label:m.participant_b_label||"Participant B"});if(winnerPicker)winnerPicker.innerHTML='<option value="">Choose the winner</option>'+opts.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.label)+'</option>').join("");};
    matchPicker?.addEventListener("change",syncWinnerOptions);
    document.querySelectorAll("[data-team-invite]").forEach(b=>b.addEventListener("click",async()=>{const r=await db.from("tournament_team_members").update({status:b.dataset.teamInvite==="accept"?"accepted":"declined"}).eq("id",b.dataset.invite);if(r.error)alert(r.error.message);else location.reload();}));
    $("tournamentRegisterForm")?.addEventListener("submit",e=>register(e,t,user));
    $("cancelRegistration")?.addEventListener("click",async()=>{if(!confirm("Cancel your registration?"))return;const r=await db.from("tournament_registrations").update({status:"cancelled"}).eq("id",own.id);if(r.error)alert(r.error.message);else location.reload();});
    $("matchReportForm")?.addEventListener("submit",reportResult);
  }

  async function register(e,t,user){
    e.preventDefault();const form=e.currentTarget,button=form.querySelector("button[type=submit]");button.disabled=true;
    try{
      if(!user){location.href="login.html?redirect="+encodeURIComponent(location.href);return;}
      const fd=new FormData(form);
      const r=await db.from("tournament_registrations").insert({tournament_id:t.id,user_id:user.id,team_name:fd.get("team_name")?.trim()||null,in_game_name:fd.get("in_game_name").trim(),in_game_id:fd.get("in_game_id").trim(),platform:fd.get("platform").trim()||"Any"}).select().single();
      if(r.error)throw r.error;
      if(t.registration_type==="team"&&Number(t.team_size)>1){
        const names=String(fd.get("teammates")||"").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
        if(names.length!==Number(t.team_size)-1)throw new Error("Your captain entry is saved. Enter exactly "+(Number(t.team_size)-1)+" teammate usernames, then ask the organizer to complete the team roster.");
        const p=await db.from("profiles").select("id,username").in("username",names);
        if(p.error)throw p.error;if((p.data||[]).length!==names.length)throw new Error("One or more teammate usernames were not found. Your captain entry is saved; ask the organizer for help.");
        const m=await db.from("tournament_team_members").insert(p.data.map(x=>({registration_id:r.data.id,user_id:x.id,in_game_name:x.username,in_game_id:"",status:"invited"})));
        if(m.error)throw m.error;
      }
      msg("registerMessage","Registration successful! Your entry is saved.","tourney-success");setTimeout(()=>location.reload(),1000);
    }catch(err){msg("registerMessage",err.message||"Registration failed.","tourney-error");button.disabled=false;}
  }

  async function reportResult(e){
    e.preventDefault();const f=e.currentTarget,fd=new FormData(f),u=await userNow();
    const r=await db.from("tournament_match_reports").insert({match_id:fd.get("match_id"),submitted_by:u.id,claimed_winner:fd.get("claimed_winner").trim(),evidence_url:fd.get("evidence_url").trim(),notes:fd.get("notes").trim()});
    msg("reportMessage",r.error?r.error.message:"Your result was submitted for organizer review.",r.error?"tourney-error":"tourney-success");if(!r.error)f.reset();
  }

  async function adminPage(){
    const gate=$("adminGate"),workspace=$("adminWorkspace");if(!gate||!workspace)return;
    try{
      const user=await userNow();
      if(!user){gate.innerHTML='<h2>Sign in required</h2><p class="tourney-muted">Sign in with your VIZ SAGA account to check organizer permissions.</p><a class="primary-btn" href="login.html?redirect=tournament-admin.html">SIGN IN</a>';return;}
      const check=await db.rpc("is_tournament_admin");if(check.error)throw check.error;
      if(!check.data){gate.innerHTML='<h2>Organizer access is restricted</h2><p class="tourney-muted">This account is not on the private VIZ SAGA tournament organizer allowlist. Players cannot grant themselves admin access. The site owner must authorize the organizer account through the private Supabase admin table.</p><a class="secondary-btn" href="tournaments.html">BACK TO EVENTS</a>';return;}
      gate.hidden=true;workspace.hidden=false;
      await Promise.all([gameOptions(),adminList(),pendingReports()]);
      $("createTournamentForm")?.addEventListener("submit",createEvent);
      $("refreshAdmin")?.addEventListener("click",()=>Promise.all([adminList(),pendingReports()]));
    }catch(err){gate.innerHTML='<h2>Could not verify organizer access</h2><p class="tourney-muted">'+esc(err.message)+'</p>';}
  }

  async function gameOptions(){
    const s=$("adminGameSelect");if(!s)return;const r=await db.from("games").select("id,title").order("title");
    s.innerHTML=r.error?'<option value="">Could not load games</option>':'<option value="">Choose a game</option>'+(r.data||[]).map(g=>'<option value="'+esc(g.id)+'">'+esc(g.title)+'</option>').join("");
  }

  async function createEvent(e){
    e.preventDefault();const f=e.currentTarget,b=$("createTournamentButton");b.disabled=true;msg("createTournamentMessage","Saving tournament draft…");
    try{
      const u=await userNow(),fd=new FormData(f),g=await db.from("games").select("title").eq("id",fd.get("game_id")).single();if(g.error)throw g.error;
      const team=fd.get("registration_type")==="team",title=fd.get("title").trim();
      const row={slug:slugify(title)+"-"+Date.now().toString().slice(-6),title,game_id:fd.get("game_id"),game_name:g.data.title,description:fd.get("description").trim(),rules:fd.get("rules").trim(),format:fd.get("format"),registration_type:fd.get("registration_type"),team_size:team?Number(fd.get("team_size")):1,max_participants:Number(fd.get("max_participants")),platform:fd.get("platform").trim()||"Any",region:fd.get("region").trim()||"India",entry_fee:0,prize_description:fd.get("prize_description").trim(),status:"draft",starts_at:fd.get("starts_at")?new Date(fd.get("starts_at")).toISOString():null,registration_deadline:fd.get("registration_deadline")?new Date(fd.get("registration_deadline")).toISOString():null,created_by:u.id};
      const r=await db.from("tournaments").insert(row);if(r.error)throw r.error;
      msg("createTournamentMessage","Draft saved. Review it and publish from Manage tournaments.","tourney-success");f.reset();await adminList();
    }catch(err){msg("createTournamentMessage",err.message||"Could not save event.","tourney-error");}finally{b.disabled=false;}
  }

  async function adminList(){
    const root=$("adminTournamentList");if(!root)return;const r=await db.from("tournaments").select("*").order("created_at",{ascending:false});
    if(r.error){root.innerHTML=empty(r.error.message);return;}
    root.innerHTML=(r.data||[]).length?r.data.map(t=>'<article class="admin-row"><div><strong>'+esc(t.title)+'</strong><small>'+esc(t.game_name)+' · '+Number(t.registered_count)+' / '+Number(t.max_participants)+' · '+esc(t.slug)+'</small><small>'+esc(statusLabel(t.status))+'</small></div><div class="admin-row-actions"><a class="tourney-link" href="tournament.html?slug='+encodeURIComponent(t.slug)+'">OPEN</a><select data-status-select="'+esc(t.id)+'" aria-label="Tournament status">'+["draft","published","registration_closed","live","completed","cancelled"].map(s=>'<option value="'+s+'" '+(t.status===s?"selected":"")+'>'+statusLabel(s)+'</option>').join("")+'</select><button data-save-status="'+esc(t.id)+'">SAVE</button>'+(t.format==="single_elimination"?'<button data-generate="'+esc(t.id)+'">GENERATE BRACKET</button>':"")+'</div></article>').join(""):empty("No tournaments created yet.");
    root.querySelectorAll("[data-save-status]").forEach(b=>b.addEventListener("click",async()=>{const id=b.dataset.saveStatus,status=root.querySelector('[data-status-select="'+id+'"]').value,r=await db.from("tournaments").update({status}).eq("id",id);if(r.error)alert(r.error.message);else await adminList();}));
    root.querySelectorAll("[data-generate]").forEach(b=>b.addEventListener("click",()=>generateBracket(b.dataset.generate)));
  }

  async function generateBracket(tid){
    if(!confirm("Generate a single-elimination bracket from current registrations? Existing matches will be replaced."))return;
    const q=await db.from("tournament_registrations").select("id,created_at,status,in_game_name,team_name").eq("tournament_id",tid).in("status",["registered","confirmed"]).order("created_at");
    if(q.error){alert(q.error.message);return;}const regs=q.data||[];if(regs.length<2){alert("At least two registered participants are required.");return;}
    const del=await db.from("tournament_matches").delete().eq("tournament_id",tid);if(del.error){alert(del.error.message);return;}
    const size=2**Math.ceil(Math.log2(regs.length)),rounds=Math.log2(size);
    for(let round=1;round<=rounds;round++){
      const count=size/(2**round),rows=[];
      for(let i=0;i<count;i++){const a=round===1?(regs[i*2]?.id||null):null,b=round===1?(regs[i*2+1]?.id||null):null;rows.push({tournament_id:tid,round_number:round,match_number:i+1,participant_a:a,participant_b:b,participant_a_label:round===1&&regs[i*2]?(regs[i*2].team_name||regs[i*2].in_game_name):"",participant_b_label:round===1&&regs[i*2+1]?(regs[i*2+1].team_name||regs[i*2+1].in_game_name):"",winner_label:round===1&&a&&!b?(regs[i*2].team_name||regs[i*2].in_game_name):"",status:round===1&&a&&!b?"bye":"scheduled",winner_registration_id:round===1&&a&&!b?a:null});}
      const ins=await db.from("tournament_matches").insert(rows);if(ins.error){alert("Bracket creation stopped: "+ins.error.message);return;}
    }
    const byes=await db.from("tournament_matches").select("id,round_number,match_number,winner_registration_id,participant_a_label").eq("tournament_id",tid).eq("round_number",1).eq("status","bye");
    for(const m of byes.data||[]){const n=await db.from("tournament_matches").select("id,participant_a,participant_b").eq("tournament_id",tid).eq("round_number",2).eq("match_number",Math.ceil(m.match_number/2)).maybeSingle();if(n.data){const field=m.match_number%2?"participant_a":"participant_b";const labelField=m.match_number%2?"participant_a_label":"participant_b_label";await db.from("tournament_matches").update({[field]:m.winner_registration_id,[labelField]:m.participant_a_label}).eq("id",n.data.id);}}
    alert("Bracket generated. Review it on the public tournament page.");await adminList();
  }

  async function pendingReports(){
    const root=$("pendingReports");if(!root)return;const r=await db.from("tournament_match_reports").select("id,match_id,submitted_by,claimed_winner,evidence_url,notes,created_at").eq("review_status","pending").order("created_at");
    if(r.error){root.innerHTML=empty(r.error.message);return;}if(!(r.data||[]).length){root.innerHTML=empty("No pending result reports. You're all caught up.");return;}
    const mids=[...new Set(r.data.map(x=>x.match_id))],rids=[...new Set(r.data.map(x=>x.claimed_winner))];
    const [m,p]=await Promise.all([db.from("tournament_matches").select("id,round_number,match_number").in("id",mids),db.from("tournament_registrations").select("id,in_game_name,team_name").in("id",rids)]);
    const mm=new Map((m.data||[]).map(x=>[x.id,x])),pp=new Map((p.data||[]).map(x=>[x.id,x]));
    root.innerHTML=r.data.map(x=>{const match=mm.get(x.match_id),person=pp.get(x.claimed_winner);return '<article class="report-card"><strong>Result report · '+(match?'Round '+match.round_number+', Match '+match.match_number:"Match")+'</strong><p>Claimed winner: '+esc(person?.team_name||person?.in_game_name||"Unknown entry")+'<br>Notes: '+esc(x.notes||"No notes")+'<br>Submitted: '+esc(fmt(x.created_at))+'</p>'+(x.evidence_url?'<a class="tourney-link" href="'+esc(x.evidence_url)+'" target="_blank" rel="noopener noreferrer">OPEN EVIDENCE ↗</a>':"")+'<div class="report-actions"><button data-review="accept" data-report="'+esc(x.id)+'" data-match="'+esc(x.match_id)+'" data-winner="'+esc(x.claimed_winner)+'">APPROVE RESULT</button><button data-review="reject" data-report="'+esc(x.id)+'">REJECT</button></div></article>';}).join("");
    root.querySelectorAll("[data-review]").forEach(b=>b.addEventListener("click",()=>reviewReport(b.dataset.report,b.dataset.review,b.dataset.match,b.dataset.winner)));
  }

  async function reviewReport(id,action,matchId,winnerId){
    if(action==="accept"&&!confirm("Approve this result and advance the winner?"))return;
    const u=await userNow(),r=await db.from("tournament_match_reports").update({review_status:action==="accept"?"accepted":"rejected",reviewed_by:u.id,reviewed_at:new Date().toISOString()}).eq("id",id);
    if(r.error){alert(r.error.message);return;}
    if(action==="accept"){const e=await setWinner(matchId,winnerId);if(e){alert(e.message);return;}}
    await pendingReports();
  }

  async function setWinner(matchId,winnerId){
    const q=await db.from("tournament_matches").select("*").eq("id",matchId).single();if(q.error)return q.error;const m=q.data;
    if(![m.participant_a,m.participant_b].includes(winnerId))return new Error("Winner must be one of the match participants.");
    const winnerLabel=winnerId===m.participant_a?m.participant_a_label:m.participant_b_label;
    const u=await db.from("tournament_matches").update({winner_registration_id:winnerId,winner_label:winnerLabel,status:"completed"}).eq("id",matchId);if(u.error)return u.error;
    const n=await db.from("tournament_matches").select("id").eq("tournament_id",m.tournament_id).eq("round_number",m.round_number+1).eq("match_number",Math.ceil(m.match_number/2)).maybeSingle();
    if(n.data){const field=m.match_number%2?"participant_a":"participant_b";const labelField=m.match_number%2?"participant_a_label":"participant_b_label";const a=await db.from("tournament_matches").update({[field]:winnerId,[labelField]:winnerLabel}).eq("id",n.data.id);if(a.error)return a.error;}
    else{await db.from("tournaments").update({status:"completed"}).eq("id",m.tournament_id);}
    return null;
  }

  document.addEventListener("DOMContentLoaded",()=>{if($("tournamentGrid"))listPage();if($("tournamentDetail"))detailPage();if($("adminGate"))adminPage();});
})();