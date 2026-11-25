/* Readable weapon roles and spatial objectives, designed for ages 7–10. */
const tactics={mission:null};
const MISSION_RULES={
  1:{title:'练习场：黄色木箱可以打碎',help:'自由清敌；试试 1 标记 → 3 减速 → 4 贯穿',kind:'practice'},
  2:{title:'护送补给车到北岸',help:'靠近绿色补给车，它才会前进；清理车边敌人',kind:'escort'},
  3:{title:'净化两座森林灯塔',help:'站在青色圆环内按住 E；净化后可回复生命',kind:'capture'},
  4:{title:'关闭两座潮流阀门',help:'靠近阀门按住 E；关闭后对应水道停止推人',kind:'valves'},
  5:{title:'把两件遗物送回中央营地',help:'靠近遗物按住 E 挖掘；带回中央绿色方框',kind:'relic'},
  6:{title:'救出两台侦察机器人',help:'靠近机器人按住 E 解锁；带它们到南侧撤离点',kind:'rescue'},
  7:{title:'为两座轨道节点充能',help:'进入青色充能圈按住 E；引力井会推离中心',kind:'orbit'},
  8:{title:'夺取两座前线炮台',help:'靠近炮台按住 E；夺取后炮台会帮助攻击',kind:'turrets'},
  9:{title:'打碎两座灵魂匣',help:'攻击紫色灵魂匣；火箭与贯穿弹都很有效',kind:'seals'},
  10:{title:'同步关闭两个反应堆',help:'靠近反应堆按住 E；两个必须在 18 秒内关闭',kind:'reactors'}
};
function initTactics(){
  const rule=MISSION_RULES[currentLevel],points=currentLevel===2?[[1300,1570]]:currentLevel===6?[[830,1080],[1770,1510]]:[[850,1120],[1750,1510]];
  tactics.mission={...rule,done:currentLevel===1,age:0,carrying:null,home:{x:1300,y:1300},nodes:points.map(([x,y])=>({x,y,radius:24,hp:100,maxHp:100,progress:0,done:false,rescued:false,delivered:false,timer:0})),turretCd:0};
  if(currentLevel===2)tactics.mission.nodes[0].y=1570;
  // Optional destructible shortcuts: never seal the only route or a spawn.
  for(const [x,y]of[[1170,1200],[1390,1390]])walls.push({x,y,w:40,h:40,fragile:true,hp:55,maxHp:55});
  player.markedTimer=0;
}
function missionShield(e){return e.isBoss&&currentLevel>1&&tactics.mission&&!tactics.mission.done;}
function interactMissionNode(n,dt){
  if(Math.hypot(player.x-n.x,player.y-n.y)>68||!keys.has('KeyE'))return false;
  n.progress=Math.min(1,n.progress+dt/1.5);
  if(n.progress>=1){n.done=true;spawnBurst(n.x,n.y,'#9eefd3',12);effectTone(600,.15,'sine',.03);return true;}return false;
}
function updateTactics(dt){
  const m=tactics.mission;if(!m)return;m.age+=dt;
  for(const e of enemies){moveTacticalBoss(e,dt);e.markedTimer=Math.max(0,(e.markedTimer||0)-dt);e.chilledTimer=Math.max(0,(e.chilledTimer||0)-dt);if(!e.chilledTimer)e.chill=0;}
  if(difficulty==='easy')return;
  if(m.kind==='escort'&&m.route){updateTerrainCart(m,dt);}
  else if(m.kind==='escort'){
    const n=m.nodes[0],near=Math.hypot(player.x-n.x,player.y-n.y)<145,blocked=enemies.some(e=>e.hp>0&&e.spawnTimer<=0&&Math.hypot(e.x-n.x,e.y-n.y)<110);
    if(near&&!blocked&&!m.done)n.y=Math.max(950,n.y-75*dt);n.progress=(1570-n.y)/620;m.done=n.y<=950;n.done=m.done;
  }else for(const n of m.nodes){
    if(m.kind==='seals'){n.done=n.hp<=0;continue;}
    if(m.kind==='relic'){
      if(!n.done&&!m.carrying&&interactMissionNode(n,dt))m.carrying=n;
      if(m.carrying===n&&Math.hypot(player.x-m.home.x,player.y-m.home.y)<75){n.delivered=true;m.carrying=null;spawnBurst(m.home.x,m.home.y,'#f2d98d',15);}continue;
    }
    if(m.kind==='rescue'){
      if(!n.rescued&&interactMissionNode(n,dt))n.rescued=true;
      if(n.rescued&&!n.delivered){const d=Math.hypot(player.x-n.x,player.y-n.y);if(d>48){const ox=n.x,oy=n.y;n.x+=(player.x-n.x)/d*140*dt;resolveWallCollision(n);n.y+=(player.y-n.y)/d*140*dt;resolveWallCollision(n);if(Math.hypot(n.x-ox,n.y-oy)<dt*20){n.route=outpostPath(n.x,n.y,player.x,player.y,n.radius);if(n.route?.length){const p=n.route[0],r=Math.hypot(p.x-n.x,p.y-n.y)||1;n.x+=(p.x-n.x)/r*140*dt;n.y+=(p.y-n.y)/r*140*dt;resolveWallCollision(n);}}}
        if(Math.hypot(n.x-(m.extraction?.x||1300),n.y-(m.extraction?.y||1680))<100){n.delivered=true;spawnBurst(n.x,n.y,'#92e4d0',12);}}continue;
    }
    if(m.kind==='reactors'&&!m.done&&n.done){n.timer-=dt;if(n.timer<=0){n.done=false;n.progress=0;}}
    if(!n.done&&interactMissionNode(n,dt)&&m.kind==='reactors')n.timer=18;
    if(n.done&&m.kind==='capture'&&Math.hypot(player.x-n.x,player.y-n.y)<90)player.hp=Math.min(100,player.hp+4*dt);
  }
  if(m.kind!=='escort'&&m.kind!=='practice')m.done=m.nodes.every(n=>m.kind==='relic'||m.kind==='rescue'?n.delivered:n.done);
  const operating=keys.has('KeyE')&&m.nodes.some(n=>!n.done&&Math.hypot(player.x-n.x,player.y-n.y)<=68);
  if(m.kind==='valves'&&!operating)for(let i=0;i<m.nodes.length;i++){if(m.nodes[i].done)continue;const y=m.currents?.[i]??(i?1460:1130);if(Math.abs(player.y-y)<62&&player.dodgeTimer<=0){player.x+=(i?-1:1)*70*dt;resolveWallCollision(player);}}
  if(m.kind==='orbit'&&!m.done){for(const p of m.wells||[[1100,1300],[1500,1300]]){const dx=player.x-p[0],dy=player.y-p[1],d=Math.hypot(dx,dy);if(d>1&&d<130&&player.dodgeTimer<=0){player.x+=dx/d*60*dt;resolveWallCollision(player);player.y+=dy/d*60*dt;resolveWallCollision(player);}}}
  if(m.kind==='turrets'){m.turretCd-=dt;if(m.turretCd<=0){m.turretCd=.8;for(const n of m.nodes.filter(n=>n.done)){const e=enemies.find(e=>e.hp>0&&!e.spawnTimer&&!missionShield(e)&&Math.hypot(e.x-n.x,e.y-n.y)<650&&clearShot(n.x,n.y,e.x,e.y));if(e){const a=Math.atan2(e.y-n.y,e.x-n.x);bullets.push({x:n.x,y:n.y,vx:Math.cos(a)*700,vy:Math.sin(a)*700,life:1,damage:12,size:3,color:'#9cf1ce'});}}}}
}
function weaponHit(e,b){
  if(difficulty==='hard'&&e.hardRole&&e.phaseTimer>0)return;
  if(missionShield(e)){spawnBurst(e.x,e.y,'#83d8ee',3);return;}
  const marked=e.markedTimer>0&&b.weapon!==0;
  const damage=forestHitDamage(e,Math.round((b.damage||17)*(marked?1.3:1)*(hardSupportFor(e)?.35:1)));
  e.hp-=damage;e.attackFlashTimer=.1;polish.hitTimer=.12;
  polish.numbers.push({x:e.x,y:e.y-18,value:damage,life:.65});spawnBurst(e.x,e.y,b.weapon===2?'#88e5ff':'#fff4cd',5);
  if(b.weapon===0)e.markedTimer=4;
  if(b.weapon===2){e.chilledTimer=1.6;e.chill=Math.min(e.isBoss?.3:.65,(e.chill||0)+.13);}
  if(b.weapon===1&&!e.isBoss){const length=Math.hypot(b.vx,b.vy)||1;e.x+=b.vx/length*18;resolveWallCollision(e);e.y+=b.vy/length*18;resolveWallCollision(e);e.chilledTimer=.4;e.chill=.5;}
  effectTone(marked?850:650,.035,'triangle',.025);
}
function damageFragile(w,b){if(!w?.fragile)return;w.hp-=(b.explosive?90:b.damage||17);if(w.hp<=0){const i=walls.indexOf(w);if(i>=0)walls.splice(i,1);spawnBurst(w.x+20,w.y+20,'#d8ac70',15);}}
function shootPiercing(b,dx,dy){
  let stop=1,wall=null;for(const w of walls){if(w.gap)continue;const t=segmentBox(b.x,b.y,dx,dy,w,b.size/2);if(t!==null&&t<=stop){stop=t;wall=w;}}
  b.hitEnemies=b.hitEnemies||new Set();
  const hits=enemies.filter(e=>e.hp>0&&!(e.spawnTimer>0)&&!(e.phaseTimer>0)&&!b.hitEnemies.has(e)).map(e=>({e,t:segmentCircle(b.x,b.y,dx,dy,e.x,e.y,e.radius+b.size/2)})).filter(h=>h.t!==null&&h.t<stop).sort((a,b)=>a.t-b.t);
  const seal=missionBulletTarget(b,dx,dy,stop);
  if(seal)hits.push({n:seal.n,t:seal.t});
  hits.sort((a,b)=>a.t-b.t);
  for(const h of hits){if(h.n){h.n.hp-=b.damage;spawnBurst(h.n.x,h.n.y,'#e3bcfa',8);stop=h.t;wall=null;b.pierce=0;break;}weaponHit(h.e,b);b.hitEnemies.add(h.e);b.pierce--;if(b.pierce<=0){stop=h.t;wall=null;break;}}
  b.prevX=b.x;b.prevY=b.y;b.x+=dx*stop;b.y+=dy*stop;
  if(wall)damageFragile(wall,b);
  return !!wall||b.pierce<=0;
}
function missionBulletTarget(b,dx,dy,wallLimit){
  const m=tactics.mission;if(!m||m.kind!=='seals')return null;
  let out=null;for(const n of m.nodes){if(n.hp<=0)continue;const t=segmentCircle(b.x,b.y,dx,dy,n.x,n.y,26);if(t!==null&&t<wallLimit&&(!out||t<out.t))out={n,t};}return out;
}
function drawMissionIcon(kind,x,y,done){
  ctx.save();ctx.translate(Math.round(x),Math.round(y));
  const ink='#192c3d',light=done?'#8aefba':'#bce9e7';
  ctx.fillStyle=ink;ctx.fillRect(-23,-23,46,46);ctx.fillStyle=done?'#427d68':'#496478';ctx.fillRect(-20,-20,40,40);
  ctx.fillStyle=light;
  if(kind==='escort'){
    ctx.fillRect(-18,-15,36,30);ctx.fillStyle=ink;for(const px of [-25,18])for(const py of [-19,9])ctx.fillRect(px,py,7,12);
    ctx.fillStyle='#e7c785';ctx.fillRect(-10,-10,20,20);ctx.fillStyle=ink;ctx.fillRect(-2,-10,4,20);ctx.fillRect(-10,-2,20,4);
  }else if(kind==='rescue'){
    ctx.fillRect(-14,-14,28,24);ctx.fillRect(-18,14,10,7);ctx.fillRect(8,14,10,7);ctx.fillRect(-2,-23,4,9);
    ctx.fillStyle=ink;ctx.fillRect(-9,-7,6,6);ctx.fillRect(3,-7,6,6);ctx.fillRect(-6,4,12,3);
  }else if(kind==='valves'){
    ctx.fillRect(-4,-19,8,38);ctx.fillRect(-19,-4,38,8);ctx.strokeStyle=light;ctx.lineWidth=5;ctx.strokeRect(-13,-13,26,26);
  }else if(kind==='turrets'){
    ctx.fillRect(-16,9,32,8);ctx.fillRect(-12,-10,24,24);ctx.fillRect(-4,-28,8,25);ctx.fillStyle=ink;ctx.fillRect(-5,-5,10,10);
  }else if(kind==='relic'){
    ctx.fillStyle='#f6d382';ctx.fillRect(-8,-18,16,36);ctx.fillRect(-16,-10,32,20);ctx.fillStyle='#fff2c2';ctx.fillRect(-4,-10,8,12);
  }else if(kind==='capture'){
    ctx.fillRect(-13,12,26,7);ctx.fillRect(-6,-6,12,21);ctx.fillStyle='#a7ffe0';ctx.fillRect(-11,-21,22,15);
  }else if(kind==='orbit'){
    ctx.strokeStyle=light;ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,15,0,Math.PI*2);ctx.stroke();ctx.fillRect(-5,-5,10,10);ctx.fillRect(-21,-3,8,6);ctx.fillRect(13,-3,8,6);
  }else if(kind==='seals'){
    ctx.fillStyle=done?'#566573':'#cc9bea';ctx.fillRect(-15,-18,30,36);ctx.fillStyle=ink;ctx.fillRect(-9,-9,6,7);ctx.fillRect(3,-9,6,7);ctx.fillRect(-6,5,12,6);
  }else{
    ctx.fillRect(-14,-18,28,36);ctx.fillStyle=done?'#9bf2b5':'#f6ba6d';ctx.fillRect(-8,-12,16,24);ctx.fillStyle=ink;ctx.fillRect(-14,-3,28,6);
  }
  ctx.restore();
}
function drawTactics(cx,cy){
  const m=tactics.mission;if(!m)return;
  for(const w of walls.filter(w=>w.fragile)){const x=w.x-cx,y=w.y-cy;ctx.fillStyle='#b18a52';ctx.fillRect(x,y,w.w,w.h);ctx.strokeStyle='#ffe2a0';ctx.lineWidth=3;ctx.strokeRect(x+4,y+4,w.w-8,w.h-8);ctx.beginPath();ctx.moveTo(x+5,y+5);ctx.lineTo(x+w.w-5,y+w.h-5);ctx.moveTo(x+w.w-5,y+5);ctx.lineTo(x+5,y+w.h-5);ctx.stroke();}
  if(m.kind==='valves')for(let i=0;i<2;i++){if(m.nodes[i].done)continue;ctx.fillStyle='#65cee329';const flowY=m.currents?.[i]??(i?1460:1130);ctx.fillRect(700-cx,flowY-60-cy,1200,120);ctx.font='24px monospace';ctx.fillStyle='#7be6ee';for(let x=760;x<1850;x+=140)ctx.fillText(i?'‹‹':'››',x-cx,flowY+10-cy);}
  if(m.kind==='orbit')for(const [x,y]of(m.wells||[[1100,1300],[1500,1300]])){ctx.strokeStyle='#b8a4e9';ctx.lineWidth=2;ctx.setLineDash([8,8]);ctx.beginPath();ctx.arc(x-cx,y-cy,130,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#b8a4e933';ctx.fillRect(x-cx-24,y-cy-24,48,48);}
  if(m.kind==='relic'||m.kind==='rescue'){const home=m.kind==='rescue'?(m.extraction||{x:1300,y:1680}):m.home;const y=home.y;ctx.strokeStyle='#86e4aa';ctx.lineWidth=3;ctx.strokeRect(home.x-75-cx,y-65-cy,150,130);forestLabel(m.kind==='rescue'?'撤离区':'营地 · 送回遗物',home.x-cx,y-75-cy,'#b8f4c6');}
  if(difficulty!=='easy'&&m.kind!=='practice')for(const n of m.nodes){if(n.delivered||m.carrying===n)continue;const x=n.x-cx,y=n.y-cy,done=n.done;drawMissionIcon(m.kind,x,y,done);ctx.strokeStyle=done?'#80e8b7':'#b5e4dd';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,m.kind==='escort'?145:68,0,Math.PI*2);ctx.stroke();
    const label=m.kind==='escort'?(m.done?'已抵达':'靠近护送'):m.kind==='seals'?`灵魂匣 ${Math.max(0,Math.ceil(n.hp))}`:m.kind==='reactors'&&done&&!m.done?`剩余 ${Math.ceil(n.timer)} 秒`:n.rescued?'跟随中':done?(m.kind==='valves'||m.kind==='reactors'?'已关闭':'已激活'):'按住 E';forestLabel(label,x,y-34,done?'#9ce9be':'#f6df9a');
    if(n.progress>0&&!done){ctx.fillStyle='#14232e';ctx.fillRect(x-26,y+30,52,5);ctx.fillStyle='#7de6b5';ctx.fillRect(x-26,y+30,n.progress*52,5);}
    if(x<24||x>VIEW_W-24||y<145||y>VIEW_H-135){const px=clamp(x,24,VIEW_W-24),py=clamp(y,150,VIEW_H-135);ctx.fillStyle=done?'#83c49d':'#90f4d9';ctx.fillRect(px-6,py-6,12,12);}
  }
  for(const e of enemies){const x=e.x-cx,y=e.y-cy;if(e.markedTimer>0){ctx.strokeStyle='#ffdc7d';ctx.lineWidth=2;ctx.strokeRect(x-e.radius-5,y-e.radius-5,e.radius*2+10,e.radius*2+10);}if(e.chilledTimer>0){ctx.fillStyle='#7fe3ff';ctx.fillRect(x-12,y+e.radius+4,24*(e.chill||0),4);}if(missionShield(e)){ctx.strokeStyle='#7edee8';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,e.radius+12,0,Math.PI*2);ctx.stroke();forestLabel('护盾 · 先完成地图目标',x,y+e.radius+34);}}
  if(m.carrying){ctx.fillStyle='#f4d589';ctx.fillRect(player.x-cx-6,player.y-cy-29,12,12);}
}
function drawTacticsHud(){const m=tactics.mission;if(!m)return;if(bossPractice){forestLabel(DIFFICULTIES[difficulty].name+' · 首领训练 · 不计通关',VIEW_W/2,VIEW_H-148,'#efd29d');return;}if(difficulty==='easy'){forestLabel('简单 · 机关已处理 · 清敌即可前进',VIEW_W/2,VIEW_H-148,'#a8edc4');return;}const count=m.nodes.filter(n=>m.kind==='rescue'||m.kind==='relic'?n.delivered:n.done).length;const progress=m.kind==='practice'?'':m.kind==='escort'?` · ${Math.floor(m.nodes[0].progress*100)}%`:` · ${count}/${m.nodes.length}`;const y=VIEW_H-148;ctx.textAlign='center';ctx.font='bold 12px monospace';ctx.fillStyle='#0d1c2cf0';ctx.fillRect(Math.max(12,VIEW_W/2-300),y-19,Math.min(600,VIEW_W-24),42);ctx.fillStyle=m.done?'#a5edb9':'#f4d98b';ctx.fillText(m.done&&m.kind!=='practice'?'地图目标完成 · 首领护盾已解除':DIFFICULTIES[difficulty].name+' · '+m.title+progress,VIEW_W/2,y-3);ctx.font='11px monospace';ctx.fillStyle='#d7e5e5';ctx.fillText(m.kind==='practice'?m.help:m.done?'目标已完成，清理敌人与首领后前往下一关':m.help,VIEW_W/2,y+14);ctx.textAlign='left';}

