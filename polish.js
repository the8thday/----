/* First-level art direction, encounter director, and shared precision helpers. */
const polish = {
  accumulator: 0, mode: 'ready', muted: false, reducedMotion: false,
  cameraX: 0, cameraY: 0, rollX: 1, rollY: 0,
  kick: 0, hurtTimer: 0, hitTimer: 0, numbers: [],
  wave: 0, waveDelay: 2.5, wavePending: 0, waveSpawn: 0,
  kills: 0, total: 15, elapsed: 0, banner: '', bannerTimer: 0,
  bounds: { x: 660, y: 820, w: 1280, h: 960 }
};

// Parametric collision returns the earliest intersection along a bullet's whole path.
function segmentBox(x, y, dx, dy, box, r = 0) {
  let near = 0, far = 1;
  for (const [p, d, min, max] of [[x, dx, box.x-r, box.x+box.w+r], [y, dy, box.y-r, box.y+box.h+r]]) {
    if (Math.abs(d) < 1e-9) { if (p < min || p > max) return null; continue; }
    let a = (min-p)/d, b = (max-p)/d;
    if (a > b) [a,b] = [b,a];
    near = Math.max(near,a); far = Math.min(far,b);
    if (near > far) return null;
  }
  return near;
}
function segmentCircle(x, y, dx, dy, cx, cy, r) {
  const ox = x-cx, oy = y-cy, c = ox*ox+oy*oy-r*r;
  if (c <= 0) return 0;
  const a = dx*dx+dy*dy;
  if (!a) return null;
  const b = 2*(ox*dx+oy*dy), disc = b*b-4*a*c;
  if (disc < 0) return null;
  const t = (-b-Math.sqrt(disc))/(2*a);
  return t >= 0 && t <= 1 ? t : null;
}
function clearShot(x, y, tx, ty) {
  return !walls.some(w => !w.gap && segmentBox(x,y,tx-x,ty-y,w,2) !== null);
}
function buildOutpost() {
  const a = polish.bounds;
  walls.push(
    {x:a.x-40,y:a.y-40,w:a.w+80,h:40, rim:true},
    {x:a.x-40,y:a.y+a.h,w:a.w+80,h:40,rim:true},
    {x:a.x-40,y:a.y,w:40,h:a.h,rim:true},
    {x:a.x+a.w,y:a.y,w:40,h:a.h,rim:true}
  );
  // Deliberate cover islands leave continuous routes around every encounter.
  for (const [x,y,w,h] of [[980,1090,144,56],[1476,1090,144,56],[980,1454,144,56],[1476,1454,144,56],[820,1244,64,112],[1716,1244,64,112]]) {
    walls.push({x,y,w,h});
  }
}
function initOutpost() {
  Object.assign(polish, {wave:0,waveDelay:2.5,wavePending:0,waveSpawn:0,kills:0,total:15,elapsed:0,bannerTimer:0});
  polish.numbers.length = 0;
  regularsLeftToSpawn = 15;
  medkits.splice(0,medkits.length,{x:930,y:1300,radius:10,heal:25},{x:1670,y:1300,radius:10,heal:25});
  speedups.splice(0,speedups.length,{x:1300,y:980,radius:10},{x:1300,y:1620,radius:10});
}
function updateOutpostWaves(dt) {
  if (polish.wavePending > 0) {
    polish.waveSpawn -= dt;
    if (polish.waveSpawn <= 0) {
      spawnEnemy(); polish.wavePending--; regularsLeftToSpawn--;
      polish.waveSpawn = 0.8;
    }
    return;
  }
  if (enemies.length) return;
  if (polish.wave === 3) { beginLevelTransition(); return; }
  polish.waveDelay -= dt;
  if (polish.waveDelay <= 0) {
    polish.wave++;
    polish.wavePending = [4,5,6][polish.wave-1];
    polish.waveSpawn = 0;
    polish.waveDelay = 3;
    polish.banner = ['第一波 · 接触敌群','第二波 · 交叉火力','最终波 · 熔核卫队'][polish.wave-1];
    polish.bannerTimer = 2.2;
    effectTone(440,0.16,'triangle',0.045);
  }
}
function spawnOutpostEnemy() {
  const a = polish.bounds;
  const points = [[a.x+100,a.y+100],[a.x+a.w-100,a.y+100],[a.x+100,a.y+a.h-100],[a.x+a.w-100,a.y+a.h-100],[1300,920],[1300,1680]];
  const valid = points.filter(([x,y]) => Math.hypot(x-player.x,y-player.y)>300);
  const pool = valid.length ? valid : points;
  const [x,y] = pool[Math.floor(Math.random()*pool.length)];
  const elite = polish.wave === 3 && polish.wavePending === 1;
  const role = elite ? 'elite' : (polish.wavePending % 3 === 0 ? 'gunner' : 'scout');
  const hp = elite ? 165 : role === 'gunner' ? 51 : 34;
  enemies.push({x,y,hp,maxHp:hp,radius:elite?22:13,speed:elite?65:role==='gunner'?75:105,
    outpost:true,role,isBoss:elite,isSuperBoss:false,scoreValue:elite?100:15,
    bodyColor:elite?'#ae6055':role==='gunner'?'#dc9b59':'#b95d4a',eyeColor:'#fff6b0',
    deathColor1:'#ff9560',deathColor2:'#ffe6ad',animTime:0,attackFlashTimer:0,
    wobblePhase:Math.random()*6.28,chaseStretch:0,fireCd:1.1,spawnTimer:1.2,windup:0,aimAngle:0});
}
function updateOutpostEnemy(e, dt, index) {
  if (e.hp <= 0) {
    spawnEnemyDeath(e.x,e.y,e.isBoss,e.deathColor1,e.deathColor2);
    enemies.splice(index,1); player.score += e.scoreValue; polish.kills++;
    effectTone(e.isBoss?85:140,0.1,'triangle',0.04);
    return;
  }
  e.animTime += dt;
  e.attackFlashTimer = Math.max(0,e.attackFlashTimer-dt);
  if (e.spawnTimer > 0) { e.spawnTimer -= dt; return; }
  const dx = player.x-e.x, dy = player.y-e.y, distance = Math.hypot(dx,dy);
  const visible = clearShot(e.x,e.y,player.x,player.y);
  if (e.windup > 0) {
    e.windup -= dt;
    if (e.windup <= 0) {
      for (const spread of (e.isBoss?[-0.18,0,0.18]:[0])) {
        const angle = e.aimAngle+spread;
        enemyBullets.push({x:e.x,y:e.y,vx:Math.cos(angle)*260,vy:Math.sin(angle)*260,life:3,damage:e.isBoss?12:8});
      }
      e.attackFlashTimer = 0.12;
      e.fireCd = e.role==='scout'?1.7:1.25;
      effectTone(210,0.055,'square',0.012);
    }
    return;
  }
  e.fireCd -= dt;
  if (visible && distance < 620 && e.fireCd <= 0) {
    e.aimAngle = Math.atan2(dy,dx); e.windup = e.isBoss?0.85:0.65;
    return;
  }
  // Navigate a coarse grid around cover when direct sight is blocked.
  let tx = player.x, ty = player.y;
  if (!visible || !clearWalk(e.x,e.y,tx,ty,e.radius)) {
    e.pathTimer = (e.pathTimer || 0)-dt;
    if (e.pathTimer <= 0) { e.route = outpostPath(e.x,e.y,tx,ty,e.radius); e.pathTimer = 0.55; }
    if (e.route?.length) {
      if (Math.hypot(e.route[0].x-e.x,e.route[0].y-e.y)<14) e.route.shift();
      if (e.route.length) { tx=e.route[0].x; ty=e.route[0].y; }
    }
  }
  let mx=tx-e.x,my=ty-e.y,n=Math.hypot(mx,my)||1;
  mx/=n;my/=n;
  if (visible && clearWalk(e.x,e.y,player.x,player.y,e.radius) && distance<270) { const sign=e.wobblePhase>3?1:-1; mx=-dy/(distance||1)*sign;my=dx/(distance||1)*sign; }
  e.x += mx*e.speed*dt; resolveWallCollision(e);
  e.y += my*e.speed*dt; resolveWallCollision(e);
  e.chaseStretch = 0.25;
}
function clearWalk(sx,sy,tx,ty,radius=16){return !walls.some(w=>segmentBox(sx,sy,tx-sx,ty-sy,w,Math.max(0,radius-.5))!==null);}
function outpostPath(sx,sy,tx,ty,radius) {
  const a=polish.bounds, cell=40, cols=a.w/cell, rows=a.h/cell;
  const id=(x,y)=>clamp(Math.floor((y-a.y)/cell),0,rows-1)*cols+clamp(Math.floor((x-a.x)/cell),0,cols-1);
  const start=id(sx,sy),goal=id(tx,ty),queue=[start],prev=new Map([[start,-1]]);
  const center=k=>({x:a.x+(k%cols)*cell+20,y:a.y+Math.floor(k/cols)*cell+20});
  for(let q=0;q<queue.length;q++) {
    const k=queue[q]; if(k===goal)break;
    for(const [ox,oy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const x=k%cols+ox,y=Math.floor(k/cols)+oy,j=y*cols+x;
      if(x<0||y<0||x>=cols||y>=rows||prev.has(j))continue;
      const c=center(j),from=k===start?{x:sx,y:sy}:center(k);
      if(walls.some(w=>segmentBox(from.x,from.y,c.x-from.x,c.y-from.y,w,k===start?Math.max(0,radius-0.5):radius+2)!==null))continue;
      prev.set(j,k);queue.push(j);
    }
  }
  if(!prev.has(goal))return [];
  const path=[]; for(let k=goal;k!==start;k=prev.get(k))path.unshift(center(k));
  return path;
}
function updateCamera(dt) {
  const maxX=Math.max(0,WORLD_W-VIEW_W),maxY=Math.max(0,WORLD_H-VIEW_H);
  const x=clamp(player.x-VIEW_W/2,0,maxX),y=clamp(player.y-VIEW_H/2,0,maxY);
  const blend=1-Math.exp(-10*dt);
  smoothCamX+=(x-smoothCamX)*blend; smoothCamY+=(y-smoothCamY)*blend;
  const kick=polish.reducedMotion?0:polish.kick;
  const shake=polish.reducedMotion?0:Math.min(6,screenShakeIntensity*screenShakeTimer);
  polish.cameraX=Math.round(smoothCamX-Math.cos(player.angle)*kick+rand(-shake,shake));
  polish.cameraY=Math.round(smoothCamY-Math.sin(player.angle)*kick+rand(-shake,shake));
}
function updatePolish(dt) {
  screenShakeTimer=Math.max(0,screenShakeTimer-dt);
  polish.elapsed+=dt; polish.kick*=Math.exp(-25*dt);
  polish.hitTimer=Math.max(0,polish.hitTimer-dt); polish.hurtTimer=Math.max(0,polish.hurtTimer-dt);
  polish.bannerTimer=Math.max(0,polish.bannerTimer-dt);
  polish.numbers=polish.numbers.filter(n=>(n.life-=dt)>0);
  for(const n of polish.numbers)n.y-=dt*28;
}
function effectTone(freq,duration,type='triangle',volume=0.03) {
  if(!audioCtx||polish.muted||polish.mode!=='playing')return;
  const osc=audioCtx.createOscillator(),gain=audioCtx.createGain(),t=audioCtx.currentTime;
  osc.type=type;osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(Math.max(30,freq*0.35),t+duration);
  gain.gain.setValueAtTime(volume,t);gain.gain.exponentialRampToValueAtTime(0.001,t+duration);
  osc.connect(gain);gain.connect(audioCtx.destination);osc.start(t);osc.stop(t+duration);
  osc.onended=()=>{osc.disconnect();gain.disconnect();};
}
function weaponReport(index) {
  effectTone([290,110,380,160,65][index],[0.07,0.16,0.045,0.2,0.3][index],'square',[0.025,0.04,0.018,0.035,0.04][index]);
}

function drawOutpostFloor(camX,camY) {
  const a=polish.bounds,t=polish.elapsed;
  ctx.fillStyle='#141b24';ctx.fillRect(0,0,VIEW_W,VIEW_H);
  for(let y=Math.floor(camY/32)*32;y<camY+VIEW_H;y+=32)for(let x=Math.floor(camX/32)*32;x<camX+VIEW_W;x+=32) {
    const h=tileHash(x/32,y/32),px=Math.floor(x-camX),py=Math.floor(y-camY);
    const inside=x>=a.x&&x<a.x+a.w&&y>=a.y&&y<a.y+a.h;
    if(inside) {
      ctx.fillStyle=['#242d36','#27303a','#29323b','#232c35'][h%4];ctx.fillRect(px,py,31,31);
      ctx.fillStyle='#37414a'; if(h%5===0)ctx.fillRect(px+5,py+12,5,2);
      ctx.fillStyle='#171e27';if(h%7===0)ctx.fillRect(px+14,py+20,10,2);
    } else {
      ctx.fillStyle=h%3?'#2d2029':'#3e242b';ctx.fillRect(px,py,32,32);
      if(h%4===0) {
        ctx.fillStyle='#75382e';ctx.fillRect(px,py+8,30,10);
        ctx.fillStyle=Math.sin(t*1.4+h)>0?'#e97846':'#bf5138';ctx.fillRect(px+3,py+10,24,4);
        ctx.fillStyle='#ffc27a';ctx.fillRect(px+8,py+10,8,2);
      }
    }
  }
  const x=a.x-camX,y=a.y-camY;
  ctx.strokeStyle='#526067';ctx.lineWidth=2;ctx.strokeRect(x+24,y+24,a.w-48,a.h-48);
  ctx.setLineDash([14,18]);ctx.strokeStyle='#655d4c';ctx.strokeRect(x+60,y+60,a.w-120,a.h-120);ctx.setLineDash([]);
  // Landing pad and service lines, drawn in whole pixels.
  const cx=Math.floor(1300-camX),cy=Math.floor(1300-camY);
  ctx.fillStyle='#303e46';ctx.fillRect(cx-96,cy-96,192,192);
  ctx.strokeStyle='#5a7174';ctx.strokeRect(cx-90,cy-90,180,180);
  ctx.fillStyle='#52676a';ctx.fillRect(cx-44,cy-40,12,80);ctx.fillRect(cx+32,cy-40,12,80);ctx.fillRect(cx-32,cy-6,64,12);
  ctx.font='bold 12px monospace';ctx.fillStyle='#8b9b9a';ctx.textAlign='center';ctx.fillText('DROP ZONE / 01',cx,cy+73);ctx.textAlign='left';
  for(const [wx,wy,label] of [[930,1300,'MED'],[1670,1300,'MED'],[1300,980,'BOOST'],[1300,1620,'BOOST']]) {
    const px=wx-camX,py=wy-camY;
    ctx.strokeStyle='#427b70';ctx.strokeRect(px-22,py-22,44,44);
    if (py + 38 < VIEW_H - 120 && py > 140) {
      ctx.fillStyle='#91b9a5';ctx.font='10px monospace';ctx.textAlign='center';ctx.fillText(label,px,py+38);ctx.textAlign='left';
    }
  }
}
function drawOutpostWalls(camX,camY) {
  for(const w of walls) {
    const x=Math.floor(w.x-camX),y=Math.floor(w.y-camY);
    if(x+w.w<0||y+w.h<0||x>VIEW_W||y>VIEW_H)continue;
    ctx.fillStyle='#0c111b99';ctx.fillRect(x+10,y+12,w.w,w.h);
    ctx.fillStyle='#171f29';ctx.fillRect(x,y,w.w,w.h);
    ctx.fillStyle=w.rim?'#374149':'#4b5760';ctx.fillRect(x,y,w.w,w.h-10);
    ctx.fillStyle='#68777d';ctx.fillRect(x,y,w.w,4);
    ctx.fillStyle='#303a44';ctx.fillRect(x+4,y+8,w.w-8,w.h-22);
    for(let bx=12;bx<w.w-8;bx+=24) {
      ctx.fillStyle='#8d9a99';ctx.fillRect(x+bx,y+6,3,3);
      ctx.fillStyle='#17212a';ctx.fillRect(x+bx,y+w.h-8,12,3);
    }
    if(!w.rim) {
      for(let bx=6;bx<w.w-6;bx+=16){ctx.fillStyle=(bx%32===6)?'#d29d56':'#31383d';ctx.fillRect(x+bx,y+w.h-17,12,5);}
      ctx.fillStyle='#6ae3c0';ctx.fillRect(x+8,y+14,4,4);
    }
  }
}
function drawCombatSignals(camX,camY) {
  if(currentLevel!==1)return;
  for(const e of enemies) {
    const x=e.x-camX,y=e.y-camY;
    if(e.spawnTimer>0) {
      ctx.strokeStyle='#edb36d';ctx.lineWidth=2;ctx.setLineDash([5,5]);
      ctx.strokeRect(x-25,y-25,50,50);ctx.setLineDash([]);
      ctx.fillStyle='#ffce8a';ctx.font='11px monospace';ctx.textAlign='center';ctx.fillText('传送中',x,y-34);ctx.textAlign='left';
    }
    if(e.windup>0) {
      for (const spread of (e.isBoss ? [-0.18, 0, 0.18] : [0])) {
        const dx=Math.cos(e.aimAngle+spread)*680,dy=Math.sin(e.aimAngle+spread)*680;
        let end=1;
        for(const w of walls){const hit=segmentBox(e.x,e.y,dx,dy,w);if(hit!==null)end=Math.min(end,hit);}
        ctx.strokeStyle=e.windup<0.25?'#ffd8a4':'#e98b6d88';ctx.lineWidth=2;
        ctx.setLineDash([8,8]);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+dx*end,y+dy*end);ctx.stroke();ctx.setLineDash([]);
      }
      ctx.fillStyle='#ffcd83';ctx.font='bold 20px monospace';ctx.textAlign='center';ctx.fillText('!',x,y-30);ctx.textAlign='left';
    }
  }
}
function drawCombatFeedback(camX,camY) {
  if(player.recoilTimer>0) {
    const x=player.x+Math.cos(player.angle)*28,y=player.y+Math.sin(player.angle)*28;
    drawPixelCircle(x,y,player.recoilTimer>0.04?7:4,'#ffe8ad',camX,camY);
  }
  for(const n of polish.numbers) {
    ctx.globalAlpha=Math.min(1,n.life*3);ctx.font='bold 13px monospace';ctx.textAlign='center';
    ctx.fillStyle='#111a22';ctx.fillText(n.value,Math.round(n.x-camX)+1,Math.round(n.y-camY)+1);
    ctx.fillStyle='#ffefbf';ctx.fillText(n.value,Math.round(n.x-camX),Math.round(n.y-camY));
  }
  ctx.globalAlpha=1;ctx.textAlign='left';
  if(currentLevel===1)for(const e of enemies) {
    if(e.hp<e.maxHp&&e.hp>0&&!e.isBoss) {
      ctx.fillStyle='#111820';ctx.fillRect(e.x-camX-17,e.y-camY-27,34,4);
      ctx.fillStyle='#efad7b';ctx.fillRect(e.x-camX-17,e.y-camY-27,34*e.hp/e.maxHp,3);
    }
  }
}
function drawReticle() {
  const x=Math.round(pointer.x),y=Math.round(pointer.y),gap=5+Math.ceil(polish.kick);
  ctx.fillStyle=polish.hitTimer>0?'#ffcb78':'#c5f4e9';
  ctx.fillRect(x-gap-6,y-1,6,2);ctx.fillRect(x+gap,y-1,6,2);ctx.fillRect(x-1,y-gap-6,2,6);ctx.fillRect(x-1,y+gap,2,6);
  ctx.fillRect(x-1,y-1,2,2);
  if(polish.hitTimer>0){ctx.strokeStyle='#ffe8ad';ctx.beginPath();for(const [dx,dy]of [[-1,-1],[1,-1],[-1,1],[1,1]]){ctx.moveTo(x+dx*5,y+dy*5);ctx.lineTo(x+dx*10,y+dy*10);}ctx.stroke();}
}
function drawOutpostHud() {
  const x=24,y=24;
  const obscures = (left, top, width, height) => enemies.some(e => {
    const sx=e.x-polish.cameraX, sy=e.y-polish.cameraY;
    return sx+e.radius>left && sx-e.radius<left+width && sy+e.radius>top && sy-e.radius<top+height;
  });
  ctx.globalAlpha=obscures(x,y,238,102)?0.28:1;
  ctx.fillStyle='#0d1622ed';ctx.fillRect(x,y,238,102);
  ctx.fillStyle='#76e2c4';ctx.fillRect(x,y,3,102);
  ctx.font='bold 11px monospace';ctx.fillStyle='#9bafbb';ctx.fillText('VITALS / 生存状态',x+16,y+22);
  ctx.font='bold 22px monospace';ctx.fillStyle='#e9f2e9';ctx.fillText(String(Math.max(0,Math.ceil(player.hp))).padStart(3,'0'),x+16,y+50);
  ctx.font='11px monospace';ctx.fillStyle='#84999d';ctx.fillText('/ 100',x+64,y+49);
  ctx.fillStyle='#293b43';ctx.fillRect(x+16,y+62,204,6);
  ctx.fillStyle=player.hp>30?'#74dbb3':'#ff7766';ctx.fillRect(x+16,y+62,204*clamp(player.hp/100,0,1),6);
  ctx.fillStyle=player.dodgeCooldown<=0?'#a6ead8':'#81959f';ctx.fillText(player.dodgeCooldown<=0?'SHIFT  翻滚就绪':'SHIFT  '+player.dodgeCooldown.toFixed(1)+'s',x+16,y+88);
  const right=VIEW_W-260;
  ctx.globalAlpha=obscures(right,y,236,102)?0.28:1;
  ctx.fillStyle='#0d1622ed';ctx.fillRect(right,y,236,102);
  ctx.fillStyle='#e9b671';ctx.font='bold 11px monospace';ctx.fillText(`${String(currentLevel).padStart(2,'0')} / ${chapterInfo(currentLevel).name}`,right+16,y+22);
  ctx.fillStyle='#edf1e8';ctx.font='bold 18px monospace';ctx.fillText(chapterInfo(currentLevel).mission,right+16,y+50);
  ctx.fillStyle='#a2b0b8';ctx.font='12px monospace';ctx.fillText(`波次 ${polish.wave} / 3     击败 ${polish.kills} / ${polish.total}`,right+16,y+77);
  ctx.fillStyle='#35434a';ctx.fillRect(right+16,y+89,204,3);ctx.fillStyle='#e9b671';ctx.fillRect(right+16,y+89,204*polish.kills/polish.total,3);
  ctx.globalAlpha=1;
  const slotW=Math.min(118,(VIEW_W-48)/5),start=(VIEW_W-slotW*5)/2,base=VIEW_H-82;
  for(let i=0;i<5;i++) {
    const sx=start+i*slotW,selected=i===currentWeaponIndex;
    ctx.fillStyle=selected?'#243d43f5':'#101b27ed';ctx.fillRect(sx+2,base,slotW-4,58);
    ctx.fillStyle=selected?'#7ee1c3':'#3b4a53';ctx.fillRect(sx+2,base,slotW-4,2);
    ctx.font='10px monospace';ctx.fillStyle='#8da6ae';ctx.fillText('0'+(i+1),sx+12,base+18);
    ctx.font='bold 13px monospace';ctx.fillStyle=selected?'#eaf9ec':'#a1afb5';ctx.fillText(WEAPONS[i].name,sx+12,base+39);
    if(i===3){ctx.font='10px monospace';ctx.fillText(String(sniperAmmo),sx+slotW-28,base+18);}
  }
  ctx.textAlign='center';ctx.font='12px monospace';ctx.fillStyle='#b8cac5';
  const tip=speedBoostTimer>0?`加速中 · ${Math.ceil(speedBoostTimer)} 秒`:getCurrentWeapon().hint;
  ctx.fillStyle='#14232cdd';ctx.fillRect(VIEW_W/2-238,base-30,476,23);
  ctx.fillStyle='#dcead3';ctx.fillText(tip,VIEW_W/2,base-14);
  if(polish.bannerTimer>0) {
    ctx.fillStyle='#101923dd';ctx.fillRect(VIEW_W/2-160,140,320,44);
    ctx.fillStyle='#ffcf91';ctx.font='bold 18px monospace';ctx.fillText(polish.banner,VIEW_W/2,168);
  }
  if(polish.wavePending===0&&!enemies.length&&!levelTransitionState&&polish.wave<3&&polish.mode==='playing') {
    ctx.font='14px monospace';ctx.fillStyle='#f0c88e';ctx.fillText(`下一波 ${Math.ceil(polish.waveDelay)}s · 补给 / 调整站位`,VIEW_W/2,205);
  }
  // Edge indicators prevent hidden enemies from turning the encounter into a search.
  for(const e of enemies) {
    const ex=e.x-polish.cameraX,ey=e.y-polish.cameraY;
    if(ex>15&&ex<VIEW_W-15&&ey>135&&ey<VIEW_H-105)continue;
    const px=clamp(ex,14,VIEW_W-14),py=clamp(ey,140,VIEW_H-108);
    ctx.fillStyle='#ffb079';ctx.fillRect(px-4,py-4,8,8);
  }
  ctx.textAlign='left';
}

