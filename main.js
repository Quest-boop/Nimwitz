(async function start(){
  'use strict';
  const T=THREE,$=id=>document.getElementById(id),canvas=$('view');
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.autoClear=false;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1,.045,800);
  const hands=new T.Scene(),handCamera=new T.PerspectiveCamera(65,1,.01,6);
  const keyLight=new T.DirectionalLight(0xffefdb,2.1);
  keyLight.position.set(-3,4,1);
  hands.add(new T.HemisphereLight(0xfff8ed,0xc2b2a8,1.95),keyLight);
  const animateWeapon=Models.view(hands,handCamera),sound=createSound();
  let dirty=true;
  function resize(){
    dirty=true;
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.6,Math.sqrt(3400000/(innerWidth*innerHeight))));
    renderer.setSize(innerWidth,innerHeight,false);
    camera.aspect=handCamera.aspect=innerWidth/innerHeight;
    camera.updateProjectionMatrix();handCamera.updateProjectionMatrix()
  }
  resize();window.addEventListener('resize',resize);
  const world=createWorld(scene,renderer);
  const saveKey='nimwitz.westreach.1.'+world.seed;
  let saved=null,noSave=false,ui,resetting=false;
  try{if(!window.LAN)saved=JSON.parse(localStorage.getItem(saveKey))}catch{noSave=true}
  const sim=await(joinServer(world,onEvent)||createSim(world,onEvent,saved));
  const map=createMap(world,sim);
  const game={sim,map,sound,world,playing:false,placement:null,error:'',sensitivity:1,volume:.42,resume,pause,place,slot,reset};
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
  let firing=false,aim=false,drag=false,walk=0,speed=0,ads=0,hit=0,damage=0,kick=0,swing=0;
  let turn=0,preview=null,buildAt=null,lastStep=0,stickX=0,stickY=0,lockPending=false;
  const clearInput=()=>{buttons.clear();stickX=stickY=0;firing=aim=drag=false};
  function pause(){
    game.playing=!sim.player.hp;clearInput();lockPending=false;
    if(sim.online)sim.move(sim.player,0,0,false,false,false,0);
    if(document.pointerLockElement)document.exitPointerLock();
    save();ui.update()
  }
  function resume(){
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
    const a=sim.player,k=game.sensitivity*.0023*(1-.55*ads);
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
      if(ui.page)resume();else if(game.placement)cancel();else pause();
      return
    }
    const menu={KeyB:'build',Tab:'inventory',KeyI:'inventory',KeyC:'craft',KeyF:'faction',KeyM:'map',KeyH:'help'}[code];
    if(menu){
      if(ui.page===menu)resume();else ui.open(menu);return
    }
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
  const objects=new Map(),effects=[],box=new T.BoxGeometry(1,1,1),paints=new Map(),proj=new T.Vector3();
  function cube(color){
    if(!paints.has(color))paints.set(color,new T.MeshBasicMaterial({color}));
    return new T.Mesh(box,paints.get(color))
  }
  function debris(loc,color,n){
    for(let i=0;i<n;i++){
      const m=cube(color);
      m.position.set(loc.x,loc.y,loc.z);m.scale.setScalar(.04+Math.random()*.08);scene.add(m);
      effects.push({m,life:.35+Math.random()*.21,v:new T.Vector3(Math.random()*5-2.5,Math.random()*4,Math.random()*5-2.5)})
    }
  }
  function tracer(e){
    const m=cube(0xffdd87);
    const {from,to}=e;
    m.position.set(from.x,from.y-.17,from.z);
    m.scale.set(.016,.016,m.position.distanceTo(to));
    m.lookAt(to.x,to.y,to.z);m.translateZ(m.scale.z*.5);
    scene.add(m);effects.push({m,life:.068})
  }
  function onEvent(e){
    if(!ui)return;
    const p=sim.player,self=e.a?.id===p.id;
    const play=(name,obj=e.a)=>{
      if(!obj||self)return sound.play(name);
      const x=obj.x-p.x,z=obj.z-p.z,d=Math.hypot(x,z);
      sound.play(name,Math.min(.95,5/(2+d)),(x*Math.cos(p.yaw)-z*Math.sin(p.yaw))/(d+1))
    };
    switch(e.type){
      case 'toast':ui.toast(e.text);break;
      case 'gather':
        play(e.node.type);
        if(self)ui.toast('+'+e.amount+' '+e.node.type);
        break;
      case 'shot':{
        play(e.weapon);
        if(self){
          if(e.weapon==='axe')swing=.001;else kick=1;
          if(e.hit){hit=1;$('hit').style.color=e.head?'#ff7952':'white';sound.play('hit')}
        }
        const obj=objects.get(e.a.id);
        if(obj)obj.action=1;
        if(e.weapon!=='axe')tracer(e);
        if(e.hit||e.weapon==='axe'&&self&&sim.target(p)?.kind==='node')debris(e.to,e.hit?0xffc67b:0xcd8b4c,7);
        break
      }
      case 'hurt':if(self){damage=1;sound.play('hurt')}break;
      case 'heal':case 'reload':play(e.type);break;
      case 'kill':if(e.source?.id===p.id)ui.toast('Defeated '+e.a.name);break;
      case 'death':clearInput();cancel();ui.open('');game.playing=true;break;
      case 'respawn':if(self){ui.toast('Respawned · Shield active for 45s');if(!document.pointerLockElement&&!coarse)game.playing=false}break;
      case 'storage':if(self)ui.open('storage',e.b.id);break;
      case 'explode':play('explode',e.b);debris(e.b,0xff9231,26);break;
      case 'build':
        if(self){cancel();ui.toast(sim.parts[e.b.type].name+' · Tier '+e.b.tier)}
        play('build');break
    }
  }
  function dropModel(){
    const m=new T.Group();
    for(const [y,w,h,d,c] of [[.22,.72,.42,.51,0x604122],[.44,.74,.08,.54,0xe5a03c],[.24,.15,.5,.56,0xffce65]]){
      const obj=cube(c);obj.scale.set(w,h,d);obj.position.y=y;m.add(obj)
    }
    return m
  }
  function syncObjects(dt){
    const p=sim.player,seen=new Set();
    function show(o,kind){
      if(p===o||o.hp===0)return;
      const d=Math.hypot(o.x-p.x,o.z-p.z);
      if(d>(kind==='loot'?55:kind==='actor'?190:295))return;
      const color=sim.faction(o.faction)?.color||'#bb7841';
      const tag=[kind,o.type,o.armor,o.weapon,o.open,o.tier,color].join('/');
      seen.add(o.id);
      let rec=objects.get(o.id);
      if(rec&&rec.tag!==tag){scene.remove(rec.obj);rec.label?.remove();rec=null}
      if(!rec){
        const obj=kind==='loot'?dropModel():kind==='actor'?Models.actor({...o,color}):Models.structure({...o,color});
        scene.add(obj);rec={obj,tag,x:o.x,z:o.z,walk:0,action:0};objects.set(o.id,rec)
      }
      const obj=rec.obj;
      obj.position.set(o.x,o.y,o.z);obj.rotation.y=o.yaw||0;
      if(obj.userData.rotor&&o.fuel>0)obj.userData.rotor.rotation.y+=dt*30;
      if(kind==='actor'){
        const moved=Math.hypot(o.x-rec.x,o.z-rec.z);
        rec.walk+=moved*2.4;rec.x=o.x;rec.z=o.z;
        rec.action=Math.max(0,rec.action-dt*5);
        obj.userData.update(rec.walk,Math.min(1,moved/(dt*4+.0001)),o.pitch,rec.action);
        obj.scale.y=o.crouch?.7:1;
        const friend=sim.friendly(p,o);
        let visible=d<(friend?44:18)&&sim.visible(p,o);
        if(visible){
          proj.set(o.x,o.y+sim.eye(o)+.55,o.z).project(camera);
          visible=proj.z<1&&proj.z>0&&Math.abs(proj.x)<1&&Math.abs(proj.y)<1
        }
        if(visible){
          if(!rec.label){rec.label=document.createElement('span');$('names').append(rec.label)}
          const lab=rec.label;
          lab.hidden=false;lab.textContent=o.name;lab.style.color=friend?'#9bffe8':'white';
          lab.style.left=50*(proj.x+1)+'%';lab.style.top=50*(1-proj.y)+'%'
        }else if(rec.label)rec.label.hidden=true
      }
    }
    sim.actors.forEach(a=>show(a,'actor'));sim.buildings.forEach(b=>show(b,'structure'));sim.loot.forEach(l=>show(l,'loot'));
    for(const [id,rec] of objects)if(!seen.has(id)){scene.remove(rec.obj);rec.label?.remove();objects.delete(id)}
  }
  let last=performance.now(),nextUI=0,rotor=0,lastDraw=-Infinity;
  function frame(now){
    const dt=Math.min(.1,(now-last)*.001);last=now;
    const p=sim.player;
    // Keep the last frame on the canvas while a local world is paused.
    // A server still needs UI updates and occasional frames behind menus.
    if(!game.playing&&!dirty&&(!sim.online||now-lastDraw<400)){
      if(sim.online&&now>=nextUI){nextUI=now+100;ui.update();map.draw()}
      requestAnimationFrame(frame);return
    }
    dirty=false;lastDraw=now;
    if(game.playing){
      const forward=has('KeyW')-has('KeyS')+stickY,right=has('KeyD')-has('KeyA')+stickX;
      if(has('ArrowLeft')||has('ArrowRight')||has('ArrowUp')||has('ArrowDown'))look((has('ArrowRight')-has('ArrowLeft'))*dt*850,(has('ArrowDown')-has('ArrowUp'))*dt*640);
      const x=p.x,z=p.z;
      sim.move(p,forward,right,has('Space'),has('ShiftLeft')||has('ShiftRight'),has('ControlLeft')||has('ControlRight'),dt);
      if(firing&&sim.weapons[p.weapon].auto&&!game.placement)sim.attack(p,aim);
      sim.tick(dt);
      const dist=p.grounded&&!p.ride?Math.hypot(p.x-x,p.z-z):0;
      walk+=dist*2.1;speed+=(Math.min(1,dist/(dt*4+.001))-speed)*Math.min(1,dt*10);
      if(walk-lastStep>Math.PI){lastStep=walk;sound.play('step')}
      if(p.ride&&now>rotor){rotor=now+115;sound.play('copter')}
      computeBuild()
    }else if(sim.online)sim.tick(dt);
    ads+=((aim&&p.weapon!=='axe'&&!p.reloading?1:0)-ads)*Math.min(1,dt*13);
    camera.fov=65-ads*(p.weapon==='bolt'?39:19);camera.updateProjectionMatrix();
    camera.position.set(p.x,p.y+sim.eye(p)+Math.sin(walk*2)*speed*.028,p.z);
    if(p.ride){
      camera.position.x-=Math.sin(p.yaw)*.4;
      camera.position.z-=Math.cos(p.yaw)*.4
    }
    camera.rotation.set(p.pitch,p.yaw,0,'YXZ');
    camera.updateMatrixWorld();world.update(now*.001,p);syncObjects(dt);
    for(let i=effects.length-1;i>=0;i--){
      const ef=effects[i];ef.life-=dt;
      if(ef.life<0){scene.remove(ef.m);effects.splice(i,1)}
      else if(ef.v){ef.m.position.addScaledVector(ef.v,dt);ef.v.y-=10*dt;ef.m.rotation.x+=dt*11}
    }
    if(swing>0){swing+=dt*2.28;if(swing>1)swing=0}
    const reload=p.reloading?Math.max(0,Math.min(1,1-(p.reloading-sim.time)/sim.weapons[p.weapon].reload)):0;
    animateWeapon(dt,{weapon:p.weapon,reload,swing,recoil:kick,walk,speed,ads});
    $('hit').style.opacity=hit;$('damage').style.opacity=damage;
    hit=Math.max(0,hit-dt*4);damage=Math.max(0,damage-dt*1.6);kick=Math.max(0,kick-dt*5.5);
    if(now>=nextUI){nextUI=now+66;ui.update();map.draw()}
    renderer.clear();renderer.render(scene,camera);
    if(!p.ride&&!game.placement&&p.hp){renderer.clearDepth();renderer.render(hands,handCamera)}
    $('loading').hidden=true;
    requestAnimationFrame(frame)
  }
  await document.fonts.ready;requestAnimationFrame(frame)
})().catch(e=>{
  console.error(e);
  document.querySelector('#loading span').textContent='Unable to start. '+e.message+' · Use a browser with WebGL 2 enabled.'
});
