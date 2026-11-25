const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const noop = () => {};
const context = new Proxy({}, {get:(t,k)=>t[k]??noop,set:(t,k,v)=>(t[k]=v,true)});
const elements = new Map();
const element = id => {
  if (!elements.has(id)) elements.set(id, {width:1280,height:720,hidden:false,dataset:{},textContent:'',style:{},setAttribute:noop,querySelector:()=>({textContent:''}),classList:{add:noop,remove:noop,contains:()=>false},addEventListener:noop,focus:noop,getContext:()=>context,getBoundingClientRect:()=>({width:1280,height:720,left:0,top:0}),parentElement:{getBoundingClientRect:()=>({width:1280,height:720})}});
  return elements.get(id);
};
const sandbox = vm.createContext({console,Math,Set,Map,document:{getElementById:element,querySelector:()=>null,addEventListener:noop},window:{addEventListener:noop,location:{reload:noop}},requestAnimationFrame:noop,setTimeout:()=>1,clearTimeout:noop});
// Fixed combat fixtures retain legacy geometry; terrain.test.cjs validates production maps.
vm.runInContext(fs.readFileSync('polish.js','utf8')+'\n'+fs.readFileSync('meadow.js','utf8')+'\n'+fs.readFileSync('forest.js','utf8')+'\n'+fs.readFileSync('expedition.js','utf8')+'\n'+fs.readFileSync('tactics.js','utf8')+'\n'+fs.readFileSync('hard-mode.js','utf8')+'\n'+fs.readFileSync('experience.js','utf8')+'\n'+fs.readFileSync('terrain.js','utf8')+'\nterrainEnabled=false;\n'+fs.readFileSync('game.js','utf8'),sandbox);
const run = code => vm.runInContext(code,sandbox);
let passed=0;
function test(name,fn){fn();console.log('PASS',name);passed++;}
test('initial level has deliberate cover, supplies and ready screen',()=>{
  assert.equal(run('currentLevel'),1);assert.equal(run('walls.length'),12);assert.equal(run('polish.mode'),'ready');
  assert.equal(run('medkits.length'),2);assert.equal(run('regularsLeftToSpawn'),15);
});
test('full frame renders without missing Canvas calls at title and in combat',()=>{
  run('gameLoop(16); polish.mode="playing"; gameLoop(32);');
});
test('swept bullet catches target between frames',()=>{
  run('walls.length=0;enemies.length=0;bullets.length=0;enemies.push({x:115,y:100,radius:3,hp:100});bullets.push({x:100,y:100,vx:1200,vy:0,life:1,damage:17,size:2});updateBullets(bullets,0.033);');
  assert.equal(run('enemies[0].hp'),83);assert.equal(run('bullets.length'),0);
});
test('wall intercepts before target and prevents rocket splash through cover',()=>{
  run('walls.push({x:108,y:80,w:2,h:40});enemies[0].hp=100;bullets.push({x:100,y:100,vx:1200,vy:0,life:1,damage:40,size:2,explosive:true,explosionRadius:60});updateBullets(bullets,0.033);');
  assert.equal(run('enemies[0].hp'),100);
});
test('embedded actor is ejected from solid wall',()=>{
  assert.equal(run('(()=>{let e={x:109,y:100,radius:12};resolveWallCollision(e);return !hitWall(e.x,e.y);})()'),true);
});
test('stationary roll uses aim direction and resists input changes',()=>{
  run('walls.length=0;player.x=1300;player.y=1300;keys.clear();player.angle=0;player.dodgeCooldown=0;levelTransitionState=null;onDodge();keys.add("KeyA");updatePlayer(0.016);');
  assert.ok(run('player.x')>1300);run('keys.clear();');
});
test('dodge avoids damage, grace period prevents same-frame burst damage',()=>{
  run('enemyBullets.length=0;player.hp=100;player.dodgeTimer=0.1;enemyBullets.push({x:player.x-20,y:player.y,vx:1000,vy:0,life:1,damage:8});updateBullets(enemyBullets,0.033,true);');
  assert.equal(run('player.hp'),100);
  run('player.dodgeTimer=0;for(let i=0;i<3;i++)enemyBullets.push({x:player.x-20,y:player.y,vx:1000,vy:0,life:1,damage:8});updateBullets(enemyBullets,0.033,true);');
  assert.equal(run('player.hp'),92);
});
test('supply is not wasted at full HP',()=>{
  run('player.hp=100;medkits.splice(0,medkits.length,{x:player.x,y:player.y,radius:10,heal:25});updateMedkits();');assert.equal(run('medkits.length'),1);
});
test('pathfinding routes around cover',()=>{
  run('generateWalls(1);');
  assert.ok(run('outpostPath(940,1120,1180,1120,13).length')>0);
  assert.equal(run('(()=>{let p={x:940,y:1120};for(const n of outpostPath(p.x,p.y,1180,1120,13)){if(walls.some(w=>segmentBox(p.x,p.y,n.x-p.x,n.y-p.y,w,15)!==null))return false;p=n;}return true;})()'),true);
});
test('enemy windup locks aim and spawn grace prevents instant fire',()=>{
  run('enemies.length=0;polish.wave=1;polish.wavePending=4;spawnOutpostEnemy();const trial=enemies[0];trial.x=1300;trial.y=1100;player.x=1300;player.y=1300;trial.fireCd=0;enemyBullets.length=0;updateEnemies(0.1);');assert.equal(run('enemyBullets.length'),0);
  run('enemies[0].spawnTimer=0;updateEnemies(0.01);');assert.ok(run('enemies[0].windup')>0);
  const aim=run('enemies[0].aimAngle');run('player.x=1500;updateEnemies(0.1);');assert.equal(run('enemies[0].aimAngle'),aim);
});
test('pause freezes simulation and clears held inputs',()=>{
  run('keys.add("KeyD");mouseDown=true;showGameMenu("paused");');
  const x=run('player.x'), elapsed=run('polish.elapsed');run('gameLoop(1000);');
  assert.equal(run('player.x'),x);assert.equal(run('polish.elapsed'),elapsed);assert.equal(run('keys.size'),0);assert.equal(run('mouseDown'),false);
});
test('all 15 encounters advance to level 2',()=>{
  run('enemies.length=0;enemyBullets.length=0;initOutpost();levelTransitionState=null;for(let i=0;i<1000&&!levelTransitionState;i++){updateOutpostWaves(0.1);for(const e of enemies)e.hp=0;updateEnemies(0.1);}');
  assert.equal(run('polish.wave'),3);assert.equal(run('polish.kills'),15);assert.equal(run('regularsLeftToSpawn'),0);assert.equal(run('levelTransitionState'),'celebrating');
  run('for(let i=0;i<30;i++)if(levelTransitionState)updateLevelTransition(0.1);');assert.equal(run('currentLevel'),2);assert.equal(run('levelTransitionState'),null);
  run('drawWorld(0.016);');
});
test('30, 60 and 144 Hz render schedules produce the same movement',()=>{
  const positions=[];
  for(const hz of [30,60,144]) {
    run('currentLevel=1;generateWalls(1);initOutpost();enemies.length=0;bullets.length=0;enemyBullets.length=0;player.x=1300;player.y=1300;player.dodgeTimer=0;speedBoostTimer=0;player.hp=100;gameOver=false;polish.mode="playing";polish.accumulator=0;levelTransitionState=null;keys.clear();keys.add("KeyD");lastTs=1000;');
    for(let i=1;i<=hz;i++)run(`gameLoop(${1000+i*1000/hz});`);
    positions.push(run('player.x'));
  }
  assert.ok(Math.max(...positions)-Math.min(...positions)<=210/120+0.001,positions.join(', '));
  run('keys.clear();');
});
test('all five weapons produce valid projectiles and respect sniper ammunition',()=>{
  for(let i=0;i<5;i++) {
    run(`currentWeaponIndex=${i};player.shootCooldown=0;bullets.length=0;sniperAmmo=20;playerShoot(player.x+400,player.y);`);
    assert.equal(run('bullets.length'),i===1?6:1);
    assert.equal(run('bullets.every(b=>Number.isFinite(b.vx)&&Number.isFinite(b.vy)&&b.damage>0)'),true);
  }
  run('currentWeaponIndex=3;sniperAmmo=0;player.shootCooldown=0;bullets.length=0;playerShoot(player.x+400,player.y);');assert.equal(run('bullets.length'),0);
});
test('spawn routes can reach the landing zone without crossing cover',()=>{
  for(const [x,y] of [[760,920],[1840,920],[760,1680],[1840,1680],[1300,920],[1300,1680]])assert.ok(run(`outpostPath(${x},${y},1300,1300,22).length`)>0);
});
test('elite telegraphs all three actual firing directions',()=>{
  run('currentLevel=1;walls.length=0;enemies.splice(0,enemies.length,{x:100,y:100,isBoss:true,windup:0.6,aimAngle:0,spawnTimer:0});');
  const rays=[]; context.lineTo=(x,y)=>rays.push([x,y]);
  run('drawCombatSignals(0,0);');assert.equal(rays.length,3);
  assert.ok(rays[0][1]<100&&rays[1][1]===100&&rays[2][1]>100);
  context.lineTo=noop;
});
test('HUD obstruction fading never leaks into subsequent rendering',()=>{
  run('enemies.splice(0,enemies.length,{x:polish.cameraX+60,y:polish.cameraY+60,radius:13});drawOutpostHud();');
  assert.equal(context.globalAlpha,1);
});
test('chapter selector starts meadow with reachable supplies and full health',()=>{
  run('selectChapter(2);');assert.equal(run('currentLevel'),2);assert.equal(run('polish.total'),12);assert.equal(run('player.hp'),100);
  assert.equal(run('medkits.every(m=>!hitWall(m.x,m.y))'),true);
  run('drawWorld(0.016);');
});
test('all meadow gates connect to the camp for the largest enemy',()=>{
  for(const [x,y] of [[1300,940],[1810,990],[1300,1680],[780,1640],[1820,1660],[780,970]])assert.ok(run(`outpostPath(${x},${y},1300,1300,24).length`)>0);
});
test('charge hits the wall before a player behind it and stuns',()=>{
  run('walls.splice(0,walls.length,{x:140,y:0,w:20,h:300});enemies.splice(0,enemies.length,{x:100,y:100,hp:51,radius:17,charge:1,aimAngle:0,spawnTimer:0,animTime:0,attackFlashTimer:0});player.x=180;player.y=100;player.hp=100;player.dodgeTimer=0;polish.hurtTimer=0;updateMeadowEnemy(enemies[0],0.3,0);');
  assert.equal(run('player.hp'),100);assert.equal(run('enemies[0].x'),123);assert.equal(run('enemies[0].charge'),0);assert.ok(run('enemies[0].recovery')>1);
});
test('charge detects swept contact but respects rolling immunity',()=>{
  run('walls.length=0;player.x=150;player.y=100;player.dodgeTimer=0.1;enemies[0].x=100;enemies[0].charge=1;enemies[0].recovery=0;updateMeadowEnemy(enemies[0],0.2,0);');assert.equal(run('player.hp'),100);
  run('player.dodgeTimer=0;enemies[0].x=100;enemies[0].charge=1;updateMeadowEnemy(enemies[0],0.2,0);');assert.equal(run('player.hp'),88);
});
test('meadow clear leads to the original third chapter',()=>{
  run('selectChapter(2);tactics.mission.done=true;for(let i=0;i<1000&&!levelTransitionState;i++){updateMeadowWaves(0.1);for(const e of enemies)e.hp=0;updateEnemies(0.1);}');
  assert.equal(run('polish.kills'),12);assert.equal(run('player.score'),340);assert.equal(run('regularsLeftToSpawn'),0);
  run('for(let i=0;i<30;i++)if(levelTransitionState)updateLevelTransition(0.1);');assert.equal(run('currentLevel'),3);assert.equal(run('polish.total'),8);assert.equal(run('bossPending'),false);
});
test('retry preserves selected chapter and clears the previous encounter',()=>{
  run('selectChapter(2);polish.wave=2;polish.wavePending=3;spawnMeadowEnemy();gameOver=true;player.hp=0;screenFlashTimer=0.16;screenShakeTimer=1;polish.kick=5;resumeGame();');
  assert.equal(run('currentLevel'),2);assert.equal(run('player.hp'),100);assert.equal(run('enemies.length'),0);assert.equal(run('polish.wave'),0);assert.equal(run('polish.mode'),'ready');assert.equal(run('screenFlashTimer'),0);assert.equal(run('screenShakeTimer'),0);assert.equal(run('polish.kick'),0);
});
test('meadow navigation can escape a wall after a charge impact',()=>{
  run('selectChapter(2);');
  assert.ok(run('outpostPath(1500-24,1180,1700,1180,24).length')>0);
});
test('forest entry builds ruins and all spawn routes remain connected',()=>{
  run('selectChapter(3);');assert.equal(run('polish.total'),8);assert.equal(run('regularsLeftToSpawn'),7);
  for(const [x,y]of[[1300,960],[1780,1050],[1300,1670],[800,1600],[1780,1630],[800,970]])assert.ok(run(`outpostPath(${x},${y},1300,1300,15).length`)>0);
  run('drawWorld(0.016);');
});
test('ground blooms warn before damaging and respect dodge invulnerability',()=>{
  run('player.hp=100;player.dodgeTimer=0;polish.hurtTimer=0;forest.hazards.length=0;forestBloom(player.x,player.y);updateForestHazards(1);');assert.equal(run('player.hp'),100);
  run('player.dodgeTimer=0.1;updateForestHazards(0.3);');assert.equal(run('player.hp'),100);
  run('player.dodgeTimer=0;updateForestHazards(0.01);');assert.equal(run('player.hp'),90);
});
test('overlapping roots cannot deal duplicate damage in the same tick',()=>{
  run('forest.hazards.length=0;polish.hurtTimer=0;player.hp=100;for(let i=0;i<2;i++)forestBloom(player.x,player.y,48,0.1,14);updateForestHazards(0.11);');assert.equal(run('player.hp'),86);
});
test('boss awakening clears pending hazards and projectiles exactly once',()=>{
  run('enemies.length=0;spawnForestEnemy(true);enemies[0].spawnTimer=0;enemies[0].hp=220;enemyBullets.push({x:0,y:0});updateForestEnemy(enemies[0],0.016,0);');
  assert.equal(run('enemies[0].phase'),2);assert.ok(run('enemies[0].phaseTimer')>0);assert.equal(run('forest.hazards.length'),0);assert.equal(run('enemyBullets.length'),0);
  run('forestBloom(900,900);updateForestEnemy(enemies[0],0.016,0);');assert.equal(run('forest.hazards.length'),1);
});
test('exposed core amplifies damage and phase shield blocks bullets',()=>{
  assert.equal(run('forestHitDamage({forest:true,isBoss:true,recovery:1},20)'),30);
  assert.equal(run('forestHitDamage({forest:true,isBoss:true,recovery:0},20)'),20);
  run('bullets.length=0;const eb=enemies[0];bullets.push({x:eb.x,y:eb.y,vx:100,vy:0,life:1,size:2,damage:55});updateBullets(bullets,0.016);');assert.equal(run('enemies[0].hp'),220);
});
test('second phase cross roots have full warning time and ring has twelve rays',()=>{
  run('forest.hazards.length=0;enemies[0].casts=0;enemies[0].phaseTimer=0;prepareForestCast(enemies[0]);');assert.equal(run('forest.hazards.length'),2);assert.equal(run('forest.hazards.every(h=>h.warn===1.4)'),true);
  run('enemies[0].casts=2;prepareForestCast(enemies[0]);enemyBullets.length=0;updateForestEnemy(enemies[0],1.3,0);');assert.equal(run('enemyBullets.length'),12);
});
test('forest pause freezes hazard countdown',()=>{
  run('showGameMenu("paused");');const age=run('forest.hazards[0].age');run('simulateGame(0.1);');assert.equal(run('forest.hazards[0].age'),age);
});
test('forest clear removes remaining attacks and advances into fourth chapter',()=>{
  run('selectChapter(3);tactics.mission.done=true;for(let i=0;i<1500&&!levelTransitionState;i++){updateForestWaves(0.1);for(const e of enemies)e.hp=0;updateEnemies(0.1);}');
  assert.equal(run('polish.kills'),8);assert.equal(run('player.score'),415);assert.equal(run('forest.hazards.length'),0);assert.equal(run('bossAlive'),false);
  run('for(let i=0;i<30;i++)if(levelTransitionState)updateLevelTransition(0.1);');assert.equal(run('currentLevel'),4);
});
test('forest retry clears ground hazards and resets phase',()=>{
  run('selectChapter(3);forestBloom(player.x,player.y);forest.bossPhase=2;gameOver=true;resumeGame();');assert.equal(run('currentLevel'),3);assert.equal(run('forest.hazards.length'),0);assert.equal(run('forest.bossPhase'),0);
});
test('boss HUD keeps phase and attack instructions together above the arena',()=>{
  run('selectChapter(3);spawnForestEnemy(true);enemies[0].spawnTimer=0;enemies[0].phaseTimer=1;');
  const texts=[],rects=[];context.fillText=(...args)=>texts.push(args);context.fillRect=(...args)=>rects.push(args);
  run('drawForestBossHud();');
  assert.ok(texts.some(t=>t[0]==='觉醒护幕 · 暂不可伤'));
  assert.equal(rects[0][1],24);assert.equal(rects[0][3],76);
  assert.ok(texts.every(t=>t[2]>=24&&t[2]<=100));
  context.fillText=noop;context.fillRect=noop;
});
for(const level of run('Object.keys(EXPEDITIONS).map(Number)')){
  test(`chapter ${level}: paths, telegraphs, awakening, full clear and retry`,()=>{
    run(`selectChapter(${level});`);assert.equal(run('polish.total'),6);assert.equal(run('superBossPending'),false);
    for(const [x,y]of[[1300,1010],[1600,1300],[1030,1300],[1300,1580],[1630,950]])assert.ok(run(`outpostPath(${x},${y},1300,1300,16).length`)>0);
    run('spawnExpeditionEnemy(true);enemies[0].spawnTimer=0;');
    for(let attack=0;attack<3;attack++){
      run(`forest.hazards.length=0;enemies[0].casts=${attack};prepareExpeditionCast(enemies[0]);`);
      assert.ok(run('enemies[0].windup')>=1.2);assert.ok(run('forest.hazards.every(h=>h.warn>=1.2)'));
      run('drawWorld(0.016);');
    }
    run('enemies[0].hp=enemies[0].maxHp*.4;enemyBullets.push({x:0,y:0});updateExpeditionEnemy(enemies[0],0.01,0);');
    assert.equal(run('enemies[0].phase'),2);assert.equal(run('forest.hazards.length'),0);assert.equal(run('enemyBullets.length'),0);
    run(`selectChapter(${level});tactics.mission.done=true;for(let i=0;i<1000&&!levelTransitionState;i++){updateExpeditionWaves(.1);for(const e of enemies)e.hp=0;updateEnemies(.1);}`);
    assert.equal(run('polish.kills'),6);assert.equal(run('player.score'),450);assert.equal(run('forest.hazards.length'),0);
    run('for(let i=0;i<30;i++)if(levelTransitionState)updateLevelTransition(.1);');
    if(level<10)assert.equal(run('currentLevel'),level+1);else assert.equal(run('win'),true);
    run(`selectChapter(${level});forestBloom(player.x,player.y);gameOver=true;resumeGame();`);
    assert.equal(run('currentLevel'),level);assert.equal(run('forest.hazards.length'),0);assert.equal(run('player.hp'),100);
  });
}
test('final boss third phase has a clean shield and twelve-ray overdrive',()=>{
  run('selectChapter(10);spawnExpeditionEnemy(true);const finalBoss=enemies[0];finalBoss.spawnTimer=0;finalBoss.phase=2;finalBoss.hp=150;forestBloom(player.x,player.y);updateExpeditionEnemy(finalBoss,.01,0);');
  assert.equal(run('enemies[0].phase'),3);assert.ok(run('enemies[0].phaseTimer')>1);assert.equal(run('forest.hazards.length'),0);
  run('enemies[0].phaseTimer=0;enemies[0].casts=0;prepareExpeditionCast(enemies[0]);');assert.equal(run('enemies[0].attackKind'),'rings');assert.equal(run('enemies[0].shotAngles.length'),12);
});
test('pistol marks for weapon combos without boosting its own repeat shots',()=>{
  run('selectChapter(1);enemies.length=0;enemies.push({x:1300,y:1200,radius:15,hp:200,maxHp:200});weaponHit(enemies[0],{weapon:0,damage:24,vx:0,vy:-1});');assert.equal(run('enemies[0].hp'),176);
  run('weaponHit(enemies[0],{weapon:0,damage:24,vx:0,vy:-1});');assert.equal(run('enemies[0].hp'),152);
  run('weaponHit(enemies[0],{weapon:2,damage:10,vx:0,vy:-1});');assert.equal(run('enemies[0].hp'),139);
});
test('ice stacks slow with caps; shotgun pushes and walls stop knockback',()=>{
  run('enemies[0].markedTimer=0;for(let i=0;i<10;i++)weaponHit(enemies[0],{weapon:2,damage:1,vx:1,vy:0});');assert.equal(run('enemies[0].chill'),.65);
  const x=run('enemies[0].x');run('weaponHit(enemies[0],{weapon:1,damage:1,vx:1,vy:0});');assert.ok(run('enemies[0].x')>x);
  run('enemies[0].isBoss=true;enemies[0].chill=0;for(let i=0;i<10;i++)weaponHit(enemies[0],{weapon:2,damage:1,vx:1,vy:0});');assert.equal(run('enemies[0].chill'),.3);
});
test('sniper pierces three targets in one frame but cannot cross a wall',()=>{
  run('selectChapter(1);walls.length=0;enemies.length=0;for(const x of [105,130,160,190])enemies.push({x,y:100,radius:3,hp:100});bullets.length=0;bullets.push({x:90,y:100,vx:1200,vy:0,life:1,size:2,damage:55,weapon:3,pierce:3});updateBullets(bullets,.1);');
  assert.deepEqual(Array.from(run('enemies.map(e=>e.hp)')),[45,45,45,100]);
  run('for(const e of enemies)e.hp=100;walls.push({x:120,y:80,w:5,h:40});bullets.push({x:90,y:100,vx:1200,vy:0,life:1,size:2,damage:55,weapon:3,pierce:3});updateBullets(bullets,.1);');assert.deepEqual(Array.from(run('enemies.map(e=>e.hp)')),[45,100,100,100]);
});
test('rocket destroys fragile cover while permanent walls remain intact',()=>{
  run('selectChapter(1);const crate=walls.find(w=>w.fragile);damageFragile(crate,{damage:40,explosive:true});');assert.equal(run('walls.filter(w=>w.fragile).length'),1);const count=run('walls.length');run('damageFragile(walls[0],{damage:999,explosive:true});');assert.equal(run('walls.length'),count);
});
test('escort only advances nearby and stops for close enemies',()=>{
  run('selectChapter(2);player.x=700;player.y=900;updateTactics(1);');assert.equal(run('tactics.mission.nodes[0].y'),1570);
  run('player.x=1300;player.y=1570;updateTactics(1);');assert.equal(run('tactics.mission.nodes[0].y'),1495);
  run('enemies.push({x:1300,y:1495,hp:20,spawnTimer:0});updateTactics(1);');assert.equal(run('tactics.mission.nodes[0].y'),1495);
  run('enemies.length=0;for(let i=0;i<100;i++){player.y=tactics.mission.nodes[0].y;updateTactics(.1);}');assert.equal(run('tactics.mission.done'),true);
});
test('capture, valves, orbit and turrets need proximity plus E; objectives release shield',()=>{
  for(const level of [3,4,7,8]){
    run(`selectChapter(${level});player.x=850;player.y=1120;keys.clear();updateTactics(1);`);assert.equal(run('tactics.mission.nodes[0].done'),false);
    run('keys.add("KeyE");for(const n of tactics.mission.nodes){player.x=n.x;player.y=n.y;updateTactics(1.6);}keys.clear();');assert.equal(run('tactics.mission.done'),true);assert.equal(run('missionShield({isBoss:true})'),false);
  }
});
test('relic must be excavated and returned, not merely touched',()=>{
  run('selectChapter(5);keys.add("KeyE");for(const n of tactics.mission.nodes){player.x=n.x;player.y=n.y;updateTactics(1.6);player.x=1300;player.y=1300;updateTactics(.1);}keys.clear();');assert.equal(run('tactics.mission.done'),true);assert.equal(run('tactics.mission.carrying'),null);
});
test('rescued drones can reach extraction around cover',()=>{
  run('selectChapter(6);keys.add("KeyE");for(const n of tactics.mission.nodes){player.x=n.x;player.y=n.y;updateTactics(1.6);}keys.clear();player.x=1300;player.y=1680;for(let i=0;i<1200;i++)updateTactics(.02);');assert.equal(run('tactics.mission.done'),true);
});
test('seals obey swept shooting and release shield when destroyed',()=>{
  run('selectChapter(9);for(const n of tactics.mission.nodes){bullets.push({x:n.x-60,y:n.y,vx:350,vy:0,life:1,size:6,damage:40,explosive:true,weapon:4});}updateBullets(bullets,.2);updateTactics(.01);');assert.equal(run('tactics.mission.done'),true);
});
test('reactor timeout resets and synchronized activation latches completion',()=>{
  run('selectChapter(10);keys.add("KeyE");player.x=850;player.y=1120;updateTactics(1.6);keys.clear();updateTactics(19);');assert.equal(run('tactics.mission.nodes[0].done'),false);
  run('keys.add("KeyE");for(const n of tactics.mission.nodes){player.x=n.x;player.y=n.y;updateTactics(1.6);}keys.clear();updateTactics(30);');assert.equal(run('tactics.mission.done'),true);
});
test('mission shield blocks damage and pending objectives block level exit',()=>{
  run('selectChapter(4);spawnExpeditionEnemy(true);weaponHit(enemies[0],{weapon:3,damage:999});beginLevelTransition();');assert.equal(run('enemies[0].hp'),420);assert.equal(run('levelTransitionState'),null);
  run('tactics.mission.done=true;weaponHit(enemies[0],{weapon:3,damage:55});');assert.equal(run('enemies[0].hp'),365);
});
test('new map mechanics freeze on pause and reset on retry',()=>{
  run('selectChapter(10);tactics.mission.nodes[0].done=true;tactics.mission.nodes[0].timer=10;showGameMenu("paused");simulateGame(1);');assert.equal(run('tactics.mission.nodes[0].timer'),10);
  run('gameOver=true;resumeGame();');assert.equal(run('tactics.mission.nodes[0].done'),false);assert.equal(run('walls.filter(w=>w.fragile).length'),2);
});
test('holding a valve anchors the player against current at simulation step size',()=>{
  run('selectChapter(4);player.x=850;player.y=1120;keys.add("KeyE");for(let i=0;i<190;i++)updateTactics(1/120);keys.clear();');
  assert.equal(run('tactics.mission.nodes[0].done'),true);assert.equal(run('player.x'),850);
});
test('a piercing shot hits a seal behind an enemy in the same frame',()=>{
  run('selectChapter(9);walls.length=0;enemies.length=0;tactics.mission.nodes[0].x=160;tactics.mission.nodes[0].y=100;enemies.push({x:110,y:100,radius:3,hp:100});bullets.length=0;bullets.push({x:90,y:100,vx:1200,vy:0,life:1,size:2,damage:55,weapon:3,pierce:3});updateBullets(bullets,.1);');
  assert.equal(run('enemies[0].hp'),45);assert.equal(run('tactics.mission.nodes[0].hp'),45);assert.equal(run('bullets.length'),0);
});

