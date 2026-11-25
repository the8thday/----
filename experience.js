/* Difficulty rules, legible challenge telegraphs and the shared pixel art pass. */
const DIFFICULTIES={
  easy:{name:'简单',description:'轻松清敌 · 无机关操作 · 受伤减半 · 安全后回血',damage:.5,hp:.75,speed:.8},
  normal:{name:'普通',description:'原有规则 · 地图任务 · 换枪与走位',damage:1,hp:1,speed:1},
  hard:{name:'困难',description:'协同敌群 · 两翼夹击 · 冲锋撞墙与缺口弹幕',damage:1,hp:1,speed:1}
};
let difficulty='normal';
let bossPractice=false;
const experience={age:0,lastHurt:0,hp:100,hazards:[],cycle:6};
function chooseDifficulty(value){if(!DIFFICULTIES[value]||polish.mode!=='ready')return;difficulty=value;selectChapter(currentLevel);}
function syncDifficultyMenu(){
  for(const mode of Object.keys(DIFFICULTIES)){const button=document.getElementById('difficulty-'+mode);button.setAttribute('aria-pressed',String(mode===difficulty));button.querySelector('.difficulty-status').textContent=mode===difficulty?'✓ 已选择':'点击选择';}
  if(polish.mode==='ready')document.getElementById('play-button').textContent='开始'+DIFFICULTIES[difficulty].name+'行动 →';
  document.getElementById('difficulty-copy').textContent=DIFFICULTIES[difficulty].description;
  document.getElementById('difficulty-panel').hidden=polish.mode!=='ready';
  document.getElementById('boss-practice').hidden=polish.mode!=='ready'||currentLevel<3;
  document.getElementById('return-menu').hidden=polish.mode==='ready';
  document.getElementById('control-copy').textContent=difficulty==='easy'?'WASD 移动 · 鼠标射击 · SHIFT 翻滚 · 1–5 换枪 · ESC 暂停':'WASD 移动 · 鼠标射击 · SHIFT 翻滚 · 1–5 换枪 · E 操作 · ESC 暂停';
}
function missionBrief(){return difficulty==='easy'?'轻松行动：机关已处理，直接击败敌人和首领即可前进。':MISSION_RULES[currentLevel].title+'。'+MISSION_RULES[currentLevel].help+(currentLevel===1?'。':'。完成地图目标后首领护盾解除。');}
function initExperience(){
  bossPractice=false;
  initHardBattle();
  experience.age=0;experience.lastHurt=0;experience.hp=player.hp;experience.hazards=[];experience.cycle=6;forest.hazards.length=0;
  if(difficulty==='easy'){
    const m=tactics.mission;m.done=true;for(const n of m.nodes){n.done=true;n.delivered=true;}if(m.kind==='escort'){m.nodes[0].y=950;m.nodes[0].progress=1;}
    sniperAmmo=30;
  }
  if(difficulty==='hard'){
    // Islands of cover leave the central cross and the outer route open.
    const layouts=[[[1120,1120,60,60],[1420,1480,60,60]],[[1100,970,70,55],[1430,1610,70,55]],[[1120,1430,55,90],[1430,1100,55,90]]];
    const candidates=[...layouts[(currentLevel-1)%3],[1100,1280,55,65],[1450,1260,55,65],[1220,1510,50,60],[1350,1060,50,60]];
    let placed=0;
    for(const [x,y,w,h]of candidates){
      const box={x,y,w,h,challenge:true};
      if(!walls.some(a=>x<a.x+a.w+30&&x+w>a.x-30&&y<a.y+a.h+30&&y+h>a.y-30)){walls.push(box);if(++placed===2)break;}
    }
  }
}
function incomingDamage(amount){return amount*DIFFICULTIES[difficulty].damage;}
function tuneEncounter(e){
  if(e.difficultyTuned)return;e.difficultyTuned=true;
  const c=DIFFICULTIES[difficulty];e.hp=Math.ceil(e.hp*c.hp);e.maxHp=Math.ceil((e.maxHp||e.hp/c.hp)*c.hp);
  if(e.speed)e.speed*=c.speed;e.challengeCd=8;
}
function updateExperience(dt){
  experience.age+=dt;
  if(player.hp<experience.hp)experience.lastHurt=experience.age;
  if(difficulty==='easy'&&experience.age-experience.lastHurt>5&&!enemies.some(e=>e.hp>0&&Math.hypot(e.x-player.x,e.y-player.y)<280))player.hp=Math.min(player.maxHp,player.hp+5*dt);
  experience.hp=player.hp;
  for(const e of enemies){placeTerrainEnemy(e);tuneEncounter(e);}
  if(difficulty!=='hard')return;
  updateHardHazards(dt);
}

