/* Tile topology is the authority for collision, navigation and map objectives. */
let terrainEnabled=true;
const terrain={map:null,grid:[],spawnIndex:0};
const TERRAIN_MAPS={
  1:{name:'前哨 · 三庭院与双侧门',void:'#202630',open:[[1,8,9,14],[11,6,10,12],[23,1,8,13],[8,10,6,4],[19,7,7,4],[5,3,22,3],[5,3,4,9],[24,3,4,8]],start:[5,18],boss:[27,5],goals:[[15,9],[27,7]],home:[5,18],spawns:[[5,11],[15,9],[16,15],[27,7],[24,4]],crates:[[12,13],[24,9]],cover:[[14,11,2,2],[26,10,2,2]],labels:[['降落庭院',5,19],['侧门捷径',7,5],['指挥庭院',27,4]]},
  2:{name:'草原 · 双桥渡河',void:'#163e54',gap:true,open:[[1,1,30,9],[1,14,30,9],[7,10,4,4],[23,10,4,4]],bridges:[[7,10,4,4],[23,10,4,4]],start:[15,19],boss:[16,4],goals:[[16,7]],home:[15,19],route:[[15,19],[9,19],[9,7],[16,7]],spawns:[[5,5],[26,5],[5,18],[27,18]],crates:[[18,17],[20,6]],cover:[[3,15,2,2],[21,2,2,2]],labels:[['西渡桥 · 护送路线',9,9],['东桥 · 绕行路线',25,9],['北岸补给站',16,7]]}
,
  3:{name:'森林 · 环林小径与遗迹近道',void:'#0b2925',open:[[3,2,26,6],[2,16,28,6],[2,4,6,16],[24,5,6,15],[12,9,9,5],[7,9,6,5],[20,9,6,5]],start:[5,19],boss:[17,4],goals:[[5,5],[27,18]],home:[5,19],spawns:[[5,5],[17,4],[27,8],[27,18],[16,11]],crates:[[12,18],[22,4]],cover:[],labels:[['西林净化地',5,5],['遗迹近道',16,11],['东林净化地',27,18]]},
  4:{name:'遗港 · 梳形栈桥与离岸平台',void:'#123448',gap:true,open:[[2,2,7,21],[7,5,20,5],[7,15,20,5],[23,3,7,8],[23,14,7,8]],bridges:[[9,5,14,5],[9,15,14,5]],start:[5,20],boss:[26,6],goals:[[26,7],[26,17]],home:[5,20],spawns:[[5,5],[26,6],[26,17],[5,12]],crates:[[5,9]],cover:[],labels:[['西岸码头',5,20],['北栈桥',16,7],['南栈桥',16,17]]},
  5:{name:'沙漠 · 绿洲枢纽与双遗迹',void:'#66503a',open:[[11,8,10,10],[11,17,10,6],[1,2,8,8],[23,2,8,8],[5,6,10,5],[18,6,10,5]],start:[16,20],boss:[16,12],goals:[[4,5],[27,5]],home:[16,14],spawns:[[4,5],[27,5],[16,11],[16,20]],crates:[[13,16],[19,16]],cover:[],labels:[['绿洲营地',16,14],['西陵遗迹',4,5],['东陵遗迹',27,5]]},
  6:{name:'断城 · 十字街区与后巷',void:'#263246',open:[[2,2,28,20]],cut:[[7,7,6,8],[18,7,6,8]],start:[4,19],boss:[16,4],goals:[[5,5],[27,5]],home:[4,19],exit:[4,19],spawns:[[5,5],[27,5],[16,11],[27,19]],crates:[[10,18],[21,18]],cover:[],labels:[['撤离站',4,19],['中央大道',15,11],['东侧后巷',27,12]]},
  7:{name:'太空 · 四舱环轨与真空核心',void:'#080f26',gap:true,open:[[11,1,10,7],[11,17,10,6],[1,8,8,8],[23,8,8,8],[5,4,10,5],[18,4,10,5],[5,15,10,5],[18,15,10,5]],bridges:[[8,4,4,5],[20,4,4,5],[8,15,4,5],[20,15,4,5]],start:[16,20],boss:[16,4],goals:[[4,12],[27,12]],home:[16,20],spawns:[[4,12],[27,12],[16,4],[16,20]],crates:[],cover:[],labels:[['南舱入口',16,20],['西轨节点',4,12],['东轨节点',27,12],['真空核心 · 禁止通行',16,12]]},
  8:{name:'前线 · 三线折返战壕',void:'#3b372e',open:[[2,17,28,6],[2,9,28,6],[2,1,28,6],[24,13,6,8],[2,5,6,8]],start:[5,20],boss:[26,4],goals:[[26,12],[5,4]],home:[5,20],spawns:[[26,20],[26,12],[5,12],[5,4],[26,4]],crates:[[15,19],[15,11]],cover:[],labels:[['后方壕沟',5,20],['中线炮台',26,12],['前线炮台',5,4]]},
  9:{name:'白骨 · 弯曲长廊与祭坛侧室',void:'#343329',open:[[2,16,8,7],[5,11,6,9],[8,10,12,6],[15,4,6,10],[18,2,12,7],[1,8,8,7],[20,10,10,8],[17,11,8,5]],start:[5,20],boss:[26,5],goals:[[4,11],[26,14]],home:[5,20],spawns:[[4,11],[15,12],[26,14],[26,5]],crates:[[11,13]],cover:[],labels:[['骨林入口',5,20],['西祭坛',4,11],['东祭坛',26,14],['王座',26,5]]},
  10:{name:'熔炉 · 错位厂房与检修回路',void:'#382d32',open:[[2,15,9,8],[12,8,9,12],[22,1,9,12],[8,16,7,5],[18,9,7,4],[4,3,5,15],[6,3,20,4]],start:[5,20],boss:[26,5],goals:[[16,16],[26,5]],home:[5,20],spawns:[[5,17],[16,16],[18,11],[26,5],[6,5]],crates:[[8,20],[28,9]],cover:[[15,11,2,2]],labels:[['装配车间',5,19],['反应堆 A',16,16],['反应堆 B',26,5],['检修回路',6,5]]}
};
const TERRAIN_HINTS={
  1:'三座庭院由侧门相连；北侧长廊可以绕过中央交火区。',
  2:'河面不能步行；西桥护送补给车，东桥绕行，子弹可越过水面。',
  3:'外围环林小径连接两座灯塔；中央遗迹提供东西近道。',
  4:'两条栈桥分别通往离岸平台；换平台必须返回西岸，逆流可由阀门关闭。',
  5:'绿洲是返营枢纽；两侧遗迹各有一件宝物，需要分别运回。',
  6:'建筑遮断射线；西巷、中央大道、东后巷连接南北街道。',
  7:'四座舱室沿环轨连接；中央是真空，不能直接穿越，但能隔空交火。',
  8:'三条战壕由交替转角串联；土堤挡弹，推进需要折返并接管炮台。',
  9:'弯曲长廊通往王座；两座侧室藏着灵魂匣，转角会遮挡射线。',
  10:'三座厂房的门口错开；检修回路可绕行，双反应堆需在18秒内同步关闭。'
};
const TERRAIN_FLANKS={1:[[7,4],[25,9]],2:[[9,12],[25,12]],3:[[6,5],[26,18]],4:[[5,7],[26,17]],5:[[7,8],[24,8]],6:[[4,12],[27,12]],7:[[6,6],[25,17]],8:[[26,18],[5,10]],9:[[6,13],[25,13]],10:[[6,5],[24,10]]};
function mapPoint(p){return {x:660+(p[0]+.5)*40,y:820+(p[1]+.5)*40};}
function buildTerrain(level){
  if(!terrainEnabled||!TERRAIN_MAPS[level]){terrain.map=null;return false;}
  const m=terrain.map=TERRAIN_MAPS[level];terrain.spawnIndex=0;
  terrain.grid=Array.from({length:24},()=>Array(32).fill(false));
  for(const [x,y,w,h]of m.open)for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)terrain.grid[j][i]=true;
  for(const [x,y,w,h]of m.cut||[])for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)terrain.grid[j][i]=false;
  walls.length=0;
  // Horizontal runs merge vertically. Gaps block bodies but allow shots across water/space.
  const runs=new Map();for(let y=0;y<24;y++)for(let x=0;x<32;){if(terrain.grid[y][x]){x++;continue;}const start=x;while(x<32&&!terrain.grid[y][x])x++;const key=start+':'+(x-start);const prev=runs.get(key);
    if(prev&&prev.y+prev.h===820+y*40)prev.h+=40;
    else{const w={x:660+start*40,y:820+y*40,w:(x-start)*40,h:40,terrain:true,gap:!!m.gap};walls.push(w);runs.set(key,w);}}
  const a=polish.bounds;walls.push({x:a.x-40,y:a.y-40,w:a.w+80,h:40,rim:true},{x:a.x-40,y:a.y+a.h,w:a.w+80,h:40,rim:true},{x:a.x-40,y:a.y,w:40,h:a.h,rim:true},{x:a.x+a.w,y:a.y,w:40,h:a.h,rim:true});
  for(const [x,y,w,h]of m.cover||[])walls.push({x:660+x*40,y:820+y*40,w:w*40,h:h*40});
  return true;
}
function terrainFree(x,y,r=24){return !walls.some(w=>segmentBox(x,y,0,0,w,r)!==null);}
function terrainNearest(x,y,r=24){
  if(!terrain.map)return {x,y};let best=null,d=Infinity;
  for(let j=0;j<24;j++)for(let i=0;i<32;i++)if(terrain.grid[j][i]){const p=mapPoint([i,j]),n=(p.x-x)**2+(p.y-y)**2;if(n<d&&terrainFree(p.x,p.y,r)){best=p;d=n;}}
  return best||mapPoint(terrain.map.start);
}
function initTerrainActors(){
  if(!terrain.map)return;const m=terrain.map,start=mapPoint(m.start);player.x=start.x;player.y=start.y;smoothCamX=clamp(player.x-VIEW_W/2,0,WORLD_W-VIEW_W);smoothCamY=clamp(player.y-VIEW_H/2,0,WORLD_H-VIEW_H);
  const mission=tactics.mission;mission.currents=currentLevel===4?[mapPoint([16,7]).y,mapPoint([16,17]).y]:null;mission.wells=currentLevel===7?[[1120,1320],[1520,1320]]:null;mission.home=mapPoint(m.home||m.start);mission.extraction=mapPoint(m.exit||m.home||m.start);
  mission.nodes.forEach((n,i)=>Object.assign(n,mapPoint(m.goals[Math.min(i,m.goals.length-1)])));
  if(m.route){mission.route=m.route.map(mapPoint);mission.routeIndex=1;mission.routeDistance=0;mission.routeTotal=mission.route.slice(1).reduce((s,p,i)=>s+Math.hypot(p.x-mission.route[i].x,p.y-mission.route[i].y),0);Object.assign(mission.nodes[0],mission.route[0]);if(difficulty==='easy')Object.assign(mission.nodes[0],mission.route.at(-1));}
  medkits.forEach((n,i)=>Object.assign(n,mapPoint((m.supplies||[m.start,m.goals[0]])[i%2])));
  speedups.forEach(n=>Object.assign(n,terrainNearest(n.x,n.y,20)));
  // Replace inherited crates and avoid adding challenge cover in narrow passages.
  for(let i=walls.length-1;i>=0;i--)if(walls[i].fragile||walls[i].challenge)walls.splice(i,1);
  for(const p of m.crates||[]){const c=mapPoint(p);walls.push({x:c.x-16,y:c.y-16,w:32,h:32,fragile:true,hp:55,maxHp:55});}
  if(difficulty==='hard')for(const p of m.hardCover||[]){const c=mapPoint(p);if(terrainFree(c.x,c.y,90))walls.push({x:c.x-20,y:c.y-20,w:40,h:40,challenge:true});}
}
function placeTerrainEnemy(e,force=false){
  if(!terrain.map||e.terrainPlaced&&!force)return;e.terrainPlaced=true;const m=terrain.map;
  let p=mapPoint(e.isBoss?m.boss:m.spawns[terrain.spawnIndex++%m.spawns.length]);
  if(!e.isBoss&&Math.hypot(p.x-player.x,p.y-player.y)<180){const candidates=m.spawns.map(mapPoint);p=candidates.reduce((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)>Math.hypot(b.x-player.x,b.y-player.y)?a:b);}
  Object.assign(e,terrainNearest(p.x,p.y,e.radius+3));
  if(e.hardRole==='flanker'){const way=TERRAIN_FLANKS[currentLevel];const p=mapPoint(way[e.hardSide===1?1:0]);e.hardWaypoint=terrainNearest(p.x,p.y,e.radius+3);}
}
function updateTerrainCart(m,dt){
  const n=m.nodes[0];if(m.done)return;const near=Math.hypot(player.x-n.x,player.y-n.y)<145,blocked=enemies.some(e=>e.hp>0&&e.spawnTimer<=0&&Math.hypot(e.x-n.x,e.y-n.y)<110);
  if(near&&!blocked){const p=m.route[m.routeIndex],d=Math.hypot(p.x-n.x,p.y-n.y),s=Math.min(d,75*dt);if(d>0){n.x+=(p.x-n.x)/d*s;n.y+=(p.y-n.y)/d*s;m.routeDistance+=s;}if(d<=s+.01){m.routeIndex++;if(m.routeIndex>=m.route.length){m.done=true;n.done=true;}}}
  n.progress=Math.min(1,m.routeDistance/m.routeTotal);
}
function drawTerrain(cx,cy){
  if(!terrain.map)return;const m=terrain.map;
  for(const w of walls.filter(w=>w.terrain)){const x=w.x-cx,y=w.y-cy;ctx.fillStyle=m.void;ctx.fillRect(x,y,w.w,w.h);ctx.strokeStyle=m.gap?'#507d8b':'#687777';ctx.lineWidth=3;ctx.strokeRect(x+1,y+1,w.w-2,w.h-2);
    ctx.fillStyle=m.gap?'#6095a333':'#0b152544';for(let j=8;j<w.h;j+=32)for(let i=8;i<w.w;i+=32)ctx.fillRect(x+i,y+j,m.gap?12:5,2);}
  for(const [gx,gy,gw,gh]of m.bridges||[]){const x=660+gx*40-cx,y=820+gy*40-cy;ctx.fillStyle=currentLevel===7?'#4c657f':'#957b54';ctx.fillRect(x,y,gw*40,gh*40);ctx.fillStyle=currentLevel===7?'#9bcae5':'#c3a570';for(let j=0;j<gh*40;j+=12)ctx.fillRect(x+3,y+j,gw*40-6,3);ctx.strokeStyle='#ffe2a0';ctx.lineWidth=3;ctx.strokeRect(x,y,gw*40,gh*40);}
  for(const [label,x,y]of m.labels||[]){const p=mapPoint([x,y]);forestLabel(label,p.x-cx,p.y-cy,'#c4d9d3');}
}
function drawTerrainMap(){
  if(!terrain.map)return;const x=18,y=VIEW_H-290,s=4;ctx.fillStyle='#0a1427e8';ctx.fillRect(x-6,y-22,140,124);ctx.font='10px monospace';ctx.fillStyle='#d7e6de';ctx.fillText('路线 / 实体地形',x,y-8);
  for(let j=0;j<24;j++)for(let i=0;i<32;i++){ctx.fillStyle=terrain.grid[j][i]?'#718d92':'#192e42';ctx.fillRect(x+i*s,y+j*s,s,s);}
  for(const w of walls.filter(w=>!w.terrain&&!w.rim)){ctx.fillStyle='#d4ad71';ctx.fillRect(x+(w.x-660)/10,y+(w.y-820)/10,Math.max(2,w.w/10),Math.max(2,w.h/10));}
  for(const n of tactics.mission.nodes){ctx.fillStyle=n.done?'#64ad85':'#f4ce72';ctx.fillRect(x+(n.x-660)/10-2,y+(n.y-820)/10-2,4,4);}
  for(const e of enemies){ctx.fillStyle=e.isBoss?'#f187da':'#f2a08b';ctx.fillRect(x+(e.x-660)/10-1,y+(e.y-820)/10-1,e.isBoss?4:2,e.isBoss?4:2);}
  ctx.fillStyle='#a5ffe0';ctx.fillRect(x+(player.x-660)/10-2,y+(player.y-820)/10-2,4,4);
}