function showGameMenu(mode) {
  polish.mode=mode; polish.accumulator=0; keys.clear();mouseDown=false;
  const menu=document.getElementById('menu');menu.hidden=false;menu.dataset.mode=mode;
  document.getElementById('menu-operation').textContent=`DRONE HUNT / OPERATION ${String(currentLevel).padStart(3,'0')}`;
  document.getElementById('menu-title').textContent=mode==='ready'?chapterInfo(currentLevel).name:mode==='defeat'?'任务中断':'战术暂停';
  document.getElementById('menu-copy').textContent=mode==='ready'?(terrain.map?TERRAIN_HINTS[currentLevel]:chapterInfo(currentLevel).brief)+' '+missionBrief():mode==='defeat'?`已击败 ${polish.kills} 名敌人 · 得分 ${player.score}。重新部署，试试用掩体和翻滚化解集火。`:'调整呼吸，观察战场。准备好后继续行动。';
  document.getElementById('chapter-select').hidden=mode!=='ready';
  document.getElementById('chapter-later').value=currentLevel>=4?String(currentLevel):'';
  document.getElementById('chapter-english').innerHTML=chapterInfo(currentLevel).english;
  document.getElementById('elite-label').textContent=chapterInfo(currentLevel).elite;
  const button=document.getElementById('play-button');button.textContent=mode==='ready'?'开始任务 →':mode==='defeat'?'重新部署 →':'继续行动 →';
  if(mode==='practiceComplete'){document.getElementById('menu-title').textContent='首领训练完成';document.getElementById('menu-copy').textContent='已击败首领。本次训练不计关卡通关，可返回菜单继续挑战。';button.textContent='返回本关 →';}
  syncDifficultyMenu();
  button.focus();
  if(audioCtx)audioCtx.suspend();
}
function resumeGame() {
  if(gameOver){selectChapter(currentLevel);return;}
  polish.mode='playing';document.getElementById('menu').hidden=true;
  overlay.classList.add('hidden');ensureBgmStarted();
  if(audioCtx&&!polish.muted){musicNextTime=audioCtx.currentTime;audioCtx.resume();}
  onFirstInteraction();
}
function togglePause() { if(polish.mode==='playing')showGameMenu('paused');else resumeGame(); }
function toggleMute() {
  polish.muted=!polish.muted;
  document.getElementById('sound-button').textContent=polish.muted?'声音：关闭':'声音：开启';
  if(audioCtx){if(polish.muted)audioCtx.suspend();else if(polish.mode==='playing'){musicNextTime=audioCtx.currentTime;audioCtx.resume();}}
}
window.addEventListener('DOMContentLoaded',()=>{
  document.getElementById('chapter-one').addEventListener('click',()=>selectChapter(1));
  document.getElementById('chapter-two').addEventListener('click',()=>selectChapter(2));
  document.getElementById('chapter-three').addEventListener('click',()=>selectChapter(3));
  document.getElementById('chapter-later').addEventListener('change',e=>{if(e.target.value)selectChapter(Number(e.target.value));});
  document.getElementById('play-button').addEventListener('click',resumeGame);
  document.getElementById('menu').addEventListener('keydown',e=>{
    if(e.key!=='Tab')return;
    const controls=[...document.getElementById('menu').querySelectorAll('button, select')].filter(b=>b.getClientRects().length>0);
    const first=controls[0],last=controls[controls.length-1];
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
  });
  document.getElementById('pause-button').addEventListener('click',()=>{if(!gameOver)togglePause();});
  document.getElementById('sound-button').addEventListener('click',toggleMute);
  document.getElementById('motion-button').addEventListener('click',e=>{
    polish.reducedMotion=!polish.reducedMotion;
    e.currentTarget.textContent=polish.reducedMotion?'镜头反馈：轻柔':'镜头反馈：标准';
  });
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
});
window.addEventListener('blur',()=>{keys.clear();mouseDown=false;if(polish.mode==='playing'&&!gameOver)showGameMenu('paused');});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&polish.mode==='playing'&&!gameOver)showGameMenu('paused');});

