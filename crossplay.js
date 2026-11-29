(() => {
  "use strict";
  const games = [
    {id:"fortnite",name:"Fortnite",platforms:["pc","playstation","xbox","switch","mobile"],summary:"Full crossplay across supported platforms, including console, PC and mobile.",notes:"Crossplay must be enabled on consoles. Epic friends are used to invite players. Availability of the mobile version varies by region and device.",source:"https://www.epicgames.com/help/c-34254770/c-5719365892123/a21762996",sourceLabel:"Epic Games Support"},
    {id:"rocket-league",name:"Rocket League",platforms:["pc","playstation","xbox","switch"],summary:"PC, PlayStation, Xbox and Nintendo Switch players can play together.",notes:"Epic identifies Rocket League as one of its cross-platform first-party games. Account linking and platform settings may affect invitations.",source:"https://store.epicgames.com/news/cross-platform-and-crossplay-gaming-bridging-the-pc-console-divide?lang=en-US",sourceLabel:"Epic Games"},
    {id:"fall-guys",name:"Fall Guys",platforms:["pc","playstation","xbox","switch"],summary:"Crossplay is supported across PC, PlayStation, Xbox and Nintendo Switch.",notes:"Epic identifies Fall Guys as a cross-platform first-party title. Check the current in-game friends and account-linking options.",source:"https://store.epicgames.com/news/cross-platform-and-crossplay-gaming-bridging-the-pc-console-divide?lang=en-US",sourceLabel:"Epic Games"},
    {id:"apex-legends",name:"Apex Legends",platforms:["pc","playstation","xbox","switch"],summary:"Players can party across PC, PlayStation, Xbox and Nintendo Switch.",notes:"Important matchmaking rule: console players normally match with console players. If a console player parties with a PC player, the party enters PC matchmaking. Crossplay is enabled by default.",source:"https://www.ea.com/games/apex-legends/about/frequently-asked-questions",sourceLabel:"EA Support",rules:[{mode:"ranked",note:"Ranked matchmaking and leaderboards have platform-specific rules. Mixed-platform parties should verify the current ranked rules in EA's help page."}]},
    {id:"valorant",name:"VALORANT",platforms:["pc","playstation","xbox"],summary:"PlayStation and Xbox players can play together. PC and console players cannot join the same matches.",notes:"Riot separates PC and console matchmaking to preserve competitive integrity. Account progression can carry across platforms, but that is not crossplay.",source:"https://playvalorant.com/en-us/news/announcements/valorant-coming-to-console-in-australia--new-zealand/",sourceLabel:"Riot Games",blocked:[["pc","playstation"],["pc","xbox"]]},
    {id:"minecraft",name:"Minecraft",platforms:["pc","playstation","xbox","switch","mobile"],summary:"Bedrock Edition supports crossplay across Windows, consoles and mobile. Java Edition plays with Java Edition on PC.",notes:"Edition matters: Bedrock and Java do not natively join the same standard multiplayer worlds. For PC, select the edition that matches your friends.",source:"https://help.minecraft.net/hc/en-us/articles/360058534412-All-Biomes-in-Minecraft",sourceLabel:"Minecraft Help",edition:true},
    {id:"sea-of-thieves",name:"Sea of Thieves",platforms:["pc","playstation","xbox"],summary:"PC, PlayStation 5 and Xbox players can join cross-platform sessions.",notes:"Cross-platform play is enabled by default. PlayStation players can opt out; controller-preference matchmaking is also available. PC storefronts include Steam and Battle.net.",source:"https://www.seaofthieves.com/release-notes/3.4.0",sourceLabel:"Sea of Thieves Release Notes"},
    {id:"destiny-2",name:"Destiny 2",platforms:["pc","playstation","xbox"],summary:"Crossplay supports fireteams across PC, PlayStation and Xbox.",notes:"Competitive playlists use separate console and PC matchmaking pools. If a console player joins a fireteam with a PC player, the group is matched into the PC pool. Crossplay and Cross Save are different features.",source:"https://help.bungie.net/hc/en-us/articles/4403006598164-Destiny-2-Cross-Play-Guide",sourceLabel:"Bungie Help"},
    {id:"helldivers-2",name:"Helldivers 2",platforms:["pc","playstation","xbox"],summary:"PC, PlayStation and Xbox players can play together.",notes:"Crossplay is supported, but cross-save and cross-progression are not. Your progress and purchases do not transfer between platform copies.",source:"https://arrowhead.zendesk.com/hc/en-us/articles/12517679456156-Does-Helldivers-2-have-cross-progression-Can-I-transfer-my-stuff-to-another-account",sourceLabel:"Arrowhead Support"},
    {id:"marvel-rivals",name:"Marvel Rivals",platforms:["pc","playstation","xbox"],summary:"Cross-platform play is available, with different rules for ranked and non-ranked modes.",notes:"Non-ranked modes support crossplay between PC and consoles. Ranked play separates PC from console; PlayStation and Xbox can play together in the console pool.",source:"https://www.marvelrivals.com/devtalk/20240814/40954_1161278.html",sourceLabel:"Marvel Rivals Developer Talk"}
  ];
  const labels={pc:"PC",playstation:"PlayStation",xbox:"Xbox",switch:"Nintendo Switch",mobile:"Mobile"};
  const $=id=>document.getElementById(id);
  const gameSelect=$("crossplayGame"),one=$("platformOne"),two=$("platformTwo"),mode=$("crossplayMode"),edition=$("minecraftEdition");
  const make=(tag,className,text)=>{const n=document.createElement(tag);if(className)n.className=className;if(text!==undefined)n.textContent=text;return n;};
  const orderedPair=(a,b)=>[a,b].sort().join("|");
  function fillGameSelect(){
    games.forEach(g=>{const o=make("option","",g.name);o.value=g.id;gameSelect.append(o);});
    $("crossplayCount").textContent=games.length+" verified game records";
  }
  function getStatus(game,a,b,selectedMode,selectedEdition){
    if(game.id==="minecraft"&&selectedEdition==="java"){
      return a==="pc"&&b==="pc"?{ok:true,title:"YES — SAME EDITION",body:"Both players need Minecraft: Java Edition on PC. Java multiplayer supports Windows, macOS and Linux."}:{ok:false,title:"NO — NOT THE SAME EDITION",body:"Java Edition does not natively crossplay with Bedrock or console/mobile Bedrock players. Choose Bedrock Edition for cross-platform play."};
    }
    if(!game.platforms.includes(a)||!game.platforms.includes(b)){
      const missing=[a,b].filter(p=>!game.platforms.includes(p)).map(p=>labels[p]);
      return {ok:false,title:"NOT SUPPORTED ON BOTH",body:missing.join(" and ")+" is not listed as a supported platform for this game. Check the publisher's current platform availability."};
    }
    if(a===b)return {ok:true,title:"YES — SAME PLATFORM",body:"Both players are on "+labels[a]+". You can use the game's normal multiplayer or party system, subject to account and mode requirements."};
    const pair=orderedPair(a,b);
    if(game.blocked?.some(p=>orderedPair(...p)===pair))return {ok:false,title:"NO — CROSSPLAY NOT SUPPORTED",body:"These platform families cannot join the same matches in this game. "+game.notes};
    if(game.id==="marvel-rivals"&&selectedMode==="ranked"&&pair==="pc|playstation"||game.id==="marvel-rivals"&&selectedMode==="ranked"&&pair==="pc|xbox"){
      return {ok:false,title:"NO — RANKED POOLS ARE SEPARATE",body:"PC and console players cannot join the same ranked matches. PlayStation and Xbox can share the console ranked pool."};
    }
    let body=game.summary+" "+game.notes;
    if(game.id==="marvel-rivals"&&selectedMode==="ranked")body="PlayStation and Xbox can play ranked together. PC ranked matchmaking is separate from console.";
    if(game.id==="destiny-2"&&selectedMode==="ranked"&&((a==="pc")!==(b==="pc")))body="Yes, but a mixed PC/console fireteam is placed in the PC matchmaking pool for competitive activities.";
    if(game.id==="apex-legends"&&((a==="pc")!==(b==="pc")))body="Yes. A console player who parties with a PC player is placed into PC matchmaking.";
    return {ok:true,title:"YES — CROSSPLAY AVAILABLE",body};
  }
  function renderResult(){
    const game=games.find(g=>g.id===gameSelect.value);const result=getStatus(game,one.value,two.value,mode.value,edition.value);
    const box=$("crossplayResult");box.className="crossplay-result "+(result.ok?"is-yes":"is-no");box.replaceChildren();
    box.append(make("div","crossplay-result-icon",result.ok?"✓":"×"));
    const copy=make("div","crossplay-result-copy");copy.append(make("strong","",result.title),make("p","",result.body));
    const source=make("a","crossplay-source","Publisher guidance: "+game.sourceLabel+" ↗");source.href=game.source;source.target="_blank";source.rel="noopener noreferrer";copy.append(source);box.append(copy);
  }
  function renderGameCards(){
    const grid=$("crossplayGameGrid");grid.replaceChildren();
    games.forEach(game=>{
      const card=make("article","crossplay-game-card");
      card.append(make("span","crossplay-card-kicker","CROSSPLAY RECORD"),make("h3","",game.name),make("p","",game.summary));
      const chips=make("div","crossplay-platform-chips");game.platforms.forEach(p=>chips.append(make("span","",labels[p])));card.append(chips);
      const a=make("a","crossplay-source","View publisher source ↗");a.href=game.source;a.target="_blank";a.rel="noopener noreferrer";card.append(a);grid.append(card);
    });
  }
  function syncFields(){
    const game=games.find(g=>g.id===gameSelect.value);
    $("editionField").hidden=!game.edition;
    $("modeField").hidden=game.id==="valorant"||game.id==="minecraft"||game.id==="fortnite"||game.id==="rocket-league"||game.id==="fall-guys"||game.id==="helldivers-2"||game.id==="sea-of-thieves";
  }
  window.VizSagaCrossplay = Object.freeze({ games, getStatus, labels });
  fillGameSelect();renderGameCards();syncFields();renderResult();
  $("checkCrossplay").addEventListener("click",renderResult);
  [gameSelect,one,two,mode,edition].forEach(control=>control.addEventListener("change",()=>{syncFields();renderResult();}));
})();