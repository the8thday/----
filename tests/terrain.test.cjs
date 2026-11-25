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
vm.runInContext(fs.readFileSync('polish.js','utf8')+'\n'+fs.readFileSync('meadow.js','utf8')+'\n'+fs.readFileSync('forest.js','utf8')+'\n'+fs.readFileSync('expedition.js','utf8')+'\n'+fs.readFileSync('tactics.js','utf8')+'\n'+fs.readFileSync('hard-mode.js','utf8')+'\n'+fs.readFileSync('experience.js','utf8')+'\n'+fs.readFileSync('terrain.js','utf8')+'\nterrainEnabled=false;\n'+fs.readFileSync('game.js','utf8'),sandbox);
const run = code => vm.runInContext(code,sandbox);

run('terrainEnabled=true;');
let checks=0;
for(const level of run('Object.keys(TERRAIN_MAPS).map(Number)'))for(const mode of ['normal','easy','hard']){
  run(`difficulty='${mode}';selectChapter(${level});drawWorld(.016);drawTacticsHud();drawTerrainMap();`);
  assert.equal(run('terrainFree(player.x,player.y,24)'),true,`${level} ${mode} start`);
  for(const p of run('[...terrain.map.goals,terrain.map.boss,...terrain.map.spawns,terrain.map.home||terrain.map.start].map(mapPoint)')){
    assert.equal(run(`terrainFree(${p.x},${p.y},24)`),true,`${level} ${mode} blocked point ${p.x},${p.y}`);
    assert.ok(run(`Math.hypot(player.x-${p.x},player.y-${p.y})<40||outpostPath(player.x,player.y,${p.x},${p.y},24).length>0`),`${level} ${mode} no path ${p.x},${p.y}`);
  }
  const boss=run('mapPoint(terrain.map.boss)');assert.equal(run(`terrainFree(${boss.x},${boss.y},43)`),true,`${level} boss room`);
  run('polish.mode="playing";for(let i=0;i<840;i++)simulateGame(1/120);drawWorld(.016);');
  // Moving bodies are circles; a padded box falsely rejects legal corner contact.
  for(const e of run('enemies.map(e=>({x:e.x,y:e.y,r:e.radius}))'))assert.equal(run(`!walls.some(w=>Math.hypot(${e.x}-clamp(${e.x},w.x,w.x+w.w),${e.y}-clamp(${e.y},w.y,w.y+w.h))<${e.r}-.5)`),true,`${level} ${mode} embedded spawn`);
  run('enemies.length=0;var testBossPoint=mapPoint(terrain.map.boss);for(const q of [...terrain.map.goals,...terrain.map.spawns]){const p=mapPoint(q),target=terrainNearest(p.x,p.y,43);if(Math.hypot(target.x-testBossPoint.x,target.y-testBossPoint.y)>40&&!outpostPath(testBossPoint.x,testBossPoint.y,target.x,target.y,40).length)throw Error(`Boss disconnected: ${currentLevel} ${q}`);}');
  checks++;console.log('PASS terrain',level,mode);
}
console.log(checks+' terrain configurations passed');