function drawOutpostDrone(e,camX,camY) {
  const x=Math.round(e.x-camX),y=Math.round(e.y-camY),r=e.radius;
  const hover=Math.round(Math.sin(e.animTime*4+e.wobblePhase)*2);
  ctx.save();ctx.translate(x,y+hover);
  if(e.spawnTimer>0)ctx.globalAlpha=0.35;
  const flash=e.attackFlashTimer>0;
  // Armor silhouette, articulated outriggers, and a luminous horizontal optic.
  ctx.fillStyle='#111a24';ctx.fillRect(-r-4,-r+5,r*2+8,r*2-8);
  ctx.fillRect(-r+2,-r,r*2-4,r*2+2);
  ctx.fillStyle=flash?'#fff2da':e.bodyColor;
  ctx.fillRect(-r+3,-r+3,r*2-6,r*2-7);
  ctx.fillStyle=flash?'#ffffff':'#e8ab79';ctx.fillRect(-r+4,-r+3,r*2-8,3);
  ctx.fillStyle='#5a3e42';ctx.fillRect(-r+3,r-8,r*2-6,6);
  const wing=e.role==='gunner'?10:6;
  for(const sign of [-1,1]) {
    const wx=sign<0?-r-wing:r-1;
    ctx.fillStyle='#293944';ctx.fillRect(wx,-5,wing+1,12);
    ctx.fillStyle='#89979a';ctx.fillRect(wx,-6,wing+1,3);
    ctx.fillStyle=e.windup>0?'#ffe7a3':'#ef8e61';ctx.fillRect(wx+2,5,3,4);
  }
  ctx.fillStyle='#17222d';ctx.fillRect(-r+4,-4,r*2-8,8);
  ctx.fillStyle=e.windup>0?'#fff4c4':'#ffbd78';ctx.fillRect(-r+6,-2,r*2-12,3);
  ctx.fillStyle='#344751';ctx.fillRect(-3,r-2,6,6);
  if(e.isBoss) {
    ctx.fillStyle='#eac584';ctx.fillRect(-9,-r-5,5,7);ctx.fillRect(4,-r-5,5,7);
    ctx.fillStyle='#09151c';ctx.fillRect(-32,-r-20,64,6);
    ctx.fillStyle='#ffc481';ctx.fillRect(-31,-r-19,62*clamp(e.hp/e.maxHp,0,1),4);
    ctx.font='10px monospace';ctx.fillStyle='#ffdda7';ctx.textAlign='center';ctx.fillText('熔核精英',0,-r-26);
  }
  ctx.restore();
}

