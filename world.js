/* The Westreach. All coordinates in metres, north is -Z. */
window.createWorld = function createWorld(scene, renderer){
  const T=THREE, PI=Math.PI, TAU=PI*2, {min,max,floor,hypot,abs,sin,cos,sqrt}=Math;
  const seed=741993;
  let state=seed;
  function rand(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
  const pick=a=>a[floor(rand()*a.length)], mix=(a,b,t)=>a+(b-a)*t;
  const clamp=t=>min(1,max(0,t));
  function smooth(a,b,t){let k=clamp((t-a)/(b-a));return k*k*(3-2*k)}
  function hash(i,j){
    let n=Math.imul(i,374761393)+Math.imul(j,668265263)|0;
    n=Math.imul(n^(n>>>13),1274126177);
    return ((n^(n>>>16))>>>0)/2147483648-1;
  }
  function noise(x,z,d){
    x/=d;z/=d;
    let i=floor(x),j=floor(z),u=smooth(0,1,x-i),v=smooth(0,1,z-j);
    return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v)
  }

  // Drainage basins, mountain ridge and outer islands.
  const peaks=[[-138,-205,122,101],[-82,-224,148,121],[-26,-185,102,74],
    [32,-244,174,117],[90,-217,118,98],[159,-198,104,72],[241,-266,142,84],
    [-276,-246,124,79],[-298,-60,110,59],[-196,79,103,45],[255,130,104,52],
    [-12,328,98,54],[330,16,106,64],[-390,77,72,50]];
  const islands=[[-354,332,68,62],[315,366,60,49],[420,-285,55,52],[-405,-265,54,48],[95,462,41,29],[-433,205,37,35],[467,128,35,46],[230,-427,66,34]];
  const river=z=>31+18*sin(z*.022+1.4)+8*sin(z*.043-.5)+max(0,-z-110)*.25;
  const width=z=>8+3.1*cos(z*.025)+smooth(138,390,z)*11;
  const bridges=[-40,89,239,-145].map(z=>({x:river(z),z,d:width(z)+7}));
  const ponds=[[-154,127,62,42],[153,274,75,65],[-273,-145,57,39],[262,-32,27,19],[30,-100,26,30]];
  const pois=[
    {x:-29,z:-52,name:'Cedar Crossing',kind:'town',r:22,h:3.7},
    {x:97,z:-76,name:'Relay 06',kind:'radio',r:14,h:22},
    {x:157,z:47,name:'Fort Delta',kind:'outpost',r:23},
    {x:-197,z:60,name:'Timberline Mine',kind:'mine',r:14},
    {x:-292,z:-62,name:'The Hollows',kind:'cave',r:13},
    {x:-160,z:-183,name:'Frostwatch',kind:'outpost',r:21},
    {x:36,z:-271,name:'Northstar',kind:'radio',r:13},
    {x:187,z:-215,name:'Glacier Mine',kind:'mine',r:14},
    {x:321,z:-83,name:'Sunken Tomb',kind:'monument',r:18},
    {x:213,z:150,name:'Red Rock',kind:'town',r:22},
    {x:145,z:180,name:'The Silo',kind:'monument',r:20},
    {x:-65,z:230,name:'Old Fen',kind:'town',r:23},
    {x:-280,z:190,name:'Woodland Camp',kind:'outpost',r:21},
    {x:-354,z:332,name:'Harbor Relay',kind:'radio',r:12},
    {x:315,z:366,name:'Pirate Cove',kind:'cave',r:12},
    {x:194,z:-329,name:'Snowdrift',kind:'town',r:21}
  ];
  function shape(x,z){
    let hills=noise(x,z,63)*9+noise(x,z,29)*3.2+noise(x,z,11)*.85;
    let h=10.5+hills+noise(x,z,132)*6;
    let ridge=0;
    for(let i=0;i<peaks.length;i++){
      let [px,pz,r,amp]=peaks[i],dx=abs(x-px),dz=abs(z-pz);
      if(dx>r||dz>r)continue;
      let s=max(dx,dz)*.9+(dx+dz)*.18;
      ridge=max(ridge,amp*(1-s/r));
    }
    ridge*=1+noise(x,z,14)*.12+noise(x,z,36)*.18;
    h+=ridge*.58;
    // Limestone bluffs over the starting valley.
    h+=smooth(68,0,hypot(x-97,z+76))*15+smooth(82,0,hypot(x+90,z+20))*12;
    h=mix(h,12.5+.14*z+noise(x,z,12)*.65,smooth(50,10,hypot(x,z*.85)));
    let edge=1-hypot(x/422,z/419)+noise(x,z,114)*.15+noise(x,z,41)*.055;
    let coast=edge*330;
    for(let i=0;i<islands.length;i++){
      let [ix,iz,rx,rz]=islands[i];
      if(abs(x-ix)<rx+40&&abs(z-iz)<rz+40)
        coast=max(coast,(1-hypot((x-ix)/rx,(z-iz)/rz))*rx);
    }
    let bank=abs(x-river(z))-width(z);
    bank=max(bank,(-z-198)*.9);
    for(let i=0;i<ponds.length;i++){
      let [px,pz,rx,rz]=ponds[i];
      if(abs(x-px)<rx+65&&abs(z-pz)<rz+65)
        bank=min(bank,(hypot((x-px)/rx,(z-pz)/rz)-1)*rz);
    }
    if(z>165 && x>0 && x<260){
      let fen=(noise(x,z,25)+.32)*14+max(0,hypot(x-125,z-285)-92);
      bank=min(bank,fen);
    }
    let water=min(bank,coast)+noise(x,z,11)*1.15+noise(x,z,6)*.45;
    let beach=max(-8,water*.29);
    h=water<0?max(-7.2,beach):mix(beach,max(2.7,h),smooth(3,54,water));
    for(let b of bridges){
      let dl=abs(z-b.z),dw=abs(x-b.x)-b.d;
      h=mix(h,1.3,smooth(7,2,dl)*smooth(-4,1,dw)*smooth(12,2,dw));
    }
    return h;
  }
  for(let p of pois)p.h=p.h??max(2.7,shape(p.x,p.z));
  const N=512,step=2,heights=new Float32Array((N+1)**2);
  for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
    let x=i*step-512,z=j*step-512,h=shape(x,z);
    for(let p of pois){
      if(abs(x-p.x)>p.r+13||abs(z-p.z)>p.r+13)continue;
      h=mix(h,p.h,smooth(p.r+13,p.r,hypot(x-p.x,z-p.z)))
    }
    heights[j*(N+1)+i]=h;
  }
  function ground(x,z){
    let u=x*.5+256,v=z*.5+256,i=floor(u),j=floor(v);
    if(i<0||j<0||i>=N||j>=N)return -7;
    u-=i;v-=j;
    let a=i+j*(N+1),b=a+N+1;
    return u+v<1?heights[a]*(1-u-v)+heights[a+1]*u+heights[b]*v:
      heights[b+1]*(u+v-1)+heights[a+1]*(1-v)+heights[b]*(1-u);
  }
  function height(x,z){
    for(let b of bridges)if(abs(z-b.z)<2.35&&abs(x-b.x)<b.d+.5)return max(ground(x,z),1.37);
    return ground(x,z);
  }
  function biome(x,z,y=ground(x,z)){
    if(y<=0)return 'water';
    let n=noise(x,z,40)*36;
    if(z+n<-170||y>40)return 'snow';
    if(x+n>170&&z<209+n)return 'desert';
    if(z+n>183&&x>-114-n&&x<291+n)return 'swamp';
    if(x+n<-86||x>101+n&&z<-40)return 'forest';
    return 'grassland';
  }

  // Collision grid shared by player movement, NPCs and ballistics.
  const nodes=[],grid=new Map();
  const gridKey=(x,z)=>floor(x/12)*1000+floor(z/12);
  function solid(x,y,z,w,h,d,node=null){
    const o={x,y,z,w:w*.5,h:y+h,d:d*.5,node};
    // Include one metre of overlap for rays passing through cell corners.
    for(let i=floor((x-o.w-1)/12);i<=floor((x+o.w+1)/12);i++)
      for(let j=floor((z-o.d-1)/12);j<=floor((z+o.d+1)/12);j++){
        let k=i*1000+j;
        if(!grid.has(k))grid.set(k,[]);
        grid.get(k).push(o);
      }
  }
  function blocked(x,z,r=.36,y=height(x,z)){
    for(let i=floor((x-r)/12);i<=floor((x+r)/12);i++)
    for(let j=floor((z-r)/12);j<=floor((z+r)/12);j++){
      let list=grid.get(i*1000+j);
      if(!list)continue;
      for(let o of list){
        if(o.h<y+.08||o.y>y+1.72||(o.node&&o.node.left<=0))continue;
        if(o.node){
          if((x-o.x)**2+(z-o.z)**2<(o.w+r)**2)return true;
        }else if(max(abs(x-o.x)-o.w,0)**2+max(abs(z-o.z)-o.d,0)**2<r*r)return true;
      }
    }
    return false;
  }
  function ray(x,y,z,dx,dy,dz,range=600){
    let result=Infinity,last=-Infinity;
    if(!Number.isFinite(x+y+z+dx+dy+dz+range))return 0;
    // Sweep the line through each occupied cell, then refine terrain contacts.
    for(let d=0;;d=min(range,d+1)){
      let px=x+dx*d,pz=z+dz*d;
      if(y+dy*d<height(px,pz)){
        let l=max(0,d-1),h=d;
        for(let n=0;n<7;n++){
          let m=(l+h)*.5;
          if(y+dy*m<height(x+dx*m,z+dz*m))h=m;else l=m;
        }
        return min(result,h);
      }
      let key=gridKey(px,pz);
      if(last!==key){
        last=key;
        let list=grid.get(key);
        if(list)for(let o of list){
          if(o.node&&o.node.left<=0)continue;
          let l=(o.y-y)/(dy||1e-9),h=(o.h-y)/(dy||1e-9);
          if(l>h)[l,h]=[h,l];
          if(h<0||l>range)continue;
          let ax=o.x-x,az=o.z-z;
          if(o.node){
            let k=dx*dx+dz*dz,b=dx*ax+dz*az,c=ax*ax+az*az-o.w*o.w,q=b*b-k*c;
            if(q<0||k===0&&c>0)continue;
            if(k){q=sqrt(q);l=max(l,(b-q)/k);h=min(h,(b+q)/k)}
          }else{
            let rx=dx||1e-9,rz=dz||1e-9;
            l=max(l,(ax-Math.sign(rx)*o.w)/rx,(az-Math.sign(rz)*o.d)/rz);
            h=min(h,(ax+Math.sign(rx)*o.w)/rx,(az+Math.sign(rz)*o.d)/rz);
          }
          if(l<=h&&h>=0&&l<=range)result=min(result,max(0,l));
        }
      }
      if(d>=range||d>=result)return result;
    }
  }

  // Chunked meshes bake each face's tint into a single vertex-colour material.
  const mat=new T.MeshLambertMaterial({vertexColors:true});
  const colors=new Map();
  function color(c){
    if(typeof c!=='number')return c;
    if(!colors.has(c))colors.set(c,new T.Color(c));
    return colors.get(c);
  }
  const tint=new T.Color();
  const polyPoints=[new T.DodecahedronGeometry(1,0),new T.IcosahedronGeometry(1,0)].map(g=>g.attributes.position.array);
  class Batch {
    constructor(){this.vertices=[];this.colors=[]}
    tri(a,b,c,t,k=1){
      let q=color(t);
      this.vertices.push(...a,...b,...c);
      let r=q.r*k,g=q.g*k,u=q.b*k;
      this.colors.push(r,g,u,r,g,u,r,g,u)
    }
    quad(a,b,c,d,t,k=1){this.tri(a,b,c,t,k);this.tri(a,c,d,t,k)}
    box(x,y,z,w,h,d,t,rot=0){
      w*=.5;h*=.5;d*=.5;
      let c=cos(rot),s=sin(rot),p=(i,j,k)=>[x+w*i*c-d*k*s,y+h*j,z+w*i*s+d*k*c];
      let a=p(-1,-1,-1),b=p(1,-1,-1),e=p(1,-1,1),f=p(-1,-1,1),A=p(-1,1,-1),B=p(1,1,-1),E=p(1,1,1),F=p(-1,1,1);
      this.quad(a,b,e,f,t,.76);this.quad(A,F,E,B,t);
      this.quad(a,A,B,b,t);this.quad(b,B,E,e,t);this.quad(e,E,F,f,t);this.quad(f,F,A,a,t);
    }
    poly(x,y,z,w,h,d,t,rot=0,shape=0){
      let pts=polyPoints[shape],c=cos(rot),s=sin(rot),p=i=>[x+w*pts[i]*c-d*pts[i+2]*s,y+h*pts[i+1],z+w*pts[i]*s+d*pts[i+2]*c];
      for(let i=0;i<pts.length;i+=9)this.tri(p(i),p(i+3),p(i+6),t)
    }
    trunk(x,y,z,r,top,h,t,n=7,rot=0){
      const pt=(i,r,u)=>[x+r*sin(i*TAU/n+rot),u,z+r*cos(i*TAU/n+rot)];
      for(let i=0;i<n;i++){
        let a=pt(i,r,y),b=pt(i+1,r,y),c=pt(i+1,top,y+h),d=pt(i,top,y+h);
        this.tri(a,b,c,t);
        if(top){this.tri(a,c,d,t);this.tri([x,y+h,z],d,c,t)}
        this.tri([x,y,z],b,a,t,.78);
      }
    }
    beam(a,b,r,t){
      let u=new T.Vector3(...a),v=new T.Vector3(...b),k=v.clone().sub(u).normalize();
      let m=new T.Vector3(0,1,0);
      if(abs(k.y)>.9)m.set(0,0,1);
      m.cross(k).normalize().multiplyScalar(r);
      let n=k.clone().cross(m);
      let p=(u,i,j)=>u.clone().addScaledVector(m,i).addScaledVector(n,j).toArray();
      let q=(u,i)=>p(u,i===1||i===2?1:-1,i>=2?1:-1);
      for(let i=0;i<4;i++){let j=(i+1)%4;this.quad(q(u,i),q(u,j),q(v,j),q(v,i),t)}
    }
    geo(){
      let g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(this.vertices,3));
      g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));
      g.computeVertexNormals();return g;
    }
    add(m=mat,casts=true){
      if(headless||!this.vertices.length)return;
      let obj=new T.Mesh(this.geo(),m);
      obj.castShadow=casts;obj.receiveShadow=true;
      scene.add(obj);return obj;
    }
  }

  // Lighting is anchored to the player, keeping near-field shadows sharp across the map.
  const headless=!scene;
  scene=scene||new T.Scene();
  scene.background=new T.Color(0xcdeafa);
  scene.fog=new T.Fog(0xcdeafa,62,335);
  const sun=new T.DirectionalLight(0xffebc4,2.21);
  const hemi=new T.HemisphereLight(0xe0efff,0xf7d9c7,1.68);
  scene.add(sun,sun.target,hemi);
  const shadows=renderer&&renderer.shadowMap;
  if(shadows){
    shadows.enabled=true;shadows.type=T.PCFShadowMap;
    sun.castShadow=true;
    Object.assign(sun.shadow.camera,{near:1,far:175,top:40,bottom:-40,left:-40,right:40});
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.04;sun.shadow.bias=-.0002;
  }
  const sky=new T.Mesh(new T.SphereGeometry(1,32,16),new T.ShaderMaterial({
    depthWrite:false,side:T.BackSide,fog:false,
    uniforms:{low:{value:new T.Color()},mid:{value:new T.Color()},top:{value:new T.Color()},glow:{value:new T.Color()},
      sun:{value:new T.Vector3(.46,.39,-1).normalize()},moon:{value:new T.Vector3(-.5,.62,-.6).normalize()},dark:{value:0},clock:{value:0}},
    vertexShader:`varying vec3 direction;
    void main(){direction=position;vec4 v=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=v.xyww;}`,
    fragmentShader:`varying vec3 direction;
    uniform vec3 low,mid,top,glow,sun,moon;uniform float dark,clock;
    float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
    void main(){
      vec3 d=normalize(direction);
      float h=max(0.,d.y);
      vec3 c=mix(low,mid,smoothstep(-.04,.355,h));
      c=mix(c,top,smoothstep(.32,1.,h));
      float s=max(0.,dot(d,sun)),m=dot(d,moon);
      c+=glow*(.29*pow(s,11.)+.42*pow(s,160.))+(1.-dark)*glow*.85*smoothstep(.99845,.99864,s);
      if(dark>.01){
        vec3 cell=floor(d*95.),f=fract(d*95.)-.5;float n=hash(cell);
        float star=step(.986,n)*smoothstep(.3,.06,length(f))*(.65+.35*sin(clock*2.+n*900.));
        c+=dark*star*smoothstep(.02,.25,h)*vec3(.85,.93,1.);
        float disc=smoothstep(.9986,.9989,m),bite=smoothstep(.9984,.9988,dot(d,normalize(moon+vec3(.022,.012,0.))));
        c=mix(c,vec3(.94,.96,.88),dark*disc*(1.-bite*.85));
        c+=dark*vec3(.24,.33,.5)*.5*pow(max(0.,m),42.);
      }
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  }));
  sky.frustumCulled=false;sky.renderOrder=-20;scene.add(sky);
  const cloudBatch=new Batch();
  for(let i=0;i<31;i++){
    let a=i/31*TAU-.04,b=248+rand()*65,x=sin(a)*b,z=cos(a)*b,y=71+rand()*58;
    for(let j=0;j<8;j++){
      let h=(10+rand()*13)*(1-abs(j-4)*.17);
      cloudBatch.box(x+(j-4)*7,y+h*.5+j*.041,z+rand()*10,17+rand()*16,h,15+rand()*14,0xfaffff);
    }
  }
  const clouds=cloudBatch.add(new T.MeshBasicMaterial({vertexColors:true,fog:false}),false);
  // Unlit materials follow the time of day through a multiplier.
  const flat=[];
  if(clouds){clouds.receiveShadow=false;flat.push([clouds.material,new T.Color(1,1,1)])}

  const chunks=[];
  function chunk(obj,x,z,dist){
    if(obj){obj.visible=false;chunks.push({obj,x,z,limit:dist*dist})}
  }
  const terrainTiles=[];
  const fields={
    grassland:[0x83b749,0xa5c858],forest:[0x4f9a4b,0x87b949],
    snow:[0xd9e9ea,0xffffff],swamp:[0x558b63,0x91a34b],
    desert:[0xcd8150,0xf7c478],water:[0xe5cf95,0xffe3aa]
  };
  function terrainTriangle(mesh,a,b,c){
    const x=(a[0]+b[0]+c[0])/3,y=(a[1]+b[1]+c[1])/3,z=(a[2]+b[2]+c[2])/3;
    if(y<-3.5)return;
    let k=biome(x,z,y),pal=fields[k];
    let slope=(max(a[1],b[1],c[1])-min(a[1],b[1],c[1]))*.5;
    let v=noise(x,z,15)*.35+noise(x,z,31)*.35+noise(x,z,6)*.2;
    tint.copy(color(pal[0])).lerp(color(pal[1]),clamp(.5+v));
    if(slope>.49){
      let rock=k==='desert'?0xb45832:k==='snow'?0x708596:0x777a70;
      tint.lerp(color(rock),smooth(k==='snow'?.78:.48,1.23,slope))
    }
    if(y<1.7)tint.lerp(color(k==='swamp'?0x8c8962:0xf6d394),smooth(1.7,.5,y));
    for(let p of pois){
      let dx=abs(x-p.x),dz=abs(z-p.z);
      if(dx>p.r||dz>p.r)continue;
      if(dx<2.2||dz<2.2||p.kind==='outpost'||p.kind==='mine')
        tint.lerp(color(0xb99368),smooth(p.r,p.r-5,hypot(dx,dz))*.75)
    }
    let trail=abs(x-(10+z*.38+sin(z*.12)*2.5));
    if(z>-43&&z<62&&trail<3)tint.lerp(color(0xdeae6b),smooth(3,1,trail)*.93);
    mesh.tri(a,b,c,tint,.96+rand()*.086)
  }
  if(!headless){
    for(let row=0;row<N;row+=32)for(let col=0;col<N;col+=32){
      let mesh=new Batch();
      for(let j=row;j<row+32;j++)for(let i=col;i<col+32;i++){
        let x=i*2-512,z=j*2-512,k=i+j*(N+1);
        let a=[x,heights[k],z],b=[x,heights[k+(N+1)],z+2],c=[x+2,heights[k+1],z],d=[x+2,heights[k+N+2],z+2];
        terrainTriangle(mesh,a,b,c);terrainTriangle(mesh,c,b,d);
      }
      const tile=mesh.add(mat,false);
      if(tile)terrainTiles.push(tile);
      chunk(tile,col*2-480,row*2-480,382);
    }
  }
  let water;
  if(!headless) {
    // A depth-coloured surface with broken foam at the shore, and small moving flecks.
    let m=new Batch();
    for(let z=-544;z<544;z+=4)for(let x=-544;x<544;x+=4){
      let y=ground(x+2,z+2);
      if(y>2.7||y<-5.1)continue;
      tint.copy(color(0x66e1d8)).lerp(color(0x0c98c7),smooth(-.2,-4,y));
      tint.lerp(color(0x1069b0),smooth(-4,-8,y)*.82);
      let a=[x,0,z],b=[x,0,z+4],c=[x+4,0,z+4],d=[x+4,0,z];
      m.tri(a,b,c,tint,.95+rand()*.1);m.tri(a,c,d,tint,.95+rand()*.1);
    }
    const waterMat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
    m.add(waterMat,false);
    flat.push([waterMat,new T.Color(1,1,1)]);
    const deep=new T.MeshBasicMaterial({color:0x158dc2});flat.push([deep,deep.color.clone()]);
    let ocean=new T.Mesh(new T.PlaneGeometry(2500,2500),deep);
    ocean.rotation.x=-PI*.5;ocean.position.y=-.12;scene.add(ocean);
    let glints=new Batch();
    for(let i=0;i<6000;i++){
      let x=rand()*1060-530,z=rand()*1060-530,y=ground(x,z);
      if(y>0||y<-5)continue;
      let w=.5+rand()*2.6,d=.09+rand()*.23;
      glints.quad([x,.045,z],[x+.37,.045,z+d],[x+w+.37,.045,z+d],[x+w,.045,z],y>-.55?0xffffff:pick([0x91e3e4,0x68cee9,0x58bcd7,0xd0eff1]));
    }
    water=glints.add(waterMat,false);
  }
  // Decorative undergrowth, petals and pebbles only render in nearby cells.
  if(!headless){
    const foliageMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    function undergrowth(g,x,z){
      let y=ground(x,z),region=biome(x,z,y);
      if(y<.35||blocked(x,z,.8,y)||pois.some(p=>(x-p.x)**2+(z-p.z)**2<p.r**2))return;
      if(z>-43&&z<62&&abs(x-10-z*.38-sin(z*.12)*2.5)<2.1)return;
      if(region==='snow'||rand()<.134){
        let r=.07+rand()*.26;
        g.poly(x,y-.02,z,r,r*.56,r*.81,region==='snow'?0xb3bdc3:0x968f79,rand()*6,1);
        return;
      }
      let dry=region==='desert',reeds=y<.91&&region==='swamp';
      let c=dry?0xd69b4b:pick([0x6daa36,0x92c445,0xa4ca51,0x659f32,0xd7da53]);
      let h=(.25+rand()*.42)*(reeds?2.65:1);
      for(let j=-2;j<=2;j++){
        let l=x+j*.112,v=z+rand()*.22;
        let top=[l+j*.155-.08,y+h*(1-.19*abs(j)),v+.09];
        g.tri([l-.082,y-.12,v],[l+.08,y-.12,v-.068],top,c,1-j*.082);
      }
      if(!dry&&rand()<.12){
        let c=pick([0xffd23c,0xfef3cc,0xff6e36,0xf5f9ff]);
        for(let i=-1;i<=1;i++)g.poly(x+i*.16,y+h*.78-rand()*.1,z+rand()*.18,.082,.078,.082,c,0,1)
      }
    }
    for(let row=0;row<16;row++)for(let col=0;col<16;col++){
      let mesh=new Batch(),x=col*64-512,z=row*64-512;
      for(let j=0;j<175;j++)undergrowth(mesh,x+rand()*64,z+rand()*64);
      if((x===-64||x===0)&&(z===-64||z===0))
        for(let j=0;j<240;j++)undergrowth(mesh,x*.25+rand()*16,z*.25+rand()*16);
      chunk(mesh.add(foliageMat,false),x+32,z+32,98);
    }
  }
  state=seed+213;
  // Landmarks are built from the same primitives as their collision volumes.
  const soot=0x364349,timber=0x815237,rust=0xc04925,chalk=0xe8ddbe;
  for(let b of bridges){
    let g=new Batch(),{x,z,d}=b;
    g.box(x,1.18,z,d*2+.75,.33,4.7,0x634731);
    solid(x,.95,z,d*2+.6,.38,4.7);
    for(let j=-floor(d*2);j<=floor(d*2);j++)
      g.box(x+j*.5,1.31,z,.485,.12,4.7,pick([0xa87e53,0xaa774a,0xaa7345,0x93613d]));
    for(let s of [-1,1]){
      let p=z+s*2.22;
      g.box(x,2.19,p,d*2,.12,.14,soot);
      solid(x,1.3,p,d*2,.87,.14);
      g.box(x,.91,p,d*2,.36,.36,soot);
      for(let j=-3;j<=3;j++){
        let q=x+j*d/3;
        g.box(q,.07,p,.4,4.8,.47,soot);g.box(q,2.34,p,.45,.16,.51,0xffae32);
      }
      for(let j=-1;j<=1;j+=2){
        let u=x+j*d*.66;
        g.box(u,3.78,p,.44,5,.44,rust);
        g.beam([u,6.1,p],[x+j*d,1.45,p],.17,rust);
        g.beam([u,6.1,p],[x,3.2,p],.14,rust);
        for(let n=1;n<5;n++)g.box(mix(x,u,n*.2),2.54+n*.29,p,.09,1.32+n*.58,.09,soot)
      }
    }
    chunk(g.add(),x,z,365);
  }
  for(let p of pois){
    let {x,z,h:y,kind}=p,m=new Batch();
    function block(a,b,c,w,h,d,t){
      m.box(x+a,y+b+h*.5,z+c,w,h,d,t);solid(x+a,y+b,z+c,w,h,d);
    }
    function house(a,c,w,d,wall,roof,h=3.8){
      let f=c+d*.5,b=c-d*.5,l=a-w*.5,r=a+w*.5;
      block(a,0,b,w,h,.23,wall);
      for(let edge of [l,r]){
        block(edge,0,c,.23,h,d,wall);
        const sign=edge===l?-1:1;
        for(let j of [-1,1]){
          let u=x+edge+sign*.16,v=z+c+j*d*.225;
          m.box(u,y+1.94,v,.13,1.56,1.33,timber);
          m.box(u+sign*.066,y+1.94,v,.09,1.26,1.02,0x273747);
          m.box(u+sign*.122,y+1.94,v,.07,1.39,.08,chalk);
          m.box(u+sign*.122,y+1.94,v,.07,.08,1.11,chalk);
          if(j===1)for(let dy of [1.35,1.92]){
            const ax=u+sign*.19;
            m.beam([ax,y+dy,v-.81],[ax,y+dy+.51,v+.81],.108,0x8c6543);
          }
        }
        m.box(x+edge,y+.27,z+c,.43,.54,d,0x665747);
      }
      for(let s of [-1,1]){
        block(a+s*(w+2)*.25,0,f,(w-2)*.5,h,.23,wall);
        let u=x+a+s*(w+2)*.25;
        m.box(u,y+1.94,z+f+.13,1.48,1.4,.13,timber);
        m.box(u,y+1.94,z+f+.21,1.2,1.19,.09,0x273747);
        m.box(u,y+1.94,z+f+.28,.08,1.28,.07,chalk);
        m.box(u,y+1.94,z+f+.28,1.38,.08,.07,chalk);
        for(let t of [b,f])m.box(x+a+s*w*.5,y+h*.5,z+t,.33,h,.33,timber);
        m.box(x+a+s*1.04,y+1.23,z+f,.19,2.55,.4,timber);
      }
      block(a,2.51,f,2,h-2.51,.34,wall);
      for(let j of [-1,1]){
        let q=x+a+j*(w+2)*.25;
        if(j===1)m.beam([q-.86,y+1.52,z+f+.38],[q+.84,y+2.48,z+f+.38],.13,0x906642);
        m.box(q,y+.27,z+f,(w-2)*.5,.54,.39,0x665747);
      }
      if(h>4)m.box(x+a,y+3.77,z+f+.13,w,.19,.12,timber);
      m.box(x+a,y+2.6,z+f+.6,2.68,.16,1.57,timber);
      m.box(x+a,y+.22,z+b,w+.3,.44,.4,0x665747);
      m.box(x+a,y+h-.22,z+f,w+.27,.22,.24,timber);
      // Floor and ceiling also give shelter from light inside the house.
      m.box(x+a,y+.021,z+c,w,.07,d,0x8b684d);
      m.box(x+a,y+h-.1,z+c,w,.17,d,timber);
      // Pitched roof, eaves and a brick chimney.
      let u=x+l-.51,v=x+r+.51;
      for(let s of [-1,1]){
        let front=z+c+s*(d*.5+.56);
        let pa=s===1?u:v,pb=s===1?v:u;
        m.quad([pa,y+h-.25,front],[pb,y+h-.25,front],[pb,y+h+2.36,z+c],[pa,y+h+2.36,z+c],roof);
        m.box(x+a,y+h-.27,front,w+1.16,.28,.18,roof);
        m.tri([pa,y+h-.25,front],[pa,y+h+2.36,z+c],[pa,y+h-.25,2*(z+c)-front],wall)
      }
      m.box(x+a,y+h+2.32,z+c,w+1.04,.29,.29,0x6f3724);
      m.box(x+l+1,y+h+1.48,z+c-.93,.75,3.45,.75,0x9a4d36);
      m.box(x+l+1,y+h+3.3,z+c-.93,.91,.31,.91,soot);
      solid(x+a,y+h,z+c,w,1.6,d);
    }
    function mast(a,c,H){
      let point=(s,t,k)=>[x+a+s*(3.1-2.55*k),y+H*k,z+c+t*(3.1-2.55*k)];
      for(let s of [-1,1])for(let t of [-1,1]){
        block(a+s*3,0,c+t*3,.46,2,.46,soot);
        for(let j=0;j<9;j++){
          let k=j/9,n=(j+1)/9,paint=j%2?chalk:rust;
          m.beam(point(s,t,k),point(s,t,n),.185,paint);
          m.beam(point(s,t,k),point(t,-s,n),.125,paint);
          m.beam(point(s,t,k),point(t,-s,k),.106,paint);
        }
      }
      for(let k of [.44,.78,1]){
        solid(x+a,y+H*k-.16,z+c,8-k*3,.49,8-k*3);
        m.box(x+a,y+H*k,z+c,8-k*3,.32,8-k*3,soot);
        m.box(x+a,y+H*k+.25,z+c,8-k*3,.16,8-k*3,rust);
      }
      for(let s of [-1,1]){
        m.box(x+a+s*1.6,y+H+1.57,z+c,.2,3,.18,soot);
        m.box(x+a+s*1.6,y+H+2.31,z+c,.6,2,.31,chalk);
        m.poly(x+a+s*2.1,y+H*.83,z+c+2,1.53,1.53,.28,0xc1cdc9);
      }
      m.box(x+a,y+H+2,z+c,.28,6,.28,rust);
      m.trunk(x+a,y+H+4.8,z+c,.47,.47,.89,0xff442a)
    }
    function watch(a,c){
      for(let s of [-1,1])for(let t of [-1,1]){
        block(a+s*1.7,0,c+t*1.7,.24,9.4,.24,timber);
        m.beam([x+a+s*1.7,y,z+c+t*1.7],[x+a+t*1.7,y+6.1,z+c-s*1.7],.12,timber);
      }
      block(a,6.1,c,4.95,.36,4.95,soot);
      for(let s of [-1,1]){
        block(a+s*2.2,6.45,c,.21,1.14,4.5,0x7c8051);
        block(a,6.45,c+s*2.2,4.5,1.14,.21,0x7c8051)
      }
      block(a,9.25,c,4.65,.31,4.65,soot);
    }
    if(kind==='town'){
      house(-10,-11,9,7,chalk,rust,5.3);house(7,-9,9,8,0xce974e,0x485f6a);
      house(-11,7,8,9,0xb4613a,0x365565);house(11,8,9,7,0xeed0a0,rust);
      mast(1,-17,22);
      // Broken telegraph line along the village's main road.
      for(let i=-1;i<=1;i++){
        let u=x-4,v=z+i*14;
        m.box(u,y+3.125,v,.25,6.25,.25,timber);
        m.box(u,y+5.86,v,2,.16,.21,timber);
        for(let s of [-1,1]){
          let wire=u+s*.77;
          m.box(wire,y+6.11,v,.19,.41,.19,soot);
          if(i<1){
            m.beam([wire,y+6.25,v],[wire,y+5.32,v+7],.032,soot);
            m.beam([wire,y+5.32,v+7],[wire,y+6.25,v+14],.032,soot);
          }
        }
      }
      for(let j=-3;j<=3;j++)if(j){
        m.box(x+6*j,y+1.02,z+15,.17,2.07,.17,timber);
        for(let h of [.61,1.41])m.box(x+6*j-2.5,y+h,z+15,4.92,.21,.1,timber);
      }
    }else if(kind==='outpost'){
      watch(13,12);watch(-12,-10);house(6,-10,9,7,0x7c8051,0x52593b);
      for(let s of [-1,1])for(let t of [-1,1]){
        block(10*s,0,16*t,12,1.5,.7,0xa79e87);
        block(16*s,0,10*t,.7,1.5,12,0xa79e87);
      }
      for(let j=0;j<3;j++){
        block(-8,0,1+j*3,6,2.55,2.7,[rust,0x3c6568,0xe2a537][j]);
        for(let i=-2.8;i<=2.9;i+=.34)m.box(x-8+i,y+1.29,z+2.37+j*3,.15,2.32,.08,soot)
      }
    }else if(kind==='radio'){
      mast(-3,-3,32);house(6,5,7,6,chalk,rust,3.6);
    }else if(kind==='mine'||kind==='cave'){
      for(let s of [-1,1]){
        block(6*s,0,0,5,5,12,0x615e57);
        for(let j=-2;j<=2;j++)m.poly(x+s*(7+rand()),y+2,z+j*3,5,3+rand()*3,5,0x7b7974,j,1);
        if(kind==='mine')for(let j=-1;j<3;j++){
          block(3*s,0,j*3.7,.36,4.1,.36,timber);
          m.box(x,y+3.89,z+j*3.7,6.4,.36,.36,timber);
        }
      }
      block(0,0,-6,8,5,.87,0x57595a);block(0,4.25,0,11,3.7,13,0x565754);
      m.poly(x,y+6.7,z,11,4.8,8.6,0x747471,.3);
      if(kind==='mine'){
        for(let i=-3;i<11;i++)m.box(x,y+.07,z+i,2.2,.11,.28,timber);
        for(let s of [-1,1])m.box(x+.84*s,y+.18,z+4,.13,.13,14,soot)
      }
    }else if(x===145){
      for(let a of [-5,5]){
        m.trunk(x+a,y,z,4.9,4.9,17,0xafbebd,12);m.trunk(x+a,y+17,z,4.9,.71,2.6,soot,12);
        for(let b of [1,12,15,16])m.trunk(x+a,y+b,z,5,5,.5,rust,12);
        solid(x+a,y,z,8.6,19,8.6)
      }
    }else{
      for(let a of [-10,10])for(let c=-10;c<=10;c+=5){
        block(a,0,c,2,8,2,0xe3bb79);
        block(a,7.5,c,3.3,1.3,3.3,0xe59e4d);
        if(c!==5)block(a,8.8,c,2.5,1.2,5,0xe3bb79);
      }
      m.trunk(x,y,z,3.1,1,10,0x9b6733,4,.76);m.trunk(x,y+10,z,1,0,2,0xe8b44a,4,.76);solid(x,y,z,4,11,4)
    }
    chunk(m.add(),x,z,374);
  }

  // Harvestables. Interaction data are plain records shared with the server.
  state=seed+622;
  const clusters=new Map(),variants=new Map(),visuals=[];
  function node(type,x,z,scale=.93+rand()*.25,variant){
    let y=height(x,z),bio=biome(x,z,y);
    let r=({wood:.36,stone:.94,metal:.91,scrap:.68})[type]*scale;
    if(y<.45||blocked(x,z,r+.56,y)||bridges.some(b=>abs(b.z-z)<3.3&&abs(b.x-x)<b.d+1))return;
    if(!variant){
      variant=type;
      if(type==='wood'){
        if(bio==='desert')variant='dry';
        else if(bio==='snow')variant='snow';
        else if(bio==='swamp')variant='swamp';
        else variant=rand()<.59?'pine':rand()<.77?'oak':'gold';
      }
    }
    const amount=5+floor(rand()*8);
    let n={id:nodes.length,x,y,z,r,type,left:amount,max:amount};
    nodes.push(n);
    let h=({wood:7,stone:1.4,metal:1.45,scrap:1.27})[type]*scale;
    solid(x,y-.5,z,r*2,h+.5,r*2,n);
    let cx=floor(x/96)*96+48,cz=floor(z/96)*96+48,key=variant+':'+cx+':'+cz;
    if(!clusters.has(key))clusters.set(key,{variant,cx,cz,list:[]});
    clusters.get(key).list.push({n,scale,rot:rand()*TAU,k:.83+rand()*.3});
  }
  // Keep the path down to the river clear and put the first four resources close by.
  node('wood',-3.35,-2.37,.76,'pine');
  node('stone',3.91,-3,.88);
  node('metal',-3.8,2.6,1.04);
  node('scrap',3,2.84,.95);
  node('wood',-8.3,-5.6,1.21,'pine');
  node('wood',8.75,-6.8,.83,'oak');
  node('wood',-11.4,-9.5,.85,'gold');
  node('wood',15,-11,1.11,'pine');
  node('wood',18.2,-17,.8,'pine');
  node('wood',-17,-22,1.15,'pine');
  node('stone',-6.2,-6,.78);
  node('metal',9,-9,1.22);
  node('scrap',5.5,-8.5,.88);
  for(let p of pois)for(let j=0;j<22;j++){
    let a=rand()*TAU,d=sqrt(rand())*p.r;
    node(p.kind==='mine'||p.kind==='cave'?pick(['stone','metal','metal']):'scrap',p.x+d*sin(a),p.z+d*cos(a));
  }
  for(let i=0;i<9900;i++){
    let x=rand()*982-491,z=rand()*982-491,y=ground(x,z);
    if(y<.65||hypot(x,z)<13||pois.some(p=>(p.x-x)**2+(p.z-z)**2<(p.r+1)**2))continue;
    if(z<0&&z>-65&&x>-abs(z)*.66-3&&x<abs(z)*1.03+3)continue;
    if(z>-43&&z<62&&abs(x-10-z*.38-sin(z*.12)*2.5)<2.1)continue;
    let b=biome(x,z,y),v=rand(),rough=abs(y-ground(x+2,z+1));
    if(rough>1.85||y>48)continue;
    let cover=noise(x,z,24);
    let treeChance=({grassland:.46,forest:.82,desert:.12,snow:.35,swamp:.54})[b];
    if(v<treeChance&&rough<1.8){
      if(b!=='forest'&&cover<-.23)continue;
      node('wood',x,z,.72+rand()*.69);
      if(cover>.05&&b!=='desert'||b==='forest'){
        for(let j=0;j<2;j++)node('wood',x+rand()*14-7,z+rand()*14-7,.6+rand()*.64)
      }
    }else if(v<treeChance+.39||rough>1.5||b==='desert')
      node(rand()<.55?'stone':rand()<.65?'metal':'scrap',x,z,.69+rand()*.68);
  }
  for(let p of pois)if(p.kind==='town'){
    for(let i=-1;i<=1;i++)solid(p.x-4,p.h,p.z+i*14,.25,6.25,.25);
    for(let j=-3;j<=3;j++)if(j)solid(p.x+6*j-2.5,p.h,p.z+15,5.03,1.52,.13);
  }
  // Market stalls go in last so they never shift the seeded resource layout.
  const stalls=[];
  for(let p of pois)if(p.kind==='town'){
    let at=null;
    for(let i=0;i<60&&!at;i++){
      let a=i*2.4,d=1+i*.19,x=p.x+2+d*sin(a),z=p.z+3+d*cos(a);
      if(!blocked(x,z,2.1,p.h)&&!blocked(x,z-1.45,1.1,p.h))at={x,y:height(x,z),z,name:p.name};
    }
    if(!at)continue;
    stalls.push(at);
    let {x,y,z}=at,m=new Batch();
    m.box(x,y+.48,z,3.1,.96,.95,0x8c5a34);m.box(x,y+1,z,3.35,.1,1.2,0xc08a4e);
    for(let i=0;i<6;i++)m.box(x-1.3+i*.52,y+.48,z+.49,.46,.86,.05,i%2?0x9c683e:0x7d4e2e);
    for(let s of [-1,1])for(let t of [-.5,1.9])m.box(x+s*1.6,y+1.35,z-t,.13,2.8,.13,timber);
    for(let i=0;i<8;i++){
      let u=x-1.89+i*.54;
      m.quad([u,y+2.42,z+1.05],[u+.54,y+2.42,z+1.05],[u+.54,y+2.98,z-2.1],[u,y+2.98,z-2.1],i%2?0xf4e6c6:0xd8452e);
      m.box(u+.27,y+2.3,z+1.05,.54,.26,.05,i%2?0xf4e6c6:0xd8452e);
      m.quad([u,y+2.95,z-2.1],[u+.54,y+2.95,z-2.1],[u+.54,y+2.39,z+1.05],[u,y+2.39,z+1.05],i%2?0xbfb091:0x9e3322);
    }
    m.box(x-1.05,y+1.24,z,.62,.4,.5,0x4f6a44,.2);m.box(x-1.05,y+1.46,z,.66,.06,.54,0xffc049,.2);
    m.poly(x,y+1.2,z+.1,.2,.19,.2,0xc8553a);m.poly(x+.33,y+1.18,z-.1,.17,.16,.17,0xd98a3c);
    m.trunk(x+.95,y+1.05,z,.17,.15,.44,0xb23a28,8);m.box(x+1.32,y+1.15,z+.12,.24,.2,.34,0x57666b,-.3);
    m.box(x+1.35,y+2.1,z+1.0,.2,.27,.2,0xffd778);m.box(x+1.35,y+2.27,z+1.0,.26,.07,.26,soot);
    chunk(m.add(),x,z,220);
    solid(x,y,z,3.3,1.05,1.1);
  }
  // Bake broad ground contact shading into terrain colours. The directional
  // shadow map handles moving silhouettes at close range.
  if(!headless){
    const occlusion=new Float32Array(heights.length);
    for(let n of nodes){
      let x=n.x*.5+256,z=n.z*.5+256;
      let tree=n.type==='wood',area=tree?3:1;
      for(let i=floor(x)-area;i<=floor(x)+1+area;i++)
      for(let j=floor(z)-area;j<=floor(z)+1+area;j++){
        let k=i+j*(N+1),dx=i-x,dz=j-z;
        let a=clamp(1-(dx*dx+dz*dz)*.76)*.36;
        if(tree)a=max(a,clamp(1-((dx+1.45)**2+(dz+.72)**2)*.36)*.42);
        occlusion[k]=max(occlusion[k],a);
      }
    }
    for(let tile of terrainTiles){
      let attributes=tile.geometry.attributes,c=attributes.color.array,p=attributes.position.array;
      for(let i=0;i<c.length;i+=3){
        let a=occlusion[p[i]*.5+256+(p[i+2]*.5+256)*(N+1)];
        c[i]*=1-a;c[i+1]*=1-a*.86;c[i+2]*=1-a*.61;
      }
    }
  }
  function resourceMesh(k,far=false){
    const key=far?k+'-far':k;
    if(variants.has(key))return variants.get(key);
    const m=new Batch();
    if(far){
      if(k==='stone'||k==='metal'){
        m.poly(0,.37,0,1.42,1.25,1.36,k==='stone'?0x8d9391:0x916340,.44,1);
      }else if(k==='scrap')m.box(0,.56,0,1.04,1.4,1.04,0xb64327);
      else{
        m.trunk(0,-1.45,0,.47,.26,6.3,k==='gold'?chalk:timber,3);
        if(k==='pine'||k==='snow'){
          m.trunk(0,2,0,2.54,0,4.9,k==='pine'?0x267342:0xdaf2ff,6);
          m.trunk(0,4.48,0,1.95,0,4.78,k==='pine'?0x358344:0xf2fbff,6);
        }else{
          let t={oak:0x68a733,swamp:0x407a4c,dry:0x739636,gold:0xea9e2c}[k];
          m.poly(0,5.83,0,3.66,k==='dry'?1.04:3.12,3.43,t,0,1);
        }
      }
    }else if(k==='pine'||k==='snow'){
      m.trunk(0,-1.45,0,.43,.21,8.85,0x74472d,6);
      for(let i=0;i<4;i++){
        let y=2+i*1.41,r=2.54-.41*i,h=3.86-.31*i;
        m.trunk(0,y,0,r,0,h,[0x235d40,0x267342,0x358344,0x539f46][i],8,i*.29);
        if(k==='snow')m.trunk(0,y+.4,0,r*.98,0,h-.25,0xf2fbff,8,i*.29);
      }
    }else if(k==='dry'){
      m.trunk(0,-.88,0,.48,.22,6.7,0x75472a,6);
      for(let i=0;i<7;i++){
        let a=i*TAU/7,c=cos(a),s=sin(a);
        m.tri([-.44*s,5.63,.44*c],[2.9*c,5.16,2.9*s],[.44*s,5.63,-.44*c],0x638a33);
        m.tri([-.44*s,5.63,.44*c],[.44*s,5.63,-.44*c],[2.9*c,5.16,2.9*s],0x4e7632);
        m.poly(c*1.03,5.86,s*1.03,1.38,.74,1.22,i%2?0x739636:0x83a53c,a,1)
      }
    }else if(k==='oak'||k==='gold'||k==='swamp'){
      let palette=k==='gold'?[0xde8632,0xf2b938,0xf0a12d]:k==='swamp'?[0x406a47,0x478456,0x628445]:[0x489944,0x69a936,0x85ba32];
      let bark=k==='gold'?0xe6d7b7:0x73452a;
      m.trunk(0,-1.4,0,.53,.25,7.45,bark,7);
      for(let i=0;i<4;i++){
        let a=i*.5*PI,c=cos(a),s=sin(a);
        m.beam([0,2+i*.35,0],[c*1.7,4.3+i*.37,s*1.7],.17,bark);
        m.poly(c*1.34,4.6+i*.41,s*1.34,2.28,1.97,2.19,palette[i%3],a,1);
        if(k==='swamp')m.trunk(c*2.13,1.65,s*2.13,.12,.91,3.15,0x42773f,4)
      }
      m.poly(0,6.48,0,2.73,2.28,2.68,palette[2]);
    }else if(k==='scrap'){
      m.trunk(-.2,-.37,0,.47,.47,1.69,0xb64327,9);
      for(let h of [.2,.95,1.3])m.trunk(-.2,h,0,.5,.5,.064,soot,9);
      m.trunk(-.2,.49,0,.475,.475,.21,0xfec848,9);
      m.box(.54,.13,.06,.67,.77,.89,0x6c7a79,-.36);
      m.box(.56,.54,.08,.84,.11,.96,0x3c4849,-.36);
      m.box(.54,.34,.53,.38,.16,.045,0xe1c99d,-.36);
      m.beam([-.66,.11,.61],[.54,.88,.25],.089,0x96603d);
    }else{
      let ore=k==='metal';
      m.poly(0,.37,0,1.36,1.25,1.26,ore?0x655d58:0x8d9391,.44,1);
      m.poly(.74,.11,.33,.7,.63,.85,ore?0x6f5145:0xa3a8a4,1.4,1);
      m.poly(-.48,.16,-.77,.7,.79,.73,0x6f7c82,.7,1);
      if(ore)for(let i=0;i<7;i++){
        let a=i*2.39,y=i%2===0?.8:1.18;
        m.poly(cos(a)*(1.62-y),y,sin(a)*(1.62-y),.45,.42,.42,i%2?0xcb6a38:0xe7974c,a,1)
      }
    }
    let g=m.geo();variants.set(key,g);return g
  }
  const tr=new T.Object3D(),tmpColor=new T.Color();
  if(!headless)for(let {variant,cx,cz,list} of clusters.values()){
    let obj=new T.InstancedMesh(resourceMesh(variant),mat,list.length);
    obj.castShadow=obj.receiveShadow=true;
    list.forEach(({n,scale,rot,k},i)=>{
      tr.position.set(n.x,n.y,n.z);tr.rotation.y=rot;tr.scale.setScalar(scale);tr.updateMatrix();
      obj.setMatrixAt(i,tr.matrix);obj.setColorAt(i,tmpColor.setRGB(k,k,k));
      visuals[n.id]={variant,obj,i,matrix:tr.matrix.clone(),alive:true};
    });
    scene.add(obj);chunk(obj,cx,cz,variant==='scrap'||variant==='stone'||variant==='metal'?214:314);
    const c=chunks[chunks.length-1];
    c.near=obj.geometry;c.far=resourceMesh(variant,true);
  }
  function safeSpawn(index){
    const starts=[[-20,13],[58,-13],[-48,-25],[-121,-73],[86,87],[50,42],[-147,55],[155,-104],[-93,111],[-53,-136]];
    for(let i=0;i<400;i++){
      let x=hash(index*119+91,i+57),z=hash(index*139+27,i+72);
      if(starts[index]&&i<38){
        x=starts[index][0]+x*i*.81;z=starts[index][1]+z*i*.81;
      }else{x*=361;z*=361}
      let y=height(x,z);
      if(y>1.25&&!blocked(x,z,2,y)&&abs(height(x+2,z)-y)<1.1&&abs(height(x,z+2)-y)<1.1)return {x,y,z};
    }
    return {x:0,y:height(0,0),z:0};
  }
  // ---- Time of day, weather and living scenery ------------------------------
  const env={hour:9,light:1,rain:0,snow:0,storm:0,night:0,flash:0,biome:'grassland',sheltered:false,strike:null};
  const lamps=[];
  let warm=false,precip,birds,flies,skyHour=-1,skyWet=-1,shelterAt=0,boltAt=0;
  const falling=[],shaking=new Map();
  if(!headless){
    for(let i=0;i<3;i++){const l=new T.PointLight(0xff9a45,0,i<2?19:24,1.6);lamps.push(l);scene.add(l)}
    // Rain and snow share one wrapped volume of streaks around the camera.
    const n=2600,p=new Float32Array(n*6),e=new Float32Array(n*2);
    for(let i=0;i<n;i++){
      const x=rand()*36,y=rand()*20,z=rand()*36;
      p.set([x,y,z,x,y,z],i*6);e[i*2+1]=1;
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('end',new T.BufferAttribute(e,1));
    precip=new T.LineSegments(g,new T.ShaderMaterial({transparent:true,depthWrite:false,
      uniforms:{eye:{value:new T.Vector3()},clock:{value:0},speed:{value:20},len:{value:.6},sway:{value:0},tint:{value:new T.Color(0xbfdcf0)},alpha:{value:0}},
      vertexShader:`attribute float end;uniform vec3 eye;uniform float clock,speed,len,sway;varying float fade;
      void main(){vec3 p=position;
        p.x+=sway*sin(clock*1.3+position.z*3.)+clock*1.6;p.z+=sway*cos(clock*1.1+position.x*2.);p.y-=clock*speed*(.8+.4*fract(position.x*7.));
        p.xz=mod(p.xz-eye.xz,36.)-18.+eye.xz;p.y=mod(p.y-eye.y,20.)-8.+eye.y;
        fade=smoothstep(18.,7.,length(p.xz-eye.xz));p.y+=end*len;p.x-=end*len*.08;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader:'uniform vec3 tint;uniform float alpha;varying float fade;void main(){gl_FragColor=vec4(tint,alpha*fade);}'}));
    precip.frustumCulled=false;precip.visible=false;scene.add(precip);
    birds=new T.Group();
    const wing=new T.BufferGeometry();
    wing.setAttribute('position',new T.Float32BufferAttribute([0,0,-.28,0,0,.3,1.05,.0,.12],3));
    const ink=new T.MeshBasicMaterial({color:0x27323a,side:T.DoubleSide});
    for(let i=0;i<11;i++){
      const b=new T.Group();
      for(let s of [1,-1]){const w=new T.Mesh(wing,ink);w.scale.x=s;b.add(w)}
      b.userData={r:16+rand()*26,a:rand()*TAU,h:rand()*9,s:.16+rand()*.1};birds.add(b);
    }
    scene.add(birds);
    const f=new Float32Array(90*3);
    for(let i=0;i<f.length;i++)f[i]=rand();
    const fg=new T.BufferGeometry();fg.setAttribute('position',new T.BufferAttribute(f,3));
    flies=new T.Points(fg,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      uniforms:{eye:{value:new T.Vector3()},clock:{value:0},alpha:{value:0}},
      vertexShader:`uniform vec3 eye;uniform float clock;varying float a;
      void main(){vec3 p=position*vec3(44.,2.6,44.);float k=position.x*90.;
        p.x+=sin(clock*.5+k)*2.;p.z+=cos(clock*.4+k*1.7)*2.;
        p.xz=mod(p.xz-eye.xz,44.)-22.+eye.xz;p.y+=eye.y-1.1+sin(clock+k)*.4;
        a=max(0.,sin(clock*1.4+k*3.))*smoothstep(22.,12.,length(p.xz-eye.xz));
        vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(9.,70./-v.z);}`,
      fragmentShader:'uniform float alpha;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.82,1.,.36,alpha*a*smoothstep(.5,.08,d));}'}));
    flies.frustumCulled=false;scene.add(flies);
  }
  const tones={
    //        horizon   zenith-mid top      fog      glow     light    sky fill ground   sun  fill flat
    day:   [0xd3eafc,0x44abea,0x2573bf,0xcdeafa,0xffe0ab,0xffebc4,0xe0efff,0xf7d9c7,2.21,1.68,1],
    dusk:  [0xffb27a,0xc97b92,0x4a4d8c,0xf0ac86,0xff9148,0xffbb8c,0xd3b4c8,0xb99484,1.7,1.25,.74],
    night: [0x24406a,0x142b52,0x0a1734,0x1c3355,0x5b79a8,0x9dbbf0,0x6483b8,0x3a4a63,.62,.98,.3]
  };
  for(let k in tones)tones[k]=tones[k].map((v,i)=>i<8?new T.Color(v):v);
  const now=tones.day.map(v=>v.isColor?v.clone():v),grey=new T.Color(0x8fa3ad),dim=new T.Color();
  function paintSky(hour,wet){
    // 0 at night, 1 once the sun is well up. Dusk peaks between them.
    const e=cos((hour-12.75)/24*TAU)+.2,day=smooth(-.06,.42,e),dusk=smooth(-.24,.02,e)*(1-smooth(.12,.5,e));
    const day2=smooth(-.12,.1,e);
    env.night=1-day2;
    for(let i=0;i<now.length;i++){
      const a=tones.night[i],b=tones.day[i],c=tones.dusk[i];
      if(a.isColor)now[i].copy(a).lerp(b,day2).lerp(c,dusk*.92);
      else now[i]=mix(mix(a,b,day2),c,dusk*.6);
    }
    dim.copy(grey).multiplyScalar(mix(.16,1,day2));
    for(let i of [0,1,2,3])now[i].lerp(dim,wet*.72);
    const u=sky.material.uniforms;
    u.low.value.copy(now[0]);u.mid.value.copy(now[1]);u.top.value.copy(now[2]);
    u.glow.value.copy(now[4]).multiplyScalar((1-wet*.9)*(1-env.night*.96));
    u.dark.value=env.night*(1-wet*.85)*(1-dusk*.6);
    const t=(hour-5.9)/13.7*PI,sx=cos(t),sy=max(-.3,sin(t));
    u.sun.value.set(sx*.95,sy*.78+.02,-.72).normalize();
    scene.fog.color.copy(now[3]);scene.background.copy(now[3]);
    const thick=max(wet*.42,env.night*.2);
    scene.fog.near=62*(1-thick);scene.fog.far=335*(1-thick*.62);
    sun.color.copy(now[5]);sun.intensity=now[8]*(1-wet*.5);
    hemi.color.copy(now[6]);hemi.groundColor.copy(now[7]);hemi.intensity=now[9]*(1-wet*.12);
    env.light=now[10]*(1-wet*.22);
    dim.copy(now[5]).lerp(new T.Color(1,1,1),day);
    if(env.night>.3)dim.lerp(new T.Color(.55,.72,1),env.night*.8);
    for(let [m,base] of flat)m.color.copy(base).multiply(dim).multiplyScalar(env.light);
    const high=max(.42,env.night>.5?.8:sy);
    const lx=env.night>.5?-.55:sx*.95;
    sunDir.set(lx*62+8,high*70,32-abs(sx)*6);
  }
  const sunDir=new T.Vector3(52,61,25);
  // Fronts roll through on simulation time, so every player sees the same sky.
  function front(t){
    const k=noise(t,17.3,170)*.62+noise(t,91.7,61)*.38;
    return t<200?0:smooth(.2,.44,k);
  }
  function weather(clock,p,dt){
    const wet=front(clock),bio=biome(p.x,p.z);
    env.biome=bio;env.storm+=(wet-env.storm)*min(1,dt*.5);
    const rain=bio==='snow'||bio==='desert'?0:env.storm,snow=bio==='snow'?.32+.68*env.storm:0;
    env.rain+=(rain-env.rain)*min(1,dt*.8);env.snow+=(snow-env.snow)*min(1,dt*.8);
    if(clock>shelterAt||clock<shelterAt-2){
      shelterAt=clock+.4;
      env.sheltered=ray(p.x,(p.y||0)+1.7,p.z,0,1,0,14)<14;
    }
    env.strike=null;
    if(env.rain>.7&&clock>boltAt){
      if(boltAt)env.strike={x:p.x+rand()*200-100,z:p.z+rand()*200-100},env.flash=1;
      boltAt=clock+9+rand()*24;
    }
    env.flash=max(0,env.flash-dt*3.2);
    const amount=max(env.rain,env.snow),u=precip.material.uniforms;
    precip.visible=amount>.03&&!env.sheltered;
    if(precip.visible){
      const s=env.snow>env.rain;
      precip.geometry.setDrawRange(0,floor(2600*clamp(amount))*2);
      u.eye.value.set(p.x,(p.y||0)+1.6,p.z);u.clock.value=clock%1000;
      u.speed.value=s?1.9:21;u.len.value=s?.07:.95;u.sway.value=s?.7:0;
      u.tint.value.set(s?0xffffff:0xc4e2f4).multiplyScalar(.45+.55*env.light);u.alpha.value=s?.95:.6;
    }
  }
  function lamp(i,x,y,z,power,tone){
    const l=lamps[i];if(!l)return;
    l.position.set(x,y,z);l.intensity=power;if(tone)l.color.setHex(tone);
  }
  // Harvest feedback: struck nodes shudder, exhausted trees tip over.
  function strike(n){if(!headless&&visuals[n.id])shaking.set(n.id,1)}
  function topple(n,from){
    const v=visuals[n.id];
    if(headless||!v||n.type!=='wood')return;
    const m=new T.Mesh(resourceMesh(v.variant),mat),pivot=new T.Group();
    v.matrix.decompose(pivot.position,m.quaternion,m.scale);
    m.castShadow=true;pivot.add(m);scene.add(pivot);
    const dx=n.x-from.x,dz=n.z-from.z,l=hypot(dx,dz)||1;
    falling.push({pivot,axis:new T.Vector3(dz/l,0,-dx/l),t:0,angle:.02,v:.3,n,landed:false});
  }
  function animate(dt,emit){
    for(let [id,k] of shaking){
      const v=visuals[id],left=k-dt*3.4;
      if(left<=0||!nodes[id].left){shaking.delete(id);if(v.alive){v.obj.setMatrixAt(v.i,v.matrix);v.obj.instanceMatrix.needsUpdate=true}continue}
      shaking.set(id,left);
      v.matrix.decompose(tr.position,tr.quaternion,tr.scale);
      tr.rotateX(sin(left*26)*.035*left);tr.rotateZ(cos(left*21)*.028*left);
      if(nodes[id].type!=='wood')tr.scale.multiplyScalar(1-.07*left*abs(sin(left*18)));
      tr.updateMatrix();v.obj.setMatrixAt(v.i,tr.matrix);v.obj.instanceMatrix.needsUpdate=true;
    }
    tr.rotation.set(0,0,0);
    for(let i=falling.length-1;i>=0;i--){
      const f=falling[i];f.t+=dt;
      if(!f.landed){
        f.v+=dt*(.5+3*sin(f.angle));f.angle+=f.v*dt;
        if(f.angle>1.45){f.landed=true;f.angle=1.47;f.t=0;emit&&emit(f.n,f.axis)}
        f.pivot.quaternion.setFromAxisAngle(f.axis,f.angle);
      }else if(f.t>2.2)f.pivot.position.y-=dt*.9;
      if(f.landed&&f.t>4.6){scene.remove(f.pivot);falling.splice(i,1)}
    }
  }

  let nextCull=-Infinity,lastX=Infinity,lastZ=Infinity;
  const hidden=new T.Matrix4().makeScale(0,0,0);
  function update(time,player,hour,clock=time,dt=.016){
    if(headless)return;
    const x=player.x,y=player.y||0,z=player.z;
    if((x-lastX)**2+(z-lastZ)**2>4){
      for(let c of chunks){
        const dist=(x-c.x)**2+(z-c.z)**2;
        c.obj.visible=dist<c.limit;
        if(c.far)c.obj.geometry=dist>129**2?c.far:c.near;
      }
      lastX=x;lastZ=z;
    }
    if(time>=nextCull||time<nextCull-1){
      nextCull=time+.12;
      for(let n of nodes){
        let v=visuals[n.id],alive=n.left>0;
        if(v.alive!==alive){
          v.obj.setMatrixAt(v.i,alive?v.matrix:hidden);
          v.obj.instanceMatrix.needsUpdate=true;v.alive=alive;
        }
      }
    }
    let cx=Math.round(x),cy=Math.round(y),cz=Math.round(z);
    if(hour!==undefined){
      // Lamps cost a lighting pass per pixel and are invisible in daylight. The first
      // frame keeps them on so both shader variants compile behind the loading screen.
      const lit=!warm||env.light<.86;warm=true;
      if(lamps[0].visible!==lit)for(let l of lamps)l.visible=lit;
      weather(clock,player,dt);
      env.hour=hour;
      // Repaint in small steps. The shadow map would shimmer if the sun never rested.
      const step=floor(hour*24)/24,wet=Math.round(env.storm*40)/40;
      if(step!==skyHour||wet!==skyWet||env.flash){skyHour=step;skyWet=wet;paintSky(hour,wet)}
      if(env.flash>.02){hemi.intensity+=env.flash*2.4;sky.material.uniforms.mid.value.lerp(new T.Color(0xdfeaff),env.flash*.6)}
      const u=sky.material.uniforms;u.clock.value=time%1000;
      flies.material.uniforms.eye.value.set(x,ground(x,z)+1.6,z);flies.material.uniforms.clock.value=time%1000;
      flies.material.uniforms.alpha.value=env.night*(env.biome==='snow'||env.biome==='desert'?0:1)*(1-env.rain);
      flies.visible=flies.material.uniforms.alpha.value>.02;
      birds.visible=env.night<.6&&env.storm<.5;
      if(birds.visible)for(let b of birds.children){
        const q=b.userData,a=q.a+time*q.s,flap=sin(time*7+q.a*9)*(sin(time*.7+q.a*4)>-.1?.6:.08);
        b.position.set(floor(x/90)*90+45+sin(a)*q.r,max(ground(x,z),8)+31+q.h,floor(z/90)*90+20+cos(a)*q.r);
        b.rotation.y=a+PI*.5+PI;b.children[0].rotation.z=flap;b.children[1].rotation.z=-flap;
      }
    }
    sun.target.position.set(cx,cy,cz);
    sun.position.set(cx+sunDir.x,cy+sunDir.y,cz+sunDir.z);
    clouds.position.set(x+sin(time*.017)*6,y*.83,z);
    water.position.x=sin(time*.78)*.44;water.position.z=cos(time*.45)*.31;
  }
  update(0,{x:0,y:height(0,0),z:0});
  return {height,biome,nodes,pois,stalls,blocked,ray,safeSpawn,update,env,lamp,strike,topple,animate,front,seed,spawn:{x:0,z:0}};
};