for(const mode of ['easy','normal','hard'])for(let level=1;level<=10;level++)test(`${mode} chapter ${level}: objective paths and rendering`,()=>{
  run(`difficulty='${mode}';selectChapter(${level});drawWorld(.016);drawTacticsHud();`);
  for(const [x,y]of [[850,1120],[1750,1510],[1300,950],[1300,1680],[830,1080],[1770,1510]])assert.ok(run(`outpostPath(1300,1300,${x},${y},24).length`)>0,`${mode} ${level} path ${x},${y}`);
  if(mode==='hard')assert.equal(run('walls.filter(w=>w.challenge).length'),2);
  if(mode==='easy'){assert.equal(run('tactics.mission.done'),true);run('keys.clear();for(let i=0;i<300;i++)updateTactics(1/120);');assert.equal(run('tactics.mission.done'),true);assert.equal(run('missionShield({isBoss:true})'),false);}
});
test('easy incoming damage halves, safe healing waits and difficulty remains on retry',()=>{
  run("difficulty='easy';selectChapter(4);player.hp=60;experience.hp=60;updateExperience(4);");assert.equal(run('player.hp'),60);
  run('updateExperience(2);');assert.equal(run('player.hp'),70);assert.equal(run('incomingDamage(12)'),6);
  run('gameOver=true;resumeGame();');assert.equal(run('difficulty'),'easy');assert.equal(run('tactics.mission.done'),true);
});
test('normal preserves enemy statistics and hard tuning applies only once',()=>{
  run("difficulty='normal';selectChapter(6);spawnExpeditionEnemy(true);tuneEncounter(enemies[0]);");assert.equal(run('enemies[0].maxHp'),480);
  run("difficulty='hard';selectChapter(6);spawnExpeditionEnemy(true);tuneEncounter(enemies[0]);tuneEncounter(enemies[0]);");assert.equal(run('enemies[0].maxHp'),480);
});
test('hard boss rush locks aim, collides with cover and gives a recovery window',()=>{
  run("difficulty='hard';selectChapter(4);tactics.mission.done=true;const rushBoss=spawnHardUnit('boss');rushBoss.x=1300;rushBoss.y=1100;rushBoss.spawnTimer=0;rushBoss.fireCd=0;player.x=1300;player.y=1400;updateHardEnemy(rushBoss,.01);");
  assert.equal(run('enemies[0].hardAttack'),'rush');assert.ok(run('enemies[0].windup')>=1.3);
  run('player.x=1500;walls.push({x:1250,y:1220,w:100,h:30});for(let i=0;i<250;i++)updateHardEnemy(enemies[0],1/120);');
  assert.equal(run('enemies[0].hardCharge'),0);assert.ok(run('enemies[0].recovery')>2);assert.ok(run('enemies[0].y')<1220);assert.equal(run('player.hp'),100);
});
test('support links change target priority and breaking support restores full damage',()=>{
  run("difficulty='hard';selectChapter(1);enemies.length=0;const sup=spawnHardUnit('support');const ally=spawnHardUnit('gunner');sup.x=1300;sup.y=1300;sup.spawnTimer=0;ally.x=1340;ally.y=1300;ally.spawnTimer=0;weaponHit(ally,{damage:20,weapon:3});");assert.equal(run('enemies[1].hp'),38);
  run('enemies[0].hp=0;weaponHit(enemies[1],{damage:20,weapon:3});');assert.equal(run('enemies[1].hp'),18);
});
test('hard director spawns a coordinated first team and opposing flank routes',()=>{
  run("difficulty='hard';selectChapter(1);updateHardWaves(3);");assert.equal(run('enemies.length'),3);assert.equal(run('enemies.some(e=>e.hardRole==="support")'),true);
  run('for(const e of enemies)e.hp=0;updateEnemies(.01);updateHardWaves(4);');
  assert.equal(run('enemies.filter(e=>e.hardRole==="flanker").length'),2);
  assert.equal(run('new Set(enemies.filter(e=>e.hardRole==="flanker").map(e=>e.hardWaypoint.x)).size'),2);
});
test('hard gap attack has a visible escape sector and phase change clears old attacks',()=>{
  run("difficulty='hard';selectChapter(6);tactics.mission.done=true;const gapBoss=spawnHardUnit('boss');gapBoss.spawnTimer=0;gapBoss.fireCd=0;updateHardEnemy(gapBoss,.01);");assert.equal(run('enemies[0].hardAttack'),'gap');assert.equal(run('enemies[0].shotAngles.length'),13);
  run('updateHardEnemy(enemies[0],1.5);');assert.equal(run('enemyBullets.length'),13);
  run('enemies[0].hp=100;updateHardEnemy(enemies[0],.01);');assert.equal(run('enemyBullets.length'),0);assert.ok(run('enemies[0].phaseTimer')>1);
});
test('hard hazard pauses, damages only after warning, roll avoids it, exit clears it',()=>{
  run("difficulty='hard';selectChapter(4);experience.hazards.push({x:player.x,y:player.y,w:80,h:80,age:0,warn:2,duration:.5,damage:10});showGameMenu('paused');simulateGame(1);");assert.equal(run('experience.hazards[0].age'),0);
  run('updateExperience(1);');assert.equal(run('player.hp'),100);
  run('player.dodgeTimer=.2;updateExperience(1.1);');assert.equal(run('player.hp'),100);
  run('player.dodgeTimer=0;updateExperience(.01);');assert.equal(run('player.hp'),90);
  run('tactics.mission.done=true;beginLevelTransition();');assert.equal(run('experience.hazards.length'),0);
});
run("difficulty='normal';selectChapter(1);");
test('boss practice completes without advancing campaign and retry resets its flag',()=>{
  run("difficulty='hard';selectChapter(10);startBossPractice();");assert.equal(run('bossPractice'),true);assert.equal(run('enemies.length'),1);assert.equal(run('polish.total'),1);
  run('enemies[0].hp=0;updateEnemies(.1);updateHardWaves(.1);');assert.equal(run('polish.mode'),'practiceComplete');assert.equal(run('currentLevel'),10);assert.equal(run('win'),false);assert.equal(run('experience.hazards.length'),0);
  run('resumeGame();');assert.equal(run('bossPractice'),false);assert.equal(run('difficulty'),'hard');assert.equal(run('tactics.mission.done'),false);
});
test('difficulty cannot change in the middle of combat',()=>{
  run("polish.mode='playing';chooseDifficulty('easy');");assert.equal(run('difficulty'),'hard');
  run("showGameMenu('ready');chooseDifficulty('normal');");assert.equal(run('difficulty'),'normal');assert.equal(run('walls.filter(w=>w.challenge).length'),0);
});

