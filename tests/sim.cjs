// Node runs the same simulation scripts as the standalone HTML and LAN server.
const assert = require('node:assert/strict');
const {test} = require('node:test');
global.window = global;
global.THREE = require('../three.min.js');
require('../world.js');
require('../wilds.js');
require('../bots.js');
require('../sim.js');

function advance(sim,seconds) {
  for(let i=0;i<Math.round(seconds*20);i++) sim.tick(.05);
}
function face(a,p,h=1){
  a.yaw=Math.atan2(a.x-p.x,a.z-p.z);
  a.pitch=Math.atan2(p.y+h-a.y-1.62,Math.hypot(a.x-p.x,a.z-p.z));
}
function stock(a){
  for(const key in a.inv) a.inv[key]=100;
}
// Level range with no roaming AI isolates aim, damage and building interactions.
function range(events=[]){
  const origin={x:0,z:0,y:2};
  const world={
    ray:()=>Infinity,blocked:()=>false,height:()=>2,nodes:[],
    spawn:origin,safeSpawn:()=>origin
  };
  const original=global.createBots;
  global.createBots=()=>({start(){},tick(){}});
  try { return createSim(world,e=>events.push(e)); }
  finally { global.createBots=original; }
}
test('Westreach • gather all four resources from spawn and resume the world',()=>{
  const w=createWorld(), sim=createSim(w), a=sim.player;
  assert.equal(sim.actors.filter(n=>n.bot && !n.kind).length,20);
  assert.equal(a.weapon,'axe');
  assert.deepEqual(a.inv,{wood:0,stone:0,metal:0,scrap:0});
  for(const key of Object.keys(a.inv)){
    const node=w.nodes.find(n=>n.type===key && Math.hypot(n.x,n.z)<6);
    assert.ok(node,key+' near spawn');
    face(a,node);
    assert.equal(sim.target(a)?.obj,node,key+' target');
    assert.ok(key==='wood' ? sim.interact(a) : sim.attack(a));
    assert.equal(node.left,node.max-1);
    assert.ok(a.inv[key]>0);
    advance(sim,.55);
  }
  assert.ok(sim.craft(a,'pistol'));
  assert.equal(a.weapon,'pistol');
  assert.ok(sim.attack(a));
  assert.equal(a.guns.pistol,7);
  assert.ok(sim.reload(a));
  assert.equal(sim.attack(a),false);
  advance(sim,1.75);
  assert.equal(a.guns.pistol,8);
  assert.equal(a.ammo,7);
  const w2=createWorld(), copy=createSim(w2,undefined,JSON.parse(JSON.stringify(sim.save())));
  assert.deepEqual(copy.player.inv,a.inv);
  assert.equal(w2.nodes[0].left,w.nodes[0].left);
  assert.equal(copy.time,sim.time);
  advance(copy,.5);
  for(const p of w2.pois) assert.ok(copy.loot.some(l=>l.site===p.name));
  const cache=copy.loot.find(l=>l.site==='Sunken Tomb');
  Object.assign(copy.player,{x:cache.x,y:cache.y,z:cache.z+2});
  face(copy.player,cache,.5);
  assert.ok(copy.interact(copy.player));
  assert.equal(copy.player.guns.rifle,24);
  assert.ok(copy.save().restock[cache.site]>copy.time);
  assert.ok(!copy.loot.includes(cache));
});
test('Faction roles, shared supplies, building permissions, tiers and copter fuel',()=>{
  const s=range(), a=s.player,b=s.spawn('Buddy',{x:6,z:0},false);
  const c=s.spawn('Scout',{x:8,z:0});
  stock(a);
  assert.ok(s.found(a,'Blue'));
  assert.ok(s.invite(a,b));
  assert.equal(b.faction,null);
  assert.ok(s.accept(b));
  assert.ok(s.promote(a,b));
  assert.ok(s.invite(b,c));
  assert.ok(s.order(a,c,'guard'));
  assert.equal(c.commander,a.id);
  assert.equal(s.transfer(a,'wood',5),false);
  assert.equal(s.build(c,'flag',7,2,0),false);
  assert.ok(s.build(a,'flag',3,0,0));
  assert.equal(s.claim(0,0).name,'Blue');
  assert.ok(s.transfer(a,'wood',5));
  assert.ok(s.transfer(c,'wood',-10));
  assert.equal(c.inv.wood,5);
  c.x=16;
  assert.equal(s.transfer(c,'wood',1),false);
  assert.ok(s.build(a,'wall',0,4,0));
  const wall=s.buildings.at(-1);
  assert.ok(s.blocked(0,4,.35,2));
  assert.equal(s.upgrade(a,wall),false);
  assert.ok(s.build(a,'bench',-3,0,0));
  const bench=s.buildings.at(-1);
  assert.ok(s.upgrade(a,wall));
  assert.ok(s.upgrade(a,bench));
  assert.ok(s.upgrade(a,wall));
  assert.ok(s.upgrade(a,bench));
  assert.equal(c.bench,3);
  assert.equal(wall.tier,3);
  assert.ok(s.craft(a,'armor5'));
  assert.ok(s.craft(a,'bolt'));
  assert.ok(s.craft(a,'fuel'));
  assert.ok(s.build(a,'copter',0,-5,0));
  const h=s.buildings.at(-1);
  face(a,h);
  assert.ok(s.interact(a));
  assert.equal(a.ride,h.id);
  for(let i=0;i<20;i++){
    s.move(a,0,0,true,false,false,.05); s.tick(.05);
  }
  assert.ok(h.y>8 && h.fuel<60);
  assert.equal(s.interact(a),false);
  for(let i=0;i<30;i++){
    s.move(a,0,0,false,false,true,.05); s.tick(.05);
  }
  assert.ok(s.interact(a));
  assert.equal(a.ride,null);
  assert.ok(s.leave(a));
  assert.equal(b.rank,'Leader');
});
test('Armor, spawn protection, recoil, headshots, death loot, and respawning',()=>{
  const events=[],s=range(events), a=s.player,n=s.spawn('Scout',{x:0,z:-8});
  stock(a);stock(n);
  assert.ok(s.craft(a,'pistol'));
  assert.ok(s.craft(n,'armor1'));
  face(a,n);
  s.attack(a,true);
  assert.equal(n.hp,100);
  assert.equal(a.protection,0);
  advance(s,46);
  face(a,n);
  const oldPitch=a.pitch;
  assert.ok(s.attack(a,true));
  assert.ok(a.pitch>oldPitch);
  assert.equal(n.hp,75);
  advance(s,.3);
  face(a,n,1.65);
  assert.ok(s.attack(a,true));
  assert.equal(n.hp,26);
  assert.ok(events.some(e=>e.type==='shot' && e.head));
  advance(s,.3);
  face(a,n,1.65);
  s.attack(a,true);
  assert.equal(n.hp,0);
  assert.equal(a.kills,1);
  assert.equal(s.loot.length,1);
  advance(s,5.2);
  assert.equal(n.hp,100);
  assert.equal(n.armor,0);
  assert.equal(n.inv.wood,0);
});
test('An alliance prevents damage, war allows territory capture',()=>{
  const s=range(),a=s.player,b=s.spawn('Foe',{x:6,z:0},false);
  stock(a); stock(b);
  assert.ok(s.found(a,'Blue')); assert.ok(s.found(b,'Red'));
  assert.ok(s.build(b,'flag',0,-3,0));
  const flag=s.buildings[0];
  assert.ok(s.diplomacy(a,b.faction,'ally'));
  face(a,flag); s.attack(a);
  assert.equal(flag.hp,flag.maxHp);
  assert.ok(s.diplomacy(a,b.faction,'war'));
  for(let i=0;i<15 && flag.faction!==a.faction;i++){advance(s,.5); s.attack(a);}
  assert.equal(s.claim(0,-3).id,a.faction);
  assert.equal(s.faction(b.faction).flag,null);
  assert.equal(s.faction(a.faction).captures,1);
});
test('Autonomous NPCs gather, organize factions, craft and build on the actual map',()=>{
  const original=Math.random;
  let seed=1;
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
  try{
    const w=createWorld(), s=createSim(w);
    advance(s,120);
    assert.ok(s.actors.some(a=>a.bot && Object.keys(a.guns).length));
    assert.ok(s.factions.length>=3);
    assert.ok(s.buildings.some(b=>b.type==='flag'));
    assert.ok(s.buildings.some(b=>b.type==='bench'));
    assert.ok(w.nodes.some(n=>n.left<n.max));
    assert.doesNotThrow(()=>JSON.stringify(s.save()));
  }finally{Math.random=original;}
});
test('Defenses distinguish faction members, block shots, and inflict damage',()=>{
  const events=[],s=range(events), a=s.player;
  stock(a);
  s.found(a,'Sentry');
  assert.ok(s.build(a,'flag',-4,0));
  assert.ok(s.build(a,'door',0,-3));
  const door=s.buildings.at(-1);
  assert.ok(s.build(a,'bench',-4,-3));
  assert.ok(s.upgrade(a,s.buildings.at(-1)));
  assert.ok(s.build(a,'mine',1.5,3));
  assert.ok(s.build(a,'spikes',-2,3));
  const b=s.spawn('Intruder',{x:0,z:-6},false);
  advance(s,46);
  assert.ok(s.craft(a,'rifle'));
  face(a,b);
  assert.ok(s.attack(a,true));
  assert.equal(b.hp,100);
  assert.ok(s.interact(a));
  assert.equal(door.open,true);
  advance(s,.25); face(a,b); s.attack(a,true);
  assert.ok(b.hp<100);
  const c=s.spawn('Miner',{x:1.5,z:3});
  const d=s.spawn('Runner',{x:-2,z:3});
  c.protection=d.protection=0;
  advance(s,.25);
  assert.equal(c.hp,15);
  assert.equal(d.hp,75);
  assert.ok(events.some(e=>e.type==='explode'));
  assert.equal(a.hp,100);
  assert.ok(s.build(a,'turret',4,1));
  advance(s,1);
  assert.ok(events.some(e=>e.type==='shot'&&e.a.type==='turret'));
});
test('Sprinting drains stamina, recovers after a pause and works equally for NPCs',()=>{
  const s=range(), a=s.player,b=s.spawn('Sprinter',{x:0,z:3});
  for(let i=0;i<40;i++){
    for(const actor of [a,b]) s.move(actor,1,0,false,true,false,.05);
    s.tick(.05);
  }
  assert.equal(a.stamina,b.stamina);
  assert.ok(a.stamina<80);
  for(let i=0;i<55;i++){
    s.move(a,0,0,false,false,false,.05); s.tick(.05);
  }
  assert.equal(a.stamina,100);
});
