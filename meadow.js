/* Meadow chapter: charge / recover combat in an open, stone-walled grassland. */
const meadow = { spawns:0, dust:[] };
function buildMeadow() {
  const a=polish.bounds;
  walls.push({x:a.x-40,y:a.y-40,w:a.w+80,h:40,rim:true},
    {x:a.x-40,y:a.y+a.h,w:a.w+80,h:40,rim:true},
    {x:a.x-40,y:a.y,w:40,h:a.h,rim:true},{x:a.x+a.w,y:a.y,w:40,h:a.h,rim:true});
  for(const [x,y,w,h] of [[940,1050,160,64],[1500,1100,64,160],[1030,1470,64,160],[1480,1500,160,64],[810,1300,88,56],[1740,1260,88,56]])walls.push({x,y,w,h});
}
function initMeadow() {
  Object.assign(polish,{wave:0,waveDelay:3,wavePending:0,waveSpawn:0,kills:0,total:12,elapsed:0,bannerTimer:0,hurtTimer:0});
  polish.numbers.length=0;meadow.spawns=0;meadow.dust.length=0;
  regularsLeftToSpawn=12;
  // Camp supplies restore a minimum of 60 HP on arrival; direct selection starts at 100.
  player.hp=Math.max(60,player.hp);
  medkits.splice(0,medkits.length,{x:930,y:1390,radius:10,heal:30},{x:1690,y:1370,radius:10,heal:30});
  speedups.splice(0,speedups.length,{x:1300,y:970,radius:10},{x:1300,y:1660,radius:10});
}
function updateMeadowWaves(dt) {
  if(polish.wavePending>0){polish.waveSpawn-=dt;if(polish.waveSpawn<=0){spawnMeadowEnemy();polish.wavePending--;regularsLeftToSpawn--;polish.waveSpawn=1.25;}return;}
  if(enemies.length)return;
  if(polish.wave===3){beginLevelTransition();return;}
  polish.waveDelay-=dt;
  if(polish.waveDelay<=0){polish.wave++;polish.wavePending=[3,4,5][polish.wave-1];polish.waveSpawn=0;polish.waveDelay=4;
    polish.banner=['第一波 · 草浪中的獠牙','第二波 · 渡口夹击','最终波 · 原野守卫'][polish.wave-1];polish.bannerTimer=2.3;effectTone(520,0.2,'triangle',0.035);}
}
function spawnMeadowEnemy() {
  const points=[[1300,940],[1810,990],[1300,1680],[780,1640],[1820,1660],[780,970]];
  let point=points[meadow.spawns++%points.length];
  if(Math.hypot(point[0]-player.x,point[1]-player.y)<320)point=points.reduce((a,b)=>Math.hypot(a[0]-player.x,a[1]-player.y)>Math.hypot(b[0]-player.x,b[1]-player.y)?a:b);
  const elite=polish.wave===3&&polish.wavePending===1;
  const role=elite?'warden':polish.wavePending%3===1?'spirit':'boar';
  const hp=elite?180:role==='spirit'?45:51;
  enemies.push({x:point[0],y:point[1],hp,maxHp:hp,radius:elite?24:role==='boar'?17:14,
    meadow:true,role,isBoss:elite,isSuperBoss:false,speed:elite?75:role==='boar'?92:68,scoreValue:elite?120:20,
    spawnTimer:1.25,animTime:0,attackFlashTimer:0,fireCd:1.2,windup:0,charge:0,recovery:0,aimAngle:0,
    wobblePhase:meadow.spawns%2?1:4,chaseStretch:0,deathColor1:'#bdc978',deathColor2:'#f8df9d',attacks:0});
}
function updateMeadowEnemy(e,dt,index) {
  if(e.hp<=0){spawnEnemyDeath(e.x,e.y,e.isBoss,e.deathColor1,e.deathColor2);enemies.splice(index,1);polish.kills++;player.score+=e.scoreValue;effectTone(150,0.1,'triangle',0.03);return;}
  e.animTime+=dt;e.attackFlashTimer=Math.max(0,e.attackFlashTimer-dt);
  if(e.spawnTimer>0){e.spawnTimer-=dt;return;}
  if(e.recovery>0){e.recovery-=dt;return;}
  if(e.charge>0){
    const speed=e.isBoss?450:380,dx=Math.cos(e.aimAngle)*speed*dt,dy=Math.sin(e.aimAngle)*speed*dt;
    let wallTime=1,blocked=false;
    for(const w of walls){const t=segmentBox(e.x,e.y,dx,dy,w,e.radius);if(t!==null&&t<=wallTime){wallTime=t;blocked=true;}}
    const hit=segmentCircle(e.x,e.y,dx,dy,player.x,player.y,e.radius+player.radius-4);
    if(hit!==null&&hit<=wallTime&&player.dodgeTimer<=0&&polish.hurtTimer<=0){player.hp-=incomingDamage(e.isBoss?16:12);polish.hurtTimer=0.65;triggerScreenFlash('#bd654d',0.16);spawnBurst(player.x,player.y,'#f1c38b',8);}
    e.x+=dx*wallTime;e.y+=dy*wallTime;e.charge-=dt;
    if(blocked||e.charge<=0){e.charge=0;e.recovery=blocked?1.6:1.1;e.fireCd=0.9;spawnBurst(e.x,e.y,'#d5bb86',12);}
    return;
  }
  if(e.windup>0){
    e.windup-=dt;
    if(e.windup<=0){
      if(e.attackKind==='charge'){e.charge=0.9;effectTone(90,0.15,'sawtooth',0.02);}
      else {for(const spread of [-0.22,0,0.22]){const angle=e.aimAngle+spread;enemyBullets.push({x:e.x,y:e.y,vx:Math.cos(angle)*220,vy:Math.sin(angle)*220,life:3,damage:7});}e.recovery=0.6;e.fireCd=1.6;}
    }return;
  }
  const dx=player.x-e.x,dy=player.y-e.y,dist=Math.hypot(dx,dy),visible=clearShot(e.x,e.y,player.x,player.y);
  e.fireCd-=dt;
  if(visible&&dist<560&&e.fireCd<=0&&(e.role==='spirit'||!walls.some(w=>w.gap&&segmentBox(e.x,e.y,dx,dy,w,e.radius)!==null))){e.aimAngle=Math.atan2(dy,dx);e.attackKind=e.role==='spirit'||(e.isBoss&&e.attacks++%2===1)?'fan':'charge';e.windup=e.attackKind==='charge'?1:0.85;return;}
  let tx=player.x,ty=player.y;
  if(!visible||!clearWalk(e.x,e.y,tx,ty,e.radius)){e.pathTimer=(e.pathTimer||0)-dt;if(e.pathTimer<=0){e.route=outpostPath(e.x,e.y,tx,ty,e.radius);e.pathTimer=0.55;}
    if(e.route?.length){if(Math.hypot(e.route[0].x-e.x,e.route[0].y-e.y)<15)e.route.shift();if(e.route.length){tx=e.route[0].x;ty=e.route[0].y;}}}
  let mx=tx-e.x,my=ty-e.y,len=Math.hypot(mx,my)||1;mx/=len;my/=len;
  if(e.role==='spirit'&&visible&&clearWalk(e.x,e.y,player.x,player.y,e.radius)&&dist<310){const sign=e.wobblePhase>3?1:-1;mx=-dy/(dist||1)*sign;my=dx/(dist||1)*sign;}
  e.x+=mx*e.speed*dt;resolveWallCollision(e);e.y+=my*e.speed*dt;resolveWallCollision(e);
}
function drawMeadowFloor(camX,camY) {
  const a=polish.bounds,t=polish.elapsed;
  ctx.fillStyle='#344c37';ctx.fillRect(0,0,VIEW_W,VIEW_H);
  for(let y=Math.floor(camY/32)*32;y<camY+VIEW_H;y+=32)for(let x=Math.floor(camX/32)*32;x<camX+VIEW_W;x+=32){
    const h=tileHash(x/32,y/32),px=Math.floor(x-camX),py=Math.floor(y-camY);
    const inside=x>=a.x&&x<a.x+a.w&&y>=a.y&&y<a.y+a.h;
    ctx.fillStyle=(inside?['#658357','#68865a','#6b895c','#627f53']:['#3c5b3f','#405f42','#456645','#39583c'])[h%4];ctx.fillRect(px,py,32,32);
    if(h%3!==0){const sway=polish.reducedMotion?0:Math.round(Math.sin(t*1.7+x*0.012+y*0.006)*2);
      ctx.fillStyle=inside?'#91a969':'#698554';ctx.fillRect(px+9+sway,py+8,2,6);ctx.fillRect(px+13+sway,py+5,2,8);ctx.fillRect(px+17+sway,py+9,2,5);}
    if(h%17===0&&inside){ctx.fillStyle='#e5d387';ctx.fillRect(px+25,py+23,3,3);ctx.fillStyle='#dac3c0';ctx.fillRect(px+7,py+26,3,3);}
  }
  // A shallow creek is entirely traversable; two stone fords make its role legible.
  for(let x=a.x;x<a.x+a.w;x+=16){const bend=Math.round(Math.sin(x*0.009)*12),sx=Math.floor(x-camX),sy=Math.floor(1310+bend-camY);
    ctx.fillStyle='#a0a17a';ctx.fillRect(sx,sy-8,16,80);ctx.fillStyle='#4e8180';ctx.fillRect(sx,sy,16,62);
    ctx.fillStyle='#85afa0';ctx.fillRect(sx+((Math.floor(t*5)+x/16)%3)*3,sy+18,8,2);ctx.fillRect(sx+4,sy+44,8,2);}
  for(const wx of [1120,1460]){const x=wx-camX,y=1288-camY;ctx.fillStyle='#b0ab86';ctx.fillRect(x,y,96,104);for(let i=0;i<6;i++){ctx.fillStyle=i%2?'#999b79':'#b9b38e';ctx.fillRect(x+3,y+3+i*16,90,14);}}
  // Camp compass and worn footpaths, without a grid-like industrial floor.
  const cx=1300-camX,cy=1215-camY;
  ctx.strokeStyle='#d0c28a88';ctx.lineWidth=3;ctx.strokeRect(cx-40,cy-40,80,80);ctx.fillStyle='#e3cf8d';ctx.fillRect(cx-3,cy-27,6,54);ctx.fillRect(cx-27,cy-3,54,6);
  ctx.font='11px monospace';ctx.textAlign='center';ctx.fillStyle='#edf0bd';ctx.fillText('WINDGRASS / 风原渡口',cx,cy-53);
  for(const m of medkits){const x=m.x-camX,y=m.y-camY;ctx.strokeStyle='#dae4ae';ctx.strokeRect(x-21,y-21,42,42);if(y+34<VIEW_H-120&&y>140){ctx.fillStyle='#eff0c5';ctx.fillText('草药补给 +30',x,y+34);}}
  ctx.textAlign='left';
  // Windborne seeds stay decorative and subdued behind the combat layer.
  for(let i=0;i<18;i++){const x=((i*173+t*14)%a.w)+a.x-camX,y=a.y+((i*137)%a.h)-camY;ctx.fillStyle='#d7dfaf66';ctx.fillRect(Math.floor(x),Math.floor(y+Math.sin(t+i)*5),3,2);}
}
function drawMeadowWalls(camX,camY){
  for(const w of walls){const x=Math.floor(w.x-camX),y=Math.floor(w.y-camY);if(x+w.w<0||y+w.h<0||x>VIEW_W||y>VIEW_H)continue;
    ctx.fillStyle='#24382c70';ctx.fillRect(x+8,y+12,w.w,w.h);
    ctx.fillStyle=w.rim?'#475842':'#687267';ctx.fillRect(x,y,w.w,w.h);
    for(let ry=0;ry<w.h;ry+=16)for(let rx=0;rx<w.w;rx+=32){const tw=Math.min(29,w.w-rx-2),th=Math.min(13,w.h-ry-2);if(tw<=0||th<=0)continue;
      ctx.fillStyle=(rx+ry)%3?'#8d9480':'#9da38b';ctx.fillRect(x+rx+1,y+ry+1,tw,th);ctx.fillStyle='#b2b79b';ctx.fillRect(x+rx+2,y+ry+1,tw-2,2);}
    ctx.fillStyle='#466a42';ctx.fillRect(x,y,Math.min(w.w,46),6);ctx.fillRect(x+w.w-24,y+w.h-8,24,8);
    ctx.fillStyle='#90a565';for(let i=5;i<w.w;i+=27)ctx.fillRect(x+i,y-3,3,7);
  }
}
function drawMeadowSignals(camX,camY){
  for(const e of enemies){if(!e.meadow)continue;const x=e.x-camX,y=e.y-camY;
    if(e.spawnTimer>0){ctx.strokeStyle='#e5db9a';ctx.setLineDash([5,5]);ctx.strokeRect(x-26,y-26,52,52);ctx.setLineDash([]);ctx.fillStyle='#fff0bb';ctx.font='11px monospace';ctx.textAlign='center';ctx.fillText('草丛异动',x,y-33);ctx.textAlign='left';}
    if(e.windup>0){
      for(const spread of(e.attackKind==='fan'?[-0.22,0,0.22]:[0])){
        const dx=Math.cos(e.aimAngle+spread)* (e.attackKind==='charge'? (e.isBoss?405:342):660),dy=Math.sin(e.aimAngle+spread)*(e.attackKind==='charge'?(e.isBoss?405:342):660);
        let end=1;for(const w of walls){const hit=segmentBox(e.x,e.y,dx,dy,w,e.attackKind==='charge'?e.radius:2);if(hit!==null)end=Math.min(end,hit);}
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+dx*end,y+dy*end);
        ctx.strokeStyle=e.attackKind==='charge'?'#f8c27055':'#f3d6b6aa';ctx.lineWidth=e.attackKind==='charge'?e.radius*2:2;ctx.stroke();
        ctx.lineWidth=2;ctx.setLineDash([7,6]);ctx.strokeStyle=e.windup<0.3?'#fff2bf':'#efbd75';ctx.stroke();ctx.setLineDash([]);
      }ctx.fillStyle='#283c2dee';ctx.fillRect(x-29,y-e.radius-(e.isBoss?68:36),58,21);ctx.fillStyle='#fff5c8';ctx.font='bold 15px monospace';ctx.textAlign='center';ctx.fillText(e.attackKind==='charge'?'冲锋！':'散射！',x,y-e.radius-(e.isBoss?52:20));ctx.textAlign='left';
    }
  }
}
function drawMeadowEnemy(e,camX,camY){
  const x=Math.round(e.x-camX),y=Math.round(e.y-camY),r=e.radius;
  ctx.save();ctx.translate(x,y);if(e.spawnTimer>0)ctx.globalAlpha=0.35;
  if(e.role==='spirit'){
    const bob=Math.round(Math.sin(e.animTime*3)*3);ctx.translate(0,bob);
    ctx.fillStyle=e.attackFlashTimer>0?'#fff6dc':'#365a46';ctx.fillRect(-12,-9,24,21);ctx.fillRect(-8,-15,16,32);
    ctx.fillStyle='#a8c88a';ctx.fillRect(-10,-8,20,14);ctx.fillStyle='#dae4b2';ctx.fillRect(-6,-13,12,8);
    ctx.fillStyle='#263d3a';ctx.fillRect(-7,-2,5,4);ctx.fillRect(3,-2,5,4);
    ctx.fillStyle='#e8da9a';ctx.fillRect(-3,7,6,5);ctx.fillStyle='#819e64';ctx.fillRect(-19,-6,7,4);ctx.fillRect(12,-6,7,4);
  }else{
    ctx.rotate(e.charge>0||e.windup>0?e.aimAngle:Math.atan2(player.y-e.y,player.x-e.x));
    ctx.fillStyle='#3b3730';ctx.fillRect(-r-2,-r+3,r*2+3,r*2-6);
    ctx.fillStyle=e.attackFlashTimer>0?'#fff3d0':e.isBoss?'#716147':'#947757';ctx.fillRect(-r,-r+6,r*2,r*2-12);
    ctx.fillStyle='#b9a279';ctx.fillRect(-r+3,-r+6,r+3,5);
    ctx.fillStyle='#463e34';ctx.fillRect(r-6,-7,12,14);
    ctx.fillStyle='#f2dfb4';ctx.fillRect(r-1,-r+2,12,4);ctx.fillRect(r-1,r-6,12,4);
    ctx.fillStyle=e.windup>0?'#ffdd8c':'#ffd2a0';ctx.fillRect(r-5,-9,3,3);ctx.fillRect(r-5,6,3,3);
    ctx.fillStyle='#403e2b';for(const s of[-1,1]){ctx.fillRect(-r+2,s*(r-1)-2,7,4);ctx.fillRect(r-8,s*(r-1)-2,7,4);}
    if(e.isBoss){ctx.fillStyle='#a0b679';ctx.fillRect(-r+4,-6,16,12);ctx.fillStyle='#e4cc8a';ctx.fillRect(-r+8,-3,8,6);}
  }ctx.restore();
  if(e.recovery>0){ctx.fillStyle='#283c2dee';ctx.fillRect(x-41,y-r-(e.isBoss?66:29),82,18);ctx.font='11px monospace';ctx.textAlign='center';ctx.fillStyle='#f7e7a0';ctx.fillText(e.attackKind==='fan'?'喘息':'眩晕 · 反击',x,y-r-(e.isBoss?52:15));ctx.textAlign='left';}
  if(e.hp<e.maxHp||e.isBoss){const w=e.isBoss?70:36;ctx.fillStyle='#293e32';ctx.fillRect(x-w/2,y-r-9,w,4);ctx.fillStyle='#f0cf86';ctx.fillRect(x-w/2,y-r-9,w*Math.max(0,e.hp/e.maxHp),3);}
  if(e.isBoss){ctx.fillStyle='#283c2dee';ctx.fillRect(x-37,y-r-44,74,17);ctx.font='bold 11px monospace';ctx.textAlign='center';ctx.fillStyle='#fff2bd';ctx.fillText('獠牙守卫',x,y-r-31);ctx.textAlign='left';}
}
function selectChapter(level){
  currentLevel=level-1;enemies.length=0;deathEffects.length=0;gameOver=false;win=false;levelTransitionState=null;levelTransitionAlpha=0;newGamePlusCount=0;
  player.hp=100;player.score=0;player.dodgeCooldown=0;player.dodgeTimer=0;player.shootCooldown=0;player.dodgeTrail.length=0;currentWeaponIndex=0;
  screenFlashTimer=0;screenShakeTimer=0;screenShakeIntensity=0;
  polish.kick=0;polish.hurtTimer=0;polish.hitTimer=0;
  startLevel();updateCamera(1);overlay.classList.add('hidden');showGameMenu('ready');
}
