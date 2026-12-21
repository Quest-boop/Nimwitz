// This adapter is dormant in the standalone file. The LAN host sets window.LAN
// when it serves the game. Local queries use the same map and rules as the host.
window.joinServer = function joinServer(world,onEvent){
  if(!window.LAN) return null;
  return new Promise((resolve,reject)=>{
    const key='nimwitz.worldSession';
    let token;
    try { token=sessionStorage[key] || localStorage[key] } catch {}
    let sim, connected=false, socket, lastMove=-Infinity, nextAttack=0;
    let depleted=[], motion=[], retry=500;
    const toast=text=>onEvent({type:'toast',text});

    function send(op,args){
      if(!connected || socket.readyState!==WebSocket.OPEN) return false;
      const {yaw,pitch}=sim.player;
      socket.send(JSON.stringify({op,args,yaw,pitch}));
      return true;
    }
    function initialize(packet){
      // Keep a read-only mirror for target, canBuild, faction, and HUD queries.
      sim=createSim(world,()=>{},{time:packet.time,actors:[],factions:[],buildings:[],loot:[],nodes:[]});
      sim.online=true;
      for(const op of ['reload','equip','heal','eat','trade','craft','build','upgrade','interact',
          'transfer','found','invite','promote','order','leave','chat','diplomacy','rename','accept']){
        sim[op]=(_player,...args)=>send(op,args.map(v=>v?.id ?? v));
      }
      sim.move=(_player,f,r,jump,sprint,down)=>{
        const now=performance.now();
        if(now-lastMove<32) return;
        lastMove=now;
        send('move',[f,r,jump,sprint,down]);
      };
      sim.attack=(a,ads)=>{
        if(sim.time<nextAttack || sim.time<a.nextFire || a.reloading) return false;
        nextAttack=sim.time+Math.min(.065,sim.weapons[a.weapon].delay);
        return send('attack',[!!ads]);
      };
      sim.gather=(a)=>sim.attack(a,false);
      sim.tick=dt=>{
        if(!connected) return;
        sim.time+=dt;
        for(const [a,to] of motion){
          const fraction=Math.min(1,dt/Math.max(.001,to.left));
          for(const k of ['x','y','z']) a[k]+=(to[k]-a[k])*fraction;
          to.left-=dt;
        }
      };
    }
    function apply(packet){
      const first=!sim;
      if(first) initialize(packet);
      const joining=!connected;
      connected=true;
      sim.time=packet.time;
      // Finish the previous sample if the display runs slower than the host.
      for(const [obj,to] of motion){obj.x=to.x; obj.y=to.y; obj.z=to.z}
      motion=[];
      // Maintain object identity so a held target and sim.player stay current.
      for(const key of ['actors','buildings','factions','loot']){
        const old=new Map(sim[key].map(v=>[v.id,v]));
        const list=packet[key].map(v=>{
          const obj=old.get(v.id);
          if(!obj || joining) return v;
          if(v.id===packet.self && v.hp && obj.hp && v.ride===obj.ride){
            v.yaw=obj.yaw;
            v.pitch=obj.pitch;
          }
          if((key==='actors'||v.type==='copter') && Math.hypot(v.x-obj.x,v.z-obj.z,v.y-obj.y)<3){
            motion.push([obj,{x:v.x,y:v.y,z:v.z,left:1/15}]);
            v.x=obj.x; v.y=obj.y; v.z=obj.z;
          }
          return Object.assign(obj,v);
        });
        sim[key].splice(0,sim[key].length,...list);
      }
      sim.player=sim.actor(packet.self);
      for(const [id] of depleted) world.nodes[id].left=world.nodes[id].max;
      depleted=packet.nodes;
      for(const [id,left] of depleted) world.nodes[id].left=left;
      for(const e of packet.events){
        if(e.type==='kick'){
          sim.player.yaw+=e.yaw;
          sim.player.pitch=Math.max(-1.55,Math.min(1.55,sim.player.pitch+e.pitch));
          continue;
        }
        for(const k of ['a','source','b']){
          const id=e[k]?.id;
          if(id) e[k]=sim.actor(id)||sim.building(id)||e[k];
        }
        if(e.node!=null) e.node=world.nodes[e.node];
        onEvent(e);
      }
      if(joining){
        token=packet.token;
        retry=500;
        nextAttack=0;
        try {
          if(!packet.secondary && (!sessionStorage[key] || sessionStorage[key]===localStorage[key]))
            localStorage[key]=token;
          sessionStorage[key]=token;
        } catch {}
        if(first) resolve(sim);
        else toast('Reconnected to Westreach');
      }
    }
    function connect(){
      const scheme=location.protocol==='https:'?'wss:':'ws:';
      socket=new WebSocket(scheme+'//'+location.host+'/world');
      socket.onopen=()=>socket.send(JSON.stringify({op:'join',token}));
      socket.onmessage=e=>apply(JSON.parse(e.data));
      socket.onclose=e=>{
        if(!sim) return reject(new Error(e.reason || 'World server unavailable'));
        if(connected) toast('Connection lost • Reconnecting…');
        connected=false;
        setTimeout(connect,retry);
        retry=Math.min(8000,retry*2);
      };
    }
    connect();
  });
};
