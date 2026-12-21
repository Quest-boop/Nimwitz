// Particles, corpses, camera springs and other short-lived effects. Two instanced
// pools draw every chip, casing, spark and puff, so a firefight adds two draw calls.
window.createFx = function createFx(scene, world) {
  const T=THREE, {random,sin,cos,PI,max,min,abs,exp}=Math;
  const between=(a,b)=>a+(b-a)*random();
  const box=new T.BoxGeometry(1,1,1), dummy=new T.Object3D(), tone=new T.Color();
  function pool(size,material,shape) {
    const mesh=new T.InstancedMesh(shape,material,size), list=[];
    mesh.frustumCulled=false; mesh.count=0;
    mesh.setColorAt(0,tone.setRGB(1,1,1));
    scene.add(mesh);
    return {mesh,list,add(p){if(list.length>=size)list.shift();list.push(p);}};
  }
  const solid=pool(520,new T.MeshLambertMaterial(),box);
  const bright=pool(260,new T.MeshBasicMaterial({fog:false}),box);
  const smoke=pool(160,new T.MeshLambertMaterial({transparent:true,opacity:.36,depthWrite:false}),new T.IcosahedronGeometry(.5,0));
  const v3=(x=0,y=0,z=0)=>({x,y,z});

  function chips(p,color,n,{speed=3,up=2.5,size=.08,life=.7,glow=false,stretch=1}={}) {
    for(let i=0;i<n;i++) {
      const s=size*between(.5,1.3);
      (glow?bright:solid).add({x:p.x,y:p.y,z:p.z,v:v3(between(-speed,speed),between(.2,1)*up,between(-speed,speed)),
        r:v3(random()*6,random()*6,random()*6),w:between(-9,9),sx:s*stretch,sy:s,sz:s*between(.6,1.2),
        color:Array.isArray(color)?color[i%color.length]:color,life:life*between(.6,1.2),max:life,g:12,floor:true});
    }
  }
  function puff(p,color,n,{size=.5,rise=.7,spread=.6,life=1.1}={}) {
    for(let i=0;i<n;i++) smoke.add({x:p.x+between(-spread,spread)*.4,y:p.y+between(0,spread)*.4,z:p.z+between(-spread,spread)*.4,
      v:v3(between(-spread,spread),between(.3,1)*rise,between(-spread,spread)),r:v3(random()*6,random()*6,0),w:between(-1,1),
      sx:size,sy:size,sz:size,grow:size*between(1,2),color,life:life*between(.7,1.2),max:life,g:0,drag:2.2});
  }
  function tracer(from,to,color=0xffdd87) {
    const dx=to.x-from.x,dy=to.y-from.y,dz=to.z-from.z,l=Math.hypot(dx,dy,dz);
    if(l<2) return;
    const speed=260, len=min(7,l*.5);
    bright.add({x:from.x+dx/l*len*.5,y:from.y+dy/l*len*.5,z:from.z+dz/l*len*.5,v:v3(dx/l*speed,dy/l*speed,dz/l*speed),
      look:v3(dx/l,dy/l,dz/l),sx:.022,sy:.022,sz:len,color,life:max(.02,(l-len)/speed),max:1,g:0,fixed:true});
  }
  function casing(p,yaw,big) {
    solid.add({x:p.x,y:p.y,z:p.z,v:v3(cos(yaw)*between(1.4,2.4),between(1.4,2.4),-sin(yaw)*between(1.4,2.4)),r:v3(random()*6,random()*6,0),w:22,
      sx:.018,sy:.018,sz:big?.075:.042,color:0xf0b548,life:1.4,max:1.4,g:11,floor:true});
  }
  function explode(p) {
    chips(p,[0xff9231,0xffd257,0xff5a1c],34,{speed:8,up:9,size:.22,life:.6,glow:true});
    chips(p,[0x57493b,0x6d5b45,0x3b332c],30,{speed:7,up:10,size:.16,life:1.5});
    puff({x:p.x,y:p.y+.5,z:p.z},0x4a4642,16,{size:1.4,rise:3,spread:3.4,life:2.2});
    flash(p,0xffa040,60,.35);
  }
  // One shared light for muzzle flashes and blasts. Falls back to the lantern.
  let lit=null;
  function flash(p,color=0xffb45a,power=16,life=.06) {lit={x:p.x,y:p.y,z:p.z,color,power,life,max:life};}

  function step(set,dt) {
    const {mesh,list}=set;
    for(let i=list.length-1;i>=0;i--) {
      const p=list[i];
      p.life-=dt;
      if(p.life<=0) {list.splice(i,1);continue;}
      p.v.y-=p.g*dt;
      if(p.drag) {const k=exp(-p.drag*dt);p.v.x*=k;p.v.y*=k;p.v.z*=k;}
      p.x+=p.v.x*dt;p.y+=p.v.y*dt;p.z+=p.v.z*dt;
      if(p.floor) {
        const y=world.height(p.x,p.z)+p.sy*.5;
        if(p.y<y) {p.y=y;p.v.y=abs(p.v.y)*.32;p.v.x*=.55;p.v.z*=.55;p.w*=.5;}
      }
    }
    mesh.count=list.length;
    list.forEach((p,i)=>{
      const k=p.fixed?1:min(1,p.life/p.max*2.4), g=p.grow?p.grow*(1-p.life/p.max):0;
      dummy.position.set(p.x,p.y,p.z);
      dummy.scale.set((p.sx+g)*k,(p.sy+g)*k,(p.sz+g)*k);
      if(p.look) dummy.lookAt(p.x+p.look.x,p.y+p.look.y,p.z+p.look.z);
      else {p.r.x+=p.w*dt;p.r.z+=p.w*dt*.7;dummy.rotation.set(p.r.x,p.r.y,p.r.z);}
      dummy.updateMatrix();
      mesh.setMatrixAt(i,dummy.matrix); mesh.setColorAt(i,tone.set(p.color));
    });
    mesh.instanceMatrix.needsUpdate=true;
    if(mesh.instanceColor) mesh.instanceColor.needsUpdate=true;
    mesh.visible=list.length>0;
  }

  // Bodies fall away from the shot, settle on the slope, then sink.
  const bodies=[];
  function body(obj,a,source) {
    const t=source?Math.atan2(a.x-source.x,a.z-source.z)-(a.yaw||0):PI;
    const beast=a.kind && a.kind!=='raider' && a.kind!=='trader';
    bodies.push({obj,t:0,beast,back:cos(t)>0?1:-1,lean:beast?(random()<.5?1:-1):0,twist:between(-.5,.5),yaw:a.yaw||0,
      slide:v3(sin(t+(a.yaw||0))*1.1,0,cos(t+(a.yaw||0))*1.1),dust:false});
    if(bodies.length>14) scene.remove(bodies.shift().obj);
  }
  function settle(dt) {
    for(let i=bodies.length-1;i>=0;i--) {
      const b=bodies[i], o=b.obj;
      b.t+=dt;
      const k=min(1,b.t/.62), f=k*k*(1-.0*k), bounce=b.t>.62?sin(min(1,(b.t-.62)/.28)*PI)*.06:0;
      o.rotation.set(0,b.yaw+b.twist*k,0);
      if(b.beast) o.rotateZ(b.lean*(f*PI*.5-bounce));
      else {
        // Lie along the slope instead of cutting into it.
        const h=b.yaw+b.twist, x=o.position.x, z=o.position.z;
        const rise=Math.atan2(world.height(x+sin(h)*b.back*1.6,z+cos(h)*b.back*1.6)-world.height(x,z),1.6);
        o.rotateX(b.back*(f*(PI*.49-max(-.7,min(.7,rise)))-bounce));
      }
      const slow=exp(-b.t*4);
      o.position.x+=b.slide.x*slow*dt*2;o.position.z+=b.slide.z*slow*dt*2;
      o.position.y=max(-.8,world.height(o.position.x,o.position.z))+(b.beast?.2:.13)*k-max(0,b.t-9)*.3;
      o.userData.update?.({dt,hit:max(0,.8-b.t),pose:null,far:true,action:0});
      if(!b.dust && k===1) {b.dust=true;puff(o.position,0xb9a889,5,{size:.35,spread:1.1,rise:.4,life:.8});}
      if(b.t>11.5) {scene.remove(o);bodies.splice(i,1);}
    }
  }

  let shake=0;
  return {chips,puff,tracer,casing,explode,flash,body,
    shake(n){shake=min(1.2,shake+n);},
    // Offsets for the camera this frame.
    get jolt(){const s=shake*shake;return {x:(random()-.5)*s*.09,y:(random()-.5)*s*.09,r:(random()-.5)*s*.07};},
    update(dt,lantern) {
      step(solid,dt);step(bright,dt);step(smoke,dt);settle(dt);
      shake=max(0,shake-dt*2.1);
      if(lit) {
        world.lamp(2,lit.x,lit.y,lit.z,lit.power*lit.life/lit.max,lit.color);
        lit.life-=dt;if(lit.life<=0) lit=null;
      } else if(lantern) world.lamp(2,lantern.x,lantern.y,lantern.z,lantern.power,0xffc98a);
      else world.lamp(2,0,-50,0,0);
    }
  };
};
