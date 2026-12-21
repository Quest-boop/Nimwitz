// Wildlife, raiders, traders and the day cycle on the real map.
const assert = require('node:assert/strict');
const {test} = require('node:test');
global.window = global;
global.THREE = require('../three.min.js');
for(const f of ['world','wilds','bots','sim']) require('../'+f+'.js');

function seeded(run) {
  const original=Math.random;
  let seed=11;
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
  try { run(); } finally { Math.random=original; }
}
const advance=(s,t,each)=>{for(let i=0;i<t*20;i++){each?.();s.tick(.05);}};
const place=(w,a,x,z)=>Object.assign(a,{x,z,y:w.height(x,z)});
const kinds=(s,k)=>s.actors.filter(a=>a.kind===k && a.hp);

test('Wildlife appears around a player, out of the starting meadow for predators',()=>seeded(()=>{
  const w=createWorld(), s=createSim(w), p=s.player;
  advance(s,40,()=>{p.hp=100;});
  const beasts=s.actors.filter(a=>s.species[a.kind]);
  assert.ok(beasts.length>=4,'herds spawned');
  for(const a of s.actors) assert.ok(Number.isFinite(a.x+a.y+a.z+a.yaw+a.pitch),a.name+' has a valid pose');
  // Travelling retires the old herds and never grows the population without limit.
  place(w,p,-292,-20);
  advance(s,20,()=>{p.hp=100;});
  assert.ok(s.actors.filter(a=>s.species[a.kind]).every(a=>Math.hypot(a.x-p.x,a.z-p.z)<230));
  assert.ok(s.actors.length<90);
}));

test('Hunting yields meat that heals, and deer flee',()=>seeded(()=>{
  const w=createWorld(), s=createSim(w), p=s.player;
  const deer=s.spawn('Deer',{x:4,z:8},true,'deer');
  deer.ai={think:0,step:0,scan:0,stuck:0,avoid:0,side:1,home:{x:4,z:8},herd:-1};
  const d0=Math.hypot(deer.x-p.x,deer.z-p.z);
  advance(s,3);
  assert.ok(Math.hypot(deer.x-p.x,deer.z-p.z)>d0+8,'deer ran');
  deer.hp=1; deer.protection=0;
  place(w,deer,0,-6);
  deer.y=p.y; p.guns.pistol=8; p.weapon='pistol'; p.yaw=0;
  p.pitch=Math.atan2(.9-1.62,6);
  assert.ok(s.attack(p,true));
  assert.equal(deer.hp,0);
  assert.equal(p.stats.hunted,1);
  assert.equal(p.kills,0,'animals do not count as kills');
  const bag=s.loot.find(l=>l.game==='deer');
  assert.ok(bag.food>0);
  s.tick(.05);
  assert.ok(!s.actors.includes(deer),'carcass leaves the actor list');
  p.food=1; p.hp=50; p.stamina=5;
  advance(s,.1);
  assert.ok(s.eat(p));
  assert.equal(p.food,0);
  assert.ok(p.hp>=68 && p.stamina===100);
  assert.equal(s.eat(p),false);
}));

test('Raiders garrison landmarks, fight intruders, and a cleared camp stays clear',()=>seeded(()=>{
  const w=createWorld(), events=[], s=createSim(w,e=>events.push(e)), p=s.player;
  const camp=w.pois.find(o=>o.name==='Fort Delta');
  place(w,p,camp.x-90,camp.z);
  advance(s,4,()=>{p.hp=100;p.protection=s.time+1;});
  const guards=kinds(s,'raider').filter(a=>a.ai.camp===camp.name);
  assert.ok(guards.length>=3);
  assert.equal(guards.filter(a=>a.boss).length,1);
  assert.ok(guards.every(a=>guards.every(b=>s.friendly(a,b)) && !s.friendly(a,p)));
  // Standing in the open near an alert guard draws fire.
  const g=guards.find(a=>a.weapon!=='axe');
  let shots=0;
  advance(s,12,()=>{if(g.hp){place(w,p,g.x+9,g.z+1);p.hp=100;p.protection=0;}shots=events.filter(e=>e.type==='shot'&&e.a.kind==='raider').length;});
  assert.ok(shots>0,'raiders shot back');
  for(const a of guards) if(a.hp) {a.hp=1;a.armor=0;a.protection=0;place(w,a,camp.x,camp.z);}
  // Finish them through the damage path, using a turret-free direct hit.
  p.guns.smg=30; p.weapon='smg'; p.hp=100;
  for(const a of guards) if(a.hp) {
    place(w,p,a.x,a.z+3); a.y=p.y; p.nextFire=0; p.reloading=0; p.yaw=0; p.pitch=Math.atan2(1-1.62,3); p.guns.smg=30;
    for(let i=0;i<6 && a.hp;i++){p.nextFire=0;p.yaw=0;p.pitch=Math.atan2(1-1.62,3);s.attack(p,true);}
    assert.equal(a.hp,0);
  }
  advance(s,3,()=>{p.hp=100;p.protection=s.time+1;});
  assert.ok(s.restock['camp:'+camp.name]>s.time);
  assert.ok(events.some(e=>e.type==='banner' && e.title==='Camp cleared'));
  assert.equal(p.stats.camps,1);
  place(w,p,camp.x-90,camp.z);
  advance(s,6,()=>{p.hp=100;p.protection=s.time+1;});
  assert.equal(kinds(s,'raider').filter(a=>a.ai.camp===camp.name).length,0);
  assert.ok(!s.save().actors.some(a=>a.kind),'creatures are not saved');
}));

