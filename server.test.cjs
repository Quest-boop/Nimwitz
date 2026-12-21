const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const vm = require('node:vm');
const {WebSocket} = require('ws');
const {createServer} = require('./server.cjs');
const adapter = fs.readFileSync(path.join(__dirname,'net.js'),'utf8');
const delay = ms=>new Promise(resolve=>setTimeout(resolve,ms));

async function until(condition,description){
  for(let i=0;i<125;i++){
    if(condition()) return;
    await delay(20);
  }
  assert.fail(description);
}

function adapterClient(host,storage={}){
  const events=[];
  const world=createWorld(null,null);
  const context={
    window:{LAN:true}, location:{host,protocol:'http:'}, performance,
    localStorage:storage,sessionStorage:{},createSim,
    WebSocket:class extends WebSocket{
      constructor(url){super(url,{origin:'http://'+host})}
    },
    setTimeout:()=>{} // disconnects in this test are deliberate
  };
  vm.runInNewContext(adapter,context);
  return context.window.joinServer(world,e=>events.push(e)).then(sim=>({sim,events,storage,world}));
}

test('standalone never opens a socket',()=>{
  const window={};
  vm.runInNewContext(adapter,{window});
  assert.equal(window.joinServer({},()=>{}),null);
});

test('multiple survivors share one world and recover after restart',{timeout:30000},async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nimwitz-test-'));
  let server;
  async function start(){
    server=createServer({dir});
    await new Promise(resolve=>server.httpServer.listen(0,'127.0.0.1',resolve));
    return '127.0.0.1:'+server.httpServer.address().port;
  }
  t.after(async()=>{
    if(server) await server.close();
    fs.rmSync(dir,{recursive:true,force:true});
  });
  const host=await start();
  const page=await fetch('http://'+host+'/');
  if(fs.existsSync(path.join(__dirname,'Nimwitz.html'))){
    assert.equal(page.status,200);
    assert.match(await page.text(),/<script>window\.LAN=true<\/script>/);
  } else assert.equal(page.status,503);
  assert.equal((await fetch('http://'+host+'/.nimwitz/world.json')).status,404);
  const alice=await adapterClient(host);
  const bob=await adapterClient(host);
  const A=alice.sim, B=bob.sim, a=A.player, b=B.player;
  assert.ok(A.online && B.online);
  assert.notEqual(a.id,b.id);
  await until(()=>A.actor(b.id),'Alice should see Bob');
  assert.ok(B.actor(a.id));
  const startZ=a.z;
  A.move(a,1,0,false,false,false,.04);
  await until(()=>{B.tick(.02);return B.actor(a.id).z < startZ-.075},'movement');
  A.rename(a,'West wind');
  A.found(a,'Pines','#88aa55');
  await until(()=>a.faction && B.actor(a.id).name==='West wind','faction and rename');
  A.chat(a,'Our claim');
  await until(()=>A.faction(a.faction).chat.length===1,'own chat');
  assert.equal(B.faction(a.faction).chat.length,0);
  A.invite(a,A.actor(b.id));
  await until(()=>b.invitation===a.faction,'invitation');
  B.accept(b,true);
  await until(()=>b.faction===a.faction && A.actor(b.id).faction===a.faction,'join');
  A.promote(a,A.actor(b.id));
  await until(()=>b.rank==='Officer','promotion');
  B.chat(b,'Building a base');
  await until(()=>A.faction(a.faction).chat.at(-1)?.text==='Building a base','shared chat');
  // The host owns resource balances. A local change can't pay for crafting.
  a.inv.wood=500;
  A.craft(a,'armor1');
  await until(()=>a.inv.wood===0,'local state reconciles');
  assert.equal(a.armor,0);
  const real=server.sim.actor(a.id);
  // Face a tree with the same yaw and pitch controls used by the game.
  const wood=alice.world.nodes.find(n=>n.type==='wood' && Math.hypot(n.x,n.z)<10);
  Object.assign(real,{x:wood.x,y:alice.world.height(wood.x,wood.z+2),z:wood.z+2});
  a.yaw=0; a.pitch=0;
  assert.ok(A.attack(a,false));
  await until(()=>a.inv.wood>0 && bob.world.nodes[wood.id].left===wood.max-1,'shared harvest');
  assert.ok(alice.events.some(e=>e.type==='gather' && e.node===wood && e.a===a));
  real.inv.wood=20; real.inv.stone=20;
  A.craft(a,'armor1');
  await until(()=>B.actor(a.id).armor===1,'equipment');
  let spot;
  for(let x=-5;x<=5&&!spot;x++) for(let z=-5;z<=5&&!spot;z++)
    if(!server.sim.canBuild(real,'flag',x,z,0)) spot={x,z};
  assert.ok(spot,'available territory');
  A.build(a,'flag',spot.x,spot.z,0);
  await until(()=>B.faction(a.faction).flag,'claim');
  assert.equal(B.claim(spot.x,spot.z).id,a.faction);
  assert.equal(A.player,a);
  await server.close();
  server=null;
  const host2=await start();
  const saved=await adapterClient(host2,alice.storage);
  assert.equal(saved.sim.player.id,a.id);
  assert.equal(saved.sim.player.name,'West wind');
  assert.equal(saved.sim.player.armor,1);
  assert.equal(saved.world.nodes[wood.id].left,wood.max-1);
  assert.equal(saved.sim.claim(spot.x,spot.z).id,a.faction);
  assert.equal(saved.sim.faction(a.faction).chat.at(-1).text,'Building a base');
  assert.equal(saved.sim.actor(b.id),null);
  const other=await adapterClient(host2,bob.storage);
  const shooter=saved.sim.player, target=other.sim.player;
  assert.equal(target.id,b.id);
  assert.equal(target.rank,'Officer');
  other.sim.leave(target);
  await until(()=>!target.faction,'leave');
  const first=server.sim.actor(shooter.id), second=server.sim.actor(target.id);
  Object.assign(first,{x:0,z:0,y:alice.world.height(0,0)});
  Object.assign(second,{x:0,z:-2,y:alice.world.height(0,-2),protection:0});
  first.inv.scrap=3;
  saved.sim.craft(shooter,'pistol');
  await until(()=>shooter.weapon==='pistol' && shooter.nextFire<=saved.sim.time,'weapon ready');
  shooter.yaw=0;
  shooter.pitch=Math.atan2(second.y-first.y-.5,2);
  const initialPitch=shooter.pitch;
  assert.ok(saved.sim.attack(shooter,true));
  await until(()=>target.hp<100 && shooter.guns.pistol===7,'PvP damage and ammunition');
  assert.ok(shooter.pitch>initialPitch,'recoil reaches the firing client');
  assert.ok(other.events.some(e=>e.type==='hurt' && e.a===target && e.source.id===a.id));
});
