/* NPCs issue the same movement and action requests as a connected player.
   All decisions and cooldowns use simulation time. Only IDs go into save data. */
window.createBots = function createBots(sim, world) {
  const {random, abs, min, max, floor, hypot, sin, cos, atan2, PI} = Math;
  const between = (a,b) => a+(b-a)*random();
  const angle = x => atan2(sin(x),cos(x));
  const distance = (a,b) => hypot(a.x-b.x,a.z-b.z);
  const resources = ['wood','stone','metal','scrap'];
  const names = ['Pike','Lark','Sunny','Nox','Ferry','Bishop','Mint','Rowan',
    'Quartz','Kodiak','Fox','Moss','Tundra','Kit','Echo','Sparrow','Diesel','Reed','Kite','Rune'];
  const clans = ['Grey Wolves','Copper Union','The Foresters','Iron Tide','Highland Watch'];
  const colors = ['#cc6648','#e89635','#52ae71','#478dce','#a877c5'];
  const camp = [3,4,6,7,8];
  const slotClan = slot => slot<5 ? -1 : floor((slot-5)/3);
  const alive = a => a && !a.respawn && a.hp>0;
  const flagOf = a => sim.building(sim.faction(a.faction)?.flag);
  let countAt = 0, nextRaid = 0;
  for(const a of sim.actors) nextRaid=max(nextRaid,a.ai?.ceasefire||0);

  function nearby(p,r) {
    for(let n=0;n<18;n++) {
      const t=random()*PI*2, d=between(r*.45,r), x=p.x+d*sin(t), z=p.z+d*cos(t);
      const y=world.height(x,z);
      if(y>1 && abs(y-p.y)<5 && !sim.blocked(x,z,.52,y)) return {x,y,z};
    }
    return {x:p.x,y:p.y,z:p.z};
  }
  function reset(a,slot) {
    const now=sim.time;
    a.ai={slot,clan:slotClan(slot),home:{x:a.x,y:a.y,z:a.z},deaths:a.deaths,
      think:now+random()*.25,step:0,aimAt:0,burst:0,pause:0,healAt:0,raidAt:now+between(335,590),
      avoid:0,rest:0,retreat:0,stuck:0,scan:0,side:random()<.5?-1:1,
      precision:between(.021,.034),foundAt:now+between(30,52),nextDeposit:now+30};
  }
  function population() {
    const bots=sim.actors.filter(a=>a.bot && !a.kind), humans=sim.actors.filter(a=>!a.bot);
    const desired=min(names.length,max(0,names.length+1-humans.length));
    let remove=bots.length-desired;
    for(const a of bots.slice().reverse()) {
      if(remove<=0) break;
      if(sim.faction(a.faction)?.human) continue;
      sim.despawn(a);
      remove--;
    }
    for(let i=bots.length;i<desired;i++){
      const slot=names.findIndex((_,s)=>!sim.actors.some(a=>a.bot&&!a.kind&&a.ai?.slot===s));
      if(slot<0) break;
      const clan=slotClan(slot);
      let p;
      if(slot===0) {
        p={x:2.7,z:-12,y:world.height(2.7,-12)};
        if(p.y<1 || sim.blocked(p.x,p.z,.52,p.y)) p=nearby(p,4);
      } else if(clan<0) p=world.safeSpawn([0,0,1,2,5][slot]);
      else p=nearby(world.safeSpawn(camp[clan]),10);
      // Replacements arrive out of sight. The opening population may be anywhere.
      if(slot && sim.time>10) for(let k=0;k<12 && humans.some(h=>distance(h,p)<80);k++) p=world.safeSpawn(10+floor(random()*50));
      const a=sim.spawn(names[slot],p);
      reset(a,slot);
      a.yaw=slot===0?2.6:random()*PI*2;
      if(slot===0) a.ai.think=sim.time+3;
    }
    countAt=sim.time+4;
  }

  // Five three-person crews. Independent survivors stay available for recruitment.
  function organize(a) {
    const ai=a.ai;
    if(ai.clan<0 || ai.foundAt>sim.time || a.faction) return;
    ai.foundAt=sim.time+12;
    const group=sim.actors.filter(o=>o.bot && o.ai?.clan===ai.clan && alive(o));
    const crew=group.find(o=>o.faction && o.rank==='Leader');
    if(crew) { sim.invite(crew,a); return; }
    if(group.find(o=>!o.faction)!==a) return;
    if(!sim.found(a,clans[ai.clan],colors[ai.clan])) return;
    for(const o of group) if(o!==a && !o.faction) sim.invite(a,o);
  }

  function goal(a,p,stop=2.5,sprint=false) {
    a.ai.goal={x:p.x,z:p.z,stop,sprint};
  }
  function look(a,p,height=1) {
    a.ai.yaw=atan2(a.x-p.x,a.z-p.z);
    a.ai.pitch=atan2((p.y??world.height(p.x,p.z))+height-a.y-sim.eye(a),distance(a,p));
  }

  // Bounded A* over a local grid. It runs only after steering stalls, and at most a
  // few times per second for the whole population. The best partial route is kept.
  let nextRoute=0;
  function route(a,g) {
    const size=1.25, far=distance(a,g), reach=min(1,30/(far||1));
    const tx=Math.round((g.x-a.x)*reach/size), tz=Math.round((g.z-a.z)*reach/size);
    const seen=new Map(), heap=[];
    const guess=(i,j)=>hypot(i-tx,j-tz);
    function push(n) {
      let i=heap.push(n)-1;
      while(i) {const p=(i-1)>>1;if(heap[p].f<=n.f) break;heap[i]=heap[p];i=p;}
      heap[i]=n;
    }
    function pop() {
      const top=heap[0], n=heap.pop();
      if(heap.length) {
        let i=0;
        for(;;) {
          let c=i*2+1;
          if(c>=heap.length) break;
          if(c+1<heap.length && heap[c+1].f<heap[c].f) c++;
          if(heap[c].f>=n.f) break;
          heap[i]=heap[c]; i=c;
        }
        heap[i]=n;
      }
      return top;
    }
    const start={i:0,j:0,y:a.y,g:0,f:guess(0,0),from:null};
    let best=start,count=0;
    push(start); seen.set(0,start);
    while(heap.length && count++<760) {
      const n=pop();
      if(n.closed) continue;
      n.closed=true;
      if(guess(n.i,n.j)<guess(best.i,best.j)) best=n;
      if(guess(n.i,n.j)<1.5) break;
      for(let di=-1;di<=1;di++) for(let dj=-1;dj<=1;dj++) {
        if(!di && !dj) continue;
        const i=n.i+di,j=n.j+dj;
        if(abs(i)>34 || abs(j)>34) continue;
        const key=i*1000+j, old=seen.get(key), x=a.x+i*size,z=a.z+j*size,y=world.height(x,z);
        const cost=n.g+hypot(di,dj)+max(0,y-n.y)*.6+(y<-.3?3:0);
        if(old && (old.closed || old.g<=cost)) continue;
        if(y-n.y>1.5*hypot(di,dj) || sim.blocked(x,z,.4,y)) continue;
        if(di && dj && (sim.blocked(x,z-dj*size,.34,y) || sim.blocked(x-di*size,z,.34,y))) continue;
        const next={i,j,y,g:cost,f:cost+guess(i,j)*1.15,from:n};
        seen.set(key,next); push(next);
      }
    }
    const path=[];
    for(let n=best;n.from;n=n.from) path.unshift({x:a.x+n.i*size,z:a.z+n.j*size});
    return path.length>1?path:null;
  }
  // Residents use their own doors and shut them again behind them.
  function doors(a) {
    const b=sim.buildings.find(b=>(b.type==='door'||b.type==='gate') && !b.open && b.faction && b.faction===a.faction && distance(a,b)<3.4);
    if(b) {b.open=true;b.shutAt=sim.time+4;}
  }

  // Steering samples short arcs ahead, holding the chosen side while skirting walls.
  function steer(a,dt) {
    const ai=a.ai, g=ai.goal, now=sim.time;
    const walking=g && distance(a,g)>g.stop;
    let to=g;
    if(ai.path) {
      if(!walking || ai.pathEnd<now || distance(ai.pathGoal,g)>7) ai.path=null;
      else {
        while(ai.path.length && distance(a,ai.path[0])<.8) ai.path.shift();
        if(ai.path.length) to=ai.path[0]; else ai.path=null;
      }
    }
    if(walking && a.pose) a.pose=null;
    let forward=0,right=0,jump=false;
    if(walking) {
      if(now>=ai.step) {
        ai.step=now+.115;
        const direct=atan2(a.x-to.x,a.z-to.z);
        let dir=direct;
        for(const offset of [0,.63,-.63,1.18,-1.18,1.72,-1.72,2.28,-2.28,PI]){
          dir=direct+offset*ai.side;
          const x=a.x-1.18*sin(dir), z=a.z-1.18*cos(dir);
          const y=world.height(x,z);
          if(y-a.y>1.55 || sim.blocked(x,z,.42,y)) continue;
          if(offset<0) ai.side*=-1;
          break;
        }
        if(now>=ai.scan) {
          ai.scan=now+1.8;
          ai.stuck=ai.last && distance(a,ai.last)<1.6 ? ai.stuck+1:0;
          ai.last={x:a.x,z:a.z};
          if(ai.stuck) {
            jump=true; ai.side*=-1;
            doors(a);
            if(!ai.path && nextRoute<=now) {
              nextRoute=now+.12;
              ai.path=route(a,g); ai.pathGoal={x:g.x,z:g.z}; ai.pathEnd=now+14;
              if(ai.path) ai.stuck=0;
            }
          }
          if(ai.stuck>=2) {
            ai.avoid=now+6;
            ai.detour=nearby(a,14);
            ai.skip=ai.node;
            ai.node=null;
            ai.stuck=0; ai.path=null;
          }
        }
        ai.dir=dir;
      }
      const diff=ai.dir-a.yaw;
      forward=cos(diff);
      right=-sin(diff);
      if(!ai.target && !ai.prey) { ai.yaw=ai.dir; ai.pitch=0; }
    } else ai.last=null;
    if(ai.yaw!==undefined) {
      const t=min(1,dt*8);
      a.yaw+=angle(ai.yaw-a.yaw)*t;
      a.pitch+=(ai.pitch-a.pitch)*t;
    }
    sim.move(a,forward,right,jump,!!g?.sprint,!!ai.duck && !!ai.target && !walking,dt);
  }

  function gun(a) {
    return ['rifle','smg','bolt','pistol'].find(w=>a.guns[w]>0 || (a.guns[w]===0 && a.ammo));
  }
  function support(a) {
    if(a.reloading) return;
    if(a.hp<68 && sim.time>=a.ai.healAt){
      if(!a.meds) sim.craft(a,'med');
      if(a.meds && sim.heal(a)) a.ai.healAt=sim.time+6;
    }
    if(a.food && a.hp<82 && a.hurt<sim.time-3) sim.eat(a);
    if(!a.ammo && Object.keys(a.guns).length) sim.craft(a,'ammo');
  }
  function threat(a) {
    const ai=a.ai, now=sim.time, f=sim.faction(a.faction), base=flagOf(a);
    let best=11,target=null;
    for(const o of sim.actors) {
      if(a===o || !alive(o) || sim.friendly(a,o) || o.protection>now || o.kind==='deer') continue;
      const wild=o.kind==='raider' || o.kind==='wolf';
      if(o.kind==='boar' && !(a.attacker===o.id && a.hurt>now-7)) continue;
      const d=distance(a,o);
      if(d>58 || (!gun(a) && d>11)) continue;
      let revenge=a.attacker===o.id && a.hurt>now-7;
      // Crewmates answer each other's calls for help.
      if(!revenge && f && d<42) revenge=sim.actors.some(n=>n!==a && n.faction===f.id && n.hp && n.attacker===o.id && n.hurt>now-5);
      const ordered=a.order==='attack' || ai.raid===o.faction && o.faction;
      if(!revenge) {
        if(ai.rest>now && ai.ignore===o.id) continue;
        if(!o.bot && (distance(o,world.spawn)<52 || !o.faction && o.weapon==='axe')) continue;
        if(!a.faction && !ordered && !wild) continue;
        if(!o.faction && !ordered && d>(o.kind==='wolf'?20:wild?38:14)) continue;
      }
      // Judge conspicuous equipment, never an opponent's private inventory.
      const danger=o.weapon!=='axe' || wild;
      const loot=o.armor*2 + (sim.loot.some(l=>distance(l,o)<5)?7:0);
      const score= (revenge?80:0)+(ordered?55:0)+(f?.wars.includes(o.faction)?35:0)
        +(base && distance(o,base)<sim.radius?26:0)+(ai.target===o.id?16:0)
        +(danger?14:3)+loot-d*.48;
      if(score>best && sim.visible(a,o)){target=o;best=score;}
    }
    return target;
  }
  function disengage(a) {
    const ai=a.ai;
    ai.ignore=ai.target;
    ai.rest=sim.time+between(24,55);
    ai.target=null;
  }
  function shelter(a,o) {
    let best=null,score=Infinity;
    for(let i=0;i<12;i++) {
      const t=random()*PI*2,d=between(2.5,9),x=a.x+d*sin(t),z=a.z+d*cos(t),y=world.height(x,z);
      if(y<.4 || abs(y-a.y)>3 || sim.blocked(x,z,.5,y)) continue;
      const ex=x-o.x,ey=y+1.2-o.y-sim.eye(o),ez=z-o.z,l=hypot(ex,ey,ez);
      if(l<5 || world.ray(o.x,o.y+sim.eye(o),o.z,ex/l,ey/l,ez/l,l)>l-.6) continue;
      if(d<score) {score=d;best={x,z};}
    }
    return best;
  }
  function engage(a,o,building=false) {
    const ai=a.ai,now=sim.time,d=distance(a,o);
    if(ai.target!==o.id || ai.breach!==building) {
      ai.target=o.id;
      ai.breach=building;
      ai.aimAt=now;
      ai.pause=now+between(.4,.95);
      ai.end=now+between(9,16);
      ai.burst=0;
    }
    if(!building && ai.end<=now){disengage(a);return;}
    const weapon=gun(a)||'axe';
    if(a.weapon!==weapon && !a.reloading) sim.equip(a,weapon);
    if(weapon!=='axe' && !a.guns[weapon] && !a.reloading) sim.reload(a);
    const preferred=weapon==='axe'?2:weapon==='bolt'?32:weapon==='smg'?11:17;
    if(d>preferred || building) goal(a,o,building?min(preferred,6):preferred-.4,d>preferred+4);
    // Break line of sight to reload or when hit, then peek out again.
    if(!building && weapon!=='axe' && (a.reloading || a.hurt>now-1.2) && now>=(ai.coverAt||0)) {
      ai.coverAt=now+between(4,7);
      ai.hide=shelter(a,o);
      ai.hideEnd=now+between(1.8,3);
    }
    if(ai.hide && ai.hideEnd>now && !building) {goal(a,ai.hide,.7,true);return;}
    ai.hide=null;
    if(d>14 && now>=(ai.duckAt||0)) {ai.duckAt=now+between(2,5);ai.duck=random()<.45;}
    else if(d<=14) ai.duck=false;
    if(d>preferred || building) return;
    if(now>=(ai.strafeAt||0)) {
      ai.strafeAt=now+between(1,2.4);
      const v=atan2(a.x-o.x,a.z-o.z)+between(-1.25,1.25);
      ai.strafe={x:a.x+4*sin(v),z:a.z+4*cos(v)};
    } else if(ai.strafe) goal(a,ai.strafe,.9);
  }
  function fire(a) {
    const ai=a.ai,now=sim.time;
    const o=ai.breach ? sim.building(ai.target) : sim.actor(ai.target);
    if(!o || o.hp<=0 || sim.friendly(a,o) || ai.hide) return;
    const d=distance(a,o);
    // Perception lags movement. Errors persist for several frames and through recoil.
    if(now>=ai.aimAt) {
      ai.aimAt=now+between(.13,.31);
      look(a,o,ai.breach?min(1.65,sim.parts[o.type].h*.55):sim.species[o.kind]?sim.species[o.kind].h*.6:o.crouch?.75:1.08);
      const blur=ai.precision+.22/max(4,d);
      ai.yaw+=between(-blur,blur);
      ai.pitch+=between(-blur,blur)*.82;
    }
    if(now<ai.pause || now<a.nextFire || a.reloading ||
       abs(angle(ai.yaw-a.yaw))>.105 || abs(ai.pitch-a.pitch)>.15 ||
       d>sim.weapons[a.weapon].range+.4) return;
    if(sim.attack(a,true) && --ai.burst<=0) {
      ai.burst=sim.weapons[a.weapon].auto ? 2+floor(random()*3):1;
      ai.pause=now+between(.32,.7);
    }
  }

  function harvest(a,need) {
    const ai=a.ai;
    let node=world.nodes[ai.node];
    if(!node?.left || !need.includes(node.type)) {
      node=null;
      let best=Infinity;
      for(const n of world.nodes) {
        if(!n.left || n.id===ai.skip || !need.includes(n.type) || n.x*n.x+n.z*n.z<36) continue;
        const cost=(n.x-a.x)**2+(n.z-a.z)**2+1.7*(n.y-a.y)**2;
        if(cost<best){best=cost;node=n;}
      }
      ai.node=node?.id;
      ai.failed=0;
      if(!node){ai.skip=null; return;}
    }
    if(distance(a,node)>2.8+node.r || abs(node.y-a.y)>3) {
      goal(a,node,1.8+node.r,distance(a,node)>20);
    } else {
      if(a.weapon!=='axe') sim.equip(a,'axe');
      look(a,node,node.type==='wood'?1.2:.5);
      if(sim.gather(a,node)) ai.failed=0;
      else if(a.nextFire<=sim.time) {
        goal(a,node,.7+node.r);
        // Another survivor or a prop can be in the way even at close range.
        ai.failed=(ai.failed||0)+1;
        if(ai.failed>=4) { ai.skip=node.id; ai.node=null; }
      }
    }
  }

  function gatherForCrew(a,f) {
    const ai=a.ai;
    const total=resources.reduce((v,k)=>v+a.inv[k],0);
    if(total>=25 || (total && ai.nextDeposit<sim.time)){
      const base=flagOf(a);
      if(!base){patrol(a,sim.actor(a.commander)||ai.home);return;}
      if(distance(a,base)>5){goal(a,base,3.5,true);return;}
      for(const k of resources) if(a.inv[k]) sim.transfer(a,k,a.inv[k]);
      ai.nextDeposit=sim.time+25;
    }
    const low=min(...resources.map(k=>f.storage[k]));
    harvest(a,resources.filter(k=>f.storage[k]<low+14));
  }

  function scavenge(a) {
    const ai=a.ai;
    if(ai.lootAt>sim.time) return false;
    const bag=sim.loot.find(l=>(distance(a,l)<9 || l.game && distance(a,l)<50) && distance(world.spawn,l)>30);
    if(!bag) return false;
    if(ai.loot!==bag.id){ai.loot=bag.id;ai.searchUntil=sim.time+(distance(a,bag)>9?14:4);}
    if(sim.time>=ai.searchUntil){ai.lootAt=sim.time+22;ai.loot=null;return false;}
    if(distance(a,bag)>2.8) goal(a,bag,2);
    else {
      look(a,bag,.4);
      if(sim.target(a,4.5)?.kind==='loot') sim.interact(a);
    }
    return true;
  }

  // Each crew member takes a section of the settlement. Locations are suggestions
  // only. Hills, players, existing structures and trees can prevent placement.
  const layout = [
    ['bench', 2.7, 1], ['chest', -2.6, 1], ['gate',0,-7],
    ['wall',-4.1,-7], ['wall',4.1,-7], ['tower',7.2,4],
    ['door',0,7], ['wall',4.1,7], ['wall',-4.1,7],
    ['spikes',-4,-9], ['mine',1,-11], ['turret',-6.5,0], ['campfire',3.4,-3.2]
  ];
  function project(a,f,base,autonomous) {
    const craft=k=>({craft:k,cost:sim.recipes[k].cost});
    const build=(k,i)=>({part:k,site:i,cost:sim.parts[k].cost});
    const upgrade=b=>({upgrade:b,cost:sim.upgradeCost(b)});
    const foreman=autonomous&&a.rank==='Leader';
    if(foreman && !base) return build('flag',-1);
    if(!a.armor) return craft('armor1');
    if(a.armor===1) return craft('armor2');
    if(autonomous && base) {
      const own=sim.buildings.filter(b=>b.faction===f.id);
      const bench=own.find(b=>b.type==='bench');
      if(foreman && !bench) return build('bench',0);
      const site=layout.findIndex(([key],i)=>i>0 && sim.parts[key].bench<=a.bench &&
        i%3===(a.ai.slot-5)%3 && !own.some(b=>b.site===i));
      if(site>=0 && site<6) return build(layout[site][0],site);
      if(foreman && bench && bench.tier<3 && a.guns.pistol!==undefined) return upgrade(bench);
      if(site>=0 && a.guns.pistol!==undefined) return build(layout[site][0],site);
    }
    if(!Object.keys(a.guns).length) return craft('pistol');
    if(a.meds<1) return craft('med');
    if(a.ammo<6) return craft('ammo');
    if(a.bench>=1 && a.armor<3) return craft('armor3');
    if(a.bench>=1 && a.guns.rifle===undefined) {
      const preferred=['rifle','smg','bolt'][a.ai.slot%3];
      if(a.bench>=sim.recipes[preferred].bench) {
        if(a.guns[preferred]===undefined) return craft(preferred);
      } else return craft('rifle');
    }
    if(a.armor<min(5,2+a.bench)) return craft('armor'+(a.armor+1));
    if(autonomous && base) {
      const b=sim.buildings.find(b=>b.faction===a.faction && b.owner===a.id &&
        ['gate','wall','tower','door'].includes(b.type) && b.tier<3 && sim.upgradeCost(b));
      if(b) return upgrade(b);
    }
    return null;
  }

  function work(a,f,base,p,autonomous) {
    const ai=a.ai;
    const need=[];
    for(const k in p.cost){
      if(a.inv[k]<p.cost[k] && autonomous && f.storage[k]) sim.transfer(a,k,a.inv[k]-p.cost[k]);
      if(a.inv[k]<p.cost[k]) need.push(k);
    }
    if(need.length){ harvest(a,need); return; }
    if(p.craft) {sim.craft(a,p.craft);return;}
    if(p.upgrade){
      if(distance(a,p.upgrade)>4) goal(a,p.upgrade,3,true);
      else sim.upgrade(a,p.upgrade);
      return;
    }
    const [,dx,dz]=layout[p.site]||['flag',0,0];
    const center=base||ai.home, dest={x:center.x+dx,z:center.z+dz};
    if(distance(a,dest)>5) {goal(a,dest,4,true);return;}
    for(let i=0;i<10;i++){
      const u=i*.52;
      const x=dest.x+between(-u,u),z=dest.z+between(-u,u);
      if(!sim.canBuild(a,p.part,x,z,0) && sim.build(a,p.part,x,z,0)) {
        const b=sim.buildings[sim.buildings.length-1];
        b.site=p.site;
        return;
      }
    }
    if(!base) ai.home=nearby(a,34);
    else if(!ai.avoid || ai.avoid<sim.time){
      ai.detour=nearby(a,7);
      ai.avoid=sim.time+1.75;
    }
  }

  function patrol(a,center) {
    const ai=a.ai;
    if(!ai.post || ai.roamAt<sim.time || distance(ai.post,center)>22) {
      ai.post=nearby(center,16);
      ai.roamAt=sim.time+between(6,16);
    }
    goal(a,ai.post,2,distance(a,center)>25);
    if(gun(a) && !a.reloading) {
      if(a.weapon!==gun(a)) sim.equip(a,gun(a));
      if(a.guns[a.weapon]<3 && a.ammo) sim.reload(a);
    }
  }

  // Small talk, night fires and hunting give survivors a life between jobs.
  const lines={
    hello:['Hey there.','Good to see a friendly face.','You new out here?','Stay sharp.','Got any scrap to spare?','Westreach treats you fair, mostly.'],
    armed:['Easy with that thing.','Mind where you point it.','Nice piece.'],
    night:['Wolves come out after dark.','Get by a fire, friend.','I hate the nights here.'],
    crew:['Ready when you are.','Base is looking good.','Say the word.','We hold this ground.'],
    hurt:['You look rough. Eat something.','You need a medkit.']
  };
  const pick=a=>a[floor(random()*a.length)];
  function greet(a) {
    const ai=a.ai, now=sim.time;
    if(ai.greetAt>now) return false;
    const h=sim.actors.find(o=>!o.bot && o.hp && distance(a,o)<7.5);
    if(!h || a.faction && a.faction!==h.faction && sim.faction(a.faction)?.wars.includes(h.faction) || !sim.visible(a,h)) return false;
    ai.greetAt=now+between(45,90);
    ai.chatEnd=now+2.6; ai.guest=h.id;
    a.pose='wave'; a.poseEnd=now+1.8;
    sim.say(a,pick(lines[h.hp<45?'hurt':a.faction && a.faction===h.faction?'crew':sim.night?'night':h.weapon!=='axe'?'armed':'hello']));
    return true;
  }
  function campfire(a,base) {
    if(!sim.night || !base || a.ai.slot%3===0) return false;
    const fire=sim.buildings.find(b=>b.type==='campfire' && b.faction===a.faction && distance(b,base)<sim.radius);
    if(!fire) return false;
    const t=a.ai.slot*2.1, seat={x:fire.x+2.1*sin(t),z:fire.z+2.1*cos(t)};
    if(distance(a,seat)>1.1) goal(a,seat,.8,distance(a,seat)>14);
    else {look(a,fire,.5);a.pose='sit';a.poseEnd=sim.time+2;}
    return true;
  }
  function hunt(a) {
    const ai=a.ai;
    if(ai.huntAt>sim.time || a.food>2 || !gun(a)) return false;
    const deer=sim.actors.find(o=>(o.kind==='deer'||o.kind==='boar') && o.hp && distance(a,o)<48 && sim.visible(a,o));
    if(!deer) return false;
    if(ai.target!==deer.id) ai.huntAt=0;
    engage(a,deer);
    if(!ai.target) ai.huntAt=sim.time+60;
    return true;
  }

  // A pair can raid an established, populated settlement. The cooldown is global
  // as well as per-crew so independent clans don't converge on the same player.
  function planRaid(a,f,base) {
    const now=sim.time;
    if(!base || a.rank!=='Leader' || a.ai.raidAt>now || nextRaid>now || !gun(a) || a.armor<3) return;
    a.ai.raidAt=now+50;
    const wing=sim.actors.find(o=>o!==a && o.bot && o.faction===f.id && !o.order && alive(o) && gun(o) && o.hp>70);
    if(!wing) return;
    let enemy,score=-Infinity;
    for(const t of sim.factions) {
      const b=sim.building(t.flag);
      if(!b || sim.friendly(a,b) || now-(b.created??b.placed??0)<240 || distance(b,world.spawn)<55) continue;
      if(t.human && !sim.actors.some(o=>!o.bot && o.faction===t.id)) continue;
      if(sim.actors.filter(o=>o.faction===t.id).length<2 || sim.buildings.filter(s=>s.faction===t.id).length<7) continue;
      const s=(f.wars.includes(t.id)?500:0)+sim.score(t)-distance(base,b)*.55;
      if(s>score) {score=s;enemy=t;}
    }
    if(!enemy) return;
    if(!f.wars.includes(enemy.id)) sim.diplomacy(a,enemy.id,'war');
    const cooldown=now+between(390,650);
    nextRaid=now+between(155,270);
    for(const o of [a,wing]) {
      Object.assign(o.ai,{raid:enemy.id,raidEnd:now+112,raidAt:cooldown,ceasefire:nextRaid});
    }
  }
  function raid(a,base) {
    const ai=a.ai;
    if(!base || sim.friendly(a,base) || ai.raidEnd<sim.time) {ai.raid=null;return false;}
    if(distance(a,base)>24) {ai.target=null;goal(a,base,12,true);}
    else {
      const obstacle=sim.buildings.find(b=>b.faction===base.faction && b.type==='turret' && distance(a,b)<25);
      engage(a,obstacle||base,true);
    }
    return true;
  }
  function orders(a,f,leader,base) {
    const ai=a.ai;
    if(a.order==='gather') gatherForCrew(a,f);
    else if(a.order==='guard') patrol(a,base||leader||ai.home);
    else if(a.order==='follow' && leader) {
      goal(a,leader,3.2,distance(a,leader)>8);
      if(distance(a,leader)<4) look(a,leader,1.5);
      if(gun(a) && !a.reloading && a.weapon!==gun(a)) sim.equip(a,gun(a));
    } else if(a.order==='attack' && leader) {
      const target=sim.target(leader,125)?.obj;
      if(target?.hp && !sim.friendly(a,target) && target.faction) ai.attack=target.faction;
      const enemy=sim.faction(ai.attack)||sim.faction(f.wars[0]);
      ai.raidEnd=sim.time+5;
      if(!raid(a,sim.building(enemy?.flag))) goal(a,leader,4,true);
    } else return false;
    return true;
  }
  function think(a) {
    const ai=a.ai,now=sim.time;
    ai.goal=null;
    ai.think=now+between(.21,.33);
    organize(a);
    const f=sim.faction(a.faction), base=flagOf(a);
    const commander=sim.actor(a.commander);
    const leader=f && (commander?.faction===f.id?commander:sim.actors.find(o=>!o.bot && o.faction===a.faction));
    const autonomous=f && !f.human && !leader;
    const old=ai.target;
    if(a.hp<=35 && a.hurt>now-4 && ai.retreat<=now) {
      ai.retreat=now+between(7,11);
      ai.raid=null;
      const hit=sim.actor(a.attacker)||sim.building(a.attacker);
      const yaw=hit?atan2(a.x-hit.x,a.z-hit.z):a.yaw;
      ai.cover={x:a.x+18*sin(yaw),z:a.z+18*cos(yaw)};
    }
    support(a);
    if(ai.retreat>now){
      if(old) disengage(a);
      goal(a,(distance(a,ai.cover)>3?ai.cover:base)||ai.home,2,true);
      return;
    }
    const enemy=threat(a);
    if(enemy) {engage(a,enemy);return;}
    const quarry=sim.actor(old);
    if(old && !ai.breach && !(quarry?.hp && sim.species[quarry.kind])) disengage(a);
    if(ai.avoid>now){ai.target=null;goal(a,ai.detour,2,true);return;}
    if(a.pose && a.poseEnd<now) a.pose=null;
    if(greet(a) || ai.chatEnd>now) {
      const h=sim.actor(ai.guest);
      if(h) look(a,h,1.5);
      ai.target=null; return;
    }
    if(f?.human && !leader){ai.target=null;patrol(a,base||ai.home);return;}
    if(f && a.order){
      if(a.order!=='attack') ai.target=null;
      if(orders(a,f,leader,base)) return;
    }
    if(autonomous) {
      planRaid(a,f,base);
      if(ai.raid && raid(a,sim.building(sim.faction(ai.raid)?.flag))) return;
    }
    if(hunt(a)) return;
    ai.target=null;
    if(scavenge(a)) return;
    if(autonomous && campfire(a,base)) return;
    const p=project(a,f,base,autonomous);
    if(p) work(a,f,base,p,autonomous);
    else if(autonomous && ai.slot%3===1 && min(...Object.values(f.storage))<42) gatherForCrew(a,f);
    else patrol(a,base||ai.home);
  }
  function tick(dt) {
    if(sim.time>=countAt) population();
    wilds.tick(dt);
    for(const b of sim.buildings) if(b.shutAt && b.shutAt<sim.time) {
      if(sim.actors.some(n=>n.hp && distance(n,b)<2.4)) b.shutAt=sim.time+1;
      else {b.open=false;b.shutAt=0;}
    }
    for(const a of sim.actors){
      if(!a.bot || a.kind || !alive(a)) continue;
      if(!a.ai || a.deaths!==a.ai.deaths) reset(a,a.ai?.slot??names.indexOf(a.name));
      if(sim.time>=a.ai.think) think(a);
      steer(a,dt);
      if(a.ai.target) fire(a);
    }
  }
  const wilds=window.createWilds(sim,world,{between,distance,alive,goal,look,steer,engage,fire,support,gun,angle});
  return {start:population,tick,wilds};
};
