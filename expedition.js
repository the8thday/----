/* Later chapters share timing/collision rules, while their attacks and scenery differ. */
const EXPEDITIONS = {
  4:{name:'潮汐遗港',english:'TIDAL<br>HARBOR<span>_</span>',elite:'深海巨蟹',mission:'突破潮汐封锁',footer:'TIDAL HARBOR / 海洋',brief:'沿沉没港口前进，利用防波堤截断水母弹幕。巨蟹会封锁横向航道，离开预警潮带，再趁甲壳张开反击。',tip:'虚线潮带先预警后爆发 · 防波堤挡弹 · 张甲时反击',floor:['#153344','#173b49'],wall:'#356577',accent:'#78e3db',kind:'ocean',bossHp:420,attacks:['tide','fan','rings'],layout:[[970,1040,160,48],[1470,1120,160,48],[970,1460,160,48],[1470,1530,160,48]]},
  5:{name:'流沙圣所',english:'DUNE<br>SANCTUM<span>_</span>',elite:'沙海守卫者',mission:'击破沙海封印',footer:'DUNE SANCTUM / 沙漠',brief:'穿越沙丘与断裂方尖碑。守卫者掀起连锁钻地冲击，随后封锁十字走廊；预警落点固定后，前后移动离开沙爆。',tip:'连锁沙爆逐点爆发 · 十字锁定后斜移 · 核心暴露时反击',floor:['#4b3929','#503f2c'],wall:'#94704a',accent:'#f4ce87',kind:'desert',bossHp:460,attacks:['burrow','cross','fan'],layout:[[970,1090,70,150],[1550,1020,70,150],[1000,1490,150,60],[1490,1510,150,60]]},
  6:{name:'霓虹断城',english:'NEON<br>RUINS<span>_</span>',elite:'重装镇压机甲',mission:'穿越封锁街区',footer:'NEON RUINS / 废弃城市',brief:'沿废弃街道突破机甲封锁。侦察狙击手会锁定射线，炮手标记落点；用建筑残墙挡住直射，再绕到开阔路口反击。',tip:'狙击射线锁定后侧移 · 实体残墙挡弹 · 炮击圈不能硬扛',floor:['#26333e','#2b3943'],wall:'#586e82',accent:'#83dbe4',kind:'city',bossHp:480,attacks:['snipe','barrage','fan'],regular:['snipe','mines'],layout:[[960,1050,120,150],[1510,1090,170,65],[960,1460,170,65],[1540,1450,100,150]]},
  7:{name:'星环哨站',english:'ORBITAL<br>WATCH<span>_</span>',elite:'星际掠夺者',mission:'夺回轨道中枢',footer:'ORBITAL WATCH / 太空',brief:'穿过太阳能阵列与轨道中枢。异星哨兵释放缓慢环形弹幕，首领把星芒与十字射线交替使用；在弹幕尚未扩散前选择间隙。',tip:'缓慢弹幕也会封路 · 从间隙穿过 · 翻滚可越过火力',floor:['#172139','#1a263e'],wall:'#545b8b',accent:'#b7a4f6',kind:'space',bossHp:500,attacks:['orbit','cross','rings'],regular:['fan','orbit'],layout:[[960,1070,130,65],[1510,1070,130,65],[960,1470,130,65],[1510,1470,130,65]]},
  8:{name:'铁雨前线',english:'IRONRAIN<br>FRONT<span>_</span>',elite:'暴走攻城坦克',mission:'瓦解炮兵阵地',footer:'IRONRAIN FRONT / 战场',brief:'穿过战壕与沙袋防线。迫击炮手持续标记地面，坦克交替齐射和区域炮击；战壕可通行，沙袋才是实体掩体。',tip:'炮击先标记后落弹 · 战壕可通行 · 不要在落点停留',floor:['#303b2d','#35412f'],wall:'#78815a',accent:'#d1d999',kind:'war',bossHp:520,attacks:['barrage','fan','tide'],regular:['snipe','barrage'],layout:[[950,1110,180,38],[1490,1110,180,38],[950,1510,180,38],[1490,1510,180,38]]},
  9:{name:'白骨回廊',english:'OSSUARY<br>GROVE<span>_</span>',elite:'骸骨巨龙',mission:'终结骨林诅咒',footer:'OSSUARY GROVE / 白骨森林',brief:'在巨兽遗骨与骨柱之间穿行。骨牢会在周围显形并留下缺口，及时走出包围；巨龙随后吐出扇形骨矛并引爆地面。',tip:'骨牢保留双缺口 · 紫圈出现时寻找出口 · 骨柱能挡直射',floor:['#312a38','#382e3d'],wall:'#817480',accent:'#e5d5bc',kind:'bone',bossHp:540,attacks:['cage','fan','burrow'],regular:['fan','cage'],layout:[[980,1050,50,170],[1570,1050,50,170],[980,1430,50,170],[1570,1430,50,170]]},
  10:{name:'熔炉之心',english:'FOUNDRY<br>HEART<span>_</span>',elite:'毁灭者 · 终焉核心',mission:'关闭战争熔炉',footer:'FOUNDRY HEART / 工厂',brief:'突入生产线与压力机之间的熔炉中枢。毁灭者经历三阶段：压机封锁、炮火过载、最后的核心失控。每次变阶段会清除旧攻击，观察新预警后再出手。',tip:'三阶段终战 · 压机之间留有走廊 · 核心暴露时集中反击',floor:['#25343a','#2a3a40'],wall:'#6b7a7c',accent:'#e8bd76',kind:'factory',bossHp:640,attacks:['press','snipe','barrage'],regular:['snipe','mines'],layout:[[950,1080,160,65],[1490,1080,160,65],[950,1500,160,65],[1490,1500,160,65]]}
};
function expeditionInfo(){return EXPEDITIONS[currentLevel];}
function buildExpedition(level){
  const a=polish.bounds;walls.push({x:a.x-40,y:a.y-40,w:a.w+80,h:40,rim:true},{x:a.x-40,y:a.y+a.h,w:a.w+80,h:40,rim:true},{x:a.x-40,y:a.y,w:40,h:a.h,rim:true},{x:a.x+a.w,y:a.y,w:40,h:a.h,rim:true});
  for(const [x,y,w,h]of EXPEDITIONS[level].layout)walls.push({x,y,w,h});
}
function initExpedition(){
  initForest();polish.total=6;regularsLeftToSpawn=5;superBossPending=false;superBossAlive=false;
  polish.waveDelay=2;player.hp=Math.max(80,player.hp);
  medkits.splice(0,medkits.length,{x:850,y:1300,radius:10,heal:40},{x:1750,y:1300,radius:10,heal:40});
}
function spawnExpeditionEnemy(boss){
  const cfg=expeditionInfo(),points=[[1300,1010],[1600,1300],[1030,1300],[1300,1580],[1630,950]];
  const idx=forest.spawnIndex++,p=boss?[1300,1010]:points[idx%5];
  const hp=boss?cfg.bossHp:idx%2?51:34;
  enemies.push({x:p[0],y:p[1],hp,maxHp:hp,radius:boss?36:16,forest:true,expedition:true,isBoss:boss,isSuperBoss:false,role:idx%2?'caster':'gunner',scoreValue:boss?300:30,speed:70,spawnTimer:boss?1.6:1.1,animTime:0,attackFlashTimer:0,fireCd:1.3,windup:0,recovery:0,phase:1,phaseTimer:0,aimAngle:0,casts:0,wobblePhase:idx%2?1:4,deathColor1:cfg.accent,deathColor2:'#f4d5a0'});
}
function updateExpeditionWaves(dt){
  if(polish.wavePending>0){polish.waveSpawn-=dt;if(polish.waveSpawn<=0){spawnExpeditionEnemy(false);polish.wavePending--;regularsLeftToSpawn--;polish.waveSpawn=1.1;}return;}
  if(enemies.length)return;
  if(polish.wave===3){forest.hazards.length=0;beginLevelTransition();return;}
  polish.waveDelay-=dt;if(polish.waveDelay>0)return;
  polish.wave++;polish.waveDelay=2.5;polish.waveSpawn=0;
  if(polish.wave===3){spawnExpeditionEnemy(true);bossAlive=true;sniperAmmo=Math.max(sniperAmmo,12);}else polish.wavePending=polish.wave===1?2:3;
  polish.banner=polish.wave===3?`终幕 · ${expeditionInfo().elite}`:`第 ${polish.wave} 幕 · ${expeditionInfo().mission}`;polish.bannerTimer=2;
}
function expeditionLane(x,y,w,h,warn=1.35){forest.hazards.push({kind:'lane',x,y,w,h,age:0,warn,duration:0.45,damage:12});}
function prepareExpeditionCast(e){
  const cfg=expeditionInfo();e.aimAngle=Math.atan2(player.y-e.y,player.x-e.x);
  e.attackKind=e.isBoss?cfg.attacks[e.casts++%cfg.attacks.length]:(cfg.regular||['fan','mines'])[e.role==='caster'?1:0];
  if(e.isBoss&&currentLevel===10&&e.phase===3)e.attackKind=['press','rings','barrage'][e.casts%3];
  e.windup=1.35;e.shotAngles=[];e.shotSpeed=220;
  const x=player.x,y=player.y,a=polish.bounds;
  switch(e.attackKind){
    case 'tide':for(let i=0;i<(e.phase>=2?3:2);i++)expeditionLane(a.x+a.w/2,y+(i-1)*150,a.w,48);break;
    case 'mines':forestBloom(x,y,e.isBoss?65:40,1.35,10);if(e.isBoss){forestBloom(x-130,y+80,50,1.7,10);forestBloom(x+130,y+80,50,2,10);}break;
    case 'fan':e.shotAngles=(e.isBoss?[-.42,-.21,0,.21,.42]:[-.16,0,.16]).map(v=>e.aimAngle+v);break;
    case 'rings':e.shotSpeed=165;e.shotAngles=Array.from({length:e.phase>=2?12:8},(_,i)=>e.aimAngle+i*Math.PI*2/(e.phase>=2?12:8));break;
    case 'burrow':for(let i=0;i<4;i++)forestBloom(x+(i-1.5)*85,y,43,1.2+i*.22,11);e.windup=1.9;break;
    case 'cross':expeditionLane(x,a.y+a.h/2,42,a.h);expeditionLane(a.x+a.w/2,y,a.w,42);break;
    case 'snipe':e.shotSpeed=420;e.windup=1.6;e.shotAngles=[e.aimAngle];if(e.phase>=2)e.shotAngles.push(e.aimAngle-.12,e.aimAngle+.12);break;
    case 'orbit':e.shotSpeed=135;e.shotAngles=Array.from({length:10},(_,i)=>e.aimAngle+i*Math.PI/5+.15);break;
    case 'barrage':for(let i=0;i<5;i++)forestBloom(x+(i%3-1)*110,y+(Math.floor(i/3)-.5)*140,48,1.2+i*.18,12);e.windup=2;break;
    case 'cage':for(let i=0;i<8;i++){if(i===e.casts%8||i===(e.casts+1)%8)continue;const t=i*Math.PI/4;forestBloom(x+Math.cos(t)*120,y+Math.sin(t)*120,40,1.6,12);}e.windup=1.6;break;
    case 'press':expeditionLane(x-100,a.y+a.h/2,70,a.h,1.5);expeditionLane(x+100,a.y+a.h/2,70,a.h,1.5);if(e.phase>=2)expeditionLane(a.x+a.w/2,y,a.w,40,1.8);e.windup=1.8;break;
  }
}
function updateExpeditionEnemy(e,dt,index){
  if(e.hp<=0||e.spawnTimer>0){updateForestEnemy(e,dt,index);return;}
  e.animTime+=dt;e.attackFlashTimer=Math.max(0,e.attackFlashTimer-dt);
  if(e.isBoss&&e.phase===1&&e.hp<=e.maxHp/2){e.phase=2;e.phaseTimer=1.5;e.windup=0;e.recovery=0;e.fireCd=.5;forest.hazards.length=0;enemyBullets.length=0;polish.banner=`${expeditionInfo().elite} · 第二阶段`;polish.bannerTimer=2;}
  if(e.isBoss&&currentLevel===10&&e.phase===2&&e.phaseTimer<=0&&e.hp<=e.maxHp*.25){e.phase=3;e.phaseTimer=1.8;e.windup=0;e.recovery=0;e.fireCd=.6;forest.hazards.length=0;enemyBullets.length=0;polish.banner='最终阶段 · 核心失控';polish.bannerTimer=2.4;}
  if(e.phaseTimer>0){e.phaseTimer-=dt;return;}
  if(e.recovery>0){e.recovery-=dt;return;}
  if(e.windup>0){e.windup-=dt;if(e.windup<=0){for(const angle of e.shotAngles)enemyBullets.push({x:e.x,y:e.y,vx:Math.cos(angle)*e.shotSpeed,vy:Math.sin(angle)*e.shotSpeed,life:4,damage:e.isBoss?10:7});e.recovery=e.isBoss?1.9:.6;e.fireCd=e.isBoss?.7:1.6;}return;}
  e.fireCd-=dt;const d=Math.hypot(player.x-e.x,player.y-e.y),visible=clearShot(e.x,e.y,player.x,player.y);
  if(e.fireCd<=0&&(e.isBoss||d<550&&visible)){prepareExpeditionCast(e);return;}
  if(e.isBoss)return;
  let tx=player.x,ty=player.y;
  if(!visible||!clearWalk(e.x,e.y,tx,ty,e.radius)){e.pathTimer=(e.pathTimer||0)-dt;if(e.pathTimer<=0){e.route=outpostPath(e.x,e.y,tx,ty,e.radius);e.pathTimer=.5;}if(e.route?.length){if(Math.hypot(e.route[0].x-e.x,e.route[0].y-e.y)<15)e.route.shift();if(e.route.length){tx=e.route[0].x;ty=e.route[0].y;}}}
  if(visible&&d<220)return;
  const n=Math.hypot(tx-e.x,ty-e.y)||1;e.x+=(tx-e.x)/n*e.speed*dt;resolveWallCollision(e);e.y+=(ty-e.y)/n*e.speed*dt;resolveWallCollision(e);
}
const EXPEDITION_ATTACK_NAMES={tide:'潮汐封路 · 离开横向潮带',mines:'地面标记 · 移动脱离',fan:'扇形齐射 · 侧移躲避',rings:'环形弹幕 · 寻找空隙',burrow:'钻地追猎 · 前后避开沙爆',cross:'十字封锁 · 斜向脱离',snipe:'狙击锁定 · 侧移或进掩体',orbit:'轨道弹幕 · 穿越间隙',barrage:'炮击阵列 · 离开落点',cage:'骨牢 · 从缺口逃离',press:'压力机 · 留意安全走廊'};
function drawExpeditionSignals(cx,cy){
  drawForestSignals(cx,cy);
  for(const e of enemies){if(!e.expedition||e.windup<=0)continue;for(const angle of e.shotAngles){let end=1,dx=Math.cos(angle)*700,dy=Math.sin(angle)*700;for(const w of walls){if(w.gap)continue;const hit=segmentBox(e.x,e.y,dx,dy,w,2);if(hit!==null)end=Math.min(end,hit);}ctx.strokeStyle='#ffb8c294';ctx.lineWidth=1.5;ctx.setLineDash([8,8]);ctx.beginPath();ctx.moveTo(e.x-cx,e.y-cy);ctx.lineTo(e.x-cx+dx*end,e.y-cy+dy*end);ctx.stroke();ctx.setLineDash([]);}}
}
function drawExpeditionFloor(cx,cy){
  const c=expeditionInfo(),t=polish.elapsed,a=polish.bounds;ctx.fillStyle='#08141f';ctx.fillRect(0,0,VIEW_W,VIEW_H);
  for(let y=Math.floor(cy/40)*40;y<cy+VIEW_H;y+=40)for(let x=Math.floor(cx/40)*40;x<cx+VIEW_W;x+=40){const h=tileHash(x/40,y/40),sx=Math.round(x-cx),sy=Math.round(y-cy);ctx.fillStyle=c.floor[h%2];ctx.fillRect(sx,sy,40,40);ctx.fillStyle=c.accent+'30';if(h%3===0){ctx.fillRect(sx+5,sy+23,22,2);ctx.fillRect(sx+12,sy+26,19,2);}}
  ctx.strokeStyle=c.accent+'44';ctx.lineWidth=3;ctx.strokeRect(a.x+60-cx,a.y+60-cy,a.w-120,a.h-120);
  // Central navigation route; solid walls are drawn separately and always block shots.
  ctx.fillStyle=c.accent+'13';ctx.fillRect(1250-cx,a.y-cy,100,a.h);ctx.setLineDash([16,22]);ctx.strokeStyle=c.accent+'55';ctx.beginPath();ctx.moveTo(1300-cx,a.y-cy);ctx.lineTo(1300-cx,a.y+a.h-cy);ctx.stroke();ctx.setLineDash([]);
  for(let i=0;i<18;i++){const x=a.x+80+(i*173)%(a.w-160)-cx,y=a.y+70+(i*113)%(a.h-140)-cy;ctx.fillStyle=c.accent+'55';
    if(c.kind==='ocean'){ctx.strokeStyle=c.accent+'33';ctx.strokeRect(x,y-Math.floor(t*10+i*7)%40,6,6);ctx.fillRect(x-5,y,3,18);ctx.fillRect(x+5,y+6,3,12);}
    else if(c.kind==='desert'){ctx.fillRect(x,y,7,22);ctx.fillRect(x-7,y+6,20,5);}
    else if(c.kind==='space'){ctx.fillRect(x,y,3,3);ctx.fillRect(x-3,y+1,9,1);}
    else if(c.kind==='bone'){ctx.fillRect(x,y,5,24);ctx.fillRect(x-5,y,15,5);ctx.fillRect(x-5,y+19,15,5);}
    else {ctx.fillRect(x,y,28,5);ctx.fillRect(x+4,y+9,16,3);}
  }
  drawExpeditionLandmarks(c,cx,cy);
  for(const m of medkits){ctx.strokeStyle=c.accent;ctx.strokeRect(m.x-cx-22,m.y-cy-22,44,44);}
}
function drawExpeditionWalls(cx,cy){const c=expeditionInfo();for(const w of walls){const x=Math.round(w.x-cx),y=Math.round(w.y-cy);ctx.fillStyle='#07101c';ctx.fillRect(x+7,y+10,w.w,w.h);ctx.fillStyle=c.wall;ctx.fillRect(x,y,w.w,w.h);ctx.fillStyle=c.accent+'77';ctx.fillRect(x+3,y+3,w.w-6,5);ctx.fillStyle='#10212b88';for(let i=12;i<w.w;i+=24)ctx.fillRect(x+i,y+9,3,w.h-14);if(!w.rim){ctx.fillStyle=c.accent;ctx.fillRect(x+10,y+13,6,6);ctx.fillRect(x+w.w-16,y+13,6,6);}}}
function drawExpeditionEnemy(e,cx,cy){
  const c=expeditionInfo(),x=Math.round(e.x-cx),y=Math.round(e.y-cy),r=e.radius;ctx.save();ctx.translate(x,y);if(e.spawnTimer>0)ctx.globalAlpha=.4;
  ctx.fillStyle='#0c1825';ctx.fillRect(-r-4,-r+6,r*2+8,r*2-8);ctx.fillStyle=e.phase>=2?'#ba7299':c.wall;ctx.fillRect(-r,-r,r*2,r*2);ctx.fillStyle=c.accent;ctx.fillRect(-r+4,-r+3,r*2-8,6);
  if(c.kind==='ocean'){for(let i=-1;i<=1;i++){ctx.fillStyle=c.accent;ctx.fillRect(i*r*.65-2,r-2,4,12+Math.sin(e.animTime*5+i)*4);}if(e.isBoss){ctx.fillRect(-r-20,-r+4,17,24);ctx.fillRect(r+3,-r+4,17,24);}}
  else if(c.kind==='desert'){ctx.fillRect(-r-12,0,12,7);ctx.fillRect(r,0,12,7);ctx.fillRect(-3,-r-17,6,17);}
  else if(c.kind==='space'){ctx.fillRect(-r-14,-8,14,16);ctx.fillRect(r,-8,14,16);}
  else if(c.kind==='bone'){ctx.fillStyle='#e3d8bf';ctx.fillRect(-r+3,-r+9,r*2-6,r);ctx.fillStyle='#1c1823';ctx.fillRect(-r+7,-6,8,9);ctx.fillRect(r-15,-6,8,9);}
  else {ctx.fillStyle='#131c29';ctx.fillRect(-r-7,-r+6,7,r*2);ctx.fillRect(r,-r+6,7,r*2);ctx.fillStyle=c.accent;ctx.fillRect(-4,-r-12,8,17);}
  if(e.isBoss)drawExpeditionBossDetails(c,e,r);
  else if(e.role==='caster'){ctx.fillStyle='#d3a6dd';ctx.fillRect(-5,-r-8,10,5);ctx.fillRect(-2,-r-11,4,11);}else{ctx.fillStyle='#f0d5a3';ctx.fillRect(-4,-r-7,8,5);}
  ctx.fillStyle=e.recovery>0?'#ffe7a2':'#ff8197';ctx.fillRect(-r/2,-4,r,7);ctx.restore();
  if(!e.isBoss&&e.hp<e.maxHp){ctx.fillStyle='#111c28';ctx.fillRect(x-20,y-r-9,40,4);ctx.fillStyle=c.accent;ctx.fillRect(x-20,y-r-9,40*e.hp/e.maxHp,3);}
}
function drawExpeditionHud(){const e=enemies.find(e=>e.expedition&&e.isBoss);if(!e)return;const w=Math.min(400,VIEW_W-70),x=(VIEW_W-w)/2,y=VIEW_W>=850?24:140;ctx.fillStyle=(e.y-polish.cameraY<y+120&&e.y-polish.cameraY>y-45)?'#101c2d55':'#101c2df2';ctx.fillRect(x,y,w,76);ctx.textAlign='center';ctx.font='bold 12px monospace';ctx.fillStyle=expeditionInfo().accent;ctx.fillText(`${expeditionInfo().elite} / ${e.phase===3?'III':e.phase===2?'II':'I'} / ${Math.max(0,Math.ceil(e.hp))}`,VIEW_W/2,y+18);ctx.fillStyle='#344454';ctx.fillRect(x+12,y+29,w-24,7);ctx.fillStyle=e.recovery>0?'#efcf85':expeditionInfo().accent;ctx.fillRect(x+12,y+29,(w-24)*Math.max(0,e.hp/e.maxHp),7);ctx.font='bold 11px monospace';ctx.fillStyle='#f2e8db';ctx.fillText(difficulty==='hard'&&e.hardRole?(e.spawnTimer>0?'首领入场 · 准备走位':e.hardHint||'观察专属预警'):e.spawnTimer>0||e.phaseTimer>0?'护幕展开 · 暂不可伤':e.recovery>0?'核心暴露 · 伤害 ×1.5':e.windup>0?(currentLevel===8&&e.attackKind==='tide'?'横向火力封锁 · 离开预警带':EXPEDITION_ATTACK_NAMES[e.attackKind]):'观察预警 · 保持移动',VIEW_W/2,y+60);ctx.textAlign='left';}

