/* Everything in Westreach that is not a survivor: wildlife herds, wolf packs, raider
   camps, siege parties and traders. A director keeps them near players and out of
   sight when they arrive. Raiders fight through the same helpers as survivors. */
window.createWilds = function createWilds(sim, world, ai) {
  const {random, abs, min, max, floor, hypot, sin, cos, atan2, PI} = Math;
  const {between, distance, alive, goal, look, steer, engage, fire, support, gun, angle} = ai;
  const pick = a => a[floor(random()*a.length)];
  const beast = a => sim.species[a.kind];
  const people = () => sim.actors.filter(a=>!a.bot && a.hp);
  const pois = world.pois || [];
  const camps = pois.filter(p=>['outpost','mine','cave','monument'].includes(p.kind));
  const bands = new Map();           // camp name -> living member ids
  const callsigns = ['Rook','Vex','Grit','Cinder','Hatch','Shiv','Bramble','Tusk','Mange','Dregs','Socket','Wick'];
  const merchants = ['Marlow','Juno','Old Pim','Sable'];
  let nextWild=0, nextCamp=0, nextSiege=0, herd=0;

  function open(x,z,r=.55) {
    const y=world.height(x,z);
    return y>.8 && abs(x)<500 && abs(z)<500 && !sim.blocked(x,z,r,y);
  }
  function spot(p,lo,hi,test=()=>true,tries=36) {
    for(let i=0;i<tries;i++) {
      const t=random()*PI*2, d=between(lo,hi), x=p.x+d*sin(t), z=p.z+d*cos(t);
      if(open(x,z) && abs(world.height(x,z)-world.height(p.x,p.z))<22 && test(x,z)) return {x,z};
    }
    return null;
  }
  // True when a player is looking towards a point with nothing in the way.
  function watched(x,z) {
    const y=world.height(x,z)+1;
    return people().some(a=>{
      const dx=x-a.x, dz=z-a.z, d=hypot(dx,dz);
      if(d<32) return true;
      if(d>150 || (-sin(a.yaw)*dx-cos(a.yaw)*dz)/d<.45) return false;
      const ey=a.y+1.6, l=hypot(d,y-ey);
      return world.ray(a.x,ey,a.z,dx/l,(y-ey)/l,dz/l,l)>=l-1;
    });
  }
  function create(kind,name,p,extra={}) {
    const a=sim.spawn(name,p,true,kind);
    a.ai={think:sim.time+random()*.4,step:0,scan:0,stuck:0,aimAt:0,burst:0,pause:0,healAt:0,retreat:0,avoid:0,rest:0,
      side:random()<.5?-1:1,home:{x:p.x,z:p.z},pitch:0,yaw:0,precision:.03,barkAt:0,...extra};
    a.yaw=a.ai.yaw=random()*PI*2;
    return a;
  }
  function remove(a) {
    const i=sim.actors.indexOf(a);
    if(i>=0) sim.actors.splice(i,1);
  }

  // ---- Wildlife -------------------------------------------------------------
  const habitat={grassland:['deer','deer','boar'],forest:['deer','deer','boar','wolf'],
    snow:['wolf','wolf','deer'],swamp:['boar','boar','deer'],desert:['boar','wolf']};
  function wildlife() {
    nextWild=sim.time+2.5;
    const crowd=people(), beasts=sim.actors.filter(beast);
    for(const a of beasts) if(!crowd.some(p=>distance(p,a)<200)) remove(a);
    if(beasts.length>=30) return;
    for(const p of crowd) {
      const near=beasts.filter(a=>distance(a,p)<140);
      if(near.length>=(sim.night?10:8)) continue;
      const at=spot(p,62,118,(x,z)=>!watched(x,z) && !sim.claim(x,z) &&
        !pois.some(o=>hypot(o.x-x,o.z-z)<(o.r||18)+6));
      if(!at) continue;
      let kind=pick(habitat[world.biome(at.x,at.z)]||['deer']);
      if(sim.night && random()<.4) kind='wolf';
      // Predators stay clear of the starting meadow and never outnumber a lone player.
      if(kind!=='deer' && hypot(at.x-world.spawn.x,at.z-world.spawn.z)<78) kind='deer';
      if(kind==='wolf' && near.filter(a=>a.kind==='wolf').length>=(sim.night?4:3)) kind='deer';
      const n=kind==='deer'?2+floor(random()*2):kind==='wolf'?2+(sim.night&&random()<.5?1:0):1+floor(random()*2);
      herd++;
      for(let i=0;i<n;i++) {
        const q=i?spot(at,1.5,6):at;
        if(q) create(kind,beast({kind}).name,q,{herd});
      }
    }
  }
  function run(a,from,seconds) {
    const t=atan2(a.x-from.x,a.z-from.z)+between(-.5,.5);
    a.ai.flee=sim.time+seconds;
    a.pose=null;
    let best=null;
    for(const off of [0,.6,-.6,1.2,-1.2]) {
      const x=a.x+34*sin(t+off), z=a.z+34*cos(t+off);
      if(world.height(x,z)>.6){best={x,z};break;}
    }
    goal(a,best||a.ai.home,3,true);
  }
  function stealth(o) { return o.crouch?.45:o.bot?.8:1; }
  function animal(a) {
    const q=a.ai, now=sim.time, spec=beast(a);
    q.think=now+between(.2,.34);
    if(q.flee>now) {
      if(q.goal && distance(a,q.goal)<6) run(a,q.scare||q.goal,q.flee-now);
      return;
    }
    q.goal=null;
    const attacker=sim.actor(a.attacker), hurt=a.hurt>now-6 && attacker?.hp;
    const shot=sim.shots.find(s=>s.time>now-1.2 && s.a!==a.id && hypot(s.x-a.x,s.z-a.z)<70);
    if(a.kind==='deer') {
      let scare=hurt?attacker:shot;
      for(const o of sim.actors) {
        if(scare || o===a || !o.hp || o.kind==='deer' || o.kind==='boar') continue;
        const reach=(o.kind==='wolf'?20:19)*stealth(o);
        if(distance(a,o)<reach) scare=o;
      }
      if(scare) {
        q.scare={x:scare.x,z:scare.z};
        for(const o of sim.actors) if(o.ai?.herd===q.herd && o.kind==='deer' && !(o.ai.flee>now)) run(o,scare,between(5,8));
        return;
      }
    } else {
      let prey=sim.actor(q.prey);
      if(prey && (!prey.hp || distance(a,prey)>(a.kind==='wolf'?58:26) || prey.protection>now)) prey=null;
      if(hurt && (a.kind!=='wolf' || a.hp>16)) prey=attacker;
      if(!prey && !(q.rest>now)) {
        let best=a.kind==='boar'?6:sim.night?42:27;
        for(const o of sim.actors) {
          if(!o.hp || o===a || o.kind==='trader' || o.kind===a.kind || o.kind==='boar' || o.protection>now ||
             a.kind==='boar' && beast(o)) continue;
          const d=distance(a,o)/stealth(o)*(o.kind==='deer'?1.25:1);
          if(d<best && sim.visible(a,o)){best=d;prey=o;}
        }
        // The whole pack commits together.
        if(prey && a.kind==='wolf') {
          sim.say(a,'howl');
          for(const o of sim.actors) if(o.ai?.herd===q.herd && o.kind==='wolf') {o.ai.prey=prey.id;o.pose=null;}
        }
      }
      q.prey=prey?.id;
      if(prey) {
        a.pose=null;
        if(a.kind==='wolf') {
          const fire=sim.buildings.find(b=>b.type==='campfire' && distance(b,prey)<6);
          if(a.hp<=16 || fire && distance(a,fire)<9) {q.rest=now+9;q.prey=null;run(a,fire||prey,6);return;}
        }
        const d=distance(a,prey), reach=a.kind==='wolf'?1.9:1.7;
        // Wolves break off to flank between bites. Boars run through and turn.
        if(q.circle>now) {
          const t=atan2(a.x-prey.x,a.z-prey.z)+.75*q.side;
          goal(a,{x:prey.x+7*sin(t),z:prey.z+7*cos(t)},1,true);
        } else {
          goal(a,prey,1.15,d>3);
          look(a,prey,.7);
          if(d<reach && abs(a.y-prey.y)<1.8 && sim.bite(a,prey)) {
            q.circle=now+between(1.1,a.kind==='wolf'?2.4:1.8);
            q.side=random()<.5?-1:1;
          }
        }
        return;
      }
    }
    // Undisturbed animals alternate between grazing and short walks with the herd.
    if(a.pose && a.poseEnd>now) return;
    a.pose=null;
    if(!q.post || distance(a,q.post)<2 || q.roamAt<now) {
      if(random()<.6) {a.pose=a.kind==='wolf'?'rest':'graze';a.poseEnd=now+between(4,11);q.roamAt=0;}
      const lead=sim.actors.find(o=>o.ai?.herd===q.herd) || a;
      q.post=spot(lead===a?q.home:lead,3,lead===a?24:9,undefined,8)||q.home;
      q.roamAt=now+between(9,17);
      if(a.pose) return;
    }
    goal(a,q.post,1.4);
  }

  // ---- Raiders --------------------------------------------------------------
  function arm(a,tier,boss) {
    const now=sim.time, w=boss?['pistol','rifle','bolt'][tier-1]:tier===1?(random()<.55?'pistol':'axe'):
      pick(tier===2?['pistol','smg','pistol']:['rifle','smg','pistol']);
    if(w!=='axe') {a.guns[w]=sim.weapons[w].mag;a.ammo=sim.weapons[w].mag*3;}
    a.weapon=w;
    a.armor=min(5,tier-1+(boss?2:0));
    a.maxHp=a.hp=boss?150+tier*25:82+tier*8;
    a.boss=!!boss;
    a.meds=boss?2:random()<.35?1:0;
    a.food=random()<.4?1:0;
    a.inv={wood:0,stone:0,metal:boss?6*tier:floor(random()*3*tier),scrap:(boss?7:2)*tier+floor(random()*3)};
    a.ai.precision=[.058,.044,.034][tier-1]*(boss?.8:1);
    a.ai.pause=now+1;
  }
  function band(center,tier,count,extra,lo=3,hi=12) {
    const ids=[], names=callsigns.slice().sort(()=>random()-.5);
    for(let i=0;i<count;i++) {
      const p=spot(center,lo,hi);
      if(!p) continue;
      const boss=i===0;
      const a=create('raider',boss?'Boss '+names[i]:names[i],p,{post:p,...extra});
      arm(a,tier,boss);
      ids.push(a.id);
    }
    return ids;
  }
  const tierOf=p=>min(3,1+floor(hypot(p.x,p.z)/165));
  function occupy() {
    nextCamp=sim.time+1.5;
    const crowd=people();
    for(const c of camps) {
      const key='camp:'+c.name, ids=bands.get(c.name), d=min(Infinity,...crowd.map(p=>distance(p,c)));
      if(ids) {
        const living=ids.filter(id=>sim.actor(id)?.hp);
        if(!living.length) {
          bands.delete(c.name);
          sim.restock[key]=sim.time+600;
          for(const p of crowd) if(distance(p,c)<110) {
            p.stats.camps++;
            sim.banner(p,'Camp cleared',c.name+' is safe for now','good');
          }
        } else if(d>250) {
          living.forEach(id=>remove(sim.actor(id)));
          bands.delete(c.name);
        }
      } else if(d<190 && d>58 && !(sim.restock[key]>sim.time) &&
          !sim.buildings.some(b=>b.type==='flag' && distance(b,c)<sim.radius+10)) {
        const tier=tierOf(c), made=band(c,tier,2+tier+(sim.night?1:0),{camp:c.name});
        if(made.length) bands.set(c.name,made);
      }
    }
  }
  function siege() {
    nextSiege=sim.time+8;
    for(const a of people()) {
      const f=sim.faction(a.faction), flag=sim.building(f?.flag);
      if(!flag || distance(a,flag)>120) continue;
      const key='siege:'+f.id;
      if(!sim.restock[key]) {sim.restock[key]=sim.time+between(380,520);continue;}
      if(sim.restock[key]>sim.time || sim.buildings.filter(b=>b.faction===f.id).length<4) continue;
      const wave=(sim.restock['wave:'+f.id]||0)+1;
      sim.restock['wave:'+f.id]=wave;
      sim.restock[key]=sim.time+between(560,840);
      const at=spot(flag,80,105,(x,z)=>!watched(x,z),60)||spot(flag,80,105);
      if(!at) continue;
      band(at,min(3,1+floor(wave/2)),min(6,2+wave),{siege:flag.id,until:sim.time+190},0,6);
      for(const p of people()) if(p.faction===f.id) sim.banner(p,'Raiders incoming','Defend '+f.name,'bad');
      return;
    }
  }
  const taunts=['Contact!','There! Get them!','Fresh gear, boys.','You picked the wrong camp.','Light them up!'];
  const idle=['Quiet night.','Anyone got ammo?','Boss wants the scrap sorted.','I heard something.','My turn by the fire.'];
  function raider(a) {
    const q=a.ai, now=sim.time;
    q.think=now+between(.2,.32);
    q.goal=null;
    const siegeFlag=sim.building(q.siege);
    if(q.siege && (now>q.until || !siegeFlag || siegeFlag.faction===null)) {
      if(!people().some(p=>distance(p,a)<60)) {remove(a);return;}
      if(!siegeFlag) q.siege=null;
    }
    support(a);
    // Vision cone for the unaware, wide awareness once alerted. Crouching helps.
    const alert=q.alert>now;
    let best=alert?66:sim.night?34:46, foe=null;
    for(const o of sim.actors) {
      if(o===a || !o.hp || sim.friendly(a,o) || o.protection>now || beast(o) && o.kind!=='wolf') continue;
      const d=distance(a,o);
      let seen=d/stealth(o);
      if(o.id===a.attacker && a.hurt>now-8) seen*=.4;
      else if(!alert) {
        const facing=(-sin(a.yaw)*(o.x-a.x)-cos(a.yaw)*(o.z-a.z))/(d||1);
        if(facing<.25) seen*=3.2;
      }
      if(q.target===o.id) seen*=.7;
      if(o.kind==='wolf') seen*=1.7;
      if(seen<best && sim.visible(a,o)){best=seen;foe=o;}
    }
    if(foe) {
      if(!alert && now>q.barkAt) {q.barkAt=now+14;sim.say(a,pick(taunts));}
      a.pose=null;
      q.alert=now+16;
      q.last={x:foe.x,z:foe.z};
      for(const o of sim.actors) if(o.kind==='raider' && o!==a && o.ai.camp===q.camp && distance(o,a)<45) {
        o.ai.alert=max(o.ai.alert||0,now+12);
        o.ai.last=o.ai.last||q.last;
        o.pose=null;
      }
      if(a.hp<a.maxHp*.32 && !a.boss && a.hurt>now-3 && !(q.retreat>now) && random()<.5) {
        const t=atan2(a.x-foe.x,a.z-foe.z);
        q.retreat=now+4; q.cover={x:a.x+14*sin(t),z:a.z+14*cos(t)};
      }
      if(q.retreat>now) {q.target=null;goal(a,q.cover,2,true);return;}
      // Camp guards give up a chase that leads too far away.
      if(q.camp && distance(a,q.home)>75 && distance(a,foe)>30) {q.target=null;q.alert=0;goal(a,q.home,4,true);return;}
      q.end=now+30;
      engage(a,foe);
      return;
    }
    q.target=null;
    if(siegeFlag) {
      if(distance(a,siegeFlag)>20) {goal(a,siegeFlag,12,true);return;}
      const wall=sim.buildings.filter(b=>b.faction===siegeFlag.faction && b.type!=='mine' && distance(b,a)<16)
        .sort((b,c)=>(b.type==='turret'?-20:0)+distance(a,b)-(c.type==='turret'?-20:0)-distance(a,c))[0];
      engage(a,wall||siegeFlag,true);
      return;
    }
    const shot=sim.shots.find(s=>s.time>now-1 && hypot(s.x-a.x,s.z-a.z)<62 && sim.actor(s.a)?.kind!=='raider');
    if(shot) {q.alert=now+13;q.last={x:shot.x+between(-6,6),z:shot.z+between(-6,6)};a.pose=null;}
    if(q.alert>now && q.last) {
      // Search the last known position, then look around.
      if(distance(a,q.last)>4 && distance(q.last,q.home)<60) goal(a,q.last,3,false);
      else if(!(q.sweep>now)) {q.sweep=now+between(.8,1.6);q.yaw=a.yaw+between(-1.5,1.5);q.pitch=0;}
      return;
    }
    q.last=null;
    if(a.pose && a.poseEnd>now) {
      if(now>q.barkAt && random()<.02) {q.barkAt=now+between(25,60);sim.say(a,pick(idle));}
      return;
    }
    a.pose=null;
    if(!q.walkAt || q.walkAt<now || distance(a,q.post)<1.6) {
      if(q.walkAt && random()<.55) {
        a.pose=random()<.4?'sit':'idle';
        a.poseEnd=now+between(6,15);
        look(a,q.home); q.walkAt=0;
        return;
      }
      q.post=spot(q.home,2,15,undefined,10)||q.home;
      q.walkAt=now+between(8,16);
    }
    goal(a,q.post,1.4);
  }

  // ---- Traders --------------------------------------------------------------
  const pitch=['Scrap talks, friend.','Best prices in Westreach.','Meat, timber, stone. I buy it all.','Fresh ammo today.','Mind the wolves after dark.'];
  function traders() {
    if(!world.stalls || sim.actors.some(a=>a.kind==='trader')) return;
    world.stalls.forEach((s,i)=>{
      const a=create('trader',merchants[i%merchants.length],{x:s.x,z:s.z-1.45},{post:{x:s.x,z:s.z-1.45}});
      a.yaw=PI; a.armor=1; a.ai.yaw=PI;
    });
  }
  function merchant(a) {
    const q=a.ai, now=sim.time;
    q.think=now+.4; q.goal=null;
    if(distance(a,q.post)>.7) goal(a,q.post,.4);
    const guest=people().filter(p=>distance(a,p)<9).sort((x,y)=>distance(a,x)-distance(a,y))[0];
    if(!guest) {q.yaw=PI;q.pitch=0;if(a.pose==='wave')a.pose=null;return;}
    look(a,guest,1.5);
    if(now>q.barkAt) {q.barkAt=now+between(22,40);sim.say(a,pick(pitch));a.pose='wave';a.poseEnd=now+1.8;}
    if(a.pose && a.poseEnd<now) a.pose=null;
  }

  function tick(dt) {
    const now=sim.time;
    if(now>=nextWild) wildlife();
    if(now>=nextCamp) {traders();occupy();}
    if(now>=nextSiege) siege();
    for(const a of sim.actors.slice()) {
      if(!a.kind || !a.hp) continue;
      if(!a.ai) {remove(a);continue;}
      if(now>=a.ai.think) (beast(a)?animal:a.kind==='raider'?raider:merchant)(a);
      steer(a,dt);
      if(a.kind==='raider' && a.ai.target) fire(a);
    }
  }
  return {tick,create,band};
};