function chapterInfo(level){
  if(typeof EXPEDITIONS!=="undefined"&&EXPEDITIONS[level])return EXPEDITIONS[level];
  const chapters={
    1:{name:'灰烬前哨',english:'EMBER<br>OUTPOST<span>_</span>',elite:'熔核精英',mission:'清除熔核卫队',footer:'EMBER OUTPOST / 灰烬前哨',brief:'降落火山边境，清除三波熔核卫队。利用掩体切断火力，在预警亮起时闪避。',tip:'粉红弹丸 = 敌方火力 · 预警亮起后侧移 / 翻滚'},
    2:{name:'风原渡口',english:'WINDGRASS<br>FORD<span>_</span>',elite:'獠牙守卫',mission:'击退原野兽群',footer:'WINDGRASS / 风原渡口',brief:'穿越风吹草浪的浅溪渡口。侧移躲开野猪冲锋，引诱撞墙后反击；留意草灵的三向弹幕。',tip:'冲锋前侧移 · 引诱撞墙后反击 · 河面不可走 · 从桥上通过'},
    3:{name:'秘境森林',english:'LUMEN<br>GROVE<span>_</span>',elite:'千年树心',mission:'唤醒并击败树心',footer:'LUMEN GROVE / 秘境森林',brief:'进入菌光照亮的古树遗迹。紫色地面标记蓄力后爆发，根刺可穿过掩体。击退两波守卫，趁树心暴露时反击两阶段首领。',tip:'紫色地面标记 = 蓄力 · 红区危险 · 树心暴露时反击'}
  };
  return chapters[level]||{...chapters[1],name:(MAP_CONFIGS[level]||MAP_CONFIGS[1]).name};
}
