// World simulation. All actions below are shared by local survivors and AI.
window.createSim = function createSim(world, emit = () => {}, saved) {
  const {sin, cos, abs, hypot, max, min, PI, random} = Math;
  const clamp = (v,lo,hi) => min(hi,max(lo,v));
  const distance = (a,b) => hypot(a.x-b.x,a.z-b.z);
  const empty = () => ({wood:0, stone:0, metal:0, scrap:0});
  const palette = ['#ff862c','#40badc','#e84352','#8bd252','#d781ff','#ffd157','#5fe0b5','#5982f4'];
  const weapon = (name, mag, damage, range, reload, delay, auto, recoil, speed) =>
    ({name,mag,damage,range,reload,delay,auto,recoil,speed});
  const weapons = {
    axe:weapon('Hatchet',0,27,3.8,0,.47,true,0,0),
    pistol:weapon('Pipe pistol',8,28,90,1.65,.26,false,.034,150),
    rifle:weapon('Makeshift rifle',24,34,170,2.3,.17,true,.023,250),
    bolt:weapon('Bolt-action',5,85,280,2.85,1.15,false,.068,330),
    smg:weapon('Crude SMG',30,20,95,2,.095,true,.019,145)
  };
  const armor = ['None','Cloth','Leather','Scrap','Metal','Heavy plate'].map((name,i)=>({
    name,defense:[0,.12,.21,.32,.43,.55][i],slow:[0,.025,.06,.09,.14,.20][i]
  }));
  const recipe = (name,desc,bench,cost)=>({name,desc,bench,cost});
  const recipes = {
    pistol:recipe(weapons.pistol.name,'8 rounds • semi-auto',0,{wood:4,scrap:3}),
    rifle:recipe(weapons.rifle.name,'24 rounds • automatic',1,{wood:6,metal:6,scrap:5}),
    smg:recipe(weapons.smg.name,'30 rounds • rapid fire',2,{metal:9,scrap:8}),
    bolt:recipe(weapons.bolt.name,'5 rounds • long range',3,{wood:8,metal:12,scrap:10}),
    ammo:recipe('Ammo ×30','Reserve for any gun',0,{stone:2,scrap:1}),
    med:recipe('Medkit','Heals 40 HP',0,{wood:3,stone:2}),
    fuel:recipe('Fuel ×2','60 seconds of flight',1,{wood:5,scrap:3})
  };
  const prices = [{wood:3},{wood:6,stone:3},{scrap:6,stone:3},{metal:8,scrap:5},{metal:12,scrap:8,stone:6}];
  prices.forEach((cost,i)=>{
    const kit=armor[i+1];
    recipes['armor'+(i+1)]=recipe(kit.name,Math.round(kit.defense*100)+'% protection',max(0,i-1),cost);
  });
  const part = (name,desc,bench,cost,w,h,d,hp) => ({name,desc,bench,cost,w,h,d,hp});
  const parts = {
    flag:part('Faction flag','Claim a 38 m radius',0,{wood:8,stone:3},.8,6,.8,500),
    bench:part('Workbench','Unlock the next tier',0,{wood:8,stone:5},2,1.4,1,180),
    wall:part('Wall','Block incoming fire',0,{wood:3},4,3,.32,220),
    door:part('Door','Squad access',0,{wood:4},4,3,.32,170),
    gate:part('Gate','Secure a chokepoint',0,{wood:6,scrap:2},4,3,.32,280),
    tower:part('Watchtower','Climb to the deck',0,{wood:10,stone:4},3.6,5.8,3.6,280),
    campfire:part('Campfire','Warmth, light and slow healing',0,{wood:5,stone:2},1.2,.45,1.2,70),
    chest:part('Shared chest','Faction storage',0,{wood:5},1.5,.9,.9,150),
    spikes:part('Spikes','Damage trespassers',0,{wood:4},3.6,1,1,90),
    mine:part('Mine','Hidden area trap',1,{metal:2,scrap:2},.4,.16,.4,30),
    turret:part('Turret','Defend a 28 m radius',2,{metal:8,scrap:6},1.1,1.5,1.1,180),
    copter:part('Mini-copter','Press E to pilot',2,{wood:8,metal:10,scrap:8},2,2.75,5,260)
  };
  // Creatures share the actor pipeline, so ballistics, traps and snapshots need no
  // special cases. Sizes are hit boxes in metres.
  const species = {
    deer:{name:'Deer',hp:55,w:.62,h:1.55,d:1.5,eye:1.35,walk:1.5,run:9.4,food:3},
    boar:{name:'Boar',hp:95,w:.66,h:.98,d:1.35,eye:.7,walk:1.4,run:7.2,food:4,bite:16},
    wolf:{name:'Wolf',hp:62,w:.5,h:1,d:1.45,eye:.85,walk:2.2,run:8.3,food:2,bite:12}
  };
  const wild=a=>species[a.kind];
  const offers=[
    {give:{wood:15},get:{scrap:5},name:'Timber for scrap'},
    {give:{stone:12},get:{metal:5},name:'Stone for metal'},
    {give:{food:2},get:{scrap:4},name:'Fresh meat for scrap'},
    {give:{scrap:3},get:{ammo:45},name:'Ammo crate'},
    {give:{scrap:4},get:{meds:2},name:'Medical supplies'},
    {give:{scrap:6},get:{fuel:4},name:'Jerry cans'},
    {give:{scrap:14,metal:6},get:{smg:1},name:'Crude SMG'},
    {give:{scrap:20,metal:14},get:{bolt:1},name:'Bolt-action'}
  ];
  const radius=38, dayLength=1200;
  const actors=saved?.actors || [], buildings=saved?.buildings || [];
  const factions=saved?.factions || [], loot=saved?.loot || [];
  let time=saved?.time || 0, nextId=saved?.nextId || 1;
  const actor=id=>id!=null && actors.find(a=>a.id===id) || null;
  const building=id=>id!=null && buildings.find(b=>b.id===id) || null;
  const faction=id=>id!=null && factions.find(f=>f.id===id) || null;
  const player=saved?actors.find(a=>!a.bot):spawn('Survivor',world.spawn,false);
  for(const a of actors){
    a.stamina??=100; a.tired??=false; a.restAt??=0; a.food??=0; a.fed??=0; a.maxHp??=100;
    a.stats??={hunted:0,raiders:0,camps:0,trades:0};
  }
  const restock=saved?.restock || {};
  let nextRestock=time;
  const shots=[];  // Recent gunfire, heard by NPCs and wildlife.
  let warmAt=time;
  const depleted=new Map(saved?.nodes || []);
  for (const [id,n] of depleted) world.nodes[id].left=n.left;
  function save(){
    return {time,nextId,actors:actors.filter(a=>!a.kind),buildings,factions,loot,restock,nodes:[...depleted]};
  }
  // Place caches inside enterable landmarks. Skip obstructed locations and
  // keep pickup timers in the save so reconnecting cannot duplicate supplies.
  const cacheSites={town:[7,-9],outpost:[6,-10],radio:[6,5],mine:[0,-3],cave:[0,-3],monument:[0,7]};
  function supplyCaches(){
    nextRestock=time+5;
    for(const p of world.pois || []){
      if(!cacheSites[p.kind] || restock[p.name]>time || loot.some(l=>l.site===p.name)) continue;
      const [u,v]=cacheSites[p.kind];
      for(const [i,j] of [[0,0],[0,2],[1.6,0],[-1.6,0],[0,3],[-1.5,2],[1.5,2]]){
        const x=p.x+u+i,z=p.z+v+j,y=world.height(x,z);
        if(y<0 || blocked(x,z,.6,y)) continue;
        const high=p.kind==='monument', military=p.kind==='outpost', mine=p.kind==='mine' || p.kind==='cave';
        const l={id:nextId++,site:p.name,x,y,z,until:null,
          inv:{wood:0,stone:mine?4:0,metal:mine?7:2,scrap:high?9:4},
          guns:high?{rifle:weapons.rifle.mag}:military?{pistol:weapons.pistol.mag}:{},
          ammo:high?30:military?16:5,meds:high?2:1,armor:high?2:0,fuel:p.kind==='radio'?2:0};
        loot.push(l);
        break;
      }
    }
  }
  function message(a,text){
    if(a && !a.bot) emit({type:'toast',a,text});
    return false;
  }
  function notify(id,text){
    if(id) for(const a of actors) if(!a.bot && a.faction===id) message(a,text);
  }
  function spawn(name,p,bot=true,kind=null){
    const a={id:nextId++,name,bot,faction:null,rank:'Member',order:null,kills:0,deaths:0,bench:0,
      stats:{hunted:0,raiders:0,camps:0,trades:0}};
    if(kind) a.kind=kind;
    reset(a,p);
    actors.push(a);
    return a;
  }
  function reset(a,p){
    Object.assign(a,{x:p.x,y:max(-1,world.height(p.x,p.z)),z:p.z,yaw:0,pitch:-.12,hp:wild(a)?.hp??100,maxHp:wild(a)?.hp??100,inv:empty(),food:0,fed:0,pose:null,
      weapon:'axe',armor:0,guns:{},ammo:0,meds:0,fuel:0,ride:null,reloading:0,nextFire:0,respawn:0,
      protection:a.kind?0:time+45,hurt:-100,attacker:null,grounded:true,vy:0,crouch:false,burst:0,nextMed:0,stamina:100,tired:false,restAt:0});
  }
  function despawn(a){
    if(!a.bot || !actors.includes(a)) return;
    leave(a);
    actors.splice(actors.indexOf(a),1);
  }
  function friendly(a,b){
    if(a.kind==='trader' || b.kind==='trader' || a.kind && a.kind===b.kind) return true;
    return a===b || a.owner===b.id || b.owner===a.id ||
      !!(a.faction && (a.faction===b.faction || faction(a.faction)?.allies.includes(b.faction)));
  }
  function claim(x,z){
    for(const b of buildings)
      if(b.type==='flag' && hypot(x-b.x,z-b.z)<radius) return faction(b.faction);
    return null;
  }
  function score(f){
    let points=f.captures*100;
    for(const a of actors) if(a.faction===f.id) points+=5+a.kills*10+a.armor;
    for(const b of buildings) if(b.faction===f.id) points+=b.type==='flag'?40:b.tier*2;
    return points;
  }
  function found(a,name,color){
    if(a.faction || !a.hp) return false;
    name=String(name||'').trim().slice(0,24);
    if(!name || factions.some(f=>f.name.toLowerCase()===name.toLowerCase()))
      return message(a,'Choose an unused faction name');
    const id=nextId++;
    const f={id,name,human:!a.bot,color:/^#[a-f0-9]{6}$/i.test(color)?color:palette[factions.length%palette.length],
      flag:null,storage:empty(),allies:[],wars:[],chat:[],captures:0};
    factions.push(f); a.faction=id; a.rank='Leader';
    for(const b of buildings) if(!b.faction && b.owner===a.id) b.faction=id;
    message(a,'Founded '+name+' • Place a flag to claim land');
    return true;
  }
  function rename(a,name){
    name=String(name||'').trim().slice(0,20);
    if(!name || actors.some(n=>n!==a && n.name.toLowerCase()===name.toLowerCase())) return message(a,'Choose an unused survivor name');
    a.name=name; return true;
  }
  function accept(a,yes=true){
    const f=faction(a.invitation);
    a.invitation=null;
    if(!yes) return true;
    if(!f || a.faction) return message(a,'That invitation expired');
    return join(a,f);
  }
  function invite(a,n){
    const f=faction(a.faction);
    if(!f || a.rank==='Member') return message(a,'Only officers and leaders can invite');
    if(!n || n.faction || !n.hp || n.kind) return message(a,'Choose an unaffiliated survivor');
    if(!n.bot){
      n.invitation=f.id;
      message(n,a.name+' invited you to '+f.name);
      message(a,'Invitation sent to '+n.name);
      return true;
    }
    return join(n,f);
  }
  function join(n,f){
    if(!n.bot) f.human=true;
    n.faction=f.id; n.rank='Member'; n.order=null; n.invitation=null;
    for(const b of buildings) if(!b.faction && b.owner===n.id) b.faction=f.id;
    n.bench=max(n.bench,...buildings.filter(b=>b.type==='bench' && b.faction===f.id).map(b=>b.tier));
    notify(f.id,n.name+' joined '+f.name);
    return true;
  }
  function promote(a,n){
    if(a.rank!=='Leader' || n===a || !n || n.faction!==a.faction) return false;
    n.rank=n.rank==='Officer'?'Member':'Officer';
    return true;
  }
  function order(a,n,cmd){
    if(a.rank==='Member' || !n?.bot || a===n || n.faction!==a.faction ||
      !['follow','guard','gather','attack',null].includes(cmd)) return false;
    n.order=cmd; n.commander=a.id;
    chat(n,cmd?({follow:'Following you.',guard:'Guarding our flag.',gather:'Gathering resources.',attack:'Moving to attack.'})[cmd]:'Back on patrol.');
    return true;
  }
  function leave(a){
    const f=faction(a.faction);
    if(!f) return false;
    const leader=a.rank==='Leader';
    a.rank='Member'; a.order=null; a.faction=null; a.commander=null;
    const remaining=[...actors,...sim.dormant].filter(n=>n.faction===f.id);
    const next=remaining.find(n=>n.rank==='Officer') || remaining[0];
    if(next){
      if(leader) next.rank='Leader';
      f.human=remaining.some(n=>!n.bot);
      for(const b of buildings) if(b.faction===f.id && b.owner===a.id) b.owner=next.id;
    }else{
      factions.splice(factions.indexOf(f),1);
      for(const other of factions){
        other.allies=other.allies.filter(i=>i!==f.id);
        other.wars=other.wars.filter(i=>i!==f.id);
      }
      for(let i=buildings.length-1;i>=0;i--){
        const b=buildings[i];
        if(b.faction===f.id){
          if(b.type==='flag') buildings.splice(i,1);
          else b.faction=null;
        }
      }

      for(const k in f.storage) a.inv[k]+=f.storage[k];
    }
    notify(f.id,a.name+' left '+f.name);
    return true;
  }
  function chat(a,text){
    const f=faction(a.faction);
    text=String(text||'').trim().slice(0,180);
    if(!f || !text) return false;
    f.chat.push({name:a.name,text});
    if(f.chat.length>50) f.chat.shift();
    for(const n of actors) if(!n.bot && n!==a && n.faction===f.id) message(n,a.name+' • '+text);
    return true;
  }
  function diplomacy(a,id,status){
    const f=faction(a.faction), t=faction(id);
    if(!f || !t || f===t || a.rank!=='Leader' || !['ally','war','neutral'].includes(status)) return false;
    for(const [b,c] of [[f,t],[t,f]]){
      b.allies=b.allies.filter(i=>i!==c.id);
      b.wars=b.wars.filter(i=>i!==c.id);
      if(status==='ally') b.allies.push(c.id);
      if(status==='war') b.wars.push(c.id);
      notify(b.id,({ally:'Allied with ',war:'At war with ',neutral:'Neutral with '})[status]+c.name);
    }
    return true;
  }
  function transfer(a,k,amount){
    const f=faction(a.faction);
    if(!a.hp || !f || !Object.hasOwn(f.storage,k) || !Number.isSafeInteger(amount)) return false;
    if(!buildings.some(b=>b.faction===f.id && (b.type==='flag'||b.type==='chest') &&
       distance(a,b)<=6 && abs(a.y-b.y)<5))return message(a,'Move closer to your flag or chest');
    amount=clamp(amount,-f.storage[k],a.inv[k]);
    f.storage[k]+=amount; a.inv[k]-=amount;
    return !!amount;
  }
  function missing(a,cost){
    const lack=Object.entries(cost).filter(([k,v])=>a.inv[k]<v);
    return lack.length?'Need '+lack.map(([k,v])=>(v-a.inv[k])+' '+k).join(', '):null;
  }
  function pay(a,cost){ for(const k in cost) a.inv[k]-=cost[k]; }
  function equip(a,key){
    if(!a.hp || (key!=='axe' && !Object.hasOwn(a.guns,key))) return false;
    if(key!==a.weapon){ a.reloading=0; a.weapon=key; a.burst=0; }
    return true;
  }
  function craft(a,key){
    const recipe=recipes[key];
    if(!recipe || !a.hp) return false;
    if(a.bench<recipe.bench) return message(a,'Requires workbench tier '+recipe.bench);
    if(Object.hasOwn(a.guns,key)) return equip(a,key);
    const tier=key.startsWith('armor')?Number(key.at(-1)):0;
    if(tier && tier<=a.armor) return message(a,'You have this armor or better');
    const need=missing(a,recipe.cost);
    if(need) return message(a,need);
    pay(a,recipe.cost);
    if(tier) a.armor=tier;
    else if(key==='med') a.meds++;
    else if(key==='fuel') a.fuel+=2;
    else if(key==='ammo') a.ammo+=30;
    else{
      a.guns[key]=weapons[key].mag; a.ammo+=weapons[key].mag; equip(a,key);
    }
    message(a,'Crafted '+recipe.name);
    return true;
  }
  function heal(a){
    if(!a.hp || a.nextMed>time) return false;
    if(a.hp===100) return message(a,'Already at full health');
    if(!a.meds) return message(a,'Craft a medkit first');
    a.nextMed=time+3; a.meds--; a.hp=min(100,a.hp+40);
    emit({type:'heal',a}); return true;
  }
  function eat(a){
    if(!a.hp || a.nextMed>time) return false;
    if(!a.food) return message(a,'Hunt deer and boar for food');
    if(a.hp>=100 && a.fed>time) return message(a,'Already well fed');
    a.nextMed=time+1.6; a.food--; a.fed=time+90;
    a.hp=min(100,a.hp+18); a.stamina=100; a.tired=false;
    emit({type:'eat',a}); return true;
  }
  const holding=(a,k)=>Object.hasOwn(a.inv,k)?a.inv[k]:a[k]||0;
  function trade(a,n,index){
    const o=offers[index];
    if(!o || !a.hp || n?.kind!=='trader') return false;
    if(distance(a,n)>6) return message(a,'Move closer to trade');
    const lack=Object.entries(o.give).filter(([k,v])=>holding(a,k)<v);
    if(lack.length) return message(a,'Need '+lack.map(([k,v])=>(v-holding(a,k))+' '+k).join(', '));
    for(const [k,v] of Object.entries(o.give)) if(Object.hasOwn(a.inv,k)) a.inv[k]-=v; else a[k]-=v;
    for(const [k,v] of Object.entries(o.get)){
      if(weapons[k]){
        if(Object.hasOwn(a.guns,k)) a.ammo+=weapons[k].mag; else a.guns[k]=weapons[k].mag;
      }else if(Object.hasOwn(a.inv,k)) a.inv[k]+=v; else a[k]+=v;
    }
    a.stats.trades++;
    emit({type:'pickup',a,items:o.get}); return true;
  }
  // Creature contact attack. The caller checks reach and line of sight.
  function bite(a,o){
    if(!a.hp || a.nextFire>time || !wild(a)?.bite) return false;
    a.nextFire=time+1.15;
    emit({type:'bite',a}); return damage(o,wild(a).bite,a);
  }
  const say=(a,text)=>emit({type:'say',a,text});
  const banner=(a,title,text,tone='')=>{ if(!a.bot) emit({type:'banner',a,title,text,tone}); };
  function local(b,x,z){
    const c=cos(b.yaw),s=sin(b.yaw),dx=x-b.x,dz=z-b.z;
    return {x:c*dx-s*dz,z:s*dx+c*dz};
  }
  function intersects(b,x,z,r){
    const p=parts[b.type], u=local(b,x,z);
    return abs(u.x)<p.w*.5+r && abs(u.z)<p.d*.5+r;
  }
  function blocked(x,z,r,y,ignore=null){
    if(abs(x)>508 || abs(z)>508 || world.blocked(x,z,r,y)) return true;
    for(const b of buildings){
      if(b===ignore || b.type==='mine' || b.type==='spikes' || b.open ||
         abs(x-b.x)>4+r || abs(z-b.z)>4+r || y>b.y+(b.type==='tower'?3.55:parts[b.type].h) || y+1.7<b.y) continue;
      if(intersects(b,x,z,r)) return true;
    }
    return false;
  }
  function overlaps(a,b){
    const p=parts[a.type], q=parts[b.type], u=local(a,b.x,b.z);
    const c=abs(cos(b.yaw-a.yaw)),s=abs(sin(b.yaw-a.yaw));
    return abs(u.x)<(p.w+q.w*c+q.d*s)*.5-.04 && abs(u.z)<(p.d+q.w*s+q.d*c)*.5-.04;
  }
  function canBuild(a,type,x,z,yaw=0){
    if(!Object.hasOwn(parts,type) || !Number.isFinite(x+z+yaw) || abs(x)>505 || abs(z)>505) return 'Out of bounds';
    if(!a.hp || hypot(a.x-x,a.z-z)>8 || a.ride) return 'Move closer to build';
    const p=parts[type], f=faction(a.faction), owner=claim(x,z);
    if(a.bench<p.bench) return 'Requires workbench tier '+p.bench;
    if(type==='flag'){
      if(!f) return 'Found a faction first';
      if(a.rank==='Member') return 'Officers and leaders can claim';
      if(f.flag) return 'Your faction already has a flag';
      if(buildings.some(b=>b.type==='flag' && hypot(x-b.x,z-b.z)<2*radius)) return 'Too close to another claim';
    } else {
      if(owner && owner!==f) return 'Claimed by '+owner.name;
      if(!owner && !['bench','copter','campfire'].includes(type)) return 'Place inside your flag radius';
    }
    const y=world.height(x,z);
    if(y<0 || abs(a.y-y)>8) return 'Requires dry ground';
    const box={type,x,y,z,yaw};
    if(world.blocked(x,z,min(p.w,p.d)/2,y) ||
      buildings.some(b=>distance(box,b)<7 && overlaps(b,box) && overlaps(box,b)) ||
      actors.some(n=>n.hp && abs(n.y-y)<2 && intersects(box,n.x,n.z,.34))) return 'Site obstructed';
    const s=sin(yaw),c=cos(yaw);
    for(const dx of [-p.w/2,p.w/2]) for(const dz of [-p.d/2,p.d/2]){
      const u=x+dx*c+dz*s,v=z+dz*c-dx*s;
      if(abs(world.height(u,v)-y)>1.2) return 'Too steep';
      if(world.blocked(u,v,.1,y)) return 'Site obstructed';
    }
    return missing(a,p.cost);
  }
  function unlock(a,b){
    for(const n of [...actors,...sim.dormant]) if(n===a || (b.faction && b.faction===n.faction)){
      if(n.bench<b.tier){ n.bench=b.tier; message(n,'Workbench tier '+b.tier+' unlocked'); }
    }
  }
  function build(a,type,x,z,yaw=0){
    const err=canBuild(a,type,x,z,yaw);
    if(err) return message(a,err);
    const p=parts[type];
    pay(a,p.cost);
    const b={id:nextId++,x,y:world.height(x,z),z,yaw,type,tier:1,open:false,owner:a.id,
      faction:a.faction,hp:p.hp,maxHp:p.hp,fuel:0,created:time,nextFire:time+.7};
    buildings.push(b);
    if(type==='flag') faction(a.faction).flag=b.id;
    if(type==='bench') unlock(a,b);
    emit({type:'build',a,b}); return true;
  }
  function upgradeCost(b){
    if(!b || b.tier>=3) return null;
    if(b.type==='bench') return b.tier===1?{stone:6,metal:3}:{metal:8,scrap:4};
    if(['wall','door','tower','gate','flag'].includes(b.type))
      return b.tier===1?{stone:5}:{metal:5};
    return null;
  }
  function upgrade(a,b){
    const cost=upgradeCost(b);
    if(!cost) return message(a,'Cannot upgrade further');
    if(!a.hp || distance(a,b)>5 || !buildings.includes(b)) return message(a,'Move closer to upgrade');
    if(a.id!==b.owner && (!b.faction || b.faction!==a.faction)) return message(a,'Not your structure');
    if(b.type!=='bench' && a.bench<b.tier) return message(a,'Requires tier '+b.tier+' workbench');
    const need=missing(a,cost);
    if(need) return message(a,need);
    pay(a,cost); b.tier++; b.hp=b.maxHp=parts[b.type].hp*(b.tier===2?2:4);
    if(b.type==='bench') unlock(a,b);
    emit({type:'build',a,b});
    return true;
  }
  const eye=a=>wild(a)?wild(a).eye:a.ride?1.7:a.crouch?1.12:1.62;
  function move(a,forward,right,jump,sprint,descend,dt){
    if(!a.hp || !(dt>0)) return;
    dt=min(.1,dt);
    const ride=building(a.ride), water=a.y<-.3, beast=wild(a);
    const len=max(1,hypot(forward,right));
    sprint=!!(sprint && !a.tired && !descend && !water && !ride && (forward || right));
    if(sprint){
      a.stamina=beast?100:max(0,a.stamina-13*dt); a.restAt=time+.7;
      if(!a.stamina) a.tired=true;
    }else if(a.restAt<=time){
      a.stamina=min(100,a.stamina+(a.fed>time?26:17)*dt);
      if(a.stamina>=25) a.tired=false;
    }
    const speed=beast?(water?2.6:sprint?beast.run:beast.walk):ride?19:(water?3:descend?2.35:sprint?7.7:4.9)*(1-armor[a.armor].slow);
    const step=speed*dt/len, c=cos(a.yaw),s=sin(a.yaw);
    const dx=(right*c-forward*s)*step,dz=(-right*s-forward*c)*step;
    a.crouch=!!descend && !ride && !beast;
    if(ride){
      const nx=a.x+dx,nz=a.z+dz;
      if(ride.fuel>0 && !blocked(nx,nz,.88,a.y,ride) && world.height(nx,nz)<a.y+1){
        ride.x=a.x=nx; ride.z=a.z=nz;
      }
      ride.yaw=a.yaw;
      const floor=max(.01,world.height(a.x,a.z));
      const dy=ride.fuel>0 ? jump?7:descend?-6:0 : -5;
      const ny=clamp(a.y+dt*dy,floor,220);
      if(ny>=a.y || !blocked(a.x,a.z,.7,ny,ride)) ride.y=a.y=ny;
      a.grounded=ny<=floor+.1; a.vy=0;
      return;
    }
    const can=(x,z)=> !blocked(x,z,.32,a.y) && world.height(x,z)<=a.y+.18+step*1.6;
    if(dx && can(a.x+dx,a.z)) a.x+=dx;
    if(dz && can(a.x,a.z+dz)) a.z+=dz;
    let floor=max(-1,world.height(a.x,a.z));
    for(const b of buildings){
      if(b.type==='tower' && a.y>=b.y+3.55 && intersects(b,a.x,a.z,0)) floor=max(floor,b.y+3.6);
    }
    if(jump && a.grounded && !water){ a.vy=7; a.grounded=false; }
    if(a.grounded && a.y-floor<=.55){ a.y=floor; a.vy=0; }
    else {
      a.vy-=19*dt; a.y+=a.vy*dt; a.grounded=a.y<=floor;
      if(a.grounded){
        if(a.vy<-14 && floor>0) damage(a,(-a.vy-14)*6,null,false);
        a.vy=0; a.y=floor;
      }
    }
  }
  function direction(yaw,pitch){
    return {x:-sin(yaw)*cos(pitch),y:sin(pitch),z:-cos(yaw)*cos(pitch)};
  }
  const origin=a=>({x:a.x,y:a.y+(a.type?1.3:eye(a)),z:a.z});
  const point=(p,d,t)=>({x:p.x+d.x*t,y:p.y+d.y*t,z:p.z+d.z*t});
  // Intersect a normalized world ray with an oriented box.
  function intersect(p,d,o,w,h,depth,yaw=0){
    const c=cos(yaw),s=sin(yaw),dx=o.x-p.x,dz=o.z-p.z;
    const x=c*dx-s*dz,z=s*dx+c*dz;
    const rx=c*d.x-s*d.z || 1e-9,ry=d.y||1e-9,rz=s*d.x+c*d.z||1e-9;
    const x0=x/rx, y0=(o.y+h*.5-p.y)/ry, z0=z/rz;
    const tx=abs(w*.5/rx),ty=abs(h*.5/ry),tz=abs(depth*.5/rz);
    const lo=max(x0-tx,y0-ty,z0-tz,0);
    return lo<=min(x0+tx,y0+ty,z0+tz)?lo:Infinity;
  }
  function trace(a,p,d,range,focus=false){
    let dist=min(range,world.ray(p.x,p.y,p.z,d.x,d.y,d.z,range));
    let obj=null,kind=null;
    const pad=focus ? .18 : 0;
    for(const b of buildings){
      if(b===a || b.id===a.ride || (!focus && b.open)) continue;
      if(abs(b.x-p.x)>dist+4 || abs(b.z-p.z)>dist+4) continue;
      const q=parts[b.type], h=b.type==='tower'?3.6:q.h;
      const t=intersect(p,d,b,q.w+pad,h+pad,q.d+pad,b.yaw);
      if(t<dist){ dist=t; obj=b; kind='building'; }
    }
    for(const n of actors) if(n!==a && n.hp && abs(n.x-p.x)<dist+1 && abs(n.z-p.z)<dist+1){
      const q=wild(n);
      const t=q?intersect(p,d,n,q.w+pad,q.h+pad,q.d+pad,n.yaw):intersect(p,d,n,.63+pad,eye(n)+.25+pad,.55+pad,n.yaw);
      if(t<dist){ dist=t; obj=n; kind='actor'; }
    }
    if(focus){
      for(const l of loot){
        const t=intersect(p,d,l,1.25,1,1.25);
        if(t<dist){ dist=t; obj=l; kind='loot'; }
      }
      for(const n of world.nodes){
        if(!n.left || abs(n.x-p.x)>dist+3 || abs(n.z-p.z)>dist+3) continue;
        const r=n.r+.32;
        const t=intersect(p,d,n,r*2,n.type==='wood'?5:max(1.4,r*1.7),r*2);
        if(t<dist){ dist=t; obj=n; kind='node'; }
      }
    }
    return {kind,obj,distance:dist};
  }
  function target(a,range=3.8){
    const result=trace(a,origin(a),direction(a.yaw,a.pitch),range,true);
    return result.obj?result:null;
  }
  function visible(a,b){
    const p=origin(a),x=b.x-p.x,y=b.y+(b.type?min(1.35,parts[b.type].h*.65):eye(b)*.75)-p.y,z=b.z-p.z;
    const length=hypot(x,y,z);
    if(length<.1) return true;
    const d={x:x/length,y:y/length,z:z/length};
    const hit=trace(a,p,d,length);
    return hit.obj===b || hit.distance>=length-.02;
  }
  function reload(a){
    const w=weapons[a.weapon];
    if(!a.hp || !w.mag || a.reloading || a.guns[a.weapon]>=w.mag) return false;
    if(!a.ammo) return message(a,'Craft more ammo');
    a.reloading=time+w.reload;
    emit({type:'reload',a}); return true;
  }
  function harvest(a,node){
    const amount={wood:5,stone:4,metal:3,scrap:3}[node.type];
    a.inv[node.type]+=amount;
    node.left--;
    depleted.set(node.id,{left:node.left,until:time+145});
    emit({type:'gather',a,node,amount});
  }
  function gather(a,node){
    if(!a.hp || !node?.left || a.weapon!=='axe' || a.nextFire>time || a.ride ||
       distance(a,node)>3.8+node.r || abs(a.y-node.y)>4) return false;
    const p=origin(a),x=node.x-p.x,y=node.y+.9-p.y,z=node.z-p.z,len=hypot(x,y,z);
    if(!len) return false;
    const hit=trace(a,p,{x:x/len,y:y/len,z:z/len},len);
    if(hit.obj || hit.distance<len-node.r-.24) return false;
    a.nextFire=time+weapons.axe.delay;
    emit({type:'shot',a,weapon:'axe',from:p,to:{x:node.x,y:node.y+.9,z:node.z},hit:false,head:false});
    harvest(a,node); return true;
  }
  function attack(a,ads=false){
    if(!a.hp || a.nextFire>time || a.reloading || a.ride) return false;
    const key=a.weapon,w=weapons[key];
    if(w.mag && !a.guns[key]){
      a.nextFire=time+.32;
      return reload(a);
    }
    a.burst=a.nextFire<time-.3?0:a.burst+1;
    a.nextFire=time+w.delay;
    const spread=w.mag?(ads ? .00075 : .006)*(a.crouch ? .65 : 1):0;
    const from=origin(a),d=direction(a.yaw+(random()-.5)*spread*2,a.pitch+(random()-.5)*spread*2);
    let hit,to;
    if(!w.mag){
      hit=trace(a,from,d,w.range,true);
      to=point(from,d,hit.distance);
      if(hit.kind==='node') harvest(a,hit.obj);
    }else{
      a.guns[key]--;
      a.protection=0;
      shots.push({x:a.x,y:a.y,z:a.z,time,a:a.id});
      if(shots.length>12) shots.shift();
      a.pitch=clamp(a.pitch+w.recoil*(ads ? .74 : 1),-1.5,1.5);
      a.yaw+=w.recoil*.42*sin(a.burst*1.38+.45);
      // Piecewise parabolic trajectory with the same drop for every shooter.
      let p=from;
      for(let i=0;i<w.range;i+=20){
        const step=min(20,w.range-i);
        const dy=d.y-4.905*(2*i+step)/(w.speed*w.speed);
        const l=hypot(d.x,dy,d.z),v={x:d.x/l,y:dy/l,z:d.z/l};
        hit=trace(a,p,v,step*l);
        to=point(p,v,hit.distance);
        if(hit.obj || hit.distance<step*l-.001) break;
        p=to;
      }
    }
    const head=hit.kind==='actor' && !wild(hit.obj) && to.y>=hit.obj.y+eye(hit.obj)-.19;
    let dealt=false;
    if(hit.kind==='actor' || hit.kind==='building'){
      a.protection=0;
      const amount=w.damage*(head?2:1)*(hit.kind==='building'&&!w.mag?1.6:1);
      dealt=damage(hit.obj,amount,a,head);
    }
    emit({type:'shot',a,weapon:key,from,to,hit:dealt,head});
    return true;
  }
  function capture(flag,source){
    const loser=faction(flag.faction), winner=faction(source?.faction);
    if(!loser) return;
    if(loser.flag===flag.id) loser.flag=buildings.find(b=>b.type==='flag' && b.faction===loser.id)?.id || null;
    notify(loser.id,'Flag destroyed • Territory lost');
    if(!winner || winner===loser) return;
    winner.captures++;
    for(const b of buildings){
      if(b.faction===loser.id && distance(flag,b)<radius){
        b.faction=winner.id; b.owner=source.owner||source.id;
      }
    }
    for(const k in loser.storage){
      winner.storage[k]+=loser.storage[k]; loser.storage[k]=0;
    }
    if(!winner.flag) winner.flag=flag.id;
    flag.faction=winner.id; flag.hp=flag.maxHp; flag.owner=source.owner||source.id; flag.created=time;
    buildings.push(flag);
    notify(winner.id,'Claim captured from '+loser.name);
  }
  function damage(v,amount,source,head=false){
    if(!v.hp || source && friendly(v,source)) return false;
    if(!v.type){
      if(source && time<v.protection){
        if(!source.type && !source.bot && !(source.shieldNotice>time)){
          source.shieldNotice=time+2;
          message(source,v.name+' has spawn protection • '+Math.ceil(v.protection-time)+'s');
        }
        return false;
      }
      amount*=1-armor[v.armor].defense;
      v.hurt=time; v.attacker=source?.owner || source?.id || null;
    }
    amount=max(1,Math.round(amount));
    v.hp=max(0,v.hp-amount);
    emit({type:'hurt',a:v,amount,source,head});
    if(v.hp) return true;
    if(v.kind){ fell(v,source); return true; }
    if(v.type){
      buildings.splice(buildings.indexOf(v),1);
      if(v.type==='flag') capture(v,source);
      if(v.type==='mine' || v.type==='copter') emit({type:'explode',b:v});
      if(v.type==='copter'){
        const pilot=actors.find(a=>a.ride===v.id);
        if(pilot){ pilot.ride=null; pilot.grounded=false; damage(pilot,60,source); }
      }
    }else{
      v.deaths++; v.respawn=time+5; v.ride=null; v.reloading=0;
      const killer=source?.type?actor(source.owner):source;
      if(killer) killer.kills++;
      const l={id:nextId++,x:v.x,y:max(0,world.height(v.x,v.z)),z:v.z,inv:v.inv,guns:v.guns,
        armor:v.armor,ammo:v.ammo,meds:v.meds,fuel:v.fuel,until:time+240};
      loot.push(l);
      emit({type:'kill',a:v,source});
      if(!v.bot) emit({type:'death',a:v,source});
    }
    return true;
  }
  // Wildlife and raiders leave a bag and are gone. Spawning is up to the wilds.
  function fell(v,source){
    const beast=wild(v), killer=source?.type?actor(source.owner):source;
    v.deaths++; v.reloading=0;
    if(killer?.stats){
      if(beast) killer.stats.hunted++;
      else { killer.kills++; killer.stats.raiders++; }
    }
    loot.push({id:nextId++,x:v.x,y:max(0,world.height(v.x,v.z)),z:v.z,inv:v.inv,guns:v.guns,armor:v.armor,
      ammo:v.ammo,meds:v.meds,fuel:0,food:beast?beast.food:v.food,game:beast?v.kind:undefined,until:time+180});
    emit({type:'kill',a:v,source});
  }
  function interact(a){
    if(!a.hp) return false;
    const ride=building(a.ride);
    if(ride){
      const y=world.height(a.x,a.z);
      if(ride.fuel>0 && a.y>max(0,y)+2.4) return message(a,'Land first to dismount');
      for(let i=0;i<12;i++){
        const angle=a.yaw+i*PI/6,x=a.x+cos(angle)*2.8,z=a.z-sin(angle)*2.8;
        if(!blocked(x,z,.34,world.height(x,z))){
          a.ride=null; a.x=x; a.z=z; a.grounded=false; return true;
        }
      }
      return message(a,'No room to dismount');
    }
    const hit=target(a,4.5);
    if(hit?.obj.kind==='trader'){ emit({type:'trade',a,b:hit.obj}); return true; }
    if(hit?.kind==='loot'){
      const l=hit.obj;
      for(const k in l.inv) a.inv[k]+=l.inv[k];
      for(const k in l.guns){
        if(Object.hasOwn(a.guns,k)) a.ammo+=l.guns[k];
        else a.guns[k]=l.guns[k];
      }
      a.ammo+=l.ammo; a.meds+=l.meds; a.fuel+=l.fuel; a.food+=l.food||0; a.armor=max(a.armor,l.armor);
      loot.splice(loot.indexOf(l),1);
      if(l.site) restock[l.site]=time+360;
      const items={...l.inv,ammo:l.ammo,meds:l.meds,fuel:l.fuel,food:l.food||0};
      for(const k in l.guns) items[k]=1;
      if(l.armor) items['armor'+l.armor]=1;
      emit({type:'pickup',a,items,site:l.site}); return true;
    }
    if(hit?.kind==='node'){
      if(hit.distance>weapons.axe.range) return message(a,'Move closer to gather');
      equip(a,'axe'); return attack(a);
    }
    if(hit?.kind!=='building') return false;
    const b=hit.obj;
    if(!friendly(a,b)) return message(a,'Access denied');
    switch(b.type){
      case 'gate': case 'door':
        if(b.open && actors.some(n=>n.hp && abs(n.y-b.y)<2 && intersects(b,n.x,n.z,.33)))
          return message(a,'Doorway occupied');
        b.open=!b.open; return true;
      case 'tower':
        a.x=b.x; a.z=b.z; a.y=b.y+3.6; a.vy=0; a.grounded=true; return true;
      case 'copter':
        if(actors.some(n=>n.ride===b.id)) return message(a,'Already piloted');
        if(a.fuel){ b.fuel+=a.fuel*30; a.fuel=0; }
        if(!b.fuel) return message(a,'Craft fuel first');
        a.ride=b.id; a.x=b.x; a.z=b.z; a.y=b.y; a.yaw=b.yaw; a.vy=0; a.crouch=false;
        message(a,'Space to rise • Ctrl to land • E to exit'); return true;
      case 'flag': case 'chest':
        if(!b.faction || b.faction!==a.faction) return false;
        emit({type:'storage',a,b}); return true;
      case 'bench':
        unlock(a,b);
        message(a,'Workbench tier '+b.tier); return true;
    }
    return false;
  }
  function defense(b){
    const gun=b.type==='turret', mine=b.type==='mine';
    if(!gun && !mine && b.type!=='spikes') return;
    if(b.nextFire>time) return;
    b.nextFire=time+.15;
    for(const a of actors){
      if(!a.hp || friendly(a,b) || a.protection>time || gun && (a.kind==='deer' || a.kind==='boar')) continue;
      const d=distance(a,b);
      if(gun){
        if(d>28 || !visible(b,a)) continue;
        b.nextFire=time+.67;
        b.yaw=Math.atan2(b.x-a.x,b.z-a.z);
        const from=origin(b),to={x:a.x,y:a.y+1,z:a.z};
        const hit=random()<.78-d*.012;
        if(hit) damage(a,17,b,false); else to.x+=1;
        emit({type:'shot',a:b,weapon:'rifle',from,to,hit,head:false});
      }else{
        if(abs(a.y-b.y)>1.3 || !intersects(b,a.x,a.z,mine ? .85 : .32)) continue;
        if(mine){
          damage(b,b.hp,null);
          for(const n of actors) if(hypot(n.x-b.x,n.y-b.y,n.z-b.z)<3) damage(n,85,b,false);
        }else { b.nextFire=time+.75; damage(a,25,b,false); }
      }
      break;
    }
  }
  function respawnPoint(a){
    const flag=building(faction(a.faction)?.flag);
    if(flag){
      for(let j=0;j<12;j++){
        const angle=j*PI/6;
        const x=flag.x+3*sin(angle),z=flag.z+3*cos(angle),y=world.height(x,z);
        if(y>0 && !blocked(x,z,.4,y)) return {x,z};
      }
    }
    // Prefer a site no survivor can watch, so nobody pops into view.
    let spare=null;
    for(let j=0;j<14;j++){
      const p=world.safeSpawn(j<10?(a.id+a.deaths+j)%10:a.id%50+j);
      if(blocked(p.x,p.z,.4,p.y)) continue;
      if(!a.bot || !actors.some(n=>!n.bot && n.hp && distance(n,p)<75)) return p;
      spare=spare||p;
    }
    if(spare) return spare;
    return world.spawn;
  }
  function tick(dt){
    time+=dt;
    for(let i=actors.length-1;i>=0;i--) if(actors[i].kind && !actors[i].hp) actors.splice(i,1);
    if(time>=warmAt){
      warmAt=time+1;
      for(const b of buildings) if(b.type==='campfire')
        for(const a of actors) if(!wild(a) && a.hp && a.hp<a.maxHp && a.hurt<time-4 &&
          distance(a,b)<5 && abs(a.y-b.y)<3) a.hp=min(a.maxHp,a.hp+2);
    }
    for(const a of actors){
      if(!a.hp){
        if(a.respawn<=time){
          reset(a,respawnPoint(a)); emit({type:'respawn',a});
        }
        continue;
      }
      if(a.reloading && a.reloading<=time){
        const n=min(a.ammo,weapons[a.weapon].mag-a.guns[a.weapon]);
        a.guns[a.weapon]+=n; a.ammo-=n; a.reloading=0;
      }
      if(a.ride){
        const b=building(a.ride);
        if(b) b.fuel=max(0,b.fuel-dt); else a.ride=null;
      }
    }
    for(let i=buildings.length-1;i>=0;i--) defense(buildings[i]);
    for(let i=loot.length-1;i>=0;i--) if(!loot[i].site && loot[i].until<time) loot.splice(i,1);
    if(time>=nextRestock) supplyCaches();
    for(const [id,timer] of depleted){
      if(timer.until>time) continue;
      const node=world.nodes[id];
      if(!node.left && (actors.some(a=>distance(a,node)<node.r+1) ||
        buildings.some(b=>intersects(b,node.x,node.z,node.r)))) timer.until=time+10;
      else { node.left=node.max; depleted.delete(id); }
    }
    bots.tick(dt);
  }
  const sim={
    player,actors,buildings,factions,loot,weapons,recipes,parts,armor,radius,dormant:[],
    species,offers,shots,restock,dayLength,holding,
    actor,building,faction,friendly,claim,score,spawn,despawn,rename,found,invite,accept,promote,order,
    leave,chat,diplomacy,transfer,equip,craft,heal,blocked,canBuild,build,upgradeCost,upgrade,
    eye,move,target,visible,reload,gather,attack,interact,tick,save,eat,trade,bite,say,banner,
    get hour(){ return (8+time*24/dayLength)%24; },
    get day(){ return 1+Math.floor((8+time*24/dayLength)/24); },
    get night(){ const h=sim.hour; return h<5.6 || h>20; },
    get time(){ return time; }, set time(t){ time=t; }
  };
  const bots=window.createBots(sim,world);
  if(!saved){ bots.start(); supplyCaches(); }
  return sim;
};
