// One authoritative simulation per process. No player positions or inventory
// balances are accepted over the wire.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {randomBytes} = require('node:crypto');
const {WebSocketServer, WebSocket} = require('ws');
global.window = globalThis;
global.THREE = require('./three.min.js');
require('./world.js');
require('./wilds.js');
require('./bots.js');
require('./sim.js');

const step = 1 / 30;
const neutral = [0,0,false,false,false];
const clean = (s,n) => typeof s === 'string'
  ? s.replace(/[<>\u0000-\u001f\u007f-\u009f]/g, '').trim().slice(0,n) : '';
const bounded = (n,limit) => Number.isFinite(n) && Math.abs(n) <= limit;
const resources = ['wood','stone','metal','scrap'];

// Closed command set. Look direction is an input, never a hit result.
function command(sim,client,msg){
  const {actor:a} = client;
  if(!Array.isArray(msg.args) || !bounded(msg.yaw,1e6) || !bounded(msg.pitch,1.6)) return;
  const [x,y,z,w] = msg.args;
  a.yaw = msg.yaw % (Math.PI*2);
  a.pitch = Math.max(-1.55,Math.min(1.55,msg.pitch));
  if(msg.op === 'move'){
    if(bounded(x,1) && bounded(y,1)){
      client.controls = [x,y,!!z,!!w,!!msg.args[4]];
      client.lastMove = sim.time;
    }
    return;
  }
  if(!a.hp || client.actions <= 0) return;
  client.actions--;
  switch(msg.op){
    case 'attack': {
      const {yaw,pitch}=a;
      if(sim.attack(a,!!x)) client.events.push({type:'kick',yaw:a.yaw-yaw,pitch:a.pitch-pitch});
      break;
    }
    case 'reload': case 'interact': case 'heal': case 'eat': case 'leave':
      sim[msg.op](a); break;
    case 'equip': if(typeof x==='string' && Object.hasOwn(sim.weapons,x)) sim.equip(a,x); break;
    case 'craft': if(typeof x==='string' && Object.hasOwn(sim.recipes,x)) sim.craft(a,x); break;
    case 'upgrade': if(sim.building(x)) sim.upgrade(a,sim.building(x)); break;
    case 'build':
      if(typeof x==='string' && Object.hasOwn(sim.parts,x) &&
        bounded(y,512) && bounded(z,512) && bounded(w??0,1e6)) sim.build(a,x,y,z,w??0);
      break;
    case 'transfer':
      if(resources.includes(x) && Number.isSafeInteger(y) && y) sim.transfer(a,x,y);
      break;
    case 'trade': if(sim.actor(x) && Number.isSafeInteger(y)) sim.trade(a,sim.actor(x),y); break;
    case 'found': sim.found(a,clean(x,24),clean(y,7)); break;
    case 'rename': sim.rename(a,clean(x,20)); break;
    case 'accept': if(x===undefined || typeof x==='boolean') sim.accept(a,x); break;
    case 'invite': case 'promote': case 'order':
      if(a.id!==x && sim.actor(x)) sim[msg.op](a,sim.actor(x),y); break;
    case 'diplomacy':
      if(sim.faction(x) && ['war','ally','neutral'].includes(y)) sim.diplomacy(a,x,y);
      break;
    case 'chat': sim.chat(a,clean(x,180)); break;
  }
}

// Keep private inventory, AI state and other factions' chat off the wire.
function avatar(a) {
  const {id,x,y,z,yaw,pitch,name,bot,weapon,armor,faction,rank,order,hp,
    kills,deaths,stamina,ride,reloading,hurt,grounded,crouch,respawn,protection,kind,maxHp,pose,boss}=a;
  return {id,x,y,z,yaw,pitch,name,bot,weapon,armor,faction,rank,order,hp,
    kills,deaths,stamina,ride,reloading,hurt,grounded,crouch,respawn,protection,kind,maxHp,pose,boss};
}
function eventRef(a){
  if(!a) return null;
  const {id,name,type,x,y,z,yaw,faction,kind,bot,armor,weapon} = a;
  return {id,name,type,x,y,z,yaw,faction,kind,bot,armor,weapon};
}