function drawChallenge(cx,cy){
  for(const h of experience.hazards){const active=h.age>=h.warn;ctx.fillStyle=active?'#ee695c88':'#eac47b22';ctx.fillRect(h.x-h.w/2-cx,h.y-h.h/2-cy,h.w,h.h);ctx.strokeStyle=active?'#ff8d78':'#ffd588';ctx.lineWidth=2;ctx.setLineDash(active?[]:[6,6]);ctx.strokeRect(h.x-h.w/2-cx,h.y-h.h/2-cy,h.w,h.h);ctx.setLineDash([]);forestLabel(h.label,h.x-cx,h.y-h.h/2-cy-12,'#ffdb9f');}
}
const BIOME_INK=['','#ed9f6e','#aacc83','#97cbb4','#80cbd4','#debb76','#7bafc1','#acafe4','#b3b787','#cec4b3','#d8ac73'];
function drawBiomeDetails(cx,cy){
  // Deterministic, subdued floor motifs. None masquerade as blocking objects.
  ctx.save();ctx.globalAlpha=.36;const color=BIOME_INK[currentLevel];ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=2;
  for(let i=0;i<42;i++){
    const wx=720+(i*197+currentLevel*53)%1150,wy=875+(i*137)%830;
    if(Math.hypot(wx-1300,wy-1300)<90)continue;
    const x=Math.round(wx-cx),y=Math.round(wy-cy);if(x<-60||x>VIEW_W+60||y<-60||y>VIEW_H+60)continue;
    ctx.beginPath();
    switch(currentLevel){
      case 1:ctx.moveTo(x-15,y+12);ctx.lineTo(x,y);ctx.lineTo(x+8,y+4);ctx.lineTo(x+22,y-10);ctx.stroke();ctx.fillRect(x-2,y-2,4,4);break;
      case 2:for(let j=0;j<3;j++){ctx.fillRect(x+j*7,y-j*3,2,9);ctx.fillRect(x+j*7-2,y-j*3,6,2);}if(i%3===0){ctx.fillRect(x+20,y,4,4);ctx.fillRect(x+18,y+2,8,2);}break;
      case 3:ctx.strokeRect(x-13,y-13,26,26);ctx.fillRect(x-2,y-9,4,18);ctx.fillRect(x-8,y-2,16,4);break;
      case 4:for(let j=0;j<3;j++){ctx.moveTo(x-18+j*5,y+j*7);ctx.lineTo(x+12+j*5,y+j*7);}ctx.stroke();break;
      case 5:for(let j=0;j<3;j++){ctx.moveTo(x-20+j*3,y+j*6);ctx.lineTo(x,y+j*6-5);ctx.lineTo(x+23-j*3,y+j*6);}ctx.stroke();break;
      case 6:ctx.strokeRect(x-17,y-10,34,20);for(let j=0;j<4;j++)ctx.fillRect(x-12+j*7,y-6,2,12);break;
      case 7:ctx.strokeRect(x-20,y-14,40,28);ctx.moveTo(x-20,y);ctx.lineTo(x+20,y);ctx.moveTo(x,y-14);ctx.lineTo(x,y+14);ctx.stroke();ctx.fillRect(x+23,y-18,3,3);break;
      case 8:ctx.strokeRect(x-17,y-6,34,12);ctx.moveTo(x-15,y+10);ctx.lineTo(x+14,y+16);ctx.stroke();break;
      case 9:ctx.fillRect(x-16,y-2,32,4);for(const xx of [-18,12]){ctx.fillRect(x+xx,y-5,6,10);}break;
      case 10:ctx.moveTo(x-20,y-8);ctx.lineTo(x,y-8);ctx.lineTo(x,y+12);ctx.lineTo(x+20,y+12);ctx.stroke();ctx.fillRect(x-23,y-11,6,6);ctx.fillRect(x+18,y+9,6,6);break;
    }
  }
  ctx.restore();
  // Directional floor inlay ties each arena to its theme without adding collisions.
  ctx.save();ctx.globalAlpha=.25;ctx.strokeStyle=color;ctx.lineWidth=2;
  ctx.strokeRect(700-cx,860-cy,1200,880);ctx.setLineDash([4,18]);ctx.strokeRect(712-cx,872-cy,1176,856);ctx.restore();
}
function drawRanger(sx,sy,angle){
  const step=player.isMoving?Math.round(Math.sin(player.walkCycle*Math.PI*2)*3):0;
  ctx.fillStyle='#102330';ctx.fillRect(sx-12,sy+14,25,5);
  ctx.fillStyle='#243b50';ctx.fillRect(sx-9,sy+6+step,7,10);ctx.fillRect(sx+2,sy+6-step,7,10);
  ctx.fillStyle='#cadbd3';ctx.fillRect(sx-9,sy+13+step,7,3);ctx.fillRect(sx+2,sy+13-step,7,3);
  ctx.fillStyle='#101f32';ctx.fillRect(sx-13,sy-9,26,23);ctx.fillRect(sx-10,sy-21,20,17);
  ctx.fillStyle='#e7debb';ctx.fillRect(sx-9,sy-19,18,13);ctx.fillRect(sx-13,sy-6,6,11);ctx.fillRect(sx+7,sy-6,6,11);
  ctx.fillStyle='#64cdb4';ctx.fillRect(sx-7,sy-6,14,14);ctx.fillStyle='#23546a';ctx.fillRect(sx-6,sy+5,12,5);
  ctx.fillStyle='#f4bc75';ctx.fillRect(sx-15,sy-3,4,10);ctx.fillRect(sx-3,sy-4,6,4);
  const face=Math.round(Math.cos(angle)*2);ctx.fillStyle='#15334c';ctx.fillRect(sx-7+face,sy-15,14,6);ctx.fillStyle='#7ee5ed';ctx.fillRect(sx-5+face,sy-14,10,2);
  ctx.fillStyle='#fff1ce';ctx.fillRect(sx-7,sy-19,8,2);ctx.fillStyle='#ec9770';ctx.fillRect(sx+8,sy-17,3,7);
}
window.addEventListener('DOMContentLoaded',()=>{for(const mode of Object.keys(DIFFICULTIES))document.getElementById('difficulty-'+mode).addEventListener('click',()=>{chooseDifficulty(mode);document.getElementById('difficulty-'+mode).focus();});document.getElementById('boss-practice').addEventListener('click',startBossPractice);document.getElementById('return-menu').addEventListener('click',()=>selectChapter(currentLevel));});

function startBossPractice(){
  selectChapter(currentLevel);bossPractice=true;tactics.mission.done=true;
  for(const n of tactics.mission.nodes){n.done=true;n.delivered=true;}
  polish.wave=3;polish.wavePending=0;polish.total=1;regularsLeftToSpawn=0;bossAlive=true;
  if(difficulty==='hard')spawnHardUnit('boss');else if(currentLevel===3)spawnForestEnemy(true);else spawnExpeditionEnemy(true);
  placeTerrainEnemy(enemies[enemies.length-1]);
  polish.banner='首领训练 · 不计入关卡通关';polish.bannerTimer=3;
  resumeGame();
}
