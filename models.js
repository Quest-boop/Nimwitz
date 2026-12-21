// Low-poly equipment, fortifications and characters. Coordinates are in metres.
// Merge each rigid part into a single vertex-coloured mesh.
window.Models = (() => {
  const T = THREE, V = T.Vector3, PI = Math.PI;
  const iron = 0x374450, steel = 0x737f87, light = 0xb7c2c5, dark = 0x202630, black = 0x151b22;
  const ash = 0x925133, wood = 0xb96d3e, oak = 0x673c2d, red = 0xca482b, gold = 0xf2aa39;
  const cord = 0xc59865, strap = 0x53372d, leather = 0x744731;
  const mat = new T.MeshLambertMaterial({vertexColors:true});
  const unit = new T.BoxGeometry().toNonIndexed();
  const up = new V(0,1,0);

  function part(group, draw) {
    const p=[], col=[];
    function append(g, color, m) {
      const a=g.attributes.position, v = new V(), c=new T.Color(color);
      for(let i=0;i<a.count;i++){
        v.fromBufferAttribute(a,i).applyMatrix4(m);
        p.push(v.x,v.y,v.z);
        col.push(c.r,c.g,c.b);
      }
    }
    function box(color,x,y,z,w,h,d,rx=0,ry=0,rz=0) {
      append(unit,color,new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz))
        .scale(new V(w,h,d)).setPosition(x,y,z));
    }
    function link(color,a,b,w,d=0,n=8,top=w,open=false) {
      const delta = new V(...b).sub(new V(...a)), h=delta.length();
      const q = new T.Quaternion().setFromUnitVectors(up,delta.normalize());
      const m=new T.Matrix4().makeRotationFromQuaternion(q)
        .setPosition(new V(...a).lerp(new V(...b),.5));
      if(d) append(unit,color,m.scale(new V(w,h,d)));
      else append(new T.CylinderGeometry(top,w,h,n,1,open).toNonIndexed(),color,m);
    }
    // Flat extrusion of a silhouette, defined in its local XY plane.
    function plate(color, xy, z, d) {
      const s = new T.Shape(xy.map(([x,y])=>new T.Vector2(x,y)));
      append(new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false}),color,
        new T.Matrix4().makeTranslation(0,0,z-d/2));
    }
    draw(box,link,plate);
    const geo = new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo,mat);
    group.add(mesh);
    return mesh;
  }
  const group = (parent,x=0,y=0,z=0) => {
    const g = new T.Group();
    if(parent) parent.add(g);
    g.position.set(x,y,z);
    return g;
  };

  function hatchet(box,link,plate) {
    // Split ash haft with a leather grip and binding wire.
    link(oak,[0,-.178,0],[0,.411,0],.032,0,8,.028);
    link(wood,[0,-.134,0],[0,.393,0],.033,0,8,.031);
    link(0xd78c4d,[-.014,.066,.024],[-.014,.29,.023],.01,.005);
    link(ash,[.014,.056,.023],[.014,.29,.021],.005,.006);
    link(strap,[0,-.15,0],[0,.11,0],.037);
    for(let i=0;i<9;i++){
      const y=-.136+i*.028;
      link(i%3?leather:0x865137,[-.003,y,0],[0,y+.023,0],.039);
    }
    link(iron,[0,-.173,0],[0,-.149,0],.043);
    link(red,[0,.105,0],[0,.121,0],.037);
    link(iron,[0,.249,0],[0,.322,0],.039);
    for(let i=0;i<5;i++){
      const y=.249+i*.013;
      link(i%2?cord:0xe2bc87,[0,y,0],[0,y+.011,0],.041);
    }
    for(const z of [-.035,.035]){
      link(cord,[-.039,.25,z],[.037,.31,z],.007);
      link(0x996c42,[.036,.251,z],[-.03,.305,z],.007);
    }
    // Patinated steel edge, worn enamel and a bolted eye.
    plate(dark,[[-.197,.241],[-.169,.298],[-.179,.39],[-.167,.435],
      [.084,.416],[.084,.329],[-.061,.31],[-.127,.277]],0,.049);
    plate(light,[[-.196,.245],[-.22,.293],[-.22,.333],[-.213,.341],
      [-.22,.348],[-.218,.408],[-.213,.443],[-.157,.436],[-.153,.3]],0,.027);
    plate(steel,[[-.197,.242],[-.18,.293],[-.18,.363],[-.19,.442],
      [-.097,.428],[-.055,.321],[-.128,.286]],0,.043);
    plate(iron,[[-.175,.267],[-.169,.319],[-.172,.439],[.02,.426],
      [.056,.326],[-.082,.316]],0,.053);
    plate(red,[[-.16,.29],[-.156,.355],[-.164,.44],[-.03,.432],[.062,.418],
      [.062,.338],[-.067,.328],[-.118,.311],[-.129,.319],[-.135,.304]],0,.058);
    plate(0xeb6230,[[-.161,.423],[-.164,.441],[-.03,.432],[.06,.418],[.06,.408]],0,.06);
    box(iron,0,.376,0,.088,.132,.085,0,0,-.042);
    box(steel,.013,.378,0,.041,.125,.089,0,0,-.042);
    box(light,0,.442,0,.087,.008,.084,0,0,-.042);
    box(dark,.076,.375,0,.033,.093,.077,0,0,-.042);
    box(steel,.093,.375,0,.011,.091,.074,0,0,-.042);
    for(const y of [.345,.408]){
      link(dark,[-.01,y,-.048],[-.01,y,.048],.014,0,6);
      link(light,[-.01,y,-.052],[-.01,y,.052],.01,0,6);
    }
    link(oak,[0,.444,0],[0,.451,0],.029);
    for(const z of [-.03,.03]){
      box(0xffe18a,-.098,.38,z,.014,.066,.003,0,0,-.37);
      box(0xffe18a,-.074,.38,z,.014,.066,.003,0,0,-.37);
      box(iron,-.142,.335,z,.01,.021,.003,0,0,-.6);
      box(iron,-.12,.404,z,.006,.02,.003,0,0,-.6);
    }
  }

  const length={pistol:.29,smg:.425,rifle:.735,bolt:.82};
  function gun(type,box,link) {
    const pistol=type==='pistol', smg=type==='smg', bolt=type==='bolt', end=length[type];
    const paint=pistol?red:smg?0xc8892f:bolt?oak:0xbc5031;
    // Pistol grip, trigger guard, receiver and bolt
    box(oak,0,-.005,0,.06,.157,.075,-.24);
    for(let i=0;i<5;i++) box(ash,0,-.071+i*.022,.016-i*.005,.062,.017,.078,-.24);
    box(dark,0,.004,-.077,.017,.013,.069);
    box(iron,0,.028,-.109,.017,.055,.014);
    box(black,0,.064,-.071,.077,.043,.226);
    box(paint,0,.085,-.045,.079,.03,.178);
    const breech=pistol ? .048:.10;
    link(iron,[0,.114,breech],[0,.114,-end],.038,0,8,.026);
    link(black,[0,.114,breech+.002],[0,.114,breech-.024],.043);
    link(steel,[0,.114,breech+.003],[0,.114,breech+.019],.028);
    link(dark,[0,.114,breech+.016],[0,.114,breech+.021],.016);
    box(steel,-.027,.113,-.03,.025,.024,.095);
    box(black,-.04,.113,-.04,.002,.013,.054);
    link(light,[.03,.115,-.015],[.071,bolt ? .095:.122,-.015],.01);
    link(dark,[.068,bolt ? .093:.12,-.015],[bolt ? .095:.078,bolt ? .087:.12,-.015],.019);
    for(let i=0;i<3;i++)box(steel,0,.115,.024-i*.022,.078,.048,.01);
    for(const pos of [-end,-.143]){
      link(steel,[0,.114,pos],[0,.114,pos+.051],.039);
      link(dark,[0,.114,pos-.008],[0,.114,pos+.008],.042);
    }
    if(!pistol){
      // Short box magazine or a wooden stock with curved magazine
      if(!bolt){
        box(dark,0,-.032,-.143,.064,.182,.079,-.05);
        box(iron,0,-.158,-.152,.064,.122,.079,.21);
        box(paint,0,-.18,-.156,.066,.04,.081,.21);
        for(let i=0;i<2;i++) box(steel,0,-.045,-.13-i*.028,.068,.119,.009);
      }
      if(smg) {
        box(iron,0,.092,-.245,.081,.094,.14);
        for(let i=0;i<5;i++)box(dark,0,.107,-.191-.026*i,.083,.037,.014);
        for(const x of [-.026,.026])link(steel,[x,.075,.017],[x,.04,.27],.009);
      } else {
        box(ash,0,.035,.168,.076,.1,.269,.15);
        box(oak,0,.042,.29,.078,.141,.066,.15);
        for(let i=0;i<4;i++)box(i%2===0?strap:leather,0,.037,.14+.024*i,.08,.105,.022,.15);
        box(wood,0,.067,-.326,.083,.082,.368);
        box(ash,0,.102,-.361,.087,.046,.32);
        for(const z of [-.186,-.466])box(steel,0,.074,z,.09,.121,.028);
        link(iron,[0,.056,-.502],[0,.056,-.656],.02);
        link(steel,[0,.114,-.55],[0,.114,-.631],.032);
      }
      for(let i=0;i<4;i++)box(i%2?paint:leather,0,.07,-.196-.019*i,.089,.097,.016);
    }
    if(!bolt){
      box(black,0,.147,breech-.012,.073,.016,.024);
      for (const x of [-.026,.026]){
        box(dark,x,.158,breech-.012,.021,.038,.024);
        box(gold,x,.17,breech+.0005,.01,.009,.002);
      }
      box(iron,0,.153,-end+.067,.02,.04,.02);
      box(gold,0,.174,-end+.067,.01,.014,.012);
    } else {
      for(const z of [.018,-.104])box(iron,0,.158,z,.04,.048,.042);
      for(const [z,r,d,c] of [[.09,.04,.38,dark],[.11,.054,.076,iron],[-.209,.063,.111,iron],[-.273,.066,.023,black],[.013,.048,.024,steel],[-.106,.048,.024,steel]]){
        link(c,[0,.215,z],[0,.215,z-d],r,0,12,r,true);
      }
      for (let i=0;i<12;i++){
        const a=PI*i/6;
        box(dark,Math.cos(a)*.049,.215+Math.sin(a)*.049,.105,.017,.031,.042,0,0,a);
      }
      link(iron,[0,.253,-.045],[0,.29,-.045],.029);
      link(dark,[0,.271,-.045],[0,.287,-.045],.032);
    }
  }

  function glove(box,link,left=false) {
    const s=left?-1:1;
    // Gauntlet, stitched knuckle guards, wrapped fingers and thumb
    box(0x453931,.036*s,-.008,.014,.089,.135,.098,0,-.26*s);
    box(0x755942,.085*s,-.008,.012,.019,.129,.089,0,-.26*s);
    box(0x332c27,.089*s,-.005,.012,.023,.111,.076,0,-.26*s);
    for(const y of [.006,.023])
      box(0xae8956,.104*s,y,.011,.007,.008,.041,-.31,-.26*s,0);
    for(let i=0;i<4;i++){
      const y=.043-i*.031;
      box(0x524337,.082*s,y,-.024,.033,.026,.039,0,-.26*s);
    }
    for(let i=0;i<4;i++){
      const y=.044-i*.034;
      box(0x463b32,.018*s,y,-.038,.105,.033,.051,0,-.16*s,-.04*s);
      box(i%2?0x6a5240:0x765943,-.042*s,y,-.027,.043,.031,.06,0,.57*s);
      box(0x362d28,-.05*s,y,-.002,.036,.029,.039,0,.1*s);
      box(iron,.066*s,y,-.033,.032,.027,.038,0,-.34*s);
    }
    box(0x524338,.026*s,.002,.058,.088,.117,.036,0,-.29*s,-.2*s);
    box(0x877157,.029*s,.017,.072,.069,.064,.013,0,-.29*s,-.2*s);
    link(0x49392e,[.024*s,-.014,.064],[-.058*s,.039,.05],.031,0,7,.028);
    link(0x765b45,[-.053*s,.036,.052],[-.065*s,.046,.011],.028);
    box(0x2b2724,-.022*s,.026,.078,.04,.029,.014,0,0,-.53*s);
    link(dark,[.041*s,-.027,.034],[.09*s,-.082,.135],.064,0,8,.072);
    link(leather,[.079*s,-.065,.102],[.092*s,-.084,.14],.075);
    link(gold,[.081*s,-.067,.107],[.09*s,-.081,.132],.077);
    link(0x3e504a,[.09*s,-.082,.137],[.264*s,-.27,.462],.088,0,8,.114);
    link(0x52635a,[.096*s,-.09,.145],[.112*s,-.106,.176],.096);
    link(0x293b3d,[.112*s,-.106,.176],[.118*s,-.113,.19],.089);
  }

  const weapons={};
  function weapon(type) {
    if(!weapons[type]) {
      const g = group();
      part(g,type==='axe'?hatchet:(box,link)=>gun(type,box,link));
      weapons[type]=g;
    }
    return weapons[type].clone();
  }

  function view(scene,camera) {
    const pivot=group(scene), hand=group(scene), support=group(pivot);
    part(hand,glove);
    part(support,(box,link)=>glove(box,link,true));
    const flare=group(pivot);
    const flash = part(flare,(_,link)=>{
      link(0xffcc3c,[0,0,0],[0,0,-.32],.057,0,6,.001);
      for(let i=0;i<6;i++){
        const a=PI*i/3;
        link(i%2?0xff892b:0xfff0a6,[0,0,0],[Math.cos(a)*.123,Math.sin(a)*.123,-.12],.029,0,5,.001);
      }
    });
    flash.material=new T.MeshBasicMaterial({vertexColors:true});
    let current, obj, clock=0, equip=0;
    return (dt,{weapon:type='axe',swing=0,reload=0,recoil=0,walk=0,speed=0,ads=0})=>{
      const axe=type==='axe', pistol=type==='pistol';
      if(current!==type) {
        if(obj) {pivot.remove(obj);equip=1}
        obj=weapon(type);
        pivot.add(obj);
        current=type;
        support.visible=!axe&&!pistol;
        if(!axe)flare.position.set(0,.114,-length[type]);
      }
      clock+=dt;
      equip=Math.max(0,equip-5*dt);
      const bob=Math.sin(walk)*speed, breath=.004*Math.sin(clock*2)+.012*Math.sin(walk*2)*speed;
      const fit=Math.min(1,camera.aspect/1.64);
      const scale=axe ? Math.min(1, camera.aspect/.99) : 1;
      pivot.scale.setScalar(scale);
      hand.scale.setScalar(scale);
      flare.visible=!axe&&recoil>.77;
      flare.rotation.z+=1.46;
      flare.scale.setScalar(.45+.45*recoil);
      if(axe){
        const arc=Math.sin(PI*swing), strike=arc*Math.sin(PI*(swing-.17));
        pivot.position.set(.419*fit+.017*bob-.381*strike,-.265+breath+.16*arc-.035*(1-scale)-.36*equip,-.544-.231*strike);
        pivot.rotation.set(-.349+breath-.96*strike-.91*equip,-.715-.626*strike,-.082+.024*bob+.966*strike-.36*arc,'ZXY');
        hand.position.copy(pivot.position);
        hand.rotation.set(-.275+.12*strike,.169+1.165*strike,-.061+.16*strike);
      } else {
        const r=Math.sin(reload*PI), hip=1-ads;
        const sight=type==='bolt' ? .215:.182;
        pivot.position.set((.193*fit+.013*bob)*hip-.034*r,-sight-.049*hip+breath*hip-.112*r-.32*equip,
          (pistol?-.417:-.461)+.062*recoil+.056*ads);
        pivot.rotation.set(.047*hip+.176*recoil+.39*r-.73*equip,.083*hip-.405*r,.018*bob*hip+.404*r,'ZXY');
        hand.position.copy(pivot.position);
        hand.rotation.copy(pivot.rotation);hand.rotation.y+=.39;
        support.position.set(-.014,-.002-.22*r,(type==='smg'?-.24:-.379)+.243*r);
        support.rotation.set(-.137,0,.193);
      }
    };
  }

  const people = new Map(), buildings = new Map();
  function actor({armor=0,color=0xa99369,weapon:type='axe'}) {
    const key=[armor,color,type].join('.');
    if(!people.has(key)){
      const base=group(), body=group(base,0,.85), L=group(base,-.119,.875), R=group(base,.119,.875);
      const arms=group(body,0,.469), head=group(body,0,.811);
      const uniform=0x4c635f, pants=0x3a4646;
      const vest=[uniform,0x827b5f,leather,0x98553a,0x69727c,0x33404e][armor];
      const helmet=[strap,0x635c4d,0x523b2f,0x774630,0x495563,0x2f3944][armor];
      const armed=type!=='axe', pistol=type==='pistol';
      const skin=0xbb7954;
      for(const side of [L,R])part(side,(box)=>{
        box(pants,0,-.36,0,.218,.74,.235);
        box(0x524e42,0,-.224,.02,.242,.17,.219);
        box(armor>=3?vest:dark,0,-.438,-.101,.194,.183,.098);
        box(0x43332c,0,-.733,0,.223,.23,.24);
        box(dark,0,-.806,-.034,.225,.138,.33);
        box(leather,0,-.655,0,.234,.05,.256);
      });
      part(body,(box)=>{
        box(pants,0,.02,0,.469,.178,.282);
        box(vest,0,.346,0,.49,.551,.325);
        box(dark,0,.088,0,.499,.088,.347);
        box(steel,0,.088,-.185,.103,.061,.023);
        box(color,0,.64,0,.385,.106,.39);
        box(0x343b36,0,.374,.209,.391,.468,.211);
        box(helmet,0,.408,.302,.34,.301,.15);
        box(color,0,.422,.382,.311,.079,.014);
        for(const x of [-.103,.103]){
          box(strap,x,.406,.38,.056,.339,.037);
          box(iron,x,.362,.392,.064,.042,.034);
        }
        for(const s of [-1,1]){
          box(armor>=4?iron:oak,s*.17,.411,-.168,.078,.431,.049);
          box(steel,s*.17,.498,-.195,.047,.039,.026);
          box(strap,s*.208,.09,-.148,.14,.186,.122);
          if(armor)box(helmet,s*.118,.252,-.179,.169,.187,.08);
          if(armor>2)box(vest,s*.094,.402,-.205,.181,.161,.053);
        }
        if(armor>3)box(color,0,.446,-.234,.236,.056,.026);
      });
      part(head,(box)=>{
        box(skin,0,0,0,.392,.354,.36);
        box(helmet,0,.119,.018,.421,.156,.418);
        box(helmet,0,.015,.133,.414,.199,.143);
        box(armor?color:strap,0,.086,-.02,.434,.061,.423);
        box(armor?dark:color,0,-.124,-.066,.399,.121,.28);
        if(armor>=3){
          box(helmet,0,.196,.018,.372,.062,.36);
          box(vest,0,.084,-.039,.464,.079,.455);
          box(dark,0,.018,-.191,.424,.111,.085);
          box(0x194250,0,.015,-.234,.376,.074,.009);
          for(const s of [-1,1]){
            box(helmet,s*.21,0,0,.047,.176,.161);
            box(0x6da1a2,s*.147,.022,-.24,.022,.064,.01,0,0,-.4);
          }
          if(armor===5){
            box(vest,0,-.096,-.202,.235,.124,.142);
            for(let i=-1;i<=1;i++)box(black,i*.062,-.093,-.272,.025,.059,.013);
          }
        } else {
          for(const s of [-1,1]){
            box(black,s*.084,-.008,-.188,.042,.054,.018);
            box(strap,s*.084,.029,-.191,.086,.021,.022,0,0,s*.151);
          }
        }
      });
      const grip=[.152,-.035,-.48];
      const support=armed&&!pistol ? [.098,-.025,type==='smg'?-.723:-.817] : [.06,-.093,-.449];
      part(arms,(box,link)=>{
        for(const s of [-1,1]){
          const x=s*.343, wrist=s===1?grip:support;
          const elbow=[x,-.236,-.27];
          link(uniform,[x,.019,0],elbow,.184,.195);
          link(dark,elbow,wrist,.145,.145);
          box(vest,x,.037,-.017,.217,.216,.222);
          box(color,x,-.032,-.056,.228,.083,.212);
          box(leather,...wrist,.146,.151,.162);
          box(strap,wrist[0],wrist[1],wrist[2]+.051,.163,.159,.068);
        }
      });
      const w=weapon(type);
      w.position.set(...grip);
      if(!armed)w.rotation.set(-.54,-1.186,-.16);
      arms.add(w);
      people.set(key,base);
    }
    const model=people.get(key).clone();
    const [body,L,R]=model.children, [arms,head]=body.children;
    model.userData.update=(walk=0,speed=0,pitch=0,action=0)=>{
      L.rotation.x=Math.sin(walk)*speed*.56;
      R.rotation.x=-L.rotation.x;
      body.position.y=.85+Math.abs(L.rotation.x)*.081;
      body.rotation.y=L.rotation.x*.227;
      head.rotation.x=.72*pitch;
      head.rotation.y=-body.rotation.y;
      arms.rotation.x=pitch+.052*L.rotation.x-(type==='axe'?1.32:-.126)*action;
    };
    return model;
  }

  function fortification({type,tier,open,color},box,link) {
    const panel=[null,wood,0x88898b,0x485764][tier], beam=[null,oak,0x666464,0x28353e][tier];
    const contrast=[null,ash,0xa59c8e,0x63707d][tier];
    // Layer posts into the soil to hide gaps in uneven ground.
    function panelRun(x,w){
      box(beam,x,1.1,0,w,3.71,.178);
      if(tier===2) {
        for(let i=0;i<8;i++){
          const cols=i%2?Math.ceil(w):Math.ceil(w)+1, dw=w/cols;
          for(let j=0;j<cols;j++)box((i+j)%3?panel:contrast,x-w/2+dw*(.5+j),2.766-i*.459,0,dw-.026,.432,.253);
        }
      } else {
        const n=Math.ceil(w/(tier===3 ? .256:.352));
        for(let i=0;i<n;i++)box(i%3?panel:contrast,x-w/2+w*(.5+i)/n,1.102,0,w/n-.022,3.718,i%2 ? .239:.229);
        for(const s of [-1,1]){
          link(beam,[x-w*.48,.35,s*.139],[x+w*.48,2.793,s*.139],.153,.046);
          for(const y of [.354,2.70])box(beam,x,y,s*.137,w,.177,.064);
        }
      }
    }
    if(type==='wall')panelRun(0,3.78);
    else {
      const half=type==='door' ? .785:1.826;
      if(type==='door')for(const s of [-1,1])panelRun(s*1.35,1.146);
      for(const s of [-1,1]) {
        box(beam,s*half,1.134,0,.139,3.629,.363);
        if(open)continue;
        const x=s*half/2;
        box(tier===1?ash:iron,x,1.417,0,half-.034,2.843,.202);
        for(let i=0;i<4;i++)box(i%2?contrast:panel,s*(i+.52)*half/4,1.434,0,half*.232,2.815,.247);
        for(const z of [-.143,.143]){
          link(beam,[0,.426,z],[s*half,2.525,z],.147,.061);
          for(const y of [.323,2.56])box(beam,x,y,z,half,.165,.075);
          box(color,x,2.316,z,half,.125,.066);
          box(iron,s*.148,1.308,z,.282,.405,.079);
          box(gold,s*.118,1.313,z*1.39,.096,.091,.088);
        }
      }
    }
    for(const s of [-1,1])box(beam,s*1.892,1.119,0,.213,3.72,.371);
    box(beam,0,2.91,0,4.008,.175,.371);
  }

  function tower({tier,color},box,link) {
    const beam=[null,oak,0x64686b,iron][tier], panel=[null,wood,0x99938d,steel][tier];
    const accent=[null,ash,0x747473,0x4b5665][tier];
    for(const x of [-1.52,1.52]){
      for(const z of [-1.52,1.52]){
        box(beam,x,2.49,z,.279,6.372,.279);
        box(accent,x,.213,z,.471,1.14,.471);
        box(iron,x,.735,z,.511,.175,.511);
        link(panel,[x,.503,z],[-x,3.398,z],.197,.153);
        link(panel,[x,.503,z],[x,3.398,-z],.197,.153);
      }
      box(beam,x,4.515,0,.171,.136,3.273);
      box(accent,x,4.032,0,.111,.828,3.195);
      box(panel,x/1.279,4.02,1.55,.625,.851,.126);
    }
    box(beam,0,3.454,0,3.602,.291,3.602);
    box(accent,0,3.979,-1.558,3.265,.784,.138);
    box(beam,0,4.426,-1.558,3.273,.126,.171);
    box(color,0,3.845,-1.638,1.05,.977,.043);
    for(const x of [-.106,.106])box(0xffdf8d,x,3.861,-1.674,.136,.653,.053,0,0,-.329);
    box(panel,0,5.683,0,3.915,.183,3.915);
    box(beam,0,5.566,0,3.634,.132,3.635);
    for(const s of [-1,1])box(oak,s*.401,1.855,1.915,.093,4.86,.145);
    for(let i=0;i<12;i++)box(wood,0,.135+i*.321,1.916,.741,.093,.111);
  }

  function accessories({type,tier,color},box,link,plate) {
    const panel=[null,wood,0x918f88,steel][tier], frame=[null,oak,0x62646a,iron][tier];
    if(type==='flag'){
      box(frame,0,.146,0,.805,.591,.805);
      box(panel,0,.444,0,.728,.225,.728);
      link(iron,[0,.517,0],[0,5.98,0],.083,0,8,.055);
      link(gold,[0,5.918,0],[0,6.145,0],.111,0,6,0);
      for(const y of [.62,1.01,4.178,5.754])link(steel,[0,y,0],[0,y+.072,0],.107);
      // Pleated pennant with reflective double slashes
      box(color,.709,4.992,.131,1.389,1.503,.041,0,-.192);
      box(color,1.799,4.979,.162,.947,1.489,.041,0,.195);
      plate(color,[[2.241,4.239],[2.691,4.138],[2.463,4.958],[2.788,5.618],[2.241,5.723]],.076,.039);
      for(const x of [.707,1.058])box(0xffeab0,x,4.944,.191*x,.197,.911,.193,0,-.196,-.372);
      box(gold,.208,4.981,.038,.088,1.498,.053,0,-.192);
      return;
    }
    if(type==='chest'){
      box(panel,0,.393,0,1.428,.792,.849);
      box(frame,0,.661,0,1.467,.054,.851);
      box(panel,0,.798,0,1.484,.19,.89);
      for(const x of [-.517,.517])box(iron,x,.452,0,.137,.904,.934);
      box(color,0,.445,0,1.452,.155,.851);
      for(const z of [-.439,.439]){
        box(dark,0,.61,z,.299,.385,.052);
        box(gold,0,.568,z*1.063,.167,.137,.075);
      }
      return;
    }
    if(type==='bench'){
      for(const x of [-.838,.838])for(const z of [-.337,.337])box(frame,x,.392,z,.155,1.041,.166);
      box(frame,0,.789,0,1.929,.162,.869);
      box(panel,0,.934,0,2,.155,1.004);
      box(frame,0,.255,0,1.948,.111,.731);
      box(iron,.257,.525,0,.686,.433,.552);
      box(color,.257,.551,0,.695,.107,.566);
      box(iron,0,1.189,.383,1.862,.388,.094);
      for(let i=0;i<tier;i++)box(gold,.206*(i-(tier-1)/2),1.222,.383,.098,.207,.119,0,0,-.304);
      box(steel,-.617,1.05,0,.457,.127,.288);
      for(const x of [-.786,-.514])box(iron,x,1.167,0,.113,.257,.252);
      link(steel,[-1.056,1.153,0],[-.536,1.153,0],.038);
      link(iron,[-1.031,1.04,0],[-1.031,1.26,0],.026);
      link(wood,[.123,1.042,-.263],[.65,1.042,-.038],.031);
      box(iron,.642,1.078,-.048,.132,.141,.305,0,-.4);
      return;
    }
    if(type==='spikes'){
      box(frame,0,.178,0,3.581,.202,.334);
      for(let i=-5;i<=5;i++){
        const x=i*.309, s=i%2===0?1:-1;
        link(panel,[x,-.116,-.421*s],[x,.761,.265*s],.132,0,6,.089);
        link(tier===1?cord:light,[x,.761,.265*s],[x,1.036,.494*s],.09,0,6,0);
      }
      return;
    }
    if(type==='mine'){
      link(0x4b533e,[0,-.038,0],[0,.123,0],.207,0,10,.183);
      link(black,[0,.103,0],[0,.144,0],.144);
      link(red,[0,.143,0],[0,.161,0],.079);
      return;
    }
    if(type==='turret'){
      for(let i=0;i<3;i++){
        const x=.467*Math.cos(i*PI*2/3), z=.467*Math.sin(i*PI*2/3);
        link(iron,[x,-.041,z],[0,.714,0],.125,.142);
        box(steel,x,.057,z,.196,.143,.195);
      }
      link(steel,[0,.211,0],[0,.901,0],.122);
      box(iron,0,1.061,0,.512,.46,.618);
      for(const s of [-1,1]){
        box(color,s*.298,1.01,0,.086,.287,.515);
        link(dark,[s*.121,1.055,-.293],[s*.121,1.055,-.801],.077);
        link(steel,[s*.121,1.055,-.694],[s*.121,1.055,-.819],.096);
        link(black,[s*.121,1.055,-.699],[s*.121,1.055,-.837],.054);
      }
      box(dark,0,1.371,.013,.238,.196,.427);
      box(red,0,1.373,-.219,.154,.087,.064);
    }
  }

  function copter({color},box,link) {
    // Ski landing gear, triangulated tube-frame cockpit
    for(const s of [-1,1]) {
      const x=s*.827;
      link(iron,[x,.088,.998],[x,.088,-1.447],.068);
      link(steel,[x,.088,-1.447],[x,.257,-1.805],.069);
      for(const z of [-1,.775])link(iron,[x,.088,z],[s*.387,.609,z*.829],.059);
      link(red,[s*.62,.557,-1.427],[s*.62,1.79,-.948],.042);
      link(red,[s*.62,1.79,-.948],[s*.57,2.121,.21],.044);
      link(iron,[s*.57,2.121,.21],[s*.417,.563,.86],.062);
      link(iron,[s*.57,2.121,.21],[0,2.199,.162],.059);
      link(iron,[s*.62,.616,-1.435],[s*.62,.727,.798],.045);
      box(red,s*.604,.783,-.591,.117,.263,1.024,.08);
      box(gold,s*.614,.867,-.798,.128,.071,.423,.08);
      link(steel,[s*.376,.803,.667],[s*.426,1.42,.705],.227);
      link(iron,[s*.43,1.408,.705],[s*.403,1.674,.976],.101);
      link(black,[s*.43,1.47,.737],[s*.399,1.682,.985],.072);
      box(iron,s*.491,.893,.489,.122,.41,.357);
      box(color,s*.523,.949,.496,.097,.155,.386);
    }
    box(iron,0,.552,-.309,1.275,.187,2.333);
    box(red,0,.77,-1.27,1.307,.476,.445,.38);
    box(gold,0,.787,-1.306,.188,.506,.464,.38);
    box(dark,0,.866,-.594,.731,.199,.672);
    box(oak,0,1.26,-.165,.709,.874,.143,.137);
    box(dark,0,1.686,-.129,.511,.268,.187,.119);
    link(steel,[0,.604,-1.167],[0,1.162,-1.011],.027);
    box(black,0,1.155,-1.046,.526,.252,.213,.372);
    for(const x of [-.13,0,.13])link(x===0?gold:steel,[x,1.157,-.982],[x,1.181,-.909],.049);
    box(iron,0,.964,.534,.694,.778,.684);
    for(let i=0;i<4;i++)box(steel,0,.904+i*.128,.62,.714,.041,.571);
    // Tail boom and stabilizer
    link(red,[0,1.125,.788],[0,1.666,3.007],.172,0,6,.083);
    link(iron,[0,.539,.701],[0,1.635,2.937],.05);
    box(red,0,1.735,2.979,.134,.874,.377,.31);
    box(gold,0,1.976,3.056,.143,.142,.395,.31);
    box(iron,0,1.504,2.429,1.369,.069,.349);
    link(steel,[-.232,1.744,2.984],[.218,1.744,2.984],.08);
    for(const angle of [.64,.64-PI/2])box(black,.225,1.744,2.984,.043,1.059,.071,angle);
    link(iron,[0,1.297,.328],[0,2.476,.205],.093);
    link(steel,[0,2.209,.235],[0,2.579,.188],.137);
    link(red,[0,2.499,.19],[0,2.727,.19],.197,0,8,.098);
  }

  function structure({type,tier=1,color=0xb95637,open=false}) {
    const key=[type,tier,color,open].join('.');
    if(!buildings.has(key)){
      const obj=group();
      const draw=({wall:fortification,gate:fortification,door:fortification,tower,copter})[type]||accessories;
      part(obj,(...helpers)=>draw({type,tier,color,open},...helpers));
      if(type==='copter'){
        const rotor=group(obj,0,2.617,.19);
        part(rotor,(box)=>{
          box(dark,0,0,0,5.982,.053,.182);
          for(const s of [-1,1]){
            box(gold,s*2.783,0,0,.192,.058,.186);
            box(steel,s*.301,.006,0,.341,.086,.138);
          }
        });
      }
      buildings.set(key,obj);
    }
    const obj=buildings.get(key).clone();
    if(type==='copter')obj.userData.rotor=obj.children[1];
    return obj;
  }

  return {view,actor,structure};
})();
