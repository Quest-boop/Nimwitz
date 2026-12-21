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
    const bots=sim.actors.filter(a=>a.bot);
    const desired=min(names.length,max(0,names.length+1-(sim.actors.length-bots.length)));
    let remove=bots.length-desired;
    for(const a of bots.slice().reverse()) {
      if(remove<=0) break;
      if(sim.faction(a.faction)?.human) continue;
      sim.despawn(a);
      remove--;
    }
    for(let i=bots.length;i<desired;i++){
      const slot=names.findIndex((_,s)=>!sim.actors.some(a=>a.bot&&a.ai?.slot===s));
      if(slot<0) break;
      const clan=slotClan(slot);
      let p;
      if(slot===0) {
        p={x:2.7,z:-12,y:world.height(2.7,-12)};
        if(p.y<1 || sim.blocked(p.x,p.z,.52,p.y)) p=nearby(p,4);
      } else if(clan<0) p=world.safeSpawn([0,0,1,2,5][slot]);
      else p=nearby(world.safeSpawn(camp[clan]),10);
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
    a.ai.pitch=atan2(p.y+height-a.y-sim.eye(a),distance(a,p));
  }

  // Steering samples short arcs ahead, holding the chosen side while skirting walls.
  function steer(a,dt) {
    const ai=a.ai, g=ai.goal, now=sim.time;
    const walking=g && distance(a,g)>g.stop;
    let forward=0,right=0,jump=false;
    if(walking) {
      if(now>=ai.step) {
        ai.step=now+.115;
        const direct=atan2(a.x-g.x,a.z-g.z);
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
          if(ai.stuck) { jump=true; ai.side*=-1; }
          if(ai.stuck>=2) {
            ai.avoid=now+6;
            ai.detour=nearby(a,14);
            ai.skip=ai.node;
            ai.node=null;
            ai.stuck=0;
          }
        }
        ai.dir=dir;
      }
      const diff=ai.dir-a.yaw;
      forward=cos(diff);
      right=-sin(diff);
      if(!ai.target) { ai.yaw=ai.dir; ai.pitch=0; }
    } else ai.last=null;
    if(ai.yaw!==undefined) {
      const t=min(1,dt*8);
      a.yaw+=angle(ai.yaw-a.yaw)*t;
      a.pitch+=(ai.pitch-a.pitch)*t;
    }
    sim.move(a,forward,right,jump,!!g?.sprint,false,dt);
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
    if(!a.ammo && Object.keys(a.guns).length) sim.craft(a,'ammo');
  }
  function threat(a) {
    const ai=a.ai, now=sim.time, f=sim.faction(a.faction), base=flagOf(a);
    let best=11,target=null;
    for(const o of sim.actors) {
      if(a===o || !alive(o) || sim.friendly(a,o) || o.protection>now) continue;
      const d=distance(a,o);
      if(d>58 || (!gun(a) && d>11)) continue;
      const revenge=a.attacker===o.id && a.hurt>now-7;
      const ordered=a.order==='attack' || ai.raid===o.faction && o.faction;
      if(!revenge) {
        if(ai.rest>now && ai.ignore===o.id) continue;
        if(!o.bot && (distance(o,world.spawn)<52 || !o.faction && o.weapon==='axe')) continue;
        if(!a.faction && !ordered) continue;
        if(!o.faction && !ordered && d>14) continue;
      }
      // Judge conspicuous equipment, never an opponent's private inventory.
      const danger=o.weapon!=='axe';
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
    else if(now>=(ai.strafeAt||0)) {
      ai.strafeAt=now+between(1,2.4);
      const v=atan2(a.x-o.x,a.z-o.z)+between(-1.25,1.25);
      ai.strafe={x:a.x+4*sin(v),z:a.z+4*cos(v)};
    } else if(ai.strafe) goal(a,ai.strafe,.9);
  }
  function fire(a) {
    const ai=a.ai,now=sim.time;
    const o=ai.breach ? sim.building(ai.target) : sim.actor(ai.target);
    if(!o || o.hp<=0 || sim.friendly(a,o)) return;
    const d=distance(a,o);
    // Perception lags movement. Errors persist for several frames and through recoil.
    if(now>=ai.aimAt) {
      ai.aimAt=now+between(.13,.31);
      look(a,o,ai.breach?min(1.65,sim.parts[o.type].h*.55):1.08);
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
    const bag=sim.loot.find(l=>distance(a,l)<9 && distance(world.spawn,l)>30);
    if(!bag) return false;
    if(ai.loot!==bag.id){ai.loot=bag.id;ai.searchUntil=sim.time+4;}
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
    ['spikes',-4,-9], ['mine',1,-11], ['turret',-6.5,0]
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
    if(old && !ai.breach) disengage(a);
    if(ai.avoid>now){ai.target=null;goal(a,ai.detour,2,true);return;}
    if(f?.human && !leader){ai.target=null;patrol(a,base||ai.home);return;}
    if(f && a.order){
      if(a.order!=='attack') ai.target=null;
      if(orders(a,f,leader,base)) return;
    }
    if(autonomous) {
      planRaid(a,f,base);
      if(ai.raid && raid(a,sim.building(sim.faction(ai.raid)?.flag))) return;
    }
    ai.target=null;
    if(scavenge(a)) return;
    const p=project(a,f,base,autonomous);
    if(p) work(a,f,base,p,autonomous);
    else if(autonomous && ai.slot%3===1 && min(...Object.values(f.storage))<42) gatherForCrew(a,f);
    else patrol(a,base||ai.home);
  }
  function tick(dt) {
    if(sim.time>=countAt) population();
    for(const a of sim.actors){
      if(!a.bot || !alive(a)) continue;
      if(!a.ai || a.deaths!==a.ai.deaths) reset(a,a.ai?.slot??names.indexOf(a.name));
      if(sim.time>=a.ai.think) think(a);
      steer(a,dt);
      if(a.ai.target) fire(a);
    }
  }
  return {start:population,tick};
};