// Integration routes exercise the new geometry, unlike legacy combat fixtures.
run(`
function walkTo(x,y){
  const route=outpostPath(player.x,player.y,x,y,player.radius);
  if(Math.hypot(player.x-x,player.y-y)>40&&!route.length)throw Error('No walking route');
  for(const p of [...route,{x,y}])for(let ticks=0;Math.hypot(p.x-player.x,p.y-player.y)>2&&ticks<120;ticks++){
    const dx=p.x-player.x,dy=p.y-player.y,d=Math.hypot(dx,dy),step=Math.min(d,210/60);
    player.x+=dx/d*step;resolveWallCollision(player);player.y+=dy/d*step;resolveWallCollision(player);updateTactics(1/60);
  }
}
function operateHere(){keys.add('KeyE');for(let i=0;i<100;i++)updateTactics(1/60);keys.clear();}
`);
run(`difficulty='normal';selectChapter(2);enemies.length=0;for(let i=0;i<3000&&!tactics.mission.done;i++){const n=tactics.mission.nodes[0];player.x=n.x;player.y=n.y;updateTactics(1/60);if(!terrainFree(n.x,n.y,24))throw Error('Cart left bridge');}`);
assert.equal(run('tactics.mission.done'),true,'cart completes all four route legs');
for(const level of [3,4,5,6,7,8,10]){
  run(`difficulty='normal';selectChapter(${level});enemies.length=0;
    for(const n of tactics.mission.nodes){walkTo(n.x,n.y);operateHere();
      if(tactics.mission.kind==='relic'){walkTo(tactics.mission.home.x,tactics.mission.home.y);}
      if(tactics.mission.kind==='rescue'){walkTo(tactics.mission.extraction.x,tactics.mission.extraction.y);for(let i=0;i<600;i++)updateTactics(1/60);}
    }`);
  assert.equal(run('tactics.mission.done'),true,`map ${level} complete mission through actual corridors`);
}
run(`difficulty='normal';selectChapter(2);enemies.length=0;const south=mapPoint([16,17]),north=mapPoint([16,5]);player.x=south.x;player.y=south.y;`);
assert.equal(run('clearShot(south.x,south.y,north.x,north.y)'),true,'water permits shots');
assert.equal(run('terrainFree(mapPoint([16,12]).x,mapPoint([16,12]).y)'),false,'water blocks walking');
run(`difficulty='normal';selectChapter(6);`);
assert.equal(run('clearShot(mapPoint([5,11]).x,mapPoint([5,11]).y,mapPoint([16,11]).x,mapPoint([16,11]).y)'),false,'city buildings block fire');
console.log('PASS integrated escort, capture, valves, relic, rescue, orbit, turret and reactor routes; water and building collision');
for(let level=1;level<=10;level++){
  run(`difficulty='hard';selectChapter(${level});enemies.length=0;var flank=spawnHardUnit('flanker',1);flank.spawnTimer=0;var waypoint={...flank.hardWaypoint};for(let i=0;i<2400&&Math.hypot(flank.x-waypoint.x,flank.y-waypoint.y)>25;i++)hardWalk(flank,waypoint.x,waypoint.y,1/60);`);
  assert.ok(run('Math.hypot(flank.x-waypoint.x,flank.y-waypoint.y)<30'),`hard ${level} flanker reaches assigned route`);
  run(`enemies.length=0;var large=spawnHardUnit('boss');large.spawnTimer=0;var destination=terrainNearest(player.x,player.y,large.radius+3);for(let i=0;i<3000&&Math.hypot(large.x-destination.x,large.y-destination.y)>30;i++)hardWalk(large,destination.x,destination.y,1/60);`);
  assert.ok(run('Math.hypot(large.x-destination.x,large.y-destination.y)<45'),`hard ${level} boss can navigate to entry`);
}
console.log('PASS all 10 hard flank routes and boss navigation routes');

// Regression from the normal-mode keyboard playthrough: transparent gaps are
// shooting lanes, never shortcuts for bodies or charge attacks.
run(`difficulty='normal';selectChapter(2);enemies.length=0;
  player.x=mapPoint([16,16]).x;player.y=mapPoint([16,16]).y;
  polish.wave=1;polish.wavePending=2;spawnMeadowEnemy();
  var riverBoar=enemies[0];Object.assign(riverBoar,mapPoint([16,8]),{spawnTimer:0,fireCd:0});`);
assert.equal(run('clearShot(riverBoar.x,riverBoar.y,player.x,player.y)'),true,'boar sees across river');
assert.equal(run('clearWalk(riverBoar.x,riverBoar.y,player.x,player.y,riverBoar.radius)'),false,'boar cannot walk straight across river');
run('updateMeadowEnemy(riverBoar,1/60,0);');
assert.equal(run('riverBoar.windup'),0,'boar does not wind up an impossible charge across water');
run(`var crossedBridge=false;for(let i=0;i<2400;i++){
  updateMeadowEnemy(riverBoar,1/60,0);
  if(!terrainFree(riverBoar.x,riverBoar.y,riverBoar.radius-.5))throw Error('Boar entered river');
  if(riverBoar.y>1380){crossedBridge=true;break;}
}`);
assert.equal(run('crossedBridge'),true,'boar reaches the opposite bank through a bridge');
console.log('PASS normal boar crosses bridge instead of repeatedly charging into river');