function drawExpeditionLandmarks(c,cx,cy){
  ctx.save();
  const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(Math.round(x-cx),Math.round(y-cy),w,h);};
  if(c.kind==='ocean'){
    for(const x of [740,1830]){rect(x,880,40,820,'#0c253c');for(let y=890;y<1700;y+=32){rect(x+5,y,30,3,'#3b869677');rect(x+12,y+5,18,2,'#78c6ce44');}}
    for(const y of [980,1660])for(let x=1120;x<1480;x+=24){rect(x,y,18,40,'#2e5861');rect(x+2,y+3,14,3,'#5a8f8b');}
    for(const x of [800,1740]){rect(x,920,45,16,'#c69a7755');rect(x+9,904,20,20,'#bd829255');rect(x+31,895,9,30,'#c588a455');}
  }else if(c.kind==='desert'){
    for(const [x,y]of[[820,960],[1700,1610],[820,1620],[1710,930]]){for(let i=0;i<5;i++)rect(x-i*9,y+i*7,75+i*18,4,'#bc96512b');rect(x+24,y-16,24,35,'#ae875455');rect(x+30,y-20,12,8,'#f0c77c55');}
    ctx.strokeStyle='#d7b77755';ctx.lineWidth=4;ctx.strokeRect(1180-cx,910-cy,240,220);ctx.strokeRect(1200-cx,930-cy,200,180);
  }else if(c.kind==='city'){
    rect(1180,860,240,860,'#15212c');for(let y=880;y<1700;y+=80){rect(1296,y,8,32,'#d8bf6d77');rect(1180,y,4,60,'#89c5cb66');rect(1416,y,4,60,'#89c5cb66');}
    for(let x=1200;x<1400;x+=25){rect(x,1230,12,60,'#bac4bb55');rect(x,1510,12,45,'#bac4bb55');}
    for(const [x,y]of[[800,960],[1770,1560]]){rect(x,y,70,32,'#4d6574');rect(x+13,y-7,40,15,'#6b8692');rect(x+7,y+25,12,12,'#101822');rect(x+52,y+25,12,12,'#101822');}
  }else if(c.kind==='space'){
    ctx.strokeStyle='#aa8bdd66';ctx.lineWidth=6;ctx.beginPath();ctx.arc(1300-cx,1280-cy,240,0,Math.PI*2);ctx.stroke();ctx.lineWidth=2;ctx.beginPath();ctx.arc(1300-cx,1280-cy,260,0,Math.PI*2);ctx.stroke();
    for(const x of [760,1780])for(let y=930;y<1640;y+=140){rect(x,y,65,70,'#11182e');rect(x+5,y+5,55,60,'#283663');for(let i=15;i<60;i+=15)rect(x+i,y+5,2,60,'#6490b466');}
  }else if(c.kind==='war'){
    for(const y of [1150,1450]){rect(740,y,1120,48,'#171d1a');for(let x=750;x<1850;x+=40){rect(x,y,30,9,'#74805d');rect(x+8,y+37,30,9,'#74805d');}}
    for(const [x,y]of[[850,950],[1730,1630]]){ctx.fillStyle='#121b20';ctx.beginPath();ctx.ellipse(x-cx,y-cy,55,28,0,0,Math.PI*2);ctx.fill();}
  }else if(c.kind==='bone'){
    for(const x of [780,1810])for(let y=970;y<1670;y+=180){rect(x,y,12,80,'#c3b4a477');rect(x-24,y+18,60,9,'#c3b4a477');rect(x-30,y+7,9,32,'#d6c9b077');rect(x+30,y+7,9,32,'#d6c9b077');}
    ctx.strokeStyle='#a694ac55';ctx.lineWidth=5;ctx.beginPath();ctx.arc(1300-cx,1280-cy,225,0,Math.PI*2);ctx.stroke();
  }else if(c.kind==='factory'){
    for(const x of [800,1710]){rect(x,880,90,840,'#141e27');for(let y=880;y<1720;y+=34){rect(x+7,y,76,7,'#69706b');rect(x+7,y+9,76,2,'#9f8b5355');}}
    for(const y of [900,1690])for(let x=1120;x<1480;x+=32){rect(x,y,16,22,'#dbb85f88');rect(x+16,y,16,22,'#222b32');}
    rect(1210,940,180,120,'#30424a');rect(1230,960,140,80,'#4a727566');
  }
  ctx.restore();
}