function moveTacticalBoss(e,dt){
  if(difficulty==='hard')return;
  if(!e.expedition||!e.isBoss||e.hp<=0||e.spawnTimer>0||e.phaseTimer>0||e.windup>0)return;
  if(!missionShield(e)&&e.recovery<=0)return;
  let tx,ty;
  if(missionShield(e)){const d=Math.hypot(player.x-e.x,player.y-e.y);if(d<260)return;tx=player.x;ty=player.y;}
  else {const points=terrain.map?terrain.map.spawns.map(p=>{const n=mapPoint(p);const q=terrainNearest(n.x,n.y,e.radius+3);return [q.x,q.y];}):[[1120,1000],[1470,1290],[1300,1550],[1120,1290]];e.patrolIndex=e.patrolIndex||0;[tx,ty]=points[e.patrolIndex];if(Math.hypot(e.x-tx,e.y-ty)<45)e.patrolIndex=(e.patrolIndex+1)%points.length;}
  e.moveRouteTimer=(e.moveRouteTimer||0)-dt;
  if(e.moveRouteTimer<=0){if(terrain.map){const p=terrainNearest(tx,ty,e.radius+3);tx=p.x;ty=p.y;}e.moveRoute=outpostPath(e.x,e.y,tx,ty,e.radius);e.moveRouteTimer=.5;}
  if(e.moveRoute?.length){if(Math.hypot(e.moveRoute[0].x-e.x,e.moveRoute[0].y-e.y)<18)e.moveRoute.shift();if(e.moveRoute.length){tx=e.moveRoute[0].x;ty=e.moveRoute[0].y;}}
  const n=Math.hypot(tx-e.x,ty-e.y)||1,speed=(currentLevel===8?55:90)*(1-(e.chill||0));e.x+=(tx-e.x)/n*speed*dt;resolveWallCollision(e);e.y+=(ty-e.y)/n*speed*dt;resolveWallCollision(e);
}
