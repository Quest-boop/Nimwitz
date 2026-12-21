(async function start(){
  'use strict';
  const T=THREE,$=id=>document.getElementById(id),canvas=$('view');
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.autoClear=false;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1,.045,800);
  const hands=new T.Scene(),handCamera=new T.PerspectiveCamera(65,1,.01,6);
  const keyLight=new T.DirectionalLight(0xffefdb,2.1);
  keyLight.position.set(-3,4,1);
  const fillLight=new T.HemisphereLight(0xfff8ed,0xc2b2a8,1.95),spark=new T.PointLight(0xffb45a,0,4);
  spark.position.set(.1,-.1,-1.2);hands.add(fillLight,keyLight,spark);
  const animateWeapon=Models.view(hands,handCamera),sound=createSound();
  const prefs={sensitivity:1,volume:.42,fov:70,bob:true,numbers:true,quality:'high'};
  try{Object.assign(prefs,JSON.parse(localStorage.getItem('nimwitz.settings')))}catch{}
  let dirty=true;
  function resize(){
    dirty=true;
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.6,Math.sqrt(3400000/(innerWidth*innerHeight)))*(prefs.quality==='low'?.7:1));
    renderer.setSize(innerWidth,innerHeight,false);
    camera.aspect=handCamera.aspect=innerWidth/innerHeight;
    camera.updateProjectionMatrix();handCamera.updateProjectionMatrix()
  }
  resize();window.addEventListener('resize',resize);
  const world=createWorld(scene,renderer),fx=createFx(scene,world);
  const saveKey='nimwitz.westreach.1.'+world.seed;
  let saved=null,noSave=false,ui,resetting=false;
  try{if(!window.LAN)saved=JSON.parse(localStorage.getItem(saveKey))}catch{noSave=true}
  const sim=await(joinServer(world,onEvent)||createSim(world,onEvent,saved));
  const map=createMap(world,sim);
  sound.volume(prefs.volume);
  const game={sim,map,sound,world,fx,prefs,playing:false,title:true,fresh:!saved,placement:null,error:'',spread:0,lantern:false,
    resume,pause,place,slot,reset,setPref,project};
  function setPref(k,v){
    prefs[k]=v;
    if(k==='volume')sound.volume(v);
    if(k==='quality'){resize();applyQuality()}
    try{localStorage.setItem('nimwitz.settings',JSON.stringify(prefs))}catch{}
  }
  function applyQuality(){
    const on=prefs.quality!=='low';
    if(renderer.shadowMap.enabled===on)return;
    renderer.shadowMap.enabled=on;
    scene.traverse(o=>{if(o.material)o.material.needsUpdate=true})
  }
  applyQuality();
  window.nimwitz=game;
  ui=createUI(game);
  function save(){
    if(sim.online||resetting)return;
    try{localStorage.setItem(saveKey,JSON.stringify(sim.save()))}
    catch{if(!noSave)ui.toast('Browser storage unavailable · Progress is temporary');noSave=true}
  }
  function reset(){
    if(sim.online)return;
    resetting=true;
    try{localStorage.removeItem(saveKey)}catch{}
    location.reload()
  }
  if(noSave)ui.toast('Browser storage unavailable · Progress is temporary');
  setInterval(()=>{if(game.playing)save()},12000);addEventListener('pagehide',save);
  const buttons=new Set(),has=k=>buttons.has(k),coarse=matchMedia('(pointer: coarse)').matches;
  let firing=false,aim=false,drag=false,walk=0,speed=0,ads=0,kick=0,swing=0;
  let lagX=0,lagY=0,since=9,land=0,wasAir=0,eyeY=1.62,sprintK=0,roll=0,strafe=0,use=0,useFood=false,fallen=0,lastVy=0,holster=0;
  let turn=0,preview=null,buildAt=null,lastStep=0,stickX=0,stickY=0,lockPending=false;
  const clearInput=()=>{buttons.clear();stickX=stickY=0;firing=aim=drag=false};
  function pause(){
    game.playing=!sim.player.hp;clearInput();lockPending=false;
    if(sim.online)sim.move(sim.player,0,0,false,false,false,0);
    if(document.pointerLockElement)document.exitPointerLock();
    save();ui.update()
  }
  function resume(){
    if(game.title)ui.begin();
    sound.start();game.playing=true;ui.open('');
    if(!document.pointerLockElement&&!coarse){
      lockPending=true;
      try{canvas.requestPointerLock().catch?.(fallback)}
      catch{if(!canvas.requestPointerLock)fallback()}
    }
    ui.update()
  }
  function fallback(){
    if(!lockPending)return;
    lockPending=false;
    ui.toast('Mouse capture unavailable · Drag to look, click to use')
  }
  document.addEventListener('pointerlockchange',()=>{
    lockPending=false;
    if(!document.pointerLockElement&&game.playing&&!ui.page)pause()
  });
  document.addEventListener('pointerlockerror',fallback);
  addEventListener('blur',()=>{clearInput();if(game.playing)pause()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
  function look(x,y){
    if(!game.playing||!sim.player.hp)return;
    lagX+=x;lagY+=y;
    const a=sim.player,k=prefs.sensitivity*.0023*(1-.55*ads);
    a.yaw-=x*k;a.pitch=Math.max(-1.52,Math.min(1.52,a.pitch-y*k))
  }
  function slot(i){
    const k=ui.kit[i],p=sim.player;
    if(k==='hammer'){ui.open('build');return}
    if(k!=='axe'&&!Object.hasOwn(p.guns,k)){ui.open('craft');return}
    cancel();sim.equip(p,k);if(!game.playing)resume()
  }
  const ghostMat=new T.MeshBasicMaterial({transparent:true,opacity:.51,depthWrite:false});
  function cancel(){
    if(preview)scene.remove(preview);
    preview=null;game.placement=buildAt=null;game.error=''
  }
  function place(k){
    cancel();game.placement=k;turn=Math.round(sim.player.yaw/(Math.PI/4));
    preview=Models.structure({type:k});preview.traverse(obj=>{if(obj.isMesh){obj.material=ghostMat;obj.castShadow=false}});
    scene.add(preview);computeBuild();resume()
  }
  function computeBuild(){
    const p=sim.player,k=game.placement;
    if(!k)return;
    const range=Math.max(2.4,Math.min(7.5,1.62/Math.tan(Math.max(.12,-p.pitch))));
    const snap=n=>Math.round(n*2)/2;
    const x=snap(p.x-Math.sin(p.yaw)*range),z=snap(p.z-Math.cos(p.yaw)*range),yaw=turn*Math.PI/4;
    game.error=sim.canBuild(p,k,x,z,yaw);
    ghostMat.color.setHex(game.error?0xff5341:0x63ffd8);
    preview.position.set(x,world.height(x,z),z);preview.rotation.y=yaw;buildAt=[k,x,z,yaw]
  }
  function trigger(){
    if(!game.playing||!sim.player.hp)return;
    if(game.placement){computeBuild();sim.build(sim.player,...buildAt);return}
    firing=true;sim.attack(sim.player,aim)
  }
  function keyDown(code){
    const p=sim.player;
    if(code==='Escape'){
      if(game.title)return ui.page?ui.open(''):undefined;
      if(ui.page)resume();else if(game.placement)cancel();else pause();
      return
    }
    const menu={KeyB:'build',Tab:'inventory',KeyI:'inventory',KeyC:'craft',KeyF:'faction',KeyM:'map',KeyH:'help'}[code];
    if(menu&&!game.title){
      if(ui.page===menu)resume();else ui.open(menu);return
    }
    if(game.title){if(code==='Enter'||code==='Space')resume();return}
    if(ui.page||!p.hp)return;
    if(code==='Enter')return ui.chat();
    if(/^Digit[1-6]$/.test(code))return slot(Number(code[5])-1);
    if(!game.playing){
      if(!['KeyW','KeyA','KeyS','KeyD','Space'].includes(code))return;
      resume()
    }
    buttons.add(code);
    if(code==='KeyE')sim.interact(p);
    if(code==='KeyR'){if(game.placement)turn++;else sim.reload(p)}
    if(code==='KeyG')sim.eat(p);
    if(code==='KeyL'){game.lantern=!game.lantern;sound.play('menu')}
    if(code==='KeyU'){
      const target=sim.target(p,5);
      if(target?.kind==='building')sim.upgrade(p,target.obj);else ui.toast('Aim at a nearby structure to upgrade')
    }
    if(code==='KeyQ'){if(game.placement){cancel();ui.update()}else sim.heal(p)}
    if(code==='attack')trigger()
  }
  document.addEventListener('keydown',e=>{
    if(e.metaKey||e.altKey)return;
    if(e.target.matches('input,select,textarea')&&e.code!=='Escape')return;
    if(e.code==='Tab'||e.code==='Space'||e.code.startsWith('Arrow')||e.code==='Enter')e.preventDefault();
    if(!e.repeat)keyDown(e.code)
  });
  document.addEventListener('keyup',e=>buttons.delete(e.code));
  document.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('wheel',e=>{
    if(!game.playing||game.placement)return;
    const p=sim.player,keys=ui.kit.filter(k=>k==='axe'||Object.hasOwn(p.guns,k));
    slot(ui.kit.indexOf(keys[(keys.indexOf(p.weapon)+Math.sign(e.deltaY)+keys.length)%keys.length]))
  });
  let pointer=null;
  canvas.addEventListener('pointerdown',e=>{
    if(!game.playing){resume();return}
    if(e.button===2){if(game.placement)cancel();else aim=true;return}
    if(e.button!==0)return;
    if(document.pointerLockElement)trigger();
    else{pointer={x:e.clientX,y:e.clientY};drag=true;canvas.setPointerCapture(e.pointerId)}
  });
  document.addEventListener('mousemove',e=>{if(document.pointerLockElement)look(e.movementX,e.movementY)});
  canvas.addEventListener('pointermove',e=>{
    if(!drag||!pointer||document.pointerLockElement)return;
    const d=Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y);
    if(d>4)pointer.moved=true;
    if(pointer.moved)look(e.movementX*(coarse?2:1),e.movementY*(coarse?2:1))
  });
  document.addEventListener('pointerup',e=>{
    if(e.button===0&&e.target===canvas&&drag&&pointer&&!pointer.moved)trigger();
    if(e.button===0&&!e.target.closest?.('#touch')){firing=drag=false;pointer=null}
    if(e.button===2)aim=false
  });
  document.querySelectorAll('[data-key]').forEach(b=>{
    b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(!game.playing)resume();keyDown(b.dataset.key)};
    b.onlostpointercapture=()=>{buttons.delete(b.dataset.key);if(b.dataset.key==='attack')firing=false}
  });
  const joystick=$('joystick');
  joystick.onpointerdown=e=>{joystick.setPointerCapture(e.pointerId);if(!game.playing)resume()};
  joystick.onpointermove=e=>{
    if(!joystick.hasPointerCapture(e.pointerId))return;
    const r=joystick.getBoundingClientRect(),x=e.clientX-r.x-47,y=e.clientY-r.y-47,d=Math.max(39,Math.hypot(x,y));
    stickX=x/d;stickY=-y/d;joystick.firstChild.style.transform='translate('+stickX*33+'px,'+(-stickY*33)+'px)'
  };
  joystick.onlostpointercapture=()=>{stickX=stickY=0;joystick.firstChild.style.transform=''};
  // ---- Scene objects ---------------------------------------------------------
  const objects=new Map(),born=new Map(),queue=[],proj=new T.Vector3(),box=new T.BoxGeometry(1,1,1),paints=new Map();
  const later=(t,run)=>queue.push({t,run});
  function project(x,y,z){
    proj.set(x,y,z).project(camera);
    return proj.z<1&&proj.z>0&&Math.abs(proj.x)<1.05&&Math.abs(proj.y)<1.05?{x:50*(proj.x+1),y:50*(1-proj.y)}:null
  }
  function block(color,glow){
    const key=color+(glow?'g':'');
    if(!paints.has(key))paints.set(key,glow?new T.MeshBasicMaterial({color}):new T.MeshLambertMaterial({color}));
    return new T.Mesh(box,paints.get(key))
  }
  const beamMat=new T.MeshBasicMaterial({color:0xffc049,transparent:true,opacity:.2,depthWrite:false,side:T.DoubleSide,fog:false});
  function dropModel(l){
    const g=new T.Group(),spin=new T.Group();g.add(spin);
    const parts=l.site?[[.24,.95,.46,.62,0x5d7050],[.24,1,.07,.67,0x37433a],[.49,.98,.06,.65,0x37433a],[.26,.16,.5,.69,0xffc049],[.3,.24,.15,.71,0x232b2d]]:
      l.game?[[.13,.5,.2,.36,0xb5493a],[.24,.34,.08,.24,0xf0c9a4],[.13,.72,.09,.09,0xf3ead6],[.05,.62,.05,.5,0x6d5a49]]:
      [[.25,.5,.46,.34,0x6d5236],[.5,.52,.12,.38,0x866843],[.2,.36,.22,.44,0x7d5d3a],[.27,.1,.4,.4,0x3c2f26],[.62,.6,.14,.16,0x4c635f]];
    for(const [y,w,h,d,c] of parts){const m=block(c);m.scale.set(w,h,d);m.position.y=y;m.castShadow=true;spin.add(m)}
    if(l.site){
      const beam=new T.Mesh(new T.CylinderGeometry(.16,.3,5,8,1,true),beamMat);beam.position.y=2.7;g.add(beam)
    }
    g.userData.spin=spin;return g
  }
  const woodChips=[0xd9a066,0xb97a45,0x7b4b2c],oreChips=[0xcb6a38,0xe7974c,0x655d58],stoneChips=[0xa3a8a4,0x8d9391,0xc9ccc6],scrapChips=[0xb64327,0x8c9da7,0xfec848];
  const chipsFor={wood:woodChips,stone:stoneChips,metal:oreChips,scrap:scrapChips};
  function ground(p){
    return {snow:0xe8f1f2,desert:0xd99a5c,swamp:0x6d7447,water:0xbfe8ef}[world.biome(p.x,p.z)]||0x8a7a52
  }
  function muzzle(a){
    // World position of the visible barrel, for flashes and tracers.
    const self=a.id===sim.player.id,s=Math.sin(a.yaw||0),c=Math.cos(a.yaw||0);
    const f=a.type?.9:self?.9:.95,r=self?.16*(1-ads):a.type?0:.1,y=a.type?1.06:self?sim.eye(a)-.12:1.42;
    return {x:a.x-s*f+c*r,y:a.y+y+Math.sin(a.pitch||0)*f,z:a.z-c*f-s*r}
  }
  function onEvent(e){
    if(!ui)return;
    const p=sim.player,self=e.a?.id===p.id;
    const range=o=>Math.hypot(o.x-p.x,o.z-p.z);
    const play=(name,obj=e.a,gain=1)=>{
      if(!obj||obj.id===p.id)return sound.play(name);
      const x=obj.x-p.x,z=obj.z-p.z,d=Math.hypot(x,z);
      sound.play(name,Math.min(.95,gain*6/(3+d)),(x*Math.cos(p.yaw)-z*Math.sin(p.yaw))/(d+1))
    };
    const rec=e.a&&objects.get(e.a.id);
    switch(e.type){
      case 'toast':ui.toast(e.text);break;
      case 'banner':ui.banner(e.title,e.text,e.tone);sound.play(e.tone==='bad'?'alarm':'fanfare');break;
      case 'say':
        if(e.text==='howl'){play('howl',e.a,3);break}
        if(rec&&range(e.a)<30){rec.say=e.text;rec.sayEnd=performance.now()+3400}
        break;
      case 'gather':{
        const n=e.node,strike=()=>{
          play(n.type);world.strike(n);
          const a=e.a,dx=a.x-n.x,dz=a.z-n.z,l=Math.hypot(dx,dz)||1,at={x:n.x+dx/l*n.r,y:n.y+(n.type==='wood'?1.25:.7),z:n.z+dz/l*n.r};
          if(range(n)<60){fx.chips(at,chipsFor[n.type],self?11:6,{speed:2.6,up:3.4,size:.085,glow:false});if(n.type==='metal'||n.type==='scrap')fx.chips(at,0xffd98a,5,{speed:4,up:3,size:.03,life:.3,glow:true})}
          if(!n.left){
            if(n.type==='wood'){world.topple(n,a);play('fell',n)}
            else if(range(n)<80){fx.chips({x:n.x,y:n.y+.5,z:n.z},chipsFor[n.type],22,{speed:3.4,up:5,size:.2,life:1.4});fx.puff({x:n.x,y:n.y+.4,z:n.z},0xb9b2a4,5)}
          }
          if(self){fx.shake(.22);ui.gain({[n.type]:e.amount})}
        };
        if(self)later(.12,strike);else strike();
        break
      }
      case 'shot':{
        const axe=e.weapon==='axe';
        play(e.weapon);
        if(self){
          if(axe)swing=.001;else{kick=1;since=0;game.spread=Math.min(1,game.spread+.4);fx.shake(e.weapon==='bolt'?.5:e.weapon==='pistol'?.22:.15)}
          if(e.hit)(axe?later:(t,run)=>run())(.12,()=>{ui.hit(e.head);sound.play(e.head?'crit':'hit')});
        }
        if(rec)rec.action=axe?.001:1;
        if(!axe&&range(e.a)<220){
          const m=muzzle(e.a);
          fx.tracer(m,e.to);
          if(range(e.a)<90){
            fx.flash(m,0xffb45a,self?9:14);
            if(!self)fx.chips(m,0xffd98a,3,{speed:1,up:.5,size:.09,life:.07,glow:true});
            fx.puff(m,0xd8d3c8,1,{size:.08,rise:.5,spread:.15,life:.6});
            if(!e.a.type)fx.casing({x:m.x-(e.a.x-m.x)*-.5,y:m.y,z:m.z-(e.a.z-m.z)*-.5},e.a.yaw||0,e.weapon==='bolt')
          }
        }
        if(range(e.to)<110&&!axe){
          if(!e.hit){fx.chips(e.to,ground(e.to),5,{speed:1.6,up:3,size:.06});fx.puff(e.to,ground(e.to),2,{size:.16,rise:1,spread:.4,life:.6})}
        }
        break
      }
      case 'bite':if(rec)rec.action=1;play('growl',e.a,1.5);break;
      case 'hurt':{
        const a=e.a;
        if(self){ui.hurt(e.source,e.amount);sound.play('hurt');fx.shake(Math.min(.8,.25+e.amount/60))}
        if(rec){rec.hit=1;rec.hurtAt=performance.now()}
        if(!self&&range(a)<80){
          const at={x:a.x,y:a.y+(a.type?1.1:sim.species[a.kind]?sim.species[a.kind].h*.6:e.head?1.7:1.15),z:a.z};
          fx.chips(at,a.type?(a.type==='turret'?stoneChips:woodChips):[0xb8322a,0x8f221f],a.type?6:8,{speed:2,up:2.4,size:.07});
          if(e.source?.id===p.id)ui.number(at,e.amount,e.head)
        }
        break
      }
      case 'heal':case 'eat':
        if(self){use=.001;useFood=e.type==='eat';ui.pulse('heal')}
        play(e.type);break;
      case 'reload':play('reload');break;
      case 'pickup':if(self){ui.gain(e.items);sound.play('pickup')}break;
      case 'trade':if(self)ui.open('trade',e.b.id);break;
      case 'kill':{
        const mine=e.source?.id===p.id||e.source&&sim.building(e.source.id)?.owner===p.id;
        if(mine){ui.hit(false,true);sound.play('kill')}
        if(mine||self||range(e.a)<110&&!sim.species[e.a.kind]&&!sim.species[e.source?.kind])ui.feed(e.source,e.a);
        if(rec&&!self){
          rec.label?.remove();objects.delete(e.a.id);fx.body(rec.obj,e.a,e.source);
          if(sim.species[e.a.kind])play('growl',e.a)
        }
        break
      }
      case 'death':clearInput();cancel();ui.open('');ui.died(e.source);fallen=.001;game.playing=true;break;
      case 'respawn':if(self){fallen=0;ui.banner('Back on your feet','Shield active for 45 seconds','good');if(!document.pointerLockElement&&!coarse)game.playing=false}break;
      case 'storage':if(self)ui.open('storage',e.b.id);break;
      case 'explode':play('explode',e.b,3);fx.explode(e.b);fx.shake(Math.max(0,1.1-range(e.b)/28));break;
      case 'build':
        if(self){cancel();ui.toast(sim.parts[e.b.type].name+(e.b.tier>1?' upgraded to tier '+e.b.tier:' built'))}
        born.set(e.b.id,1);
        if(range(e.b)<70)fx.puff({x:e.b.x,y:e.b.y+.2,z:e.b.z},0xcdbb98,9,{size:.4,spread:2,rise:.8,life:1});
        play('build');break
    }
  }
  const heat=[];
  function syncObjects(dt,now){
    const p=sim.player,seen=new Set();
    heat.length=0;
    function show(o,kind){
      if(p===o&&!game.title||o.hp===0)return;
      const d=Math.hypot(o.x-camera.position.x,o.z-camera.position.z);
      if(d>(kind==='loot'?70:kind==='actor'?210:295))return;
      const color=sim.faction(o.faction)?.color||'#bb7841';
      const tag=[kind,o.type,o.armor,o.weapon,o.tier,color].join('/');
      seen.add(o.id);
      let rec=objects.get(o.id),old=null;
      if(rec&&rec.tag!==tag){scene.remove(rec.obj);old=rec;rec=null}
      if(!rec){
        const obj=kind==='loot'?dropModel(o):kind==='actor'?Models.actor({...o,color}):Models.structure({...o,color});
        obj.traverse(m=>{if(m.isMesh&&m.material!==beamMat){m.castShadow=true;m.receiveShadow=kind==='structure'}});
        scene.add(obj);
        rec=Object.assign({x:o.x,z:o.z,y:o.y,walk:0,action:0,hit:0,fwd:0,side:0,swing:o.open?1:0,pop:1,yaw:o.yaw||0,seed:o.id*1.7},old,{obj,tag});
        if(born.delete(o.id))rec.pop=0;
        objects.set(o.id,rec)
      }
      const obj=rec.obj,u=obj.userData;
      obj.position.set(o.x,o.y,o.z);
      rec.hit=Math.max(0,rec.hit-dt*4.5);
      if(kind==='loot'){
        u.spin.rotation.y=o.site?0:now*.0011+rec.seed;u.spin.position.y=o.site?0:.06+.05*Math.sin(now*.003+rec.seed);
        return
      }
      if(kind==='structure'){
        obj.rotation.y=o.yaw||0;
        if(rec.pop<1){
          rec.pop=Math.min(1,rec.pop+dt*2.6);
          const k=1-Math.pow(1-rec.pop,3)*Math.cos(rec.pop*9);
          obj.scale.set(1+.12*(1-k),Math.max(.02,k),1+.12*(1-k))
        }
        if(rec.hit>0){obj.position.x+=Math.sin(rec.hit*38)*.035*rec.hit;obj.position.z+=Math.cos(rec.hit*31)*.03*rec.hit}
        if(u.leaves){
          rec.swing+=((o.open?1:0)-rec.swing)*Math.min(1,dt*7);
          u.leaves[0].rotation.y=rec.swing*1.62;u.leaves[1].rotation.y=-rec.swing*1.62
        }
        if(u.rotor){
          rec.spin=(rec.spin||0)+((sim.actors.some(a=>a.ride===o.id)&&o.fuel>0?32:0)-(rec.spin||0))*Math.min(1,dt*1.2);
          u.rotor.rotation.y+=dt*rec.spin
        }
        if(u.cloth)u.cloth.forEach((g,i)=>{g.rotation.y=Math.sin(now*.0034-i*.85+rec.seed)*(.1+.035*i);g.rotation.z=i?-.012:0});
        if(u.flames){
          u.flames.forEach((f,i)=>{const k=now*.009+i*2.1+rec.seed;f.scale.set(1+.15*Math.sin(k*1.3),.85+.3*Math.sin(k)+.14*Math.sin(k*2.7),1+.15*Math.cos(k*1.1));f.rotation.y=k*.3});
          heat.push({d,x:o.x,y:o.y+1.1,z:o.z,power:(17+3*Math.sin(now*.013+rec.seed)+2*Math.sin(now*.031))*(.4+.6*world.env.night)});
          if(d<70&&Math.random()<dt*4)fx.puff({x:o.x,y:o.y+.9,z:o.z},0x77746e,1,{size:.18,rise:1.7,spread:.25,life:2.2});
          if(d<40&&Math.random()<dt*5)fx.chips({x:o.x,y:o.y+.5,z:o.z},0xffa23a,1,{speed:.5,up:3.4,size:.03,life:.9,glow:true})
        }
        return
      }
      // Characters ease towards their simulated heading and derive gait from travel.
      const spec=sim.species[o.kind],turnBy=Math.atan2(Math.sin(o.yaw-rec.yaw),Math.cos(o.yaw-rec.yaw));
      rec.yaw+=turnBy*Math.min(1,dt*(spec?7:14));obj.rotation.y=rec.yaw;
      rec.y+=(o.y-rec.y)*Math.min(1,dt*18);if(Math.abs(o.y-rec.y)>1.5)rec.y=o.y;obj.position.y=rec.y;
      const mx=o.x-rec.x,mz=o.z-rec.z,moved=Math.hypot(mx,mz),s=Math.sin(rec.yaw),c=Math.cos(rec.yaw);
      rec.x=o.x;rec.z=o.z;
      if(moved<3&&dt>0){
        const pace=spec?4:4.9,k=Math.min(1,dt*10);
        rec.fwd+=((-mx*s-mz*c)/dt/pace-rec.fwd)*k;rec.side+=((mx*c-mz*s)/dt/pace-rec.side)*k;
        const v=Math.hypot(rec.fwd,rec.side);
        rec.walk+=moved*(spec?(v>1.2?1.9:3.9):(v>1.2?2.5:3.5))*(o.kind==='boar'||o.kind==='wolf'?1.35:1);
      }
      if(o.weapon==='axe'&&!spec){if(rec.action>0){rec.action+=dt*2.2;if(rec.action>=1)rec.action=0}}
      else rec.action=Math.max(0,rec.action-dt*(spec?3:6));
      const w=sim.weapons[o.weapon];
      u.update({dt,walk:rec.walk,fwd:rec.fwd,side:rec.side,pitch:o.pitch,action:rec.action,hit:rec.hit,pose:o.pose,crouch:o.crouch,far:d>120,
        grounded:o.grounded!==false||!!o.ride,reload:o.reloading&&w.reload?Math.max(0,Math.min(1,1-(o.reloading-sim.time)/w.reload)):0});
      if(moved>.02&&d<26&&Math.floor(rec.walk/Math.PI)!==rec.foot){rec.foot=Math.floor(rec.walk/Math.PI);
        if(!spec||rec.fwd>1){const x=o.x-p.x,z=o.z-p.z;sound.play('step',.35*(1-d/26),(x*Math.cos(p.yaw)-z*Math.sin(p.yaw))/(d+1))}}
      if(!game.title)ui.plate(rec,o,d,now)
    }
    sim.actors.forEach(a=>show(a,'actor'));sim.buildings.forEach(b=>show(b,'structure'));sim.loot.forEach(l=>show(l,'loot'));
    for(const [id,rec] of objects)if(!seen.has(id)){scene.remove(rec.obj);rec.label?.remove();objects.delete(id)}
    if(world.env.night>.2)for(const q of world.stalls)heat.push({d:Math.hypot(q.x-p.x,q.z-p.z),x:q.x+1.35,y:q.y+2.1,z:q.z+1.1,power:13*world.env.night});
    heat.sort((a,b)=>a.d-b.d);
    for(let i=0;i<2;i++){const h=heat[i];h&&h.d<75?world.lamp(i,h.x,h.y,h.z,h.power):world.lamp(i,0,-60,0,0)}
  }
  let last=performance.now(),nextUI=0,rotor=0,lastDraw=-Infinity;
  const smooth=(dt,k)=>1-Math.exp(-dt*k);
  function frame(now){
    const dt=Math.min(.1,(now-last)*.001);last=now;
    const p=sim.player;
    // Keep the last frame on the canvas while a local world is paused.
    // A server still needs UI updates and occasional frames behind menus.
    if(!game.playing&&!game.title&&!dirty&&(!sim.online||now-lastDraw<400)){
      if(sim.online&&now>=nextUI){nextUI=now+100;ui.update();map.draw()}
      requestAnimationFrame(frame);return
    }
    dirty=false;lastDraw=now;
    let moving=false,sprinting=false;
    if(game.playing){
      const forward=has('KeyW')-has('KeyS')+stickY,right=has('KeyD')-has('KeyA')+stickX;
      if(has('ArrowLeft')||has('ArrowRight')||has('ArrowUp')||has('ArrowDown'))look((has('ArrowRight')-has('ArrowLeft'))*dt*850,(has('ArrowDown')-has('ArrowUp'))*dt*640);
      const x=p.x,z=p.z;
      sprinting=has('ShiftLeft')||has('ShiftRight');
      sim.move(p,forward,right,has('Space'),sprinting,has('ControlLeft')||has('ControlRight'),dt);
      if(firing&&sim.weapons[p.weapon].auto&&!game.placement)sim.attack(p,aim);
      sim.tick(dt);
      const dist=p.grounded&&!p.ride?Math.hypot(p.x-x,p.z-z):0,pace=dist/(dt+.0001);
      moving=pace>.6;sprinting=sprinting&&pace>5.6;
      walk+=Math.min(dist,1)*(sprinting?1.65:2.1);speed+=(Math.min(1,pace/4)-speed)*smooth(dt,10);
      strafe+=(right*(moving?1:0)-strafe)*smooth(dt,8);
      if(walk-lastStep>Math.PI){lastStep=walk;sound.play('step');if(sprinting)fx.puff({x:p.x,y:p.y+.05,z:p.z},ground(p),1,{size:.14,rise:.3,spread:.3,life:.5})}
      if(p.ride&&now>rotor){rotor=now+115;sound.play('copter')}
      // Landing: judge by how long and how fast the fall was.
      if(!p.grounded&&!p.ride){wasAir+=dt;lastVy=p.vy}
      else if(wasAir>.12){land=Math.min(1,.25+Math.abs(lastVy)/14);wasAir=0;sound.play('step');if(land>.5)fx.puff({x:p.x,y:p.y,z:p.z},ground(p),4,{size:.25,spread:1,rise:.4,life:.7})}
      else wasAir=0;
      computeBuild()
    }else if(sim.online)sim.tick(dt);
    for(let i=queue.length-1;i>=0;i--)if((queue[i].t-=dt)<=0)queue.splice(i,1)[0].run();
    const bolt=p.weapon==='bolt';
    ads+=((aim&&p.weapon!=='axe'&&!p.reloading&&!sprinting?1:0)-ads)*smooth(dt,14);
    sprintK+=((sprinting?1:0)-sprintK)*smooth(dt,7);
    land=Math.max(0,land-dt*3.2);roll+=(strafe-roll)*smooth(dt,7);
    game.spread=Math.max(0,game.spread-dt*2.6);
    game.gape=game.spread*9+speed*(sprinting?9:5)+(p.grounded?0:8)-(p.crouch?2:0);
    since+=dt;
    const bob=prefs.bob?1:.15,fov=prefs.fov+sprintK*6*bob+(p.ride?5:0);
    if(game.title){
      // Slow orbit over the valley behind the title.
      const t=now*.00004+2.55,cx=-10,cz=-26,r=50,x=cx+Math.sin(t)*r,z=cz+Math.cos(t)*r;
      camera.fov=52;camera.position.set(x,Math.max(world.height(x,z)+7,17+3*Math.sin(t*3)),z);
      camera.lookAt(cx,8,cz)
    }else{
      camera.fov=fov-ads*(fov-(bolt?24:p.weapon==='pistol'?52:44));
      eyeY+=(sim.eye(p)-eyeY)*smooth(dt,13);
      const j=fx.jolt,dip=Math.sin(Math.min(1,land)*Math.PI)*.13*bob;
      camera.position.set(p.x+Math.cos(p.yaw)*Math.sin(walk)*speed*.022*bob,p.y+eyeY-Math.abs(Math.sin(walk))*speed*(.035+.035*sprintK)*bob-dip,p.z-Math.sin(p.yaw)*Math.sin(walk)*speed*.022*bob);
      if(p.ride){camera.position.x-=Math.sin(p.yaw)*.4;camera.position.z-=Math.cos(p.yaw)*.4}
      camera.rotation.set(p.pitch+j.x-dip*.25,p.yaw+j.y,-roll*.014*bob-Math.sin(walk)*speed*.004*bob+j.r,'YXZ');
      if(fallen){
        fallen=Math.min(1,fallen+dt*1.5);
        const k=1-Math.pow(1-fallen,3);
        camera.position.y=Math.max(world.height(p.x,p.z)+.35,p.y+1.62-1.3*k);camera.rotation.z=k*.55;camera.rotation.x=p.pitch*(1-k)+.12*k
      }
    }
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    const focus=game.title?camera.position:p;
    world.update(now*.001,focus,sim.hour,sim.time,dt);
    world.animate(dt,(n,axis)=>{
      const dx=-axis.z,dz=axis.x;
      for(let i=1;i<5;i++){const x=n.x+dx*i*1.4,z=n.z+dz*i*1.4;fx.puff({x,y:world.height(x,z)+.2,z},0xb9a889,2,{size:.4,spread:1.2});fx.chips({x,y:world.height(x,z)+.6,z},[0x358344,0x69a936,0x74472d],6,{speed:2.5,up:3,size:.16,life:1.1})}
      const d=Math.hypot(n.x-p.x,n.z-p.z);sound.play('crash',Math.min(1,8/(4+d)));fx.shake(Math.max(0,.6-d/30))
    });
    if(world.env.strike)later(.4+Math.random()*1.6,()=>sound.play('thunder',.6+Math.random()*.4));
    syncObjects(dt,now);
    fx.update(dt,game.lantern&&!game.title?{x:p.x-Math.sin(p.yaw)*.5,y:p.y+1.5,z:p.z-Math.cos(p.yaw)*.5,power:15}:null);
    if(swing>0){swing+=dt*2.28;if(swing>1)swing=0}
    if(use>0){use+=dt/(useFood?1.3:1.2);if(use>1)use=0}
    kick=Math.max(0,kick-dt*5.5);
    const lag=.0035/(dt*60+.2);
    holster+=((game.placement||p.ride?1:0)-holster)*smooth(dt,10);
    const reload=p.reloading?Math.max(0,Math.min(1,1-(p.reloading-sim.time)/sim.weapons[p.weapon].reload)):0;
    animateWeapon(dt,{weapon:p.weapon,reload,swing,recoil:kick,walk,speed:speed*bob,ads,sprint:sprintK,lookX:lagX*lag,lookY:lagY*lag,vy:p.grounded?0:p.vy,
      land:Math.sin(Math.min(1,land)*Math.PI),since,use,food:useFood,strafe:roll,hidden:holster});
    lagX=lagY=0;game.reload=reload;
    // The held item picks up the time of day, lantern and muzzle flash.
    const lit=.12+.88*world.env.light+(game.lantern?.45*world.env.night:0);
    keyLight.intensity=2.1*lit;fillLight.intensity=1.95*lit;
    fillLight.color.setRGB(1-.35*world.env.night*(game.lantern?.2:1),1-.2*world.env.night*(game.lantern?.3:1),1);
    spark.intensity=p.weapon!=='axe'&&kick>.7?7:0;
    sound.ambience({night:world.env.night,rain:world.env.sheltered?world.env.rain*.45:world.env.rain,wind:.35+world.env.snow*.6+Math.min(.6,Math.max(0,focus.y)/90),low:game.playing&&p.hp>0&&p.hp<30});
    ui.frame(dt,now);
    if(now>=nextUI){nextUI=now+66;ui.update();if(!game.title)map.draw()}
    renderer.clear();renderer.render(scene,camera);
    if(!game.title&&holster<.97&&!p.ride&&p.hp&&!(bolt&&ads>.93)){renderer.clearDepth();renderer.render(hands,handCamera)}
    game.scoped=bolt&&ads>.93&&p.hp>0;
    if(!$('loading').classList.contains('done')){$('loading').classList.add('done');setTimeout(()=>$('loading').hidden=true,700)}
    requestAnimationFrame(frame)
  }
  await document.fonts.ready;requestAnimationFrame(frame)
})().catch(e=>{
  console.error(e);
  document.querySelector('#loading span').textContent='Unable to start. '+e.message+' · Use a browser with WebGL 2 enabled.'
});