function drawExpeditionBossDetails(c,e,r){
  ctx.fillStyle=c.accent;
  if(c.kind==='ocean'){
    for(const side of [-1,1]){ctx.fillRect(side*(r+20)-8,-24,16,32);ctx.fillRect(side*(r+24)-12,-34,9,18);ctx.fillRect(side*(r+24)+4,-34,9,18);for(let i=0;i<3;i++)ctx.fillRect(side*(r+5)-5,10+i*11,14,4);}
    ctx.fillStyle='#183744';ctx.fillRect(-24,-24,48,38);ctx.fillStyle='#bbf6e2';ctx.fillRect(-22,-30,8,10);ctx.fillRect(14,-30,8,10);
  }else if(c.kind==='desert'){
    ctx.fillRect(-42,-24,16,38);ctx.fillRect(26,-24,16,38);ctx.fillRect(-16,-50,32,20);ctx.fillStyle='#5b3d30';ctx.fillRect(-23,-25,46,43);ctx.fillStyle='#fae7b0';ctx.fillRect(-5,-20,10,29);ctx.fillRect(-18,12,36,6);
  }else if(c.kind==='city'){
    ctx.fillRect(-59,-22,20,42);ctx.fillRect(39,-22,20,42);ctx.fillRect(-25,30,17,22);ctx.fillRect(8,30,17,22);ctx.fillStyle='#222f40';ctx.fillRect(-25,-27,50,45);ctx.fillStyle='#fa8b88';ctx.fillRect(-14,-20,28,8);ctx.fillStyle='#a5b8c8';ctx.fillRect(-51,-42,8,25);ctx.fillRect(43,-42,8,25);
  }else if(c.kind==='space'){
    for(const side of [-1,1]){ctx.fillRect(side*50-12,-24,24,40);ctx.fillRect(side*68-5,-13,10,18);}ctx.fillStyle='#252343';ctx.fillRect(-24,-24,48,48);ctx.fillStyle='#dfccff';ctx.fillRect(-13,-13,26,26);ctx.fillStyle='#617ec4';ctx.fillRect(-6,-6,12,12);
  }else if(c.kind==='war'){
    ctx.fillStyle='#202c25';ctx.fillRect(-55,-40,18,85);ctx.fillRect(37,-40,18,85);ctx.fillStyle='#9aaa77';for(let y=-35;y<40;y+=12){ctx.fillRect(-52,y,12,5);ctx.fillRect(40,y,12,5);}ctx.fillStyle='#8c9f70';ctx.fillRect(-20,-20,40,40);ctx.fillRect(-7,-65,14,50);
  }else if(c.kind==='bone'){
    ctx.fillStyle='#e0d4bc';for(const side of [-1,1]){ctx.fillRect(side*45-5,-25,10,54);ctx.fillRect(side*65-20,-25,40,8);ctx.fillRect(side*78-4,-25,8,38);}ctx.fillRect(-20,-47,40,35);ctx.fillStyle='#443446';ctx.fillRect(-15,-38,10,13);ctx.fillRect(5,-38,10,13);ctx.fillStyle='#e0d4bc';for(let y=-5;y<30;y+=10)ctx.fillRect(-26,y,52,4);
  }else{
    ctx.fillStyle='#6f8389';ctx.fillRect(-60,-30,22,65);ctx.fillRect(38,-30,22,65);ctx.fillStyle='#e6b45d';ctx.fillRect(-57,-28,16,10);ctx.fillRect(41,-28,16,10);ctx.fillStyle='#182b35';ctx.fillRect(-26,-26,52,52);ctx.fillStyle='#f57f67';ctx.fillRect(-17,-17,34,34);ctx.fillStyle='#ffdf9c';ctx.fillRect(-8,-8,16,16);
  }
}
