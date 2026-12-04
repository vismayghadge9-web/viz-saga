(() => {
"use strict";
const $=s=>document.querySelector(s);
const canvas=$("#gameCanvas"),ctx=canvas.getContext("2d"),library=$("#arcadeLibrary"),player=$("#arcadePlayer");
const overlay=$("#gameOverlay"),scoreNode=$("#scoreValue"),bestNode=$("#bestValue");
const games={
 space:{title:"VIZ Space Strike",hint:"Move with ← → or A / D. Hold Space or FIRE to shoot.",intro:"Pilot your ship, blast incoming drones and survive as long as you can."},
 rush:{title:"Cyber Rush",hint:"Use ← → to change lanes and ↑ / Space / JUMP to leap.",intro:"Switch lanes, jump barriers and collect glowing energy orbs."},
 dungeon:{title:"Dungeon Clash",hint:"Move with arrow keys or WASD. Avoid the shadow beasts and collect crystals.",intro:"Explore the arena, dodge shadow beasts and gather crystals to score."}
};
let game="space",running=false,raf=0,last=0,score=0,elapsed=0,entities=[],particles=[],keys={},pointer={},playerObj={},cooldown=0,laneCooldown=0,frame=0,lives=3,invuln=0;
const bestKey=id=>"vizArcadeBest_"+id;
const best=id=>Number(localStorage.getItem(bestKey(id))||0);
function setScore(v){score=Math.max(0,Math.floor(v));scoreNode.textContent=score;const b=best(game);if(score>b){localStorage.setItem(bestKey(game),String(score));bestNode.textContent=score;}else bestNode.textContent=b;}\nfunction setLives(v){lives=Math.max(0,v);$("#livesValue").textContent="♥ ".repeat(lives).trim()||"—";}
function launch(id){game=id;library.hidden=true;player.hidden=false;$("#activeGameTitle").textContent=games[id].title;$("#controlHint").textContent=games[id].hint;bestNode.textContent=best(id);setScore(0);$("#overlayTitle").textContent="Ready to play?";$("#overlayText").textContent=games[id].intro;overlay.classList.remove("is-hidden");player.classList.remove("is-playing");player.scrollIntoView({behavior:"smooth",block:"start"});drawIdle();}
function back(){stop();player.hidden=true;library.hidden=false;library.scrollIntoView({behavior:"smooth",block:"start"});}
function stop(){running=false;cancelAnimationFrame(raf);keys={};document.querySelectorAll(".arcade-controls button").forEach(b=>b.classList.remove("pressed"));}
function start(){stop();score=0;setScore(0);setLives(3);invuln=0;elapsed=0;last=0;frame=0;entities=[];particles=[];cooldown=0;laneCooldown=0;keys={};pointer={};playerObj=game==="space"?{x:450,y:445,w:34,h:34}:game==="rush"?{lane:1,jump:0}: {x:450,y:260,r:13,hp:3};overlay.classList.add("is-hidden");player.classList.add("is-playing");running=true;raf=requestAnimationFrame(loop);}
function drawBackground(){ctx.fillStyle="#080b1b";ctx.fillRect(0,0,900,520);ctx.save();ctx.strokeStyle="#1b2142";ctx.lineWidth=1;for(let x=0;x<900;x+=45){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,520);ctx.stroke()}for(let y=0;y<520;y+=45){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(900,y);ctx.stroke()}ctx.restore();}
function text(t,x,y,size=16,color="#e9ddff"){ctx.fillStyle=color;ctx.font="bold "+size+"px Inter,Arial";ctx.fillText(t,x,y);}
function ship(x,y){ctx.save();ctx.translate(x,y);ctx.fillStyle="#a78bfa";ctx.beginPath();ctx.moveTo(0,-22);ctx.lineTo(18,18);ctx.lineTo(0,10);ctx.lineTo(-18,18);ctx.closePath();ctx.fill();ctx.fillStyle="#60a5fa";ctx.fillRect(-4,-2,8,13);ctx.restore();}
function circle(x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
function drawIdle(){drawBackground();if(game==="space")ship(450,420);else if(game==="rush"){ctx.fillStyle="#253c70";ctx.fillRect(410,0,80,520);circle(450,420,17,"#a78bfa");}else{circle(450,260,15,"#a78bfa");}}
function spawn(){if(game==="space"){entities.push({x:35+Math.random()*830,y:-25,r:13+Math.random()*8,s:90+Math.random()*75,hp:1});}
else if(game==="rush"){entities.push({lane:Math.floor(Math.random()*3),y:-35,type:Math.random()<.72?"barrier":"orb",s:210+Math.random()*55});}
else{let x,y;do{x=Math.random()*850+25;y=Math.random()*470+25;}while(Math.hypot(x-playerObj.x,y-playerObj.y)<220);entities.push({x,y,r:12,s:55+Math.random()*35});}}
function burst(x,y,color){for(let i=0;i<9;i++)particles.push({x,y,vx:(Math.random()-.5)*180,vy:(Math.random()-.5)*180,life:.45,color});}
function update(dt){elapsed+=dt;frame++;cooldown-=dt;laneCooldown=Math.max(0,laneCooldown-dt);invuln=Math.max(0,invuln-dt);if(frame%Math.max(18,Math.floor(58-elapsed*1.2))===0)spawn();
if(game==="space"){
 if(keys.left||keys.a)playerObj.x-=330*dt;if(keys.right||keys.d)playerObj.x+=330*dt;playerObj.x=Math.max(25,Math.min(875,playerObj.x));
 if((keys.fire||keys.space)&&cooldown<=0){entities.push({x:playerObj.x,y:playerObj.y-22,r:4,s:520,shot:true});cooldown=.2;}
 entities.forEach(e=>{e.y+= (e.shot?-e.s:e.s)*dt;});
 for(let i=entities.length-1;i>=0;i--){let e=entities[i];if(e.shot){for(let j=entities.length-1;j>=0;j--){let enemy=entities[j];if(!enemy.shot&&Math.hypot(e.x-enemy.x,e.y-enemy.y)<enemy.r+6){burst(enemy.x,enemy.y,"#a78bfa");entities.splice(j,1);if(j<i)i--;entities.splice(i,1);setScore(score+10);break;}}}else if(invuln<=0&&Math.hypot(e.x-playerObj.x,e.y-playerObj.y)<e.r+17){burst(e.x,e.y,"#fb7185");entities.splice(i,1);setLives(lives-1);invuln=1.1;if(lives<=0){endGame("Ship damaged!", "Your ship ran out of lives. Try again and beat your best score.");return;}}}
 entities=entities.filter(e=>e.y>-40&&e.y<560);
 }else if(game==="rush"){
 if(laneCooldown<=0){if(keys.left||keys.a){playerObj.lane=Math.max(0,playerObj.lane-1);laneCooldown=.2;}else if(keys.right||keys.d){playerObj.lane=Math.min(2,playerObj.lane+1);laneCooldown=.2;}}if((keys.jump||keys.up||keys.space)&&playerObj.jump<=0)playerObj.jump=.65;
 playerObj.jump=Math.max(0,playerObj.jump-dt);entities.forEach(e=>e.y+=e.s*dt);
 entities=entities.filter(e=>{if(e.y>420&&e.y<465&&e.lane===playerObj.lane){if(e.type==="orb"){setScore(score+15);burst(450+(e.lane-1)*180,e.y,"#60e5ff");return false;}if(playerObj.jump<=0){setLives(lives-1);burst(360+e.lane*90,e.y,"#fb7185");if(lives<=0){endGame("Run over!", "You ran out of lives. Switch lanes or jump to survive longer.");return false;}return false;}}if(e.y>540)return false;return true;});
 setScore(Math.floor(elapsed*8));
 }else{
 let dx=(keys.right||keys.d?1:0)-(keys.left||keys.a?1:0),dy=(keys.down||keys.s?1:0)-(keys.up||keys.w?1:0),len=Math.hypot(dx,dy)||1;
 playerObj.x=Math.max(18,Math.min(882,playerObj.x+dx/len*210*dt));playerObj.y=Math.max(18,Math.min(502,playerObj.y+dy/len*210*dt));
 entities.forEach((e,i)=>{let a=Math.atan2(playerObj.y-e.y,playerObj.x-e.x);e.x+=Math.cos(a)*e.s*dt;e.y+=Math.sin(a)*e.s*dt;if(invuln<=0&&Math.hypot(e.x-playerObj.x,e.y-playerObj.y)<e.r+playerObj.r){burst(e.x,e.y,"#fb7185");entities.splice(i,1);setLives(lives-1);invuln=1.1;if(lives<=0)endGame("Overrun!", "The shadows caught you. Try another route.");}});
 if(frame%100===0)entities.push({x:Math.random()*850+25,y:Math.random()*470+25,r:9,s:0,crystal:true});
 entities=entities.filter(e=>{if(e.crystal&&Math.hypot(e.x-playerObj.x,e.y-playerObj.y)<22){setScore(score+25);burst(e.x,e.y,"#5eead4");return false;}return true;});
 }
 particles.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;});particles=particles.filter(p=>p.life>0);
}
function render(){drawBackground();
if(game==="space"){entities.forEach(e=>{if(e.shot){ctx.fillStyle="#67e8f9";ctx.fillRect(e.x-2,e.y-9,4,14);}else{circle(e.x,e.y,e.r,"#fb7185");circle(e.x-4,e.y-4,3,"#ffd0dc");}});if(invuln<=0||Math.floor(elapsed*12)%2===0)if(invuln<=0||Math.floor(elapsed*12)%2===0)ship(playerObj.x,playerObj.y);text("DRONES DESTROYED  "+Math.floor(score/10),22,34,13);}
else if(game==="rush"){for(let i=0;i<3;i++){let x=270+i*180;ctx.fillStyle="#1b2450";ctx.fillRect(x-3,0,6,520);}entities.forEach(e=>{let x=360+e.lane*90;if(e.type==="orb")circle(x,e.y,11,"#67e8f9");else{ctx.fillStyle="#fb7185";ctx.fillRect(x-25,e.y-12,50,25);}});let x=360+playerObj.lane*90;circle(x,420-(playerObj.jump>0?85:0),17,"#a78bfa");text("DISTANCE  "+Math.floor(elapsed*8)+" m",22,34,13);}
else{entities.forEach(e=>circle(e.x,e.y,e.r,e.crystal?"#5eead4":"#fb7185"));if(invuln<=0||Math.floor(elapsed*12)%2===0)if(invuln<=0||Math.floor(elapsed*12)%2===0)circle(playerObj.x,playerObj.y,playerObj.r,"#a78bfa");text("CRYSTALS  "+Math.floor(score/25),22,34,13);text("STAY CLEAR OF THE SHADOWS",22,55,10,"#a5a3bd");}
particles.forEach(p=>{ctx.globalAlpha=Math.max(0,p.life*2);circle(p.x,p.y,3,p.color);ctx.globalAlpha=1;});
}
function loop(t){if(!running)return;const dt=Math.min(.035,(t-last||16)/1000);last=t;update(dt);if(running){render();raf=requestAnimationFrame(loop);}}
function endGame(title,message){if(!running)return;stop();overlay.classList.remove("is-hidden");player.classList.remove("is-playing");$("#overlayTitle").textContent=title;$("#overlayText").textContent=message+" Final score: "+score+".";$("#startGame").textContent="PLAY AGAIN";}
document.querySelectorAll("[data-launch]").forEach(b=>b.addEventListener("click",()=>launch(b.dataset.launch)));
$("#arcadeBack").addEventListener("click",back);$("#startGame").addEventListener("click",start);
document.addEventListener("keydown",e=>{const k=e.key.toLowerCase();if(["arrowleft","arrowright","arrowup","arrowdown"," "].includes(k))e.preventDefault();keys[k==="arrowleft"?"left":k==="arrowright"?"right":k==="arrowup"?"up":k==="arrowdown"?"down":k===" "?"space":k]=true;});
document.addEventListener("keyup",e=>{const k=e.key.toLowerCase();keys[k==="arrowleft"?"left":k==="arrowright"?"right":k==="arrowup"?"up":k==="arrowdown"?"down":k===" "?"space":k]=false;});
document.querySelectorAll("[data-control]").forEach(btn=>{const key=btn.dataset.control;const down=e=>{e.preventDefault();keys[key]=true;btn.classList.add("pressed");};const up=e=>{e.preventDefault();keys[key]=false;btn.classList.remove("pressed");};btn.addEventListener("pointerdown",down);["pointerup","pointercancel","pointerleave"].forEach(ev=>btn.addEventListener(ev,up));});
window.addEventListener("blur",()=>{keys={};});
})();
