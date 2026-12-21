// Jointed survivors, raiders, traders and wildlife. Every pose is computed from a few
// numbers each frame, so animation needs no clips and blends between any two states.
// Figures face -Z with their feet at y=0. Rigid parts are cached and share geometry.
(() => {
  const T=THREE, V=T.Vector3, PI=Math.PI, {sin,cos,abs,max,min,sqrt}=Math;
  const {part,weapon,group}=Models;
  const cache=new Map();
  function rigid(parent,key,draw) {
    if(!cache.has(key)) cache.set(key,part(group(),draw));
    const m=cache.get(key).clone();
    parent.add(m);
    return m;
  }
  const mix=(a,b,t)=>a+(b-a)*t, clamp=(v,a=0,b=1)=>max(a,min(b,v));
  const pulse=t=>sin(PI*clamp(t));
  const ease=t=>t*t*(3-2*t);
  const down=new V(0,-1,0), q=new T.Quaternion(), inv=new T.Quaternion();
  const s0=new V(), t0=new V(), e0=new V(), pole=new V(), axis=new V();

  // Two-bone solve. All points are in the space that holds the upper joint.
  function reach(upper,lower,a,b,target,px,py,pz) {
    s0.copy(upper.position); t0.copy(target).sub(s0);
    const d=clamp(t0.length(),.08,a+b-.004);
    axis.copy(t0).normalize();
    const along=(a*a-b*b+d*d)/(2*d), out=sqrt(max(0,a*a-along*along));
    pole.set(px,py,pz).addScaledVector(axis,-pole.dot(axis)).normalize();
    e0.copy(axis).multiplyScalar(along).addScaledVector(pole,out);
    upper.quaternion.setFromUnitVectors(down,t0.copy(e0).normalize());
    t0.copy(axis).multiplyScalar(d).sub(e0).normalize();
    inv.copy(upper.quaternion).invert();
    lower.quaternion.setFromUnitVectors(down,t0.applyQuaternion(inv));
  }

  const iron=0x374450, steel=0x737f87, light=0xb7c2c5, dark=0x202630, black=0x151b22;
  const oak=0x673c2d, strap=0x53372d, leather=0x744731, gold=0xf2aa39;
  const skins=[0xf0b48a,0xd99a6c,0xbb7954,0x8d5a3c,0x6b412d,0xe8a67c];
  const hairs=[0x2b211d,0x5a3825,0x9a5a2c,0xd3a04e,0xb8b2a6,0x7c2f22];
  const shirts=[0x4c635f,0x5d6b45,0x6d5a49,0x455a73,0x7a4a42,0x596066];
  const trousers=[0x3a4646,0x4a4136,0x2f3a4a,0x51493f];

  function survivor({id=0,kind,armor=0,color=0xa99369,weapon:type='axe',boss}) {
    const raider=kind==='raider', trader=kind==='trader';
    const seed=(id*2654435761>>>0), pick=(a,n)=>a[(seed>>>n)%a.length];
    const skin=pick(skins,3), hair=pick(hairs,7), style=(seed>>>11)%5, beard=(seed>>>14)%4===0;
    const uniform=raider?0x3b3230:trader?0x4f6a44:pick(shirts,17), pants=raider?0x2b2a2c:pick(trousers,21);
    const accent=raider?(boss?0xe8b23a:0xb8281f):trader?0xe0a33c:color;
    const vest=[uniform,0x827b5f,leather,0x98553a,0x69727c,0x33404e][armor];
    const helmet=[strap,0x635c4d,0x523b2f,0x774630,0x495563,0x2f3944][armor];
    const look=[raider?'r'+(boss?1:0):trader?'t':'s',armor,accent].join('.');

    const root=group(), pelvis=group(root,0,.9), torso=group(pelvis,0,.07), head=group(torso,0,.7,0);
    const hold=group(torso,0,.49,0);
    const legs=[-1,1].map(s=>{
      const thigh=group(pelvis,s*.118,-.02), shin=group(thigh,0,-.41);
      rigid(thigh,'thigh'+pants+armor,(box)=>{
        box(pants,0,-.19,0,.208,.46,.226);
        box(0x524e42,0,-.13,.01,.226,.12,.234);
        if(armor>=3) box(vest,0,-.2,-.11,.17,.22,.05);
      });
      rigid(shin,'shin'+pants+armor,(box)=>{
        box(pants,0,-.12,0,.19,.32,.205);
        box(armor>=2?vest:dark,0,-.015,-.1,.182,.15,.07);
        box(0x43332c,0,-.31,0,.212,.21,.228);
        box(leather,0,-.215,0,.226,.05,.242);
        box(dark,0,-.415,-.038,.216,.09,.325);
        box(black,0,-.45,-.038,.222,.03,.335);
      });
      return {thigh,shin,s};
    });
    rigid(pelvis,'pelvis'+pants+look,(box)=>{
      box(pants,0,0,0,.44,.2,.27);
      box(dark,0,.085,0,.468,.085,.325);
      box(gold,0,.085,-.17,.1,.062,.022);
      for(const s of [-1,1]) box(strap,s*.2,.055,-.13,.13,.17,.12);
      if(raider) for(let i=-2;i<=2;i++) box(i%2?0x4a2b26:0x5d332b,i*.09,-.15,-.15,.082,.26,.03,.08);
      if(trader) for(const s of [-1,1]) box(0x6e4a2e,s*.13,-.22,.0,.2,.42,.33);
    });
    rigid(torso,'torso'+look+uniform,(box,link)=>{
      box(uniform,0,.13,0,.42,.2,.27);
      box(vest,0,.33,0,.5,.4,.33);
      box(accent,0,.555,0,.37,.1,.35);
      for(const s of [-1,1]) {
        box(armor>=4?iron:oak,s*.16,.33,-.17,.07,.42,.035);
        box(steel,s*.16,.41,-.192,.045,.036,.022);
        if(armor) box(helmet,s*.115,.18,-.18,.16,.17,.075);
        if(armor>2) box(vest,s*.105,.37,-.19,.185,.19,.06);
      }
      if(armor>3) box(accent,0,.44,-.225,.22,.05,.02);
      if(raider) {
        // Scrap shoulder plate, bandolier and spikes
        link(0x7b6a4b,[-.24,.52,-.17],[.22,.1,-.18],.075,.035);
        for(let i=0;i<6;i++) link(gold,[-.2+i*.075,.5-i*.07,-.21],[-.18+i*.075,.53-i*.07,-.21],.022,0,5);
        for(let i=0;i<3;i++) link(light,[.25+i*.03,.55-i*.02,-.09+i*.09],[.31+i*.04,.72-i*.03,-.1+i*.1],.045,0,5,0);
        box(iron,.27,.52,0,.18,.09,.3,0,0,-.3);
      }
      if(trader) {
        box(0x8a5a35,0,.36,.33,.62,.74,.34);box(0xb98245,0,.76,.33,.66,.1,.38);
        link(0xd8452e,[-.36,.86,.32],[.36,.86,.32],.2,0,8);link(0xf4e6c6,[-.2,.86,.32],[-.08,.86,.32],.21,0,8);
        box(iron,-.35,.2,.35,.1,.24,.16);box(0xffd778,.37,.28,.36,.1,.16,.1);box(dark,.37,.38,.36,.12,.04,.12);
        for(const s of [-1,1]) box(strap,s*.17,.35,.13,.07,.5,.09);
      } else {
        box(0x343b36,0,.32,.215,.37,.42,.17);
        box(helmet,0,.36,.315,.31,.26,.11);
        for(const s of [-1,1]) box(strap,s*.1,.34,.33,.05,.32,.1);
        link(accent,[-.21,.55,.22],[.21,.55,.22],.12,0,7);
      }
    });
    rigid(head,'head'+[look,skin,hair,style,beard].join('.'),(box,link)=>{
      box(skin,0,-.17,.01,.17,.12,.17);
      box(skin,0,.03,0,.33,.33,.32);
      box(skin,0,.0,-.18,.056,.08,.05);
      for(const s of [-1,1]) {
        box(0xf7f2e4,s*.082,.045,-.158,.082,.06,.012);
        box(black,s*.076,.043,-.164,.04,.055,.012);
        box(hair,s*.082,.098,-.162,.095,.024,.022,0,0,s*(raider?.3:.1));
        box(skin,s*.178,.02,.01,.03,.08,.07);
      }
      box(0x7a3f33,0,-.075,-.16,.1,.018,.012);
      if(beard && !raider) {box(hair,0,-.1,-.1,.29,.1,.17);box(hair,0,-.055,-.166,.15,.025,.02);}
      const bare=armor===0 && !raider && !trader;
      if(bare || style===3) {
        // Five cuts: crop, swept, mohawk, ponytail and cap
        box(hair,0,.13,.07,.35,.2,.24);
        if(style!==4) box(hair,0,.205,-.02,.355,.07,.34);
        if(style===1) {box(hair,.06,.24,-.1,.26,.08,.18,.2,0,-.15);box(hair,-.165,.1,-.05,.04,.14,.18);}
        if(style===2) for(let i=0;i<5;i++) box(hair,0,.27-.012*i*i*.4,-.13+i*.07,.07,.13,.075);
        if(style===3) {box(hair,0,.1,.22,.12,.12,.1);box(hair,0,-.05,.25,.1,.26,.08,-.15);}
        if(style===4) {box(accent,0,.2,.0,.37,.1,.36);box(accent,0,.16,-.24,.3,.03,.17,.1);}
      }
      if(raider) {
        // Welded mask with painted teeth, plus a boss crown of rebar
        box(0x4a4f52,0,.0,-.17,.35,.29,.06);box(black,0,.05,-.195,.29,.06,.03);
        for(const s of [-1,1]) box(0xff5a2c,s*.08,.05,-.207,.06,.028,.02,0,0,s*.3);
        for(let i=-2;i<=2;i++) box(0xe6dcc2,i*.05,-.075,-.205,.03,.06,.02);
        box(accent,0,.17,.0,.37,.12,.37);box(accent,.12,.05,.21,.09,.22,.04,.3);
        if(boss) for(let i=0;i<6;i++) {const t=i*PI/3;link(gold,[sin(t)*.16,.2,cos(t)*.16],[sin(t)*.22,.4,cos(t)*.22],.04,0,5,.012);}
        else if(style>2) for(let i=0;i<4;i++) box(0x272322,0,.27,-.12+i*.08,.05,.13,.07);
      } else if(trader) {
        link(0x9c7440,[0,.17,0],[0,.205,0],.4,0,10);link(0xb78a50,[0,.2,0],[0,.36,0],.2,0,10,.16);link(0xb23a28,[0,.205,0],[0,.24,0],.205,0,10,.2);
        box(hair,0,-.09,-.12,.28,.12,.14);
      } else if(armor) {
        box(helmet,0,.155,.018,.38,.15,.38);
        box(helmet,0,.05,.12,.375,.17,.13);
        box(accent,0,.115,-.01,.392,.045,.385);
        if(armor<3) box(helmet,0,.1,-.22,.3,.025,.13,.12);
        if(armor>=3) {
          box(helmet,0,.235,.018,.33,.05,.32);
          box(dark,0,.045,-.172,.38,.1,.07);box(0x2b7d92,0,.045,-.207,.33,.062,.012);
          for(const s of [-1,1]) {box(helmet,s*.19,.02,0,.045,.17,.15);box(0x9fe0e0,s*.12,.055,-.214,.02,.045,.008,0,0,-.4);}
        }
        if(armor===5) {box(vest,0,-.075,-.18,.22,.12,.1);for(let i=-1;i<=1;i++)box(black,i*.055,-.075,-.232,.022,.055,.012);}
      }
    });
    const arms=[-1,1].map(s=>{
      const upper=group(torso,s*.3,.485), lower=group(upper,0,-.32);
      rigid(upper,'upper'+look+uniform,(box)=>{
        box(uniform,0,-.15,0,.155,.38,.165);
        box(vest,0,.0,0,.19,.17,.205);
        box(accent,0,-.09,0,.175,.05,.185);
        if(armor>=3) box(helmet,s*.02,.05,0,.21,.1,.23);
      });
      rigid(lower,'lower'+uniform+skin+armor,(box)=>{
        box(uniform,0,-.07,0,.138,.2,.145);
        box(skin,0,-.185,0,.115,.12,.12);
        box(armor>1?leather:strap,0,-.215,0,.14,.055,.145);
        box(armor?0x453931:skin,0,-.3,-.005,.115,.13,.135);
      });
      return {upper,lower,s};
    });
    const gun=weapon(type);
    hold.add(gun);
    const axe=type==='axe', pistol=type==='pistol', smg=type==='smg';
    const R=new V(), L=new V(), tmp=new V();
    let crouch=0, sit=0, air=0, run=0, flinch=0, wave=0, clock=(seed%100)*.31, graze=0;

    // walk: gait phase in radians. fwd/side: local velocity, 1 = walking pace.
    root.userData.update=(o)=>{
      const {dt=.016,walk=0,fwd=0,side=0,pitch=0,action=0,reload=0,hit=0,pose=null,grounded=true,far=false}=o;
      clock+=dt;
      const k=1-Math.exp(-dt*9), speed=clamp(Math.hypot(fwd,side),0,1.7);
      crouch+=((o.crouch?1:0)-crouch)*k; sit+=((pose==='sit'?1:0)-sit)*k*.6;
      air+=((grounded?0:1)-air)*k; run+=(clamp(speed-1,0,.7)/.7-run)*k; wave+=((pose==='wave'?1:0)-wave)*k;
      flinch=hit;
      const amp=min(1,speed)*(.5+.32*run)*(1-crouch*.35), dir=fwd<-.15?-1:1;
      let lowest=0;
      for(const {thigh,shin,s} of legs) {
        const p=walk+(s>0?PI:0), swing=sin(p)*amp*dir;
        const lift=max(0,cos(p)*dir)*min(1,speed)*(.75+.75*run);
        let a=swing+.07*run+crouch*.95+air*(s>0?.75:.2), b=lift+.06+crouch*1.62+air*(s>0?1.15:.5);
        a=mix(a,1.42,sit); b=mix(b,1.15,sit);
        thigh.rotation.set(a,0,s*(.035+.09*crouch+.12*sit)+side*sin(p)*.26);
        shin.rotation.x=-b;
        lowest=max(lowest,.43*cos(a)+.45*cos(a-b));
      }
      const breath=sin(clock*1.9)*.012;
      pelvis.position.y=mix(lowest+.03,.3,sit)+air*.05;
      pelvis.rotation.set(0,sin(walk)*amp*.16*dir,sin(walk)*amp*.05);
      const armed=!axe, stance=armed && !sit?.34*(1-run*.6):0;
      torso.rotation.set(-.05-.24*run-.2*crouch-.16*sit*0+flinch*.3+pitch*.28*(armed?1:.4),-pelvis.rotation.y*1.7-stance+flinch*.25,-sin(walk)*amp*.04);
      torso.position.y=.07+breath*.6;
      head.rotation.set(pitch*.66-torso.rotation.x*.8-flinch*.25,-torso.rotation.y-pelvis.rotation.y+(pose&&!speed?sin(clock*.6)*.3:0),0);

      if(armed && !sit && wave<.5) {
        // Shouldered while walking, across the chest at a sprint.
        const low=run*.8, r=pulse(reload);
        hold.rotation.set(pitch*.72-torso.rotation.x-.55*low+action*.09+r*.25,stance-pelvis.rotation.y*0+low*.7+r*.3,low*.35+r*.3,'YXZ');
        hold.position.set(.02,.49+breath,0);
        gun.position.set(pistol?.06:.12,(pistol?-.03:-.085)-low*.06,(pistol?-.5:-.24)+action*.07);
        gun.rotation.set(0,0,0);
        R.set(gun.position.x,gun.position.y-.03,gun.position.z+.02);
        if(pistol) L.set(gun.position.x-.05,gun.position.y-.05,gun.position.z);
        else L.set(gun.position.x-.01,gun.position.y+.03,gun.position.z-(smg?.23:.31));
        if(r>.05) {L.y-=r*.24;L.z+=r*.14;}
        hold.updateMatrix(); R.applyMatrix4(hold.matrix); L.applyMatrix4(hold.matrix);
      } else {
        hold.rotation.set(0,0,0); hold.position.set(0,.49,0);
        // Raise behind the shoulder, drive through, then recover. action runs 0 to 1.
        const up=axe?ease(clamp(action/.32)):0, hitT=axe?ease(clamp((action-.3)/.2)):0, back=axe?ease(clamp((action-.6)/.4)):0;
        const w=(up-hitT)*(1-back), st=hitT*(1-back), sw=sin(walk)*amp*.5*dir;
        R.set(.33-.1*st,-.42+.62*w+.24*st+breath,-.26+.2*w-.32*st-sw*.45);
        gun.position.set(R.x,R.y,R.z);
        gun.rotation.set(-.5+1.15*w-1.15*st+sw*.4,-PI/2,-.08,'YXZ');
        if(!axe){gun.position.set(.28,-.4,-.2);gun.rotation.set(-1,.4,0);R.copy(gun.position);}
        torso.rotation.y+=.34*w-.42*st; torso.rotation.x-=.16*st;
        L.set(-.34,-.52+breath+.08*min(1,speed),-.06+sw*.95-.12*run);
        if(sit>.05) {R.lerp(tmp.set(.2,-.38,-.4),sit);L.lerp(tmp.set(-.2,-.38,-.4),sit);gun.position.copy(R);}
        if(wave>.02) L.lerp(tmp.set(-.44+sin(clock*11)*.11,.42,-.12),wave);
        R.y+=.49; L.y+=.49;
      }
      if(far) return;
      for(const {upper,lower,s} of arms) reach(upper,lower,.32,.3,s>0?R:L,s*.75,-1,.35);
    };
    root.userData.update({});
    return root;
  }

  // ---- Wildlife -------------------------------------------------------------
  const builds={
    deer:{y:.86,hip:.52,shoulder:-.5,wide:.15,up:.42,low:.44,neck:[0,.2,-.62],leg:0x8a5b38,hoof:0x2c211d,thick:.095},
    boar:{y:.52,hip:.4,shoulder:-.36,wide:.19,up:.24,low:.27,neck:[0,.06,-.5],leg:0x3f3029,hoof:0x1d1714,thick:.12},
    wolf:{y:.62,hip:.46,shoulder:-.4,wide:.13,up:.31,low:.31,neck:[0,.12,-.52],leg:0x6b7278,hoof:0x3b4146,thick:.1}
  };
  function creature({kind,id=0}) {
    const b=builds[kind], root=group(), body=group(root,0,b.y), neck=group(body,...b.neck), tail=group(body,0,.12,b.hip+.2);
    const stag=kind==='deer' && id%3===0, tone=id%2;
    if(kind==='deer') {
      const c=tone?0xa9703f:0x9a6237, belly=0xe0bf92;
      rigid(body,'deer'+tone,(box)=>{
        box(c,0,.05,-.02,.36,.4,1.18);box(c,0,.07,.42,.4,.42,.4);box(c,0,.06,-.42,.38,.46,.38);
        box(belly,0,-.13,0,.3,.1,.95);box(0x7d4d2a,0,.255,0,.12,.03,1.05);
        for(let i=0;i<7;i++) for(const s of [-1,1]) box(0xf0dcb8,s*.185,.14-(i%2)*.09,-.25+i*.12,.02,.04,.05);
        box(0xf3e6cd,0,.06,.63,.22,.26,.03);
      });
      rigid(neck,'deerneck'+tone+stag,(box,link)=>{
        link(c,[0,-.12,.06],[0,.44,-.26],.2,.24);link(belly,[0,-.12,-.06],[0,.36,-.33],.13,.1);
        box(c,0,.53,-.36,.2,.22,.3);box(c,0,.475,-.58,.13,.13,.24);box(0x2a1d18,0,.5,-.705,.1,.07,.03);
        box(belly,0,.415,-.56,.11,.04,.2);
        for(const s of [-1,1]) {
          box(black,s*.103,.56,-.41,.012,.055,.055);box(c,s*.16,.64,-.26,.16,.07,.04,0,0,s*.45);box(0xe9b996,s*.165,.64,-.283,.1,.04,.01,0,0,s*.45);
          if(stag) {
            const h=0xd6bd93;
            link(h,[s*.06,.62,-.3],[s*.2,.92,-.16],.035,0,5,.026);link(h,[s*.2,.92,-.16],[s*.34,1.18,-.3],.026,0,5,.012);
            link(h,[s*.14,.8,-.22],[s*.19,.98,-.44],.024,0,5,.008);link(h,[s*.23,.98,-.18],[s*.16,1.2,-.1],.022,0,5,.008);link(h,[s*.27,1.05,-.22],[s*.42,1.1,-.1],.02,0,5,.008);
          }
        }
      });
      rigid(tail,'deertail',(box)=>{box(0x7d4d2a,0,-.06,.02,.09,.2,.05,.4);box(0xffffff,0,-.07,.05,.075,.2,.03,.4);});
    } else if(kind==='boar') {
      const c=tone?0x57412f:0x4a3a33, bristle=0x2a211e;
      rigid(body,'boar'+tone,(box)=>{
        box(c,0,.06,.02,.48,.48,.98);box(c,0,.12,-.28,.52,.54,.5);box(0x6d5340,0,-.12,.04,.42,.16,.84);
        for(let i=0;i<8;i++) box(bristle,0,.42-abs(i-2)*.018,-.46+i*.12,.09,.16,.1,-.35);
      });
      rigid(neck,'boarneck'+tone,(box,link)=>{
        box(c,0,.04,-.1,.38,.4,.36);box(c,0,-.04,-.36,.25,.25,.3);box(0xb9836b,0,-.05,-.53,.19,.16,.05);
        for(const s of [-1,1]) {
          box(black,s*.045,-.05,-.558,.03,.045,.01);box(0xf4552b,s*.165,.1,-.275,.03,.04,.045);
          box(c,s*.17,.27,-.05,.12,.16,.05,-.2,0,-s*.35);
          link(0xf6ecd0,[s*.11,-.12,-.44],[s*.19,-.05,-.52],.035,0,5,.026);link(0xf6ecd0,[s*.19,-.05,-.52],[s*.17,.08,-.54],.026,0,5,.004);
        }
        box(bristle,0,.26,-.04,.12,.12,.26);
      });
      rigid(tail,'boartail',(box)=>{box(c,0,-.03,-.06,.04,.2,.04,.3);box(bristle,0,-.14,-.09,.07,.08,.06,.3);});
    } else {
      const c=tone?0x7d868c:0x5d6266, pale=0xc9cfd0, back=0x3f464c;
      rigid(body,'wolf'+tone,(box)=>{
        box(c,0,.05,.05,.31,.34,1);box(c,0,.09,-.3,.38,.44,.46);box(pale,0,-.1,-.12,.26,.12,.7);box(back,0,.25,.06,.2,.07,.95);
        for(let i=0;i<4;i++) box(back,0,.31-i*.015,-.42+i*.12,.24-i*.03,.1,.13,-.4);
      });
      rigid(neck,'wolfneck'+tone,(box,link)=>{
        box(c,0,.03,.0,.31,.34,.34,.35);box(c,0,.15,-.23,.29,.26,.27);box(pale,0,.08,-.25,.31,.13,.2);
        box(c,0,.11,-.44,.14,.12,.24);box(pale,0,.055,-.43,.12,.05,.22);box(black,0,.15,-.565,.075,.06,.04);
        for(const s of [-1,1]) {
          box(0xffc93d,s*.085,.2,-.367,.055,.03,.012,0,0,s*.35);link(c,[s*.1,.25,-.18],[s*.12,.42,-.17],.06,0,4,.004);
          box(0xffffff,s*.045,.03,-.53,.018,.045,.018);
        }
      });
      rigid(tail,'wolftail',(box)=>{box(c,0,-.02,.17,.13,.14,.38,.5);box(back,0,-.12,.36,.1,.11,.18,.6);});
    }
    const legs=[];
    for(const front of [1,0]) for(const s of [-1,1]) {
      const upper=group(body,s*b.wide,-.06,front?b.shoulder:b.hip), lower=group(upper,0,-b.up);
      rigid(upper,kind+'up'+tone+front,(box)=>{box(b.leg,0,-b.up*.45,0,b.thick*(front?1.35:1.55),b.up*1.15,b.thick*(front?1.6:2.3));});
      rigid(lower,kind+'low',(box)=>{box(b.leg,0,-b.low*.45,0,b.thick*.85,b.low,b.thick*.95);box(b.hoof,0,-b.low+.02,-.015,b.thick*1.05,.09,b.thick*1.35);});
      legs.push({upper,lower,front,s});
    }
    let graze=0, rest=0, gallop=0, clock=id*1.7;
    root.userData.update=({dt=.016,walk=0,fwd=0,pitch=0,action=0,hit=0,pose=null})=>{
      clock+=dt;
      const k=1-Math.exp(-dt*6), speed=clamp(abs(fwd),0,2.2);
      graze+=((pose==='graze'?1:0)-graze)*k*.6; rest+=((pose==='rest'?1:0)-rest)*k*.5;
      gallop+=(clamp((speed-.7)/.8)-gallop)*k;
      const amp=min(1,speed*1.4)*(.42+.42*gallop);
      for(const {upper,lower,front,s} of legs) {
        // Diagonal walk that blends into a bounding gallop.
        const p=walk+mix((front?0:PI)+(s>0?PI:0),front?(s>0?.5:0):PI+(s>0?.4:0),gallop);
        const lift=max(0,cos(p))*min(1,speed*1.4);
        upper.rotation.x=sin(p)*amp+rest*(front?1.35:1.25);
        lower.rotation.x=(front?-1:-.75)*lift*(1+.5*gallop)-rest*(front?2.4:2.35);
      }
      body.position.y=b.y+abs(sin(walk))*amp*.1*(1+gallop)-rest*(b.up+b.low-.17)+sin(clock*1.7)*.006;
      body.rotation.x=sin(walk+.8)*gallop*.11+hit*.12-action*.1;
      body.rotation.z=hit*.12;
      neck.rotation.x=-graze*(kind==='deer'?2.05:.75)+sin(walk*2)*amp*.08-gallop*.18-rest*.15+pulse(action)*(kind==='boar'?.7:-.45)+pitch*.5+graze*sin(clock*5)*.05;
      neck.rotation.y=(1-graze)*(1-min(1,speed))*sin(clock*.55)*.5;
      neck.position.z=b.neck[2]-pulse(action)*.18;
      tail.rotation.y=sin(clock*(speed>.2?9:3))*.35; tail.rotation.x=-gallop*.6;
    };
    root.userData.update({});
    return root;
  }
  Models.actor=o=>builds[o.kind]?creature(o):survivor(o);
})();