for(let level=1;level<=10;level++)test(`hard chapter ${level}: coordinated waves finish with correct counts`,()=>{
  run(`difficulty='hard';selectChapter(${level});tactics.mission.done=true;`);
  for(let wave=1;wave<=3;wave++){
    run('updateHardWaves(4);');assert.equal(run('polish.wave'),wave);
    assert.equal(run('enemies.length'),wave===1?3:wave===2?4:1);
    run('drawWorld(.016);for(const e of enemies)e.hp=0;updateEnemies(.01);');
  }
  run('updateHardWaves(.01);');assert.equal(run('polish.kills'),8);assert.equal(run('levelTransitionState'),'celebrating');
});
test('hard flanker actually progresses along its lane around cover',()=>{
  run("difficulty='hard';selectChapter(6);const flankTest=spawnHardUnit('flanker',1);flankTest.spawnTimer=0;const flankStartX=flankTest.x;const flankStartY=flankTest.y;for(let i=0;i<720;i++)updateHardEnemy(flankTest,1/120);");
  assert.ok(run('Math.hypot(flankTest.x-flankStartX,flankTest.y-flankStartY)')>150);
  assert.equal(run('walls.some(w=>segmentBox(flankTest.x,flankTest.y,0,0,w,flankTest.radius-1)!==null)'),false);
});
test('normal and easy do not receive hard roles, shielding or damage multipliers',()=>{
  for(const mode of ['normal','easy']){
    run(`difficulty='${mode}';selectChapter(1);polish.wave=1;polish.wavePending=3;spawnOutpostEnemy();updateExperience(.01);`);
    assert.equal(run('enemies.some(e=>e.hardRole)'),false);assert.equal(run('experience.hazards.length'),0);assert.equal(run('hardSupportFor(enemies[0])'),null);
    assert.equal(run('incomingDamage(10)'),mode==='normal'?10:5);
  }
});
console.log(`${passed} gameplay checks passed.`);