test('An established base attracts a siege',()=>seeded(()=>{
  const w=createWorld(), events=[], s=createSim(w,e=>events.push(e)), p=s.player;
  place(w,p,-20,13);
  for(const k in p.inv) p.inv[k]=300;
  assert.ok(s.found(p,'Hold'));
  const put=(t,dx,dz)=>{for(let i=0;i<40;i++){const x=-20+dx+(i%7)*.6,z=6+dz+Math.floor(i/7)*.6;place(w,p,x,z+4);if(!s.canBuild(p,t,x,z)&&s.build(p,t,x,z))return true;}return false;};
  assert.ok(put('flag',0,0) && put('bench',4,0) && put('chest',-4,0) && put('campfire',0,5));
  s.restock['siege:'+p.faction]=s.time+1;
  const flag=s.buildings.find(b=>b.type==='flag');
  let nearest=Infinity;
  advance(s,45,()=>{p.hp=100;for(const a of kinds(s,'raider')) if(a.ai.siege) nearest=Math.min(nearest,Math.hypot(a.x-flag.x,a.z-flag.z));});
  assert.ok(events.some(e=>e.type==='banner' && e.title==='Raiders incoming'));
  assert.ok(nearest<30,'the raid reached the base, got within '+nearest.toFixed(0)+' m');
}));

test('Traders are neutral, in reach, and exchange goods at fixed prices',()=>seeded(()=>{
  const w=createWorld(), events=[], s=createSim(w,e=>events.push(e)), p=s.player;
  assert.equal(w.stalls.length,4);
  advance(s,2);
  assert.equal(kinds(s,'trader').length,4);
  const stall=w.stalls[0], t=kinds(s,'trader').find(a=>Math.hypot(a.x-stall.x,a.z-stall.z)<3);
  assert.equal(s.trade(p,t,0),false,'too far away');
  place(w,p,stall.x,stall.z+1.1);
  p.yaw=0; p.pitch=Math.atan2(1.1-1.62,2.5);
  assert.ok(s.interact(p));
  assert.ok(events.some(e=>e.type==='trade' && e.b===t));
  assert.equal(s.trade(p,t,0),false,'cannot afford');
  p.inv.wood=20;
  assert.ok(s.trade(p,t,0));
  assert.deepEqual([p.inv.wood,p.inv.scrap],[5,5]);
  for(const bad of [-1,99,1.5,'0x']) assert.equal(s.trade(p,t,bad),false);
  p.guns.pistol=8;p.weapon='pistol';s.attack(p,true);
  assert.equal(t.hp,100);
  assert.equal(s.invite(p,t),false);
}));

test('Night follows day, and a campfire heals',()=>{
  const w=createWorld(), s=createSim(w), p=s.player;
  assert.equal(s.night,false);
  s.time=s.dayLength*.6;
  assert.equal(s.night,true);
  assert.equal(s.day,1);
  s.time=s.dayLength;
  assert.equal(s.day,2);
  p.hp=50;p.inv.wood=20;p.inv.stone=9;p.protection=s.time+100;
  let built=false;
  for(let i=0;i<40&&!built;i++) built=s.build(p,'campfire',-2+(i%8)*.7,1+Math.floor(i/8)*.7);
  assert.ok(built);
  advance(s,4,()=>{p.protection=s.time+1;});
  assert.ok(p.hp>=56);
});