function createServer({dir=path.join(__dirname,'.nimwitz'),world=createWorld(null,null)}={}){
  fs.mkdirSync(dir,{recursive:true,mode:0o700});
  const file = path.join(dir,'world.json');
  const saved = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file,'utf8')) : null;
  const clients = new Map();
  const sessions = new Map(saved?.sessions);  // opaque session key -> survivor
  const sim = createSim(world,notify,saved?.state);
  // The standalone startup spawns one ready-made survivor.
  let starter = saved ? null : sim.player;
  sim.dormant=[...sessions.values()];
  for(let i=sim.actors.length-1;i>=0;--i) if(!sim.actors[i].bot) sim.actors.splice(i,1);

  function save(){
    const state = sim.save();
    // Human characters are persisted separately even when disconnected.
    state.actors = state.actors.filter(a=>a.bot);
    fs.writeFileSync(file+'.tmp',JSON.stringify({state,sessions:[...sessions]}),{mode:0o600});
    fs.renameSync(file+'.tmp',file);
  }
  function notify(e){
    const only = ['storage','toast','death','respawn','pickup','trade','banner'].includes(e.type);
    const ev = {...e};
    for(const k of ['a','source','b']) if(e[k]) ev[k]=eventRef(e[k]);
    if(e.node) ev.node = e.node.id;
    for(const c of clients.values()){
      if((only && c.actor!==e.a) || c.events.length>=200) continue;
      c.events.push(ev);
    }
  }
  function send(c,hello=false){
    const {socket,actor:a} = c;
    if(socket.readyState!==WebSocket.OPEN || socket.bufferedAmount>512*1024) return;
    const packet={
      self:a.id,time:sim.time,
      actors:sim.actors.filter(p=>!p.kind || Math.hypot(p.x-a.x,p.z-a.z)<230).map(p=>p===a ? p : avatar(p)),
      factions:sim.factions.map(f=>f.id===a.faction ? f : {...f,chat:[],storage:{}}),
      buildings:sim.buildings, loot:sim.loot,
      nodes:sim.save().nodes.map(([id,n])=>[id,n.left]), events:c.events
    };
    if(hello){ packet.token=c.token; packet.secondary=c.secondary; }
    socket.send(JSON.stringify(packet));
    c.events.length=0;
  }
  function join(socket,token){
    if(clients.size>=20) return socket.close(1013,'World full');
    let actor=sessions.get(token);
    const secondary=Boolean(actor && clients.has(actor.id));
    if(!actor || secondary){
      token=randomBytes(24).toString('hex');
      actor=starter || sim.spawn('Survivor',sessions.size ? world.safeSpawn(sessions.size) : world.spawn,false);
      actor.name='Survivor '+(sessions.size+1);
      starter=null;
      sessions.set(token,actor);
    }
    if(actor.faction && !sim.faction(actor.faction)){
      actor.faction=null; actor.rank='Member';
    }
    const wake=sim.dormant.indexOf(actor);
    if(wake>=0) sim.dormant.splice(wake,1);
    if(!sim.actors.includes(actor)) sim.actors.push(actor);
    const c={actor,socket,token,secondary,controls:neutral,lastMove:-1,events:[],actions:30};
    clients.set(actor.id,c);
    send(c,true);
    return c;
  }
  function leave(c){
    const a=c.actor;
    clients.delete(a.id);
    if(a.ride && !sim.interact(a)){
      const copter=sim.building(a.ride);
      if(copter) a.y=copter.y=Math.max(.01,world.height(copter.x,copter.z));
      if(!copter || !sim.interact(a)) a.ride=null;
    }
    const index=sim.actors.indexOf(a);
    if(index>=0) sim.actors.splice(index,1);
    sim.dormant.push(a);
  }

  const httpServer=http.createServer((req,res)=>{
    const pathname = req.url.split('?')[0];
    if(!['/','/Nimwitz.html'].includes(pathname) || !['GET','HEAD'].includes(req.method)){
      res.writeHead(404).end();
      return;
    }
    fs.readFile(path.join(__dirname,'Nimwitz.html'),'utf8',(err,html)=>{
      if(err) return res.writeHead(503).end('Run python3 build.py first.');
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
      res.end(html.replace(/<head>/i,'<head><script>window.LAN=true</script>'));
    });
  });
  const wss = new WebSocketServer({server:httpServer,path:'/world',maxPayload:1024,
    verifyClient:({origin,req})=>['http://'+req.headers.host,'https://'+req.headers.host].includes(origin)});
  wss.on('connection',socket=>{
    let client;
    let budget=120, last=Date.now();
    socket.alive=true;
    const deadline=setTimeout(()=>socket.close(1008,'Join required'),5000);
    socket.on('pong',()=>socket.alive=true);
    socket.on('error',()=>socket.terminate());
    socket.on('message',(data,binary)=>{
      const now=Date.now();
      budget=Math.min(120,budget+(now-last)*.08)-1;
      last=now;
      if(binary || budget < 0) return socket.close(1008,'Invalid traffic');
      let msg;
      try {msg=JSON.parse(data.toString())} catch {return socket.close(1007,'Invalid JSON')}
      if(!msg || typeof msg.op!=='string') return;
      if(!client){
        if(msg.op!=='join') return socket.close(1008,'Join required');
        clearTimeout(deadline);
        client=join(socket,msg.token);
      }else command(sim,client,msg);
    });
    socket.on('close',()=>{clearTimeout(deadline); if(client) leave(client)});
  });
  const heartbeat=setInterval(()=>{
    for(const socket of wss.clients){
      if(!socket.alive) socket.terminate();
      else {socket.alive=false; socket.ping()}
    }
  },15000);
  let frame=0;
  const timer=setInterval(()=>{
    if(!clients.size) return;
    for(const c of clients.values()){
      const controls = sim.time-c.lastMove>.35 ? neutral : c.controls;
      sim.move(c.actor,...controls,step);
      c.actions=Math.min(30,c.actions+1);
    }
    sim.tick(step);
    if(++frame%2===0) for(const c of clients.values()) send(c);
  },1000*step);
  const autosave=setInterval(()=>{
    try { save() } catch(error) { console.error('Autosave failed',error) }
  },15000);
  function close(){
    clearInterval(heartbeat);
    clearInterval(timer);
    clearInterval(autosave);
    for(const socket of wss.clients) socket.terminate();
    save();
    wss.close();
    return new Promise(resolve=>httpServer.close(resolve));
  }
  return {httpServer,sim,save,close};
}

module.exports={createServer};
if(require.main===module){
  const server=createServer();
  const port=Number(process.env.PORT || 3000), host=process.env.HOST || '127.0.0.1';
  server.httpServer.listen(port,host,()=>console.log('Nimwitz listening on',host,port));
  for(const signal of ['SIGINT','SIGTERM']) process.once(signal,()=>server.close());
}
