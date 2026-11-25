/* Chapter III: luminous ruins, delayed ground hazards, a two-phase elder. */
const forest = { hazards:[], spawnIndex:0, bossPhase:0 };
function buildForest(){
  const a=polish.bounds;
  walls.push({x:a.x-40,y:a.y-40,w:a.w+80,h:40,rim:true},{x:a.x-40,y:a.y+a.h,w:a.w+80,h:40,rim:true},{x:a.x-40,y:a.y,w:40,h:a.h,rim:true},{x:a.x+a.w,y:a.y,w:40,h:a.h,rim:true});
  for(const [x,y,w,h]of[[980,1080,80,100],[1530,1080,80,100],[920,1420,100,76],[1580,1430,100,76],[1150,1570,80,72],[1420,1570,80,72]])walls.push({x,y,w,h});
}
function initForest(){
  Object.assign(polish,{wave:0,waveDelay:3,wavePending:0,waveSpawn:0,kills:0,total:8,elapsed:0,bannerTimer:0,hurtTimer:0});
  polish.numbers.length=0;forest.hazards.length=0;forest.spawnIndex=0;forest.bossPhase=0;
  regularsLeftToSpawn=7;bossPending=false;bossAlive=false;player.hp=Math.max(70,player.hp);
  medkits.splice(0,medkits.length,{x:860,y:1290,radius:10,heal:35},{x:1740,y:1290,radius:10,heal:35});
  speedups.splice(0,speedups.length,{x:1300,y:1660,radius:10});
}
function updateForestWaves(dt){
  if(polish.wavePending>0){polish.waveSpawn-=dt;if(polish.waveSpawn<=0){spawnForestEnemy(false);polish.wavePending--;regularsLeftToSpawn--;polish.waveSpawn=1.1;}return;}
  if(enemies.length)return;
  if(polish.wave===3){forest.hazards.length=0;beginLevelTransition();return;}
  polish.waveDelay-=dt;
  if(polish.waveDelay<=0){polish.wave++;polish.waveDelay=4;polish.waveSpawn=0;
    if(polish.wave===3){spawnForestEnemy(true);bossAlive=true;sniperAmmo=Math.max(sniperAmmo,10);}
    else polish.wavePending=polish.wave===1?3:4;
    polish.banner=['第一幕 · 菌光苏醒','第二幕 · 林间猎影','终幕 · 千年树心'][polish.wave-1];polish.bannerTimer=2.4;effectTone(280,0.25,'sine',0.04);}
}
function spawnForestEnemy(boss){
  const points=[[1300,960],[1780,1050],[1300,1670],[800,1600],[1780,1630],[800,970],[1300,960]];
  let p=boss?[1300,1010]:points[forest.spawnIndex++%points.length];
  if(!boss&&Math.hypot(p[0]-player.x,p[1]-player.y)<280)p=points.reduce((a,b)=>Math.hypot(a[0]-player.x,a[1]-player.y)>Math.hypot(b[0]-player.x,b[1]-player.y)?a:b);
  const role=boss?'elder':forest.spawnIndex%2?'spore':'moth',hp=boss?460:role==='spore'?51:34;
  enemies.push({x:p[0],y:p[1],hp,maxHp:hp,radius:boss?40:15,forest:true,role,isBoss:boss,isSuperBoss:false,scoreValue:boss?240:25,
    speed:role==='spore'?55:95,spawnTimer:boss?2:1.2,animTime:0,attackFlashTimer:0,fireCd:1.2,windup:0,recovery:0,
    phase:1,phaseTimer:0,aimAngle:0,casts:0,chaseStretch:0,wobblePhase:forest.spawnIndex%2?1:4,deathColor1:'#a391de',deathColor2:'#92efc6'});
}
function forestDamage(amount){
  if(player.dodgeTimer>0||polish.hurtTimer>0||levelTransitionState||gameOver)return;
  player.hp-=incomingDamage(amount);polish.hurtTimer=0.55;triggerScreenFlash('#c262a0',0.15);spawnBurst(player.x,player.y,'#ed9cc6',8);effectTone(90,0.1,'triangle',0.025);
}
function updateForestHazards(dt){
  for(let i=forest.hazards.length-1;i>=0;i--){const h=forest.hazards[i];h.age+=dt;
    if(h.age>=h.warn+h.duration){forest.hazards.splice(i,1);continue;}
    if(h.age<h.warn)continue;
    const hit=h.kind==='circle'?Math.hypot(player.x-h.x,player.y-h.y)<h.r+player.radius:
      Math.abs(player.x-h.x)<h.w/2+player.radius&&Math.abs(player.y-h.y)<h.h/2+player.radius;
    if(hit)forestDamage(h.damage);
  }
}
function forestBloom(x,y,r=48,warn=1.25,damage=10){
  const a=polish.bounds;forest.hazards.push({kind:'circle',x:clamp(x,a.x+r,a.x+a.w-r),y:clamp(y,a.y+r,a.y+a.h-r),r,age:0,warn,duration:0.5,damage});
}
function prepareForestCast(e){
  e.aimAngle=Math.atan2(player.y-e.y,player.x-e.x);
  if(!e.isBoss){e.attackKind=e.role==='spore'?'bloom':'needles';e.windup=e.role==='spore'?1.25:0.8;
    if(e.role==='spore')forestBloom(player.x,player.y);return;}
  e.attackKind=['roots','blooms','ring'][e.casts++%3];
  if(e.attackKind==='roots'){
    e.windup=1.4;const a=polish.bounds;
    forest.hazards.push({kind:'lane',x:player.x,y:a.y+a.h/2,w:44,h:a.h,age:0,warn:1.4,duration:0.65,damage:14});
    if(e.phase===2)forest.hazards.push({kind:'lane',x:a.x+a.w/2,y:player.y,w:a.w,h:44,age:0,warn:1.4,duration:0.65,damage:14});
  }else if(e.attackKind==='blooms'){
    e.windup=1.5;for(const offset of [[0,0],[-105,65],[105,65]])forestBloom(player.x+offset[0],player.y+offset[1],e.phase===2?62:48,1.5,12);
  }else e.windup=1.2;
}
function updateForestEnemy(e,dt,index){
  if(e.hp<=0){spawnEnemyDeath(e.x,e.y,e.isBoss,e.deathColor1,e.deathColor2);enemies.splice(index,1);polish.kills++;player.score+=e.scoreValue;
    if(e.isBoss){bossAlive=false;forest.hazards.length=0;enemyBullets.length=0;forest.bossPhase=0;screenShakeTimer=0.4;screenShakeIntensity=5;}
    effectTone(e.isBoss?70:240,0.18,'triangle',0.03);return;}
  e.animTime+=dt;e.attackFlashTimer=Math.max(0,e.attackFlashTimer-dt);
  if(e.spawnTimer>0){e.spawnTimer-=dt;return;}
  if(e.isBoss&&e.phase===1&&e.hp<=e.maxHp/2){
    e.phase=2;e.phaseTimer=1.8;e.windup=0;e.recovery=0;e.fireCd=0.4;forest.hazards.length=0;enemyBullets.length=0;
    polish.banner='树心觉醒 · 根刺交错，持续移动';polish.bannerTimer=2.6;forest.bossPhase=2;spawnBurst(e.x,e.y,'#db9af3',35);
  }
  if(e.phaseTimer>0){e.phaseTimer-=dt;return;}
  if(e.isBoss)forest.bossPhase=e.phase;
  if(e.recovery>0){e.recovery-=dt;return;}
  if(e.windup>0){e.windup-=dt;if(e.windup<=0){
      const angles=e.attackKind==='needles'?[-0.08,0.08]:e.attackKind==='ring'?Array.from({length:e.phase===2?12:8},(_,i)=>i*Math.PI*2/(e.phase===2?12:8)):[];
      for(const offset of angles){const angle=e.aimAngle+offset;enemyBullets.push({x:e.x,y:e.y,vx:Math.cos(angle)*(e.isBoss?180:245),vy:Math.sin(angle)*(e.isBoss?180:245),life:4,damage:e.isBoss?9:7});}
      e.recovery=e.isBoss?2.0:0.55;e.fireCd=e.isBoss?0.6:1.3;e.attackFlashTimer=0.12;
    }return;}
  e.fireCd-=dt;
  const dx=player.x-e.x,dy=player.y-e.y,d=Math.hypot(dx,dy),visible=clearShot(e.x,e.y,player.x,player.y);
  if(e.fireCd<=0&&(e.isBoss||d<600&&visible)){prepareForestCast(e);return;}
  if(e.isBoss)return;
  let tx=player.x,ty=player.y;
  if(!visible||!clearWalk(e.x,e.y,tx,ty,e.radius)){e.pathTimer=(e.pathTimer||0)-dt;if(e.pathTimer<=0){e.route=outpostPath(e.x,e.y,tx,ty,e.radius);e.pathTimer=0.55;}
    if(e.route?.length){if(Math.hypot(e.route[0].x-e.x,e.route[0].y-e.y)<14)e.route.shift();if(e.route.length){tx=e.route[0].x;ty=e.route[0].y;}}}
  let mx=tx-e.x,my=ty-e.y,n=Math.hypot(mx,my)||1;mx/=n;my/=n;
  if(visible&&d<300){const sign=e.wobblePhase>3?1:-1;mx=-dy/(d||1)*sign;my=dx/(d||1)*sign;}
  e.x+=mx*e.speed*dt;resolveWallCollision(e);e.y+=my*e.speed*dt;resolveWallCollision(e);
}
function forestHitDamage(e,damage){return (e.forest||difficulty==='hard'&&e.hardRole)&&e.isBoss&&e.recovery>0?Math.round(damage*1.5):damage;}
function drawForestFloor(camX,camY){
  const a=polish.bounds,t=polish.elapsed;
  ctx.fillStyle='#0a1722';ctx.fillRect(0,0,VIEW_W,VIEW_H);
  for(let y=Math.floor(camY/40)*40;y<camY+VIEW_H;y+=40)for(let x=Math.floor(camX/40)*40;x<camX+VIEW_W;x+=40){
    const h=tileHash(x/40,y/40),sx=Math.floor(x-camX),sy=Math.floor(y-camY),inside=x>=a.x&&x<a.x+a.w&&y>=a.y&&y<a.y+a.h;
    ctx.fillStyle=inside?['#173233','#183536','#1a3738','#173334'][h%4]:['#0c2027','#10252a','#11282b','#0e2228'][h%4];ctx.fillRect(sx,sy,40,40);
    if(h%3===0){ctx.fillStyle='#31544b';ctx.fillRect(sx+8,sy+24,16,2);ctx.fillRect(sx+14,sy+20,2,10);ctx.fillStyle='#436b56';ctx.fillRect(sx+10,sy+18,4,2);}
    if(h%9===0){ctx.fillStyle='#12292d';ctx.fillRect(sx+23,sy+7,10,6);ctx.fillStyle='#2d4a46';ctx.fillRect(sx+24,sy+6,7,2);}
  }
  // Broken ritual rings and radial runes; background geometry never implies a hazard.
  const cx=1300-camX,cy=1280-camY;
  ctx.strokeStyle='#3b626266';ctx.lineWidth=8;ctx.setLineDash([60,16]);ctx.beginPath();ctx.arc(cx,cy,230,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
  ctx.strokeStyle='#52747866';ctx.lineWidth=2;ctx.beginPath();ctx.arc(cx,cy,210,0,Math.PI*2);ctx.stroke();
  for(let i=0;i<12;i++){const an=i*Math.PI/6,x=Math.round(cx+Math.cos(an)*220),y=Math.round(cy+Math.sin(an)*220);ctx.fillStyle='#81b6a6';ctx.fillRect(x-2,y-6,4,12);ctx.fillStyle='#365556';ctx.fillRect(x-6,y-2,12,4);}
  const ex=1300-camX,ey=1010-camY;ctx.fillStyle='#254244';ctx.fillRect(ex-72,ey-58,144,116);ctx.strokeStyle='#68847b';ctx.strokeRect(ex-66,ey-52,132,104);
  // Bioluminescent mushroom gardens: sparse, grouped and outside the center lane.
  for(const [wx,wy]of[[830,1000],[1780,970],[850,1570],[1750,1580],[1130,940],[1470,1690]]){
    const x=wx-camX,y=wy-camY;drawPixelGlow(wx,wy,38,'#75dcce',camX,camY,0.2);
    for(let i=0;i<5;i++){const mx=Math.round(x+(i%3)*17-20),my=Math.round(y+Math.floor(i/3)*20);ctx.fillStyle='#b1d2c1';ctx.fillRect(mx-2,my,4,12);ctx.fillStyle=i%2?'#9a82c5':'#6ecbb9';ctx.fillRect(mx-8,my-5,16,6);ctx.fillRect(mx-5,my-8,10,4);ctx.fillStyle='#e1ead1';ctx.fillRect(mx-4,my-5,3,2);}
  }
  for(let i=0;i<28;i++){const wx=a.x+(i*179)%a.w+Math.sin(t*0.45+i)*10,wy=a.y+(i*137)%a.h;ctx.fillStyle=i%3?'#b1dfaa66':'#c2b6f0aa';ctx.fillRect(Math.round(wx-camX),Math.round(wy-camY+Math.sin(t+i)*5),2,2);}
  for(const m of medkits){const x=m.x-camX,y=m.y-camY;ctx.strokeStyle='#77b8a0';ctx.strokeRect(x-22,y-22,44,44);if(y>140&&y<VIEW_H-155)forestLabel('月露 +35',x,y+37,'#c0ebd1');}
}
function drawForestWalls(camX,camY){
  for(const w of walls){const x=Math.round(w.x-camX),y=Math.round(w.y-camY);if(x+w.w<0||y+w.h<0||x>VIEW_W||y>VIEW_H)continue;
    ctx.fillStyle='#040c1799';ctx.fillRect(x+10,y+14,w.w,w.h);ctx.fillStyle='#24393a';ctx.fillRect(x,y,w.w,w.h);
    ctx.fillStyle=w.rim?'#244035':'#446056';ctx.fillRect(x+3,y+3,w.w-6,w.h-10);
    for(let i=8;i<w.w;i+=16){ctx.fillStyle='#203830';ctx.fillRect(x+i,y+8,3,w.h-20);ctx.fillStyle='#62806a';ctx.fillRect(x+i+4,y+5,2,w.h-15);}
    ctx.fillStyle='#456c4b';ctx.fillRect(x,y,w.w,7);ctx.fillStyle='#86b3a0';ctx.fillRect(x+8,y+7,Math.min(24,w.w-16),3);
    if(!w.rim){ctx.fillStyle='#97c6bd';ctx.fillRect(x+w.w/2-3,y+20,6,20);ctx.fillRect(x+w.w/2-9,y+27,18,4);ctx.fillStyle='#273c36';ctx.fillRect(x+4,y+w.h-14,w.w-8,10);}
  }
}
function forestLabel(text,x,y,color='#f2d1ec'){
  ctx.font='bold 11px monospace';ctx.textAlign='center';const w=text.length*12+12;ctx.fillStyle='#10202eea';ctx.fillRect(x-w/2,y-14,w,20);ctx.fillStyle=color;ctx.fillText(text,x,y);ctx.textAlign='left';
}
function drawForestSignals(camX,camY){
  for(const h of forest.hazards){const x=h.x-camX,y=h.y-camY,active=h.age>=h.warn;
    ctx.strokeStyle=active?'#ffb5b9':'#d89ae8';ctx.fillStyle=active?'#e2637977':'#b770c62b';ctx.lineWidth=active?3:2;ctx.setLineDash(active?[]:[7,5]);
    if(h.kind==='circle'){ctx.beginPath();ctx.arc(x,y,h.r,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.arc(x,y,h.r*Math.min(1,h.age/h.warn),0,Math.PI*2);ctx.stroke();}
    else{ctx.fillRect(x-h.w/2,y-h.h/2,h.w,h.h);ctx.strokeRect(x-h.w/2,y-h.h/2,h.w,h.h);}
    ctx.setLineDash([]);
    if(active){const radius=h.kind==='circle'?h.r:Math.min(h.w,h.h)/2;for(let i=0;i<5;i++){ctx.fillStyle='#e8b6db';ctx.fillRect(x-radius+i*radius/2,y-10-(i%2)*8,3,20+(i%2)*8);}}
  }
  for(const e of enemies){if(!e.forest)continue;const x=e.x-camX,y=e.y-camY;
    if(e.spawnTimer>0){ctx.strokeStyle='#a9d6c3';ctx.strokeRect(x-e.radius-8,y-e.radius-8,e.radius*2+16,e.radius*2+16);forestLabel(e.expedition?(e.isBoss?'首领抵达':'敌影接近'):e.isBoss?'古树苏醒':'菌群凝聚',x,y-e.radius-18);}
    if(e.windup>0&&(e.attackKind==='ring'||e.attackKind==='needles')){
      const offsets=e.attackKind==='needles'?[-0.08,0.08]:Array.from({length:e.phase===2?12:8},(_,i)=>i*Math.PI*2/(e.phase===2?12:8));
      for(const offset of offsets){const dx=Math.cos(e.aimAngle+offset)*600,dy=Math.sin(e.aimAngle+offset)*600;let end=1;
        for(const w of walls){const t=segmentBox(e.x,e.y,dx,dy,w,2);if(t!==null)end=Math.min(end,t);}
        ctx.strokeStyle='#d0a5de88';ctx.lineWidth=1;ctx.setLineDash([5,9]);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+dx*end,y+dy*end);ctx.stroke();ctx.setLineDash([]);}
    }
  }
}
function drawForestEnemy(e,camX,camY){
  const x=Math.round(e.x-camX),y=Math.round(e.y-camY),flash=e.attackFlashTimer>0;
  ctx.save();ctx.translate(x,y);if(e.spawnTimer>0)ctx.globalAlpha=0.4;
  if(e.isBoss){
    for(const [rx,ry,rw,rh]of[[-55,24,40,14],[15,24,40,14],[-58,-24,22,45],[36,-24,22,45]]){ctx.fillStyle='#345651';ctx.fillRect(rx,ry,rw,rh);ctx.fillStyle='#527968';ctx.fillRect(rx+3,ry+3,rw-6,4);}
    ctx.fillStyle=flash?'#ecdfdc':'#39544b';ctx.fillRect(-32,-43,64,88);ctx.fillStyle='#59715c';ctx.fillRect(-26,-37,52,74);
    ctx.fillStyle='#273c38';ctx.fillRect(-18,-26,36,56);ctx.fillStyle=e.phase===2?'#c884d9':'#78cbb9';ctx.fillRect(-11,-19,22,36);
    ctx.fillStyle=e.recovery>0?'#fff0c5':'#d7e8d8';ctx.fillRect(-6,-12,12,22);
    for(const [lx,ly,lw]of[[-50,-60,40],[-24,-74,48],[10,-60,42],[-34,-50,68]]){ctx.fillStyle=e.phase===2?'#665985':'#426b60';ctx.fillRect(lx,ly,lw,22);ctx.fillStyle=e.phase===2?'#a18dc0':'#75a391';ctx.fillRect(lx+4,ly+2,lw-8,4);}
    ctx.fillStyle='#ead1a5';ctx.fillRect(-24,-26,7,4);ctx.fillRect(17,-26,7,4);
  }else if(e.role==='spore'){
    ctx.fillStyle=flash?'#fff1dd':'#8b8eb1';ctx.fillRect(-8,0,16,19);ctx.fillStyle='#c0a5de';ctx.fillRect(-20,-10,40,13);ctx.fillRect(-15,-18,30,10);ctx.fillRect(-8,-23,16,6);
    ctx.fillStyle='#e9dbc9';ctx.fillRect(-12,-12,5,4);ctx.fillRect(6,-15,5,4);ctx.fillStyle='#293945';ctx.fillRect(-6,4,4,4);ctx.fillRect(3,4,4,4);
  }else{
    const wing=14+Math.round(Math.sin(e.animTime*12)*4);ctx.fillStyle=flash?'#fff1dd':'#88bfbd';ctx.fillRect(-wing-6,-10,wing,18);ctx.fillRect(6,-10,wing,18);ctx.fillStyle='#547e94';ctx.fillRect(-wing-4,-6,wing-4,9);ctx.fillRect(8,-6,wing-4,9);ctx.fillStyle='#dbc9a5';ctx.fillRect(-4,-15,8,30);ctx.fillStyle='#fff2cf';ctx.fillRect(-3,-11,6,4);
  }ctx.restore();
  if(!e.isBoss&&e.hp<e.maxHp){ctx.fillStyle='#142332';ctx.fillRect(x-20,y-32,40,4);ctx.fillStyle='#d6acdc';ctx.fillRect(x-20,y-32,40*Math.max(0,e.hp/e.maxHp),3);}
}
function drawForestBossHud(){
  const e=enemies.find(e=>e.forest&&e.isBoss);if(!e)return;
  const w=Math.min(400,VIEW_W-70),x=(VIEW_W-w)/2,y=VIEW_W>=850?24:140;
  ctx.fillStyle='#101f2df2';ctx.fillRect(x,y,w,76);ctx.fillStyle=e.phase===2?'#d7a8eb':'#b5e4c9';ctx.font='bold 12px monospace';ctx.textAlign='center';
  ctx.fillText(`千年树心  /  ${e.phase===2?'II · 怒放':'I · 沉眠'}  /  ${Math.max(0,Math.ceil(e.hp))}`,VIEW_W/2,y+18);ctx.textAlign='left';
  const status=e.spawnTimer>0?'古树苏醒 · 暂不可伤':e.phaseTimer>0?'觉醒护幕 · 暂不可伤':e.recovery>0?'树心暴露 · 伤害 ×1.5':e.windup>0?{roots:'根刺 · 离开紫色带',blooms:'孢子 · 离开紫色圈',ring:'星芒 · 穿过弹幕空隙'}[e.attackKind]:'保持移动 · 留意地面预警';
  ctx.textAlign='center';ctx.fillStyle=e.recovery>0?'#f6df9a':'#efd2ed';ctx.font='bold 11px monospace';ctx.fillText(status,VIEW_W/2,y+60);ctx.textAlign='left';
  ctx.fillStyle='#30434c';ctx.fillRect(x+12,y+29,w-24,7);ctx.fillStyle=e.recovery>0?'#edcf87':e.phase===2?'#ba81d3':'#6abca6';ctx.fillRect(x+12,y+29,(w-24)*Math.max(0,e.hp/e.maxHp),7);
}
