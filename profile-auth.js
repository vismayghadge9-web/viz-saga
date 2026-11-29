(() => {
  const SUPABASE_URL = "https://vndtflzenvqadfewszwc.supabase.co";
  const SUPABASE_KEY = "sb_publishable_PbLLOewz_0N40IXYH70ANA_EPU4Ll0C";
  const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

  document.addEventListener("DOMContentLoaded", async () => {
    const form = document.getElementById("profileForm");
    if (!form) return;
    const $ = id => document.getElementById(id);
    const message = $("profileMessage");
    const saveButton = form.querySelector('[type="submit"]');
    const editPanel = $("profileEditor");
    const fields = {
      name: $("playerName"), username: $("playerUsername"), bio: $("playerBio"),
      game: $("playerGame"), platform: $("playerPlatform"), style: $("playerStyle")
    };
    const avatarInput = $("avatarUpload");
    const avatarOptions = $("avatarOptions");
    let user = null;
    let profile = null;
    let selectedAvatar = "";
    let pendingAvatarFile = null;
    let previewUrl = "";
    let libraryEntries = [];
    let libraryGames = [];
    let libraryFilter = "all";

    const say = value => { message.textContent = value; };
    const safeText = (id, value) => { const el = $(id); if (el) el.textContent = value; };
    const identity = currentUser => {
      const metadata = currentUser.user_metadata || {};
      const suffix = String(currentUser.id).replace(/-/g, "").slice(-8).toLowerCase();
      let username = String(metadata.username || (currentUser.email || "gamer").split("@")[0])
        .toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 11);
      if (!/^[a-z0-9_]{3,20}$/.test(username)) username = "gamer";
      return {
        id: currentUser.id,
        username,
        display_name: String(metadata.display_name || "VIZ Gamer").trim().slice(0, 24) || "VIZ Gamer",
        bio: "", favorite_game: "", platform: "", gaming_style: "", avatar_url: ""
      };
    };

    function paintAvatar(element, value, fallback = "🎮", allowBlob = false) {
      if (!element) return;
      element.replaceChildren();
      const validUrl = /^https:\/\//i.test(value || "") || (allowBlob && /^blob:/i.test(value || ""));
      if (validUrl) {
        const img = document.createElement("img");
        img.src = value;
        img.alt = "Gamer avatar";
        img.loading = "lazy";
        element.appendChild(img);
      } else {
        element.textContent = value && value.startsWith("preset:") ? value.slice(7) : fallback;
      }
    }

    function displayProfile(p) {
      safeText("displayName", p.display_name || "VIZ Gamer");
      safeText("displayUsername", "@" + (p.username || "gamer"));
      safeText("displayBio", p.bio || "No bio added yet.");
      paintAvatar($("profileAvatar"), p.avatar_url, (p.display_name || "V")[0].toUpperCase());
      safeText("infoUsername", "@" + (p.username || "gamer"));
      safeText("infoGame", p.favorite_game || "Not set");
      safeText("infoPlatform", p.platform || "Not set");
      safeText("infoStyle", p.gaming_style || "Not set");
      safeText("statGame", p.favorite_game || "Not set");
      const xp = Math.max(0, Number(p.xp) || 0);
      const level = Math.floor(xp / 100) + 1;
      const progress = xp % 100;
      const rank = level >= 20 ? "Legend" : level >= 15 ? "Champion" : level >= 10 ? "Elite" : level >= 7 ? "Veteran" : level >= 4 ? "Explorer" : level >= 2 ? "Scout" : "Rookie";
      safeText("xpRankTitle", rank);
      safeText("xpNumber", xp);
      safeText("levelNumber", level);
      safeText("xpLevel", level);
      safeText("xpProgressText", progress + " / 100 XP");
      safeText("xpMessage", (100 - progress) + " XP needed for your next level.");
      $("xpFill").style.width = progress + "%";
      $("xpFill").parentElement.setAttribute("aria-valuenow", String(progress));
    }

    function fillForm() {
      fields.name.value = profile.display_name || "";
      fields.username.value = profile.username || "";
      fields.bio.value = profile.bio || "";
      fields.game.value = profile.favorite_game || "";
      fields.platform.value = profile.platform || "";
      fields.style.value = profile.gaming_style || "";
    }

    async function loadNotifications() {
      const list=$("notificationList"),count=$("notificationCount");
      if(!list)return;
      const {data:items,error}=await db.from("user_notifications")
        .select("id,notification_type,title,body,target_url,read_at,created_at")
        .order("created_at",{ascending:false}).limit(30);
      if(error){list.replaceChildren(makeNode("p","library-empty","Notifications are temporarily unavailable."));return;}
      const rows=items||[],unread=rows.filter(item=>!item.read_at).length;
      if(count)count.textContent=unread+" unread";
      list.replaceChildren();
      if(!rows.length){list.append(makeNode("p","library-empty","You're all caught up. New follows and community updates will appear here."));return;}
      rows.forEach(item=>{
        const row=makeNode("a","notification-item"+(item.read_at?"":" is-unread"));
        row.href=item.target_url||"profile.html";
        const copy=makeNode("span","notification-copy");
        copy.append(makeNode("strong","",item.title),makeNode("span","",item.body||""),makeNode("small","",new Date(item.created_at).toLocaleString()));
        row.append(makeNode("span","notification-dot",item.read_at?"":"●"),copy);
        row.addEventListener("click",async event=>{
          if(item.read_at)return;
          event.preventDefault();
          await db.from("user_notifications").update({read_at:new Date().toISOString()}).eq("id",item.id);
          location.href=row.href;
        });
        list.append(row);
      });
    }
    $("markAllNotificationsRead")?.addEventListener("click",async event=>{
      const button=event.currentTarget;button.disabled=true;
      const {error}=await db.from("user_notifications").update({read_at:new Date().toISOString()}).is("read_at",null);
      button.disabled=false;
      if(error){say("Could not mark notifications as read.");return;}
      await loadNotifications();
    });

    const librarySay = value => { const target=$("libraryMessage"); if(target)target.textContent=value; };
    const libraryStatusLabels = {wishlist:"Wishlist",playing:"Currently playing",completed:"Completed",dropped:"Dropped"};
    const makeNode = (tag,className,text) => { const node=document.createElement(tag); if(className)node.className=className; if(text!==undefined)node.textContent=text; return node; };
    const addOption = (select,value,label) => { const option=document.createElement("option");option.value=value;option.textContent=label;select.appendChild(option); };
    function buildAchievements(entries) {
      const count=entries.length;
      const completed=entries.filter(item=>item.status==="completed").length;
      const genres=new Set(entries.flatMap(item=>item.games?.genres||[]).map(value=>String(value).toLowerCase()));
      return [
        {slug:"first-entry",title:"First Steps",description:"Add your first game to your library.",icon:"🎮",xp:25,unlocked:count>=1},
        {slug:"collector",title:"Collector",description:"Build a collection of 3 games.",icon:"🗂️",xp:50,unlocked:count>=3},
        {slug:"game-curator",title:"Game Curator",description:"Grow your collection to 10 games.",icon:"📚",xp:100,unlocked:count>=10},
        {slug:"library-architect",title:"Library Architect",description:"Build a collection of 25 games.",icon:"🏛️",xp:150,unlocked:count>=25},
        {slug:"game-vault",title:"Game Vault",description:"Build a collection of 50 games.",icon:"🔐",xp:250,unlocked:count>=50},
        {slug:"ultimate-collector",title:"Ultimate Collector",description:"Build a collection of 100 games.",icon:"💎",xp:400,unlocked:count>=100},
        {slug:"first-finish",title:"First Finish",description:"Mark your first game as completed.",icon:"🏁",xp:50,unlocked:completed>=1},
        {slug:"completionist",title:"Completionist",description:"Complete 5 games.",icon:"🏆",xp:100,unlocked:completed>=5},
        {slug:"dedicated-player",title:"Dedicated Player",description:"Complete 10 games.",icon:"🎖️",xp:150,unlocked:completed>=10},
        {slug:"master-finisher",title:"Master Finisher",description:"Complete 25 games.",icon:"🥇",xp:250,unlocked:completed>=25},
        {slug:"legendary-finisher",title:"Legendary Finisher",description:"Complete 50 games.",icon:"👑",xp:400,unlocked:completed>=50},
        {slug:"genre-explorer",title:"Genre Explorer",description:"Collect games across 3 different genres.",icon:"🧭",xp:75,unlocked:genres.size>=3},
        {slug:"genre-specialist",title:"Genre Specialist",description:"Explore 6 different genres.",icon:"🗺️",xp:150,unlocked:genres.size>=6},
        {slug:"genre-master",title:"Genre Master",description:"Explore 10 different genres.",icon:"🌌",xp:250,unlocked:genres.size>=10},
        {slug:"genre-legend",title:"Genre Legend",description:"Explore 15 different genres.",icon:"✨",xp:400,unlocked:genres.size>=15}
      ];
    }
    function renderAchievements(entries) {
      const rules=buildAchievements(entries),unlocked=rules.filter(item=>item.unlocked);
      const xp=unlocked.reduce((sum,item)=>sum+item.xp,0);
      safeText("achievementCount",unlocked.length);
      const list=$("achievementList");
      if(list){
        list.replaceChildren();
        rules.forEach(item=>{
          const card=makeNode("div","achievement"+(item.unlocked?" is-unlocked":""));
          const icon=makeNode("span","achievement-icon",item.icon);
          const copy=makeNode("div","achievement-copy");
          copy.append(makeNode("strong","",item.title),makeNode("p","",item.description));
          const reward=makeNode("span","achievement-xp",item.unlocked?"+"+item.xp+" XP":"LOCKED");
          card.append(icon,copy,reward);list.appendChild(card);
        });
      }
      displayProfile({...profile,xp});
      return xp;
    }
    function renderLibrary() {
      const list=$("libraryList");if(!list)return;
      const visible=libraryFilter==="all"?libraryEntries:libraryEntries.filter(item=>item.status===libraryFilter);
      safeText("libraryTotal",libraryEntries.length+" "+(libraryEntries.length===1?"GAME":"GAMES"));
      list.replaceChildren();
      if(!visible.length){
        list.appendChild(makeNode("p","library-empty",libraryEntries.length?"No games in this section yet.":"Your collection will appear here after you add a game."));
        return;
      }
      visible.forEach(entry=>{
        const game=entry.games||{},card=makeNode("article","library-game-card");
        const art=makeNode("div","library-game-art",((game.title||"VG").split(/\s+/).slice(0,2).map(part=>part[0]).join("").toUpperCase()));
        const coverURL=(()=>{try{const parsed=new URL(game.cover_image_url);return parsed.protocol==="https:"?parsed.href:"";}catch{return "";}})();if(coverURL){
          const image=makeNode("img");image.src=game.cover_image_url;image.alt=(game.title||"Game")+" cover";image.loading="lazy";image.addEventListener("error",()=>image.remove());art.replaceChildren(image);
        }
        const info=makeNode("div","library-game-info");
        info.append(makeNode("strong","",game.title||"Unknown game"),makeNode("p","",((game.genres||[]).slice(0,2).join(" · "))||"Game catalogue"));
        const controls=makeNode("div","library-game-controls");
        const status=document.createElement("select");status.className="library-status-select";status.setAttribute("aria-label","Status for "+(game.title||"game"));
        Object.entries(libraryStatusLabels).forEach(([value,label])=>addOption(status,value,label));status.value=entry.status;
        const rating=document.createElement("select");rating.className="library-rating-select";rating.setAttribute("aria-label","Your rating for "+(game.title||"game"));
        addOption(rating,"","No rating");for(let n=10;n>=1;n--)addOption(rating,String(n),n+"/10");rating.value=entry.rating?String(entry.rating):"";
        const remove=makeNode("button","library-remove","REMOVE");remove.type="button";remove.setAttribute("aria-label","Remove "+(game.title||"game")+" from your library");
        status.addEventListener("change",()=>updateLibraryEntry(entry,{status:status.value},status));
        rating.addEventListener("change",()=>updateLibraryEntry(entry,{rating:rating.value?Number(rating.value):null},rating));
        remove.addEventListener("click",()=>removeLibraryEntry(entry,remove));
        controls.append(status,rating,remove);
        card.append(art,info,controls);list.appendChild(card);
      });
    }
    async function loadLibrary() {
      const [gamesResult,libraryResult]=await Promise.all([
        db.from("games").select("id,title,slug,genres,platforms,cover_image_url").order("title"),
        db.from("user_game_library").select("id,game_id,status,rating,personal_note,created_at,updated_at,games(id,title,slug,genres,platforms,cover_image_url)").eq("user_id",user.id).order("updated_at",{ascending:false})
      ]);
      if(gamesResult.error)throw gamesResult.error;
      if(libraryResult.error)throw libraryResult.error;
      libraryGames=gamesResult.data||[];libraryEntries=libraryResult.data||[];
      const select=$("libraryGameSelect");
      if(select){select.replaceChildren();addOption(select,"","Choose a game from the catalogue");libraryGames.forEach(game=>addOption(select,game.id,game.title));}
      renderLibrary();renderAchievements(libraryEntries);
    }
    async function updateLibraryEntry(entry,updates,control) {
      control.disabled=true;librarySay("Updating your collection...");
      try{
        const {error}=await db.from("user_game_library").update({...updates,updated_at:new Date().toISOString()}).eq("id",entry.id).eq("user_id",user.id);
        if(error)throw error;
        await loadLibrary();librarySay("Your game entry has been updated.");
      }catch(error){librarySay(error.message||"Could not update this game.");renderLibrary();}
      finally{control.disabled=false;}
    }
    async function removeLibraryEntry(entry,button) {
      if(!window.confirm("Remove this game from your VIZ ID library?"))return;
      button.disabled=true;librarySay("Removing game...");
      try{
        const {error}=await db.from("user_game_library").delete().eq("id",entry.id).eq("user_id",user.id);
        if(error)throw error;
        await loadLibrary();librarySay("Game removed from your collection.");
      }catch(error){librarySay(error.message||"Could not remove this game.");}
      finally{button.disabled=false;}
    }
    $("addLibraryForm")?.addEventListener("submit",async event=>{
      event.preventDefault();
      const gameId=$("libraryGameSelect").value,status=$("libraryStatusSelect").value,button=$("addLibraryButton");
      if(!gameId){librarySay("Choose a game before adding it.");return;}
      button.disabled=true;button.textContent="ADDING...";
      try{
        const {error}=await db.from("user_game_library").insert({user_id:user.id,game_id:gameId,status});
        if(error?.code==="23505")throw new Error("That game is already in your library. Change its status in your collection instead.");
        if(error)throw error;
        $("libraryGameSelect").value="";await loadLibrary();librarySay("Game added to your VIZ ID collection. Keep going to unlock achievements!");
      }catch(error){librarySay(error.message||"Could not add this game. Please try again.");}
      finally{button.disabled=false;button.textContent="＋ ADD GAME";}
    });
    document.querySelectorAll("[data-library-filter]").forEach(button=>button.addEventListener("click",()=>{
      libraryFilter=button.dataset.libraryFilter;
      document.querySelectorAll("[data-library-filter]").forEach(item=>{const active=item===button;item.classList.toggle("active",active);item.setAttribute("aria-pressed",String(active));});
      renderLibrary();
    }));

    try {
      const { data, error } = await db.auth.getUser();
      if (error || !data.user) {
        window.location.replace("login.html");
        return;
      }
      user = data.user;
      say("Loading your gamer profile...");
      const { data: existing, error: readError } = await db.from("profiles")
        .select("id, username, display_name, bio, favorite_game, platform, gaming_style, xp, avatar_url")
        .eq("id", user.id).maybeSingle();
      if (readError) throw readError;

      if (existing) {
        profile = existing;
      } else {
        const row = identity(user);
        let { error: createError } = await db.from("profiles").insert(row);
        if (createError?.code === "23505") {
          const suffix = String(user.id).replace(/-/g, "").slice(-8).toLowerCase();
          row.username = (row.username.slice(0, 11) + "_" + suffix).slice(0, 20);
          ({ error: createError } = await db.from("profiles").insert(row));
        }
        if (createError) throw createError;
        profile = row;
      }
      fillForm();
      selectedAvatar = profile.avatar_url || "";
      displayProfile(profile);
      await loadLibrary();
      await loadNotifications();
      say("");
    } catch (error) {
      say("Could not load your profile: " + (error.message || "Please refresh and try again."));
      return;
    }

    avatarOptions?.querySelectorAll("[data-avatar]").forEach(button => {
      button.classList.toggle("selected", selectedAvatar === "preset:" + button.dataset.avatar);
      button.addEventListener("click", () => {
        selectedAvatar = "preset:" + button.dataset.avatar;
        pendingAvatarFile = null;
        if (avatarInput) avatarInput.value = "";
        avatarOptions.querySelectorAll("[data-avatar]").forEach(option =>
          option.classList.toggle("selected", option === button));
        paintAvatar($("profileAvatar"), selectedAvatar);
        say("Avatar selected. Save your profile to apply it.");
      });
    });

    avatarInput?.addEventListener("change", () => {
      const file = avatarInput.files?.[0];
      if (!file) return;
      const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
      if (!allowed.includes(file.type) || file.size > 2 * 1024 * 1024) {
        avatarInput.value = "";
        say("Choose a PNG, JPG, WEBP or GIF image smaller than 2 MB.");
        return;
      }
      pendingAvatarFile = file;
      selectedAvatar = "";
      avatarOptions?.querySelectorAll("[data-avatar]").forEach(option => option.classList.remove("selected"));
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = URL.createObjectURL(file);
      paintAvatar($("profileAvatar"), previewUrl, "🎮", true);
      say("Picture ready. Save your profile to upload it.");
    });

    $("editProfileBtn")?.addEventListener("click", () => {
      fillForm();
      editPanel.classList.add("open");
      editPanel.scrollIntoView({ behavior: "smooth", block: "start" });
      fields.name.focus();
    });
    $("cancelEdit")?.addEventListener("click", () => {
      editPanel.classList.remove("open");
      fillForm();
      say("");
    });

    form.addEventListener("submit", async event => {
      event.preventDefault();
      const username = fields.username.value.trim().replace(/^@+/, "").toLowerCase();
      if (!/^[a-z0-9_]{3,20}$/.test(username)) {
        say("Username must be 3–20 characters using letters, numbers or underscores.");
        fields.username.focus();
        return;
      }
      if (!fields.name.value.trim()) {
        say("Please enter a display name.");
        fields.name.focus();
        return;
      }

      saveButton.disabled = true;
      saveButton.textContent = "SAVING...";
      say("Saving your profile...");
      try {
        let avatarUrl = selectedAvatar || profile.avatar_url || "";
        if (pendingAvatarFile) {
          const extension = pendingAvatarFile.type === "image/jpeg" ? "jpg" : pendingAvatarFile.type.split("/")[1];
          const filePath = user.id + "/avatar." + extension;
          const { error: uploadError } = await db.storage.from("avatars").upload(filePath, pendingAvatarFile, {
            cacheControl: "3600", contentType: pendingAvatarFile.type, upsert: true
          });
          if (uploadError) throw uploadError;
          const { data: publicUrl } = db.storage.from("avatars").getPublicUrl(filePath);
          avatarUrl = publicUrl.publicUrl + "?v=" + Date.now();
        }
        const updates = {
          display_name: fields.name.value.trim().slice(0, 24),
          username,
          bio: fields.bio.value.trim().slice(0, 150),
          favorite_game: fields.game.value,
          platform: fields.platform.value,
          gaming_style: fields.style.value,
          avatar_url: avatarUrl,
          updated_at: new Date().toISOString()
        };
        const { data: updated, error } = await db.from("profiles").update(updates)
          .eq("id", user.id)
          .select("id, username, display_name, bio, favorite_game, platform, gaming_style, xp, avatar_url")
          .single();
        if (error) throw error;
        profile = updated;
        selectedAvatar = avatarUrl;
        pendingAvatarFile = null;
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        previewUrl = "";
        renderAchievements(libraryEntries);
        editPanel.classList.remove("open");
        say("Profile saved successfully!");
      } catch (error) {
        say(error.message || "Your profile could not be saved. Please try again.");
      } finally {
        saveButton.disabled = false;
        saveButton.textContent = "Save Profile";
      }
    });

    $("logoutBtn")?.addEventListener("click", async event => {
      const button = event.currentTarget;
      button.disabled = true;
      button.textContent = "LOGGING OUT...";
      try {
        const { error } = await db.auth.signOut();
        if (error) throw error;
        window.location.replace("login.html");
      } catch (error) {
        say("Logout failed: " + (error.message || "Please try again."));
        button.disabled = false;
        button.textContent = "LOG OUT";
      }
    });
  });
})();