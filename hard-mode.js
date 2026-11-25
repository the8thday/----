/* Hard-only encounter director. Normal/easy never enter these routines. */
const hardBattle={wave:0,delay:2,serial:0};
const HARD_ROLES={support:['护盾支援 · 优先击破','#b5a4ff'],flanker:['侧翼兵 · 留意绕后','#f1bd76'],gunner:['牵制射手 · 利用掩体','#f09291'],suppressor:['封路兵 · 离开落点','#ed9bd2']};
function initHardBattle(){hardBattle.wave=0;hardBattle.delay=2;hardBattle.serial=0;if(difficulty==='hard'){polish.total=8;regularsLeftToSpawn=7;polish.wavePending=0;}}
function hardTeams(){return currentLevel%3===1?[['support','flanker','gunner'],['support','flanker','flanker','suppressor']]:currentLevel%3===2?[['suppressor','flanker','gunner'],['support','flanker','gunner','suppressor']]:[['support','flanker','suppressor'],['support','flanker','flanker','gunner']];}
function spawnHardUnit(role,index=0){
  const boss=role==='boss',oldWave=polish.wave,oldPending=polish.wavePending;
  polish.wave=boss?3:1;polish.wavePending=boss?1:2;
  if(currentLevel===1)spawnOutpostEnemy();else if(currentLevel===2)spawnMeadowEnemy();else if(currentLevel===3)spawnForestEnemy(boss);else spawnExpeditionEnemy(boss);
  polish.wave=oldWave;polish.wavePending=oldPending;
  const e=enemies[enemies.length-1];e.hardRole=role;e.hardSide=index%2?1:-1;e.spawnTimer=1.6;e.fireCd=1+index*.35;e.windup=0;e.recovery=0;e.hardStep=0;e.hardCharge=0;e.hardPhase=1;
  if(!boss){e.hp=e.maxHp=role==='support'?36:role==='flanker'?34:45;e.speed=role==='flanker'?138:75;e.radius=16;
    const points=index%2?[[1780,960],[1780,1660],[1300,960]]:[[820,960],[820,1660],[1300,1660]];
    const p=points.find(p=>Math.hypot(p[0]-player.x,p[1]-player.y)>330)||points[0];e.x=p[0]+(index>=2?(index%2?-90:90):0);e.y=p[1]+(index>=2?70:0);resolveWallCollision(e);
    e.hardWaypoint={x:index%2?1780:820,y:player.y>1300?1550:1050};
  }
  if(boss){e.x=1300;e.y=1010;resolveWallCollision(e);}
  placeTerrainEnemy(e,true);
  e.difficultyTuned=true;return e;
}
function updateHardWaves(dt){
  if(enemies.length)return;
  if(bossPractice||hardBattle.wave>=3){beginLevelTransition();return;}
  hardBattle.delay-=dt;if(hardBattle.delay>0)return;
  hardBattle.wave++;polish.wave=hardBattle.wave;hardBattle.delay=3;
  if(hardBattle.wave===3){spawnHardUnit('boss');bossAlive=true;regularsLeftToSpawn=0;sniperAmmo=Math.max(sniperAmmo,12);}
  else{const team=hardTeams()[hardBattle.wave-1];team.forEach((role,i)=>spawnHardUnit(role,i));regularsLeftToSpawn-=team.length;}
  polish.banner=hardBattle.wave===3?'困难首领 · 引诱冲锋撞墙，抓住破绽':hardBattle.wave===1?'协同小队 · 紫色支援兵保护同伴':'两翼夹击 · 冰霜减速侧翼，优先拆支援';polish.bannerTimer=3;
}
function hardSupportFor(e){return difficulty==='hard'&&e.hardRole&&e.hardRole!=='support'&&!e.isBoss?enemies.find(s=>s.hardRole==='support'&&s.hp>0&&s.spawnTimer<=0&&Math.hypot(s.x-e.x,s.y-e.y)<320&&clearShot(s.x,s.y,e.x,e.y)):null;}
function hardWalk(e,tx,ty,dt){
  e.hardPathTimer=(e.hardPathTimer||0)-dt;
  if(e.hardPathTimer<=0){if(terrain.map){const p=terrainNearest(tx,ty,e.radius+3);tx=p.x;ty=p.y;}e.hardPath=outpostPath(e.x,e.y,tx,ty,e.radius);
    if(!e.hardPath.length)for(const [ox,oy]of [[80,0],[-80,0],[0,80],[0,-80],[120,120],[-120,-120]]){const route=outpostPath(e.x,e.y,tx+ox,ty+oy,e.radius);if(route.length){e.hardPath=route;break;}}
    e.hardPathTimer=.5;}
  if(e.hardPath?.length){if(Math.hypot(e.hardPath[0].x-e.x,e.hardPath[0].y-e.y)<16)e.hardPath.shift();if(e.hardPath.length){tx=e.hardPath[0].x;ty=e.hardPath[0].y;}}
  const dx=tx-e.x,dy=ty-e.y,d=Math.hypot(dx,dy);if(d<4)return;const step=Math.min(d,e.speed*dt);e.x+=dx/d*step;resolveWallCollision(e);e.y+=dy/d*step;resolveWallCollision(e);
}
function hardMark(x,y,w,h,warn,label){experience.hazards.push({x,y,w,h,age:0,warn,duration:.45,damage:10,label});}
function updateHardEnemy(e,dt){
  e.animTime+=dt;e.attackFlashTimer=Math.max(0,e.attackFlashTimer-dt);
  if(e.spawnTimer>0){e.spawnTimer-=dt;return;}
  if(e.isBoss){updateHardBoss(e,dt);return;}
  const d=Math.hypot(player.x-e.x,player.y-e.y),visible=clearShot(e.x,e.y,player.x,player.y);
  if(e.windup>0){e.windup-=dt;if(e.windup<=0){if(e.hardRole!=='suppressor')for(const offset of(e.hardRole==='flanker'?[0]:[-.12,0,.12])){const a=e.aimAngle+offset;enemyBullets.push({x:e.x,y:e.y,vx:Math.cos(a)*260,vy:Math.sin(a)*260,life:3,damage:7});}e.fireCd=e.hardRole==='suppressor'?3.5:2.1;}return;}
  e.fireCd-=dt;
  if(e.hardRole==='support'){
    const ally=enemies.find(a=>a!==e&&!a.isBoss&&a.hp>0);if(ally&&Math.hypot(ally.x-e.x,ally.y-e.y)>160)hardWalk(e,ally.x,ally.y,dt);return;
  }
  if(e.hardRole==='flanker'&&e.hardWaypoint){if(Math.hypot(e.x-e.hardWaypoint.x,e.y-e.hardWaypoint.y)<55)e.hardWaypoint=null;else{hardWalk(e,e.hardWaypoint.x,e.hardWaypoint.y,dt);return;}}
  if(e.fireCd<=0&&d<620&&visible){e.aimAngle=Math.atan2(player.y-e.y,player.x-e.x);e.windup=e.hardRole==='suppressor'?1.4:.9;
    if(e.hardRole==='suppressor')hardMark(player.x,player.y,100,100,1.4,'封路弹 · 换一个掩体');return;}
  if(e.hardRole==='flanker'){
    const tx=clamp(player.x+e.hardSide*210,750,1850),ty=clamp(player.y+100,920,1680);if(d>230||!visible)hardWalk(e,tx,ty,dt);
  }else if(d>340||!visible)hardWalk(e,player.x,player.y,dt);
}
function updateHardBoss(e,dt){
  // Every boss opens with the new pattern; no optional late timer.
  if(missionShield(e)){if(Math.hypot(player.x-e.x,player.y-e.y)>270)hardWalk(e,player.x,player.y,dt);return;}
  const phase=currentLevel===10&&e.hp<e.maxHp*.25?3:e.hp<e.maxHp*.5?2:1;
  if(phase>e.hardPhase){e.hardPhase=phase;e.phase=phase;e.phaseTimer=1.3;e.windup=0;e.hardCharge=0;e.recovery=0;experience.hazards=[];enemyBullets.length=0;e.hardStep=2;e.hardHint='阶段护幕 · 暂不可伤';}
  if(e.phaseTimer>0){e.phaseTimer-=dt;return;}
  if(e.recovery>0){e.recovery-=dt;return;}
  if(e.hardCharge>0){
    const dx=Math.cos(e.aimAngle)*440*dt,dy=Math.sin(e.aimAngle)*440*dt;let stop=1,wall=false;
    for(const w of walls){const t=segmentBox(e.x,e.y,dx,dy,w,e.radius);if(t!==null&&t<=stop){stop=t;wall=true;}}
    const hit=segmentCircle(e.x,e.y,dx,dy,player.x,player.y,e.radius+player.radius);
    if(hit!==null&&hit<=stop)forestDamage(14);
    e.x+=dx*stop;e.y+=dy*stop;e.hardCharge-=dt;
    if(wall||e.hardCharge<=0){e.hardCharge=0;e.recovery=wall?3:1.8;e.fireCd=.8;e.hardHint=wall?'撞墙失衡 · 集中攻击':'冲锋结束 · 反击';spawnBurst(e.x,e.y,'#ffe4a6',12);}return;
  }
  if(e.windup>0){e.windup-=dt;if(e.windup<=0){
    if(e.hardAttack==='rush'){e.hardCharge=1.15;return;}
    if(e.hardAttack==='gap')for(const angle of e.shotAngles)enemyBullets.push({x:e.x,y:e.y,vx:Math.cos(angle)*175,vy:Math.sin(angle)*175,life:4,damage:9});
    e.recovery=1.85;e.fireCd=.8;e.hardHint='招式结束 · 反击窗口';
  }return;}
  if(Math.hypot(player.x-e.x,player.y-e.y)>430){hardWalk(e,player.x,player.y,dt);return;}
  e.fireCd-=dt;if(e.fireCd>0)return;
  const kinds=currentLevel%3===0?['gap','rush','cross']:currentLevel%3===1?['rush','cross','gap']:['cross','rush','gap'];
  e.hardAttack=kinds[e.hardStep++%3];e.attackKind=e.hardAttack==='gap'?'rings':e.hardAttack==='cross'?'cross':'charge';e.aimAngle=Math.atan2(player.y-e.y,player.x-e.x);e.windup=1.4;e.shotAngles=[];
  if(e.hardAttack==='rush'){e.hardHint='锁定冲锋 · 侧移 / 引向墙体';}
  else if(e.hardAttack==='gap'){
    // The gap is visibly to one side of the player, requiring a reposition.
    e.hardGap=e.aimAngle+(e.hardPhase===2?-.65:.65);
    for(let i=0;i<16;i++){const a=e.hardGap+i*Math.PI/8;if(i<=1||i>=15)continue;e.shotAngles.push(a);}
    e.hardHint='缺口弹幕 · 沿绿色通道移动';
  }else{
    const x=player.x,y=player.y;e.windup=2.1;e.hardHint='交错封路 · 先横移，再离开横带';
    hardMark(x,1300,64,800,1.3,'第一拍 · 横向离开');hardMark(1300,y,1120,64,2.1,'第二拍 · 上下离开');
  }
}
function updateHardHazards(dt){for(let i=experience.hazards.length-1;i>=0;i--){const h=experience.hazards[i];h.age+=dt;if(h.age>h.warn+h.duration){experience.hazards.splice(i,1);continue;}if(h.age>=h.warn&&Math.abs(player.x-h.x)<h.w/2+player.radius&&Math.abs(player.y-h.y)<h.h/2+player.radius)forestDamage(h.damage);}}
function drawHardSignals(cx,cy){
  if(difficulty!=='hard')return;
  for(const e of enemies){if(e.hp<=0)continue;const x=e.x-cx,y=e.y-cy;
    if(e.isBoss){forestLabel(e.hardHint||'困难首领 · 留意专属预警',x,y-e.radius-20,'#ffe3a4');
      if(e.windup>0&&e.hardAttack==='rush'){ctx.strokeStyle='#ffcd86';ctx.lineWidth=3;ctx.setLineDash([8,8]);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(e.aimAngle)*510,y+Math.sin(e.aimAngle)*510);ctx.stroke();ctx.setLineDash([]);}
      if(e.windup>0&&e.hardAttack==='gap'){ctx.strokeStyle='#8df3bc';ctx.lineWidth=5;for(const off of [-.38,.38]){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(e.hardGap+off)*530,y+Math.sin(e.hardGap+off)*530);ctx.stroke();}}
      continue;
    }
    if(!HARD_ROLES[e.hardRole])continue;const [label,color]=HARD_ROLES[e.hardRole];forestLabel(label,x,y-e.radius-18,color);
    ctx.strokeStyle=color;ctx.lineWidth=2;ctx.strokeRect(x-20,y-20,40,40);
    const support=hardSupportFor(e);if(support){ctx.strokeStyle='#c0adff88';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(support.x-cx,support.y-cy);ctx.stroke();}
    if(e.windup>0&&e.hardRole!=='suppressor'){ctx.strokeStyle='#ffb9ad';ctx.setLineDash([5,7]);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(e.aimAngle)*560,y+Math.sin(e.aimAngle)*560);ctx.stroke();ctx.setLineDash([]);}
  }
}
